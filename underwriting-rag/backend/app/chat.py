from __future__ import annotations

import json
import re
from typing import Any

from app.config import settings
from app.ollama_client import ollama
from app.prompts import build_system_prompt, build_user_turn
from app.retrieve import Chunk, retrieve


def _extract_citation_indices(text: str) -> list[int]:
    return [int(m) for m in re.findall(r"\[chunk_(\d+)\]", text)]


async def chat_stream(
    message: str,
    history: list[dict[str, str]],
    driver_json: str | None,
):
    chunks: list[Chunk] = await retrieve(message)

    system_prompt = build_system_prompt(chunks, driver_json)
    user_turn = build_user_turn(message)

    messages: list[dict[str, str]] = [{"role": "system", "content": system_prompt}]
    for h in history:
        messages.append(h)
    messages.append({"role": "user", "content": user_turn})

    full_response = ""
    async for token in ollama.chat_stream(messages, temperature=settings.chat_temperature):
        full_response += token
        yield "token", token

    # Build citations map for every chunk referenced in the response
    cited_indices = set(_extract_citation_indices(full_response))
    citations: dict[str, dict[str, Any]] = {}
    for i, chunk in enumerate(chunks, 1):
        if i in cited_indices:
            citations[f"chunk_{i}"] = {
                "doc": chunk.doc,
                "page": chunk.page,
                "section": chunk.section,
                "text": chunk.text,
            }

    yield "citations", json.dumps(citations)
