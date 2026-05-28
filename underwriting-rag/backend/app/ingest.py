from __future__ import annotations

import json
import re
import unicodedata
from pathlib import Path
from typing import Any

import pdfplumber
from bs4 import BeautifulSoup

from app.config import settings
from app.ollama_client import ollama
from app.opensearch_client import os_client


def _slug(path: Path) -> str:
    name = path.stem.lower()
    name = unicodedata.normalize("NFKD", name).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "_", name).strip("_")


def _extract_pdf(path: Path) -> list[dict[str, Any]]:
    pages: list[dict[str, Any]] = []
    with pdfplumber.open(path) as pdf:
        for page_num, page in enumerate(pdf.pages, 1):
            text = page.extract_text() or ""
            if text.strip():
                pages.append({"text": text, "page": page_num, "section": ""})
    return pages


def _extract_html(path: Path) -> list[dict[str, Any]]:
    soup = BeautifulSoup(path.read_text(encoding="utf-8", errors="replace"), "lxml")
    for tag in soup.select("nav, footer, header, script, style, [role=navigation]"):
        tag.decompose()

    current_section = ""
    chunks: list[dict[str, Any]] = []
    for elem in soup.find_all(["h1", "h2", "h3", "p", "li", "td"]):
        if elem.name in ("h1", "h2", "h3"):
            current_section = elem.get_text(" ", strip=True)
        text = elem.get_text(" ", strip=True)
        if len(text) > 40:
            chunks.append({"text": text, "page": 1, "section": current_section})
    return chunks


def _extract_txt(path: Path) -> list[dict[str, Any]]:
    text = path.read_text(encoding="utf-8", errors="replace")
    return [{"text": text, "page": 1, "section": ""}]


def _extract(path: Path) -> list[dict[str, Any]]:
    ext = path.suffix.lower()
    if ext == ".pdf":
        return _extract_pdf(path)
    if ext in (".html", ".htm"):
        return _extract_html(path)
    return _extract_txt(path)


def _tokenize(text: str) -> list[str]:
    return text.split()


def _split_sentences(text: str) -> list[str]:
    sentence_endings = re.compile(r'(?<=[.!?])\s+')
    return [s.strip() for s in sentence_endings.split(text) if s.strip()]


# nomic-embed-text uses a BERT subword tokenizer. Number-heavy text (tables, dollar
# amounts) tokenizes at ~1.5–2 chars/subword vs ~4–5 for prose, so word count is an
# unreliable proxy. Cap by characters instead: 1200 chars ≈ 300 prose words or
# ~600–800 subword tokens — safely under any Ollama context window.
_MAX_CHARS = 1200
_OVERLAP_CHARS = 120


def _char_split(text: str, max_chars: int, overlap_chars: int) -> list[str]:
    """Hard-split text that exceeds max_chars, preserving word boundaries."""
    words = text.split()
    chunks: list[str] = []
    current: list[str] = []
    current_len = 0

    for word in words:
        wlen = len(word) + 1  # +1 for the space
        if current_len + wlen > max_chars and current:
            chunk = " ".join(current)
            chunks.append(chunk)
            # keep tail words that fit in overlap_chars
            tail: list[str] = []
            tail_len = 0
            for w in reversed(current):
                wl = len(w) + 1
                if tail_len + wl > overlap_chars:
                    break
                tail.insert(0, w)
                tail_len += wl
            current = tail + [word]
            current_len = sum(len(w) + 1 for w in current)
        else:
            current.append(word)
            current_len += wlen

    if current:
        chunks.append(" ".join(current))
    return chunks


def _chunk_page(
    text: str,
    page: int,
    section: str,
    doc_slug: str,
    counter_start: int,
) -> list[dict[str, Any]]:
    sentences = _split_sentences(text)
    if not sentences:
        return []

    raw_chunks: list[str] = []
    current: list[str] = []
    current_chars = 0

    for sentence in sentences:
        slen = len(sentence) + 1
        if current_chars + slen > _MAX_CHARS and current:
            raw_chunks.append(" ".join(current))
            # overlap: keep tail sentences that fit
            tail: list[str] = []
            tail_chars = 0
            for s in reversed(current):
                sl = len(s) + 1
                if tail_chars + sl > _OVERLAP_CHARS:
                    break
                tail.insert(0, s)
                tail_chars += sl
            current = tail + [sentence]
            current_chars = sum(len(s) + 1 for s in current)
        else:
            current.append(sentence)
            current_chars += slen

    if current:
        raw_chunks.append(" ".join(current))

    # Any chunk that still exceeds _MAX_CHARS (single overlong sentence) gets hard-split
    final_chunks: list[str] = []
    for chunk in raw_chunks:
        if len(chunk) > _MAX_CHARS:
            final_chunks.extend(_char_split(chunk, _MAX_CHARS, _OVERLAP_CHARS))
        else:
            final_chunks.append(chunk)

    result = []
    for i, chunk_text in enumerate(final_chunks):
        if not chunk_text.strip():
            continue
        chunk_id = f"{doc_slug}_p{page}_c{counter_start + i}"
        result.append(
            {
                "chunk_id": chunk_id,
                "text": chunk_text,
                "page": page,
                "section": section,
            }
        )
    return result


def _bulk_index(chunks_with_embeddings: list[dict[str, Any]], doc_slug: str, source_path: str) -> None:
    body: list[Any] = []
    for c in chunks_with_embeddings:
        body.append(
            {"index": {"_index": settings.opensearch_index, "_id": c["chunk_id"]}}
        )
        body.append(
            {
                "chunk_id": c["chunk_id"],
                "text": c["text"],
                "embedding": c["embedding"],
                "doc": doc_slug,
                "page": c["page"],
                "section": c["section"],
                "source_path": source_path,
            }
        )
    if body:
        resp = os_client.bulk(body=body)
        if resp.get("errors"):
            failed = [
                item["index"]["error"]
                for item in resp["items"]
                if "error" in item.get("index", {})
            ]
            raise RuntimeError(f"Bulk index errors: {failed[:3]}")


async def ingest_file(path: Path) -> int:
    path = Path(path)
    doc_slug = _slug(path)

    # Remove any existing chunks for this doc
    os_client.delete_by_query(
        index=settings.opensearch_index,
        body={"query": {"term": {"doc": doc_slug}}},
        params={"conflicts": "proceed"},
    )

    raw_pages = _extract(path)
    if not raw_pages:
        raise ValueError(f"No extractable content in {path}")

    all_raw_chunks: list[dict[str, Any]] = []
    counter = 0
    for page_data in raw_pages:
        page_chunks = _chunk_page(
            text=page_data["text"],
            page=page_data["page"],
            section=page_data["section"],
            doc_slug=doc_slug,
            counter_start=counter,
        )
        all_raw_chunks.extend(page_chunks)
        counter += len(page_chunks)

    # Embed sequentially
    embedded: list[dict[str, Any]] = []
    for chunk in all_raw_chunks:
        embedding = await ollama.embed(chunk["text"])
        embedded.append({**chunk, "embedding": embedding})

    _bulk_index(embedded, doc_slug, str(path))

    # Write debug artifact
    processed_path = settings.data_processed_dir / f"{doc_slug}.jsonl"
    settings.data_processed_dir.mkdir(parents=True, exist_ok=True)
    with processed_path.open("w", encoding="utf-8") as f:
        for c in embedded:
            row = {k: v for k, v in c.items() if k != "embedding"}
            f.write(json.dumps(row) + "\n")

    return len(embedded)
