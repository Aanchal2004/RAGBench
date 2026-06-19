"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Lightbulb } from "lucide-react";
import { api, pollBenchmark } from "@/lib/api";
import type { BenchmarkRun } from "@/lib/types";
import { formatLabel, formatMs, formatPercent } from "@/lib/utils";
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  MetricCard,
  Spinner,
  StatusBadge,
} from "@/components/ui";

export default function ResultDetailPage() {
  const params = useParams();
  const router = useRouter();
  const runId = Number(params.id);
  const [run, setRun] = useState<BenchmarkRun | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!runId || Number.isNaN(runId)) {
      setError("Invalid run ID");
      setLoading(false);
      return;
    }

    api
      .benchmark(runId)
      .then((r) => {
        setRun(r);
        if (r.status === "pending" || r.status === "running") {
          pollBenchmark(runId, setRun);
        }
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [runId]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 py-24">
        <Spinner className="h-8 w-8" />
        <p className="text-sm text-muted">Loading benchmark results…</p>
      </div>
    );
  }

  if (error || !run) {
    return (
      <div className="py-16 text-center">
        <p className="text-red-600">{error || "Run not found"}</p>
        <Button className="mt-4" variant="outline" onClick={() => router.push("/")}>
          Back to Dashboard
        </Button>
      </div>
    );
  }

  const isRunning = run.status === "pending" || run.status === "running";

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/">
          <Button variant="ghost" size="sm">
            <ArrowLeft className="h-4 w-4" />
            Back
          </Button>
        </Link>
        <div>
          <div className="flex items-center gap-3">
            <h1 className="font-display text-2xl font-bold text-app">Run #{run.id}</h1>
            <StatusBadge status={run.status} />
          </div>
          <p className="mt-1 text-sm text-muted">
            {formatLabel(run.dataset_name)} · {formatLabel(run.chunking_strategy)} ·{" "}
            {run.embedding_model} · {run.retrieval_method.toUpperCase()}
            {run.reranker_enabled ? " · reranker" : ""} · top-k={run.top_k}
          </p>
        </div>
      </div>

      {isRunning && (
        <Card>
          <CardContent className="flex items-center gap-4 py-8">
            <Spinner className="h-6 w-6" />
            <div>
              <p className="font-medium text-app">Benchmark in progress</p>
              <p className="text-sm text-muted">
                Indexing documents, running queries, and computing metrics. This may take a minute on first run while models download.
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {run.status === "failed" && (
        <Card className="border-red-200 bg-red-50 dark:border-red-900/50 dark:bg-red-950/30">
          <CardContent className="py-4">
            <p className="font-medium text-red-800 dark:text-red-300">Benchmark failed</p>
            <p className="mt-1 text-sm text-red-700 dark:text-red-400">{run.error_message}</p>
          </CardContent>
        </Card>
      )}

      {run.metrics && (
        <>
          <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <MetricCard label="Recall@k" value={formatPercent(run.metrics.recall_at_k)} accent="teal" />
            <MetricCard label="MRR" value={run.metrics.mrr.toFixed(3)} accent="teal" />
            <MetricCard label="Hit Rate@k" value={formatPercent(run.metrics.hit_rate_at_k)} accent="teal" />
            <MetricCard label="Index Time" value={formatMs(run.metrics.index_time_ms)} accent="stone" />
            <MetricCard label="p50 Latency" value={formatMs(run.metrics.p50_latency_ms)} accent="sky" />
            <MetricCard label="p95 Latency" value={formatMs(run.metrics.p95_latency_ms)} accent="sky" />
            <MetricCard
              label="Memory"
              value={`${run.metrics.memory_mb.toFixed(1)} MB`}
              subtext="Estimated footprint"
              accent="stone"
            />
          </section>

          {run.insights && run.insights.length > 0 && (
            <Card className="border-amber-500/25 bg-amber-500/5">
              <CardHeader>
                <div className="flex items-center gap-2">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-500/15">
                    <Lightbulb className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                  </div>
                  <CardTitle>Insights</CardTitle>
                </div>
                <CardDescription>Rule-based analysis of this configuration</CardDescription>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2.5">
                  {run.insights.map((insight, i) => (
                    <li key={i} className="flex gap-2.5 text-sm leading-relaxed text-app">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-teal-500" />
                      {insight}
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}
        </>
      )}
    </div>
  );
}
