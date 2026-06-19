import type {
  BenchmarkRequest,
  BenchmarkRun,
  BenchmarkRunSummary,
  ConfigOptions,
  DashboardStats,
  DatasetInfo,
} from "./types";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

async function fetchApi<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options?.headers,
    },
    cache: "no-store",
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || `API error ${res.status}`);
  }
  return res.json();
}

export const api = {
  health: () => fetchApi<{ status: string }>("/api/health"),
  datasets: () => fetchApi<DatasetInfo[]>("/api/datasets"),
  config: () => fetchApi<ConfigOptions>("/api/config"),
  dashboard: () => fetchApi<DashboardStats>("/api/dashboard"),
  benchmarks: (params?: { dataset?: string; status?: string }) => {
    const query = new URLSearchParams();
    if (params?.dataset) query.set("dataset", params.dataset);
    if (params?.status) query.set("status", params.status);
    const qs = query.toString();
    return fetchApi<BenchmarkRunSummary[]>(`/api/benchmarks${qs ? `?${qs}` : ""}`);
  },
  benchmark: (id: number) => fetchApi<BenchmarkRun>(`/api/benchmarks/${id}`),
  createBenchmark: (body: BenchmarkRequest) =>
    fetchApi<BenchmarkRun>("/api/benchmarks", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  rerunBenchmark: (id: number) =>
    fetchApi<BenchmarkRun>(`/api/benchmarks/${id}/rerun`, { method: "POST" }),
  exportCsvUrl: () => `${API_BASE}/api/benchmarks/export/csv`,
};

export function pollBenchmark(
  id: number,
  onUpdate: (run: BenchmarkRun) => void,
  intervalMs = 2000,
): () => void {
  let active = true;
  const poll = async () => {
    while (active) {
      try {
        const run = await api.benchmark(id);
        onUpdate(run);
        if (run.status === "completed" || run.status === "failed") break;
      } catch {
        break;
      }
      await new Promise((r) => setTimeout(r, intervalMs));
    }
  };
  poll();
  return () => {
    active = false;
  };
}
