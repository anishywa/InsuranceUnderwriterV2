from pydantic_settings import BaseSettings
from pathlib import Path


class Settings(BaseSettings):
    ollama_base_url: str = "http://localhost:11434"
    ollama_chat_model: str = "qwen2.5:7b-instruct"
    ollama_embed_model: str = "nomic-embed-text"
    embedding_dim: int = 768

    opensearch_host: str = "localhost"
    opensearch_port: int = 9200
    opensearch_index: str = "underwriting_chunks"

    sqlite_url: str = "sqlite:///./underwriting.db"

    data_raw_dir: Path = Path("data/raw")
    data_uploads_dir: Path = Path("data/uploads")
    data_processed_dir: Path = Path("data/processed")

    chat_temperature: float = 0.2
    retrieve_k: int = 6
    retrieve_bm25_top: int = 20
    retrieve_knn_top: int = 20

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"


settings = Settings()
