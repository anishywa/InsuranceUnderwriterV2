#!/usr/bin/env python3
"""Create the OpenSearch index with BM25 + kNN mapping."""
from __future__ import annotations

import sys
import time

sys.path.insert(0, str(__import__("pathlib").Path(__file__).resolve().parents[1]))

from app.config import settings
from app.opensearch_client import os_client

INDEX = settings.opensearch_index
DIM = settings.embedding_dim

MAPPING = {
    "settings": {
        "index": {
            "knn": True,
            "knn.algo_param.ef_search": 100,
        }
    },
    "mappings": {
        "properties": {
            "chunk_id":    {"type": "keyword"},
            "text":        {"type": "text", "analyzer": "english"},
            "embedding":   {
                "type": "knn_vector",
                "dimension": DIM,
                "method": {
                    "name": "hnsw",
                    "space_type": "cosinesimil",
                    "engine": "nmslib",
                    "parameters": {"ef_construction": 128, "m": 24},
                },
            },
            "doc":         {"type": "keyword"},
            "page":        {"type": "integer"},
            "section":     {"type": "keyword"},
            "source_path": {"type": "keyword"},
        }
    },
}


def wait_for_opensearch(retries: int = 20, delay: float = 3.0) -> None:
    for attempt in range(retries):
        try:
            health = os_client.cluster.health()
            if health.get("status") in ("green", "yellow"):
                print(f"OpenSearch ready (status={health['status']})")
                return
        except Exception as exc:
            print(f"  Waiting for OpenSearch ({attempt + 1}/{retries}): {exc}")
        time.sleep(delay)
    raise RuntimeError("OpenSearch did not become ready in time.")


def main() -> None:
    wait_for_opensearch()

    if os_client.indices.exists(index=INDEX):
        print(f"Index '{INDEX}' already exists — skipping creation.")
        return

    os_client.indices.create(index=INDEX, body=MAPPING)
    print(f"Index '{INDEX}' created successfully.")


if __name__ == "__main__":
    main()
