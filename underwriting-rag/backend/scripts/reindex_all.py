#!/usr/bin/env python3
"""Wipe index and reingest every document in data/raw/."""
from __future__ import annotations

import asyncio
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.config import settings
from app.ingest import ingest_file
from app.opensearch_client import os_client

SUPPORTED = {".pdf", ".html", ".htm", ".txt"}


async def main() -> None:
    raw_dir: Path = settings.data_raw_dir
    if not raw_dir.exists():
        print(f"data/raw directory not found at {raw_dir.resolve()}")
        sys.exit(1)

    files = [f for f in sorted(raw_dir.iterdir()) if f.suffix.lower() in SUPPORTED]
    if not files:
        print("No supported files found in data/raw/. Add PDFs, HTMLs, or TXTs first.")
        sys.exit(0)

    print(f"Found {len(files)} file(s) to ingest:")
    for f in files:
        print(f"  {f.name}")

    for path in files:
        print(f"\n→ Ingesting {path.name} …")
        try:
            count = await ingest_file(path)
            print(f"  ✓ {count} chunks indexed for '{path.stem}'")
        except Exception as exc:
            print(f"  ✗ ERROR: {exc}")

    print("\nDone. Verifying index count …")
    os_client.indices.refresh(index=settings.opensearch_index)
    count_resp = os_client.count(index=settings.opensearch_index)
    print(f"Total chunks in OpenSearch: {count_resp['count']}")


if __name__ == "__main__":
    asyncio.run(main())
