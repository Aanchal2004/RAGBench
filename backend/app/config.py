import json
import os
from pathlib import Path

from pydantic_settings import BaseSettings


def _default_cors() -> list[str]:
    raw = os.getenv("CORS_ORIGINS")
    if raw:
        return json.loads(raw)
    return ["http://localhost:3000", "http://127.0.0.1:3000"]


class Settings(BaseSettings):
    app_name: str = "RAGBench API"
    database_url: str = "sqlite:///./ragbench.db"
    data_dir: Path = Path(os.getenv("DATA_DIR", str(Path(__file__).resolve().parent.parent.parent / "data")))
    artifacts_dir: Path = Path(__file__).resolve().parent.parent / "artifacts"
    cors_origins: list[str] = _default_cors()

    class Config:
        env_file = ".env"


settings = Settings()
settings.artifacts_dir.mkdir(parents=True, exist_ok=True)
