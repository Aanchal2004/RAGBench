from datetime import datetime

from pydantic import BaseModel, Field


class DatasetInfo(BaseModel):
    name: str
    description: str
    document_count: int
    query_count: int


class ConfigOptions(BaseModel):
    chunking_strategies: list[str]
    embedding_models: list[str]
    retrieval_methods: list[str]
    top_k_options: list[int]


class BenchmarkRequest(BaseModel):
    dataset_name: str
    chunking_strategy: str = Field(..., pattern="^(fixed_size|sentence)$")
    embedding_model: str = Field(..., pattern="^(minilm|mpnet)$")
    retrieval_method: str = Field(..., pattern="^(faiss|bm25)$")
    reranker_enabled: bool = False
    top_k: int = Field(default=5, ge=1, le=20)


class BenchmarkMetricsResponse(BaseModel):
    recall_at_k: float
    mrr: float
    hit_rate_at_k: float
    index_time_ms: float
    p50_latency_ms: float
    p95_latency_ms: float
    memory_mb: float


class BenchmarkRunResponse(BaseModel):
    id: int
    dataset_name: str
    chunking_strategy: str
    embedding_model: str
    retrieval_method: str
    reranker_enabled: bool
    top_k: int
    created_at: datetime
    status: str
    error_message: str | None = None
    metrics: BenchmarkMetricsResponse | None = None
    insights: list[str] = []

    model_config = {"from_attributes": True}


class BenchmarkRunSummary(BaseModel):
    id: int
    dataset_name: str
    chunking_strategy: str
    embedding_model: str
    retrieval_method: str
    reranker_enabled: bool
    top_k: int
    created_at: datetime
    status: str
    recall_at_k: float | None = None
    mrr: float | None = None
    p50_latency_ms: float | None = None

    model_config = {"from_attributes": True}


class DashboardStats(BaseModel):
    total_runs: int
    completed_runs: int
    avg_recall: float | None
    avg_latency_ms: float | None
    best_run: BenchmarkRunSummary | None
