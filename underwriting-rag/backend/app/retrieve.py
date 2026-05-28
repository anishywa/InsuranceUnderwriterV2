from __future__ import annotations

from dataclasses import dataclass
from typing import Any

from app.config import settings
from app.ollama_client import ollama
from app.opensearch_client import os_client


@dataclass
class Chunk:
    chunk_id: str
    doc: str
    page: int
    section: str
    text: str
    score: float


def _rrf_score(rank: int, k: int = 60) -> float:
    return 1.0 / (k + rank + 1)


def _hits_to_ranked(hits: list[dict[str, Any]]) -> dict[str, tuple[int, dict[str, Any]]]:
    return {h["_id"]: (rank, h["_source"]) for rank, h in enumerate(hits)}


async def retrieve(query: str, k: int = settings.retrieve_k) -> list[Chunk]:
    query_embedding = await ollama.embed(query)

    bm25_query = {
        "size": settings.retrieve_bm25_top,
        "query": {
            "multi_match": {
                "query": query,
                "fields": ["text"],
                "type": "best_fields",
            }
        },
        "_source": True,
    }

    knn_query = {
        "size": settings.retrieve_knn_top,
        "query": {
            "knn": {
                "embedding": {
                    "vector": query_embedding,
                    "k": settings.retrieve_knn_top,
                }
            }
        },
        "_source": True,
    }

    bm25_resp = os_client.search(index=settings.opensearch_index, body=bm25_query)
    knn_resp = os_client.search(index=settings.opensearch_index, body=knn_query)

    bm25_ranked = _hits_to_ranked(bm25_resp["hits"]["hits"])
    knn_ranked = _hits_to_ranked(knn_resp["hits"]["hits"])

    all_ids = set(bm25_ranked) | set(knn_ranked)
    fused: dict[str, float] = {}
    sources: dict[str, dict[str, Any]] = {}

    for doc_id in all_ids:
        score = 0.0
        if doc_id in bm25_ranked:
            rank, src = bm25_ranked[doc_id]
            score += _rrf_score(rank)
            sources[doc_id] = src
        if doc_id in knn_ranked:
            rank, src = knn_ranked[doc_id]
            score += _rrf_score(rank)
            sources[doc_id] = src
        fused[doc_id] = score

    top = sorted(fused.items(), key=lambda x: x[1], reverse=True)[:k]

    return [
        Chunk(
            chunk_id=doc_id,
            doc=sources[doc_id].get("doc", ""),
            page=sources[doc_id].get("page", 0),
            section=sources[doc_id].get("section", ""),
            text=sources[doc_id].get("text", ""),
            score=score,
        )
        for doc_id, score in top
    ]
