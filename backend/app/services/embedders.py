import numpy as np
from sentence_transformers import SentenceTransformer

MODEL_MAP = {
    "minilm": "all-MiniLM-L6-v2",
    "mpnet": "all-mpnet-base-v2",
}

_model_cache: dict[str, SentenceTransformer] = {}


def get_embedder(model_key: str) -> SentenceTransformer:
    if model_key not in _model_cache:
        _model_cache[model_key] = SentenceTransformer(MODEL_MAP[model_key])
    return _model_cache[model_key]


def embed_texts(model_key: str, texts: list[str]) -> np.ndarray:
    model = get_embedder(model_key)
    embeddings = model.encode(texts, show_progress_bar=False, convert_to_numpy=True)
    return embeddings.astype(np.float32)
