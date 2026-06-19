"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Trophy } from "lucide-react";
import { api } from "@/lib/api";
import type { BenchmarkRunSummary, DashboardStats } from "@/lib/types";
import { formatLabel, formatMs, formatPercent } from "@/lib/utils";
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  MetricCard,
  Spinner,
  StatusBadge,
} from "@/components/ui";
import { ComparisonTable, LatencyChart, RecallChart } from "@/components/charts";

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [runs, setRuns] = useState<BenchmarkRunSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([api.dashboard(), api.benchmarks()])
      .then(([dashboard, benchmarkRuns]) => {
        setStats(dashboard);
        setRuns(benchmarkRuns);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Spinner className="h-8 w-8" />
      </div>
    );
  }

  if (error) {
    return (
      <EmptyState
        title="Cannot reach API"
        description={`Make sure the backend is running at ${process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"}. ${error}`}
        action={
          <Button onClick={() => window.location.reload()} variant="outline">
            Retry
          </Button>
        }
      />
    );
  }

  return (
    <div className="space-y-8">
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-stone-900 via-teal-950 to-teal-900 px-8 py-12 text-white shadow-xl">
        <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-teal-400/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-20 left-1/3 h-48 w-48 rounded-full bg-amber-400/10 blur-3xl" />
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-teal-300/90">
          RAG Evaluation Lab
        </p>
        <h1 className="font-display mt-3 text-3xl font-bold tracking-tight sm:text-4xl lg:text-[2.75rem] lg:leading-tight">
          Which RAG setup performs best?
        </h1>
        <p className="mt-4 max-w-2xl text-base leading-relaxed text-stone-300">
          Compare chunking strategies, embedding models, and retrieval methods on labeled corpora.
          Measure recall, MRR, and latency tradeoffs — not chat quality.
        </p>
        <div className="mt-8">
          <Link href="/benchmark">
            <Button size="lg" className="bg-white text-teal-900 shadow-lg hover:bg-teal-50">
              Run Benchmark
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard label="Total Runs" value={String(stats?.total_runs ?? 0)} accent="stone" />
        <MetricCard label="Completed" value={String(stats?.completed_runs ?? 0)} accent="teal" />
        <MetricCard label="Avg Recall@k" value={formatPercent(stats?.avg_recall)} accent="teal" />
        <MetricCard label="Avg p50 Latency" value={formatMs(stats?.avg_latency_ms)} accent="sky" />
      </section>

      {stats?.best_run && (
        <Card className="border-amber-500/25 bg-amber-500/5">
          <CardHeader>
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-500/15">
                <Trophy className="h-4 w-4 text-amber-600 dark:text-amber-400" />
              </div>
              <CardTitle>Leaderboard — Best Run</CardTitle>
            </div>
            <CardDescription>Highest recall with lowest latency among completed runs</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap items-center gap-4">
              <div>
                <p className="font-display text-2xl font-bold text-app">Run #{stats.best_run.id}</p>
                <p className="text-sm text-muted">
                  {formatLabel(stats.best_run.dataset_name)} · {formatLabel(stats.best_run.chunking_strategy)} ·{" "}
                  {stats.best_run.retrieval_method.toUpperCase()}
                </p>
              </div>
              <div className="flex gap-6 text-sm">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wider text-muted">Recall@k</p>
                  <p className="font-mono-metrics mt-1 font-semibold text-app">{formatPercent(stats.best_run.recall_at_k)}</p>
                </div>
                <div>
                  <p className="text-xs font-medium uppercase tracking-wider text-muted">MRR</p>
                  <p className="font-mono-metrics mt-1 font-semibold text-app">{stats.best_run.mrr?.toFixed(3)}</p>
                </div>
                <div>
                  <p className="text-xs font-medium uppercase tracking-wider text-muted">p50</p>
                  <p className="font-mono-metrics mt-1 font-semibold text-app">{formatMs(stats.best_run.p50_latency_ms)}</p>
                </div>
              </div>
              <Link href={`/results/${stats.best_run.id}`} className="ml-auto">
                <Button variant="outline" size="sm">
                  View Results
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      )}

      <section>
        <h2 className="font-display mb-4 text-lg font-semibold text-app">Latest Runs</h2>
        {runs.length === 0 ? (
          <EmptyState
            title="No benchmarks yet"
            description="Run your first benchmark to compare RAG configurations."
            action={
              <Link href="/benchmark">
                <Button>Start First Benchmark</Button>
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
                    <th className="px-6 py-3 font-medium">Status</th>
                    <th className="px-6 py-3 font-medium">Recall</th>
                    <th className="px-6 py-3 font-medium">Created</th>
                  </tr>
                </thead>
                <tbody>
                  {runs.slice(0, 5).map((r) => (
                    <tr key={r.id} className="border-b border-app transition hover:bg-[var(--nav-hover-bg)]">
                      <td className="px-6 py-3">
                        <Link href={`/results/${r.id}`} className="font-mono-metrics font-semibold text-primary hover:underline">
                          #{r.id}
                        </Link>
                      </td>
                      <td className="px-6 py-3">{formatLabel(r.dataset_name)}</td>
                      <td className="px-6 py-3">
                        <StatusBadge status={r.status} />
                      </td>
                      <td className="px-6 py-3">{formatPercent(r.recall_at_k)}</td>
                      <td className="px-6 py-3 text-muted">
                        {new Date(r.created_at).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        )}
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <RecallChart runs={runs} />
        <LatencyChart runs={runs} />
      </section>

      <ComparisonTable runs={runs} />
    </div>
  );
}
