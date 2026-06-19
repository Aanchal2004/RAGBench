import json
from pathlib import Path

from pydantic import BaseModel


class Document(BaseModel):
    id: str
    text: str


class Query(BaseModel):
    id: str
    text: str
    relevant_doc_ids: list[str]


class Corpus(BaseModel):
    name: str
    description: str
    documents: list[Document]
    queries: list[Query]


def load_corpus(data_dir: Path, dataset_name: str) -> Corpus:
    corpus_path = data_dir / dataset_name / "corpus.json"
    if not corpus_path.exists():
        raise FileNotFoundError(f"Dataset '{dataset_name}' not found")
    with open(corpus_path, encoding="utf-8") as f:
        data = json.load(f)
    return Corpus(**data)


def list_datasets(data_dir: Path) -> list[Corpus]:
    datasets = []
    if not data_dir.exists():
        return datasets
    for path in sorted(data_dir.iterdir()):
        if path.is_dir() and (path / "corpus.json").exists():
            corpus = load_corpus(data_dir, path.name)
            datasets.append(corpus)
    return datasets
