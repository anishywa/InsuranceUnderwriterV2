from __future__ import annotations

from app.retrieve import Chunk


def build_system_prompt(chunks: list[Chunk], driver_json: str | None) -> str:
    driver_block = driver_json if driver_json else "None provided"

    ctx_lines = []
    for i, c in enumerate(chunks, 1):
        section = c.section or "—"
        ctx_lines.append(f"[chunk_{i}] ({c.doc}, p.{c.page}, §{section}): {c.text}")
    context_block = "\n".join(ctx_lines)

    return f"""You are an auto insurance underwriting assistant. Answer using ONLY the retrieved context below. \
Cite every factual claim with the chunk tag provided (e.g., [chunk_1], [chunk_3]). \
If the context doesn't contain the answer, say so explicitly — do not invent information or rely on outside knowledge.

DRIVER CONTEXT:
{driver_block}

RETRIEVED CONTEXT:
{context_block}"""


def build_user_turn(message: str) -> str:
    return f"USER: {message}\n\nRespond concisely in plain language. Cite every claim."
