from __future__ import annotations

from opensearchpy import OpenSearch, RequestsHttpConnection

from app.config import settings


def get_opensearch_client() -> OpenSearch:
    return OpenSearch(
        hosts=[{"host": settings.opensearch_host, "port": settings.opensearch_port}],
        http_compress=True,
        use_ssl=False,
        verify_certs=False,
        connection_class=RequestsHttpConnection,
        timeout=60,
    )


os_client = get_opensearch_client()
