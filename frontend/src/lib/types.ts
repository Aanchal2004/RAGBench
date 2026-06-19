export interface DatasetInfo {
  name: string;
  description: string;
  document_count: number;
  query_count: number;
}

export interface ConfigOptions {
  chunking_strategies: string[];
  embedding_models: string[];
  retrieval_methods: string[];
  top_k_options: number[];
}

export interface BenchmarkMetrics {
  recall_at_k: number;
  mrr: number;
  hit_rate_at_k: number;
  index_time_ms: number;
  p50_latency_ms: number;
  p95_latency_ms: number;
  memory_mb: number;
}

export interface BenchmarkRun {
  id: number;
  dataset_name: string;
  chunking_strategy: string;
  embedding_model: string;
  retrieval_method: string;
  reranker_enabled: boolean;
  top_k: number;
  created_at: string;
  status: "pending" | "running" | "completed" | "failed";
  error_message?: string | null;
  metrics?: BenchmarkMetrics | null;
  insights?: string[];
}

export interface BenchmarkRunSummary {
  id: number;
  dataset_name: string;
  chunking_strategy: string;
  embedding_model: string;
  retrieval_method: string;
  reranker_enabled: boolean;
  top_k: number;
  created_at: string;
  status: string;
  recall_at_k?: number | null;
  mrr?: number | null;
  p50_latency_ms?: number | null;
}

export interface DashboardStats {
  total_runs: number;
  completed_runs: number;
  avg_recall: number | null;
  avg_latency_ms: number | null;
  best_run: BenchmarkRunSummary | null;
}

export interface BenchmarkRequest {
  dataset_name: string;
  chunking_strategy: string;
  embedding_model: string;
  retrieval_method: string;
  reranker_enabled: boolean;
  top_k: number;
}
