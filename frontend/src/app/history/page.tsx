"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Download, RefreshCw } from "lucide-react";
import { api } from "@/lib/api";
import type { BenchmarkRunSummary } from "@/lib/types";
import { formatLabel } from "@/lib/utils";
import { PageHeader } from "@/components/app-shell";
import {
  Button,
  Card,
  CardContent,
  EmptyState,
  Select,
  Spinner,
  StatusBadge,
} from "@/components/ui";
import { useToast } from "@/components/toast";

export default function HistoryPage() {
  const { toast } = useToast();
  const [runs, setRuns] = useState<BenchmarkRunSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterDataset, setFilterDataset] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [rerunning, setRerunning] = useState<number | null>(null);

  const load = () => {
    setLoading(true);
    api
      .benchmarks({
        dataset: filterDataset || undefined,
        status: filterStatus || undefined,
      })
      .then(setRuns)
      .catch((e) => toast(e.message, "error"))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterDataset, filterStatus]);

  const datasets = [...new Set(runs.map((r) => r.dataset_name))];

  const handleRerun = async (id: number) => {
    setRerunning(id);
    try {
      const run = await api.rerunBenchmark(id);
      toast(`Rerun started as #${run.id}`, "success");
      load();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Rerun failed", "error");
    } finally {
      setRerunning(null);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Run History"
        description="All previous benchmark runs with filters and rerun."
        action={
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={load}>
              <RefreshCw className="h-4 w-4" />
              Refresh
            </Button>
            <a href={api.exportCsvUrl()} download>
              <Button variant="outline" size="sm">
                <Download className="h-4 w-4" />
                Export CSV
              </Button>
            </a>
          </div>
        }
      />

      <div className="flex flex-wrap gap-3">
        <Select
          value={filterDataset}
          onChange={(e) => setFilterDataset(e.target.value)}
          className="w-auto min-w-[160px]"
        >
          <option value="">All datasets</option>
          {datasets.map((d) => (
            <option key={d} value={d}>
              {formatLabel(d)}
            </option>
          ))}
        </Select>
        <Select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="w-auto min-w-[140px]"
        >
          <option value="">All statuses</option>
          <option value="completed">Completed</option>
          <option value="running">Running</option>
          <option value="pending">Pending</option>
          <option value="failed">Failed</option>
        </Select>
      </div>

      {loading ? (
        <div className="flex justify-center py-16">
          <Spinner className="h-8 w-8" />
        </div>
      ) : runs.length === 0 ? (
        <EmptyState
          title="No runs found"
          description="Adjust filters or run a new benchmark."
          action={
            <Link href="/benchmark">
              <Button>New Benchmark</Button>
            </Link>
          }
        />
      ) : (
        <Card>
          <CardContent className="overflow-x-auto p-0">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-app bg-surface-muted text-left text-xs font-semibold uppercase tracking-wider text-muted">
                  <th className="px-6 py-3 font-medium">ID</th>
                  <th className="px-6 py-3 font-medium">Dataset</th>
                  <th className="px-6 py-3 font-medium">Configuration</th>
                  <th className="px-6 py-3 font-medium">Status</th>
                  <th className="px-6 py-3 font-medium">Recall</th>
                  <th className="px-6 py-3 font-medium">Created</th>
                  <th className="px-6 py-3 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {runs.map((r) => (
                  <tr key={r.id} className="border-b border-app transition hover:bg-[var(--nav-hover-bg)]">
                    <td className="px-6 py-3 font-mono-metrics font-semibold text-primary">#{r.id}</td>
                    <td className="px-6 py-3">{formatLabel(r.dataset_name)}</td>
                    <td className="px-6 py-3 text-xs text-muted">
                      {formatLabel(r.chunking_strategy)} · {r.embedding_model} · {r.retrieval_method}
                      {r.reranker_enabled ? " · rerank" : ""} · k={r.top_k}
                    </td>
                    <td className="px-6 py-3">
                      <StatusBadge status={r.status} />
                    </td>
                    <td className="px-6 py-3">
                      {r.recall_at_k != null ? `${(r.recall_at_k * 100).toFixed(1)}%` : "—"}
                    </td>
                    <td className="px-6 py-3 text-muted">
                      {new Date(r.created_at).toLocaleString()}
                    </td>
                    <td className="px-6 py-3">
                      <div className="flex gap-2">
                        <Link href={`/results/${r.id}`}>
                          <Button variant="ghost" size="sm">
                            View
                          </Button>
                        </Link>
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={rerunning === r.id}
                          onClick={() => handleRerun(r.id)}
                        >
                          {rerunning === r.id ? <Spinner className="h-3 w-3" /> : "Rerun"}
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
