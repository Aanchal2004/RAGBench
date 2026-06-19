"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useTheme } from "@/components/theme-provider";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui";
import type { BenchmarkRunSummary } from "@/lib/types";
import { formatPercent } from "@/lib/utils";

function useChartTheme() {
  const { theme, mounted } = useTheme();
  const isDark = mounted && theme === "dark";
  return {
    grid: isDark ? "#333333" : "#e7e5e4",
    tick: isDark ? "#a8a29e" : "#78716c",
    tooltip: {
      borderRadius: 12,
      border: `1px solid ${isDark ? "#333" : "#e7e5e4"}`,
      background: isDark ? "#171717" : "#ffffff",
      color: isDark ? "#fafaf9" : "#1c1917",
    },
    recall: isDark ? "#2dd4bf" : "#0d9488",
    mrr: isDark ? "#38bdf8" : "#0891b2",
    latency: isDark ? "#2dd4bf" : "#0f766e",
  };
}

export function RecallChart({ runs }: { runs: BenchmarkRunSummary[] }) {
  const chart = useChartTheme();
  const data = runs
    .filter((r) => r.recall_at_k != null)
    .slice(0, 10)
    .reverse()
    .map((r) => ({
      name: `#${r.id}`,
      recall: Number(((r.recall_at_k ?? 0) * 100).toFixed(1)),
      mrr: Number(((r.mrr ?? 0) * 100).toFixed(1)),
    }));

  if (!data.length) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Recall & MRR</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="py-8 text-center text-sm text-muted">
            No completed runs yet.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Recall & MRR by Run</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data}>
              <CartesianGrid strokeDasharray="3 3" stroke={chart.grid} />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: chart.tick }} />
              <YAxis unit="%" tick={{ fontSize: 11, fill: chart.tick }} domain={[0, 100]} />
              <Tooltip contentStyle={chart.tooltip} />
              <Legend />
              <Bar dataKey="recall" fill={chart.recall} name="Recall@k (%)" radius={[6, 6, 0, 0]} />
              <Bar dataKey="mrr" fill={chart.mrr} name="MRR (%)" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}

export function LatencyChart({ runs }: { runs: BenchmarkRunSummary[] }) {
  const chart = useChartTheme();
  const data = runs
    .filter((r) => r.p50_latency_ms != null)
    .slice(0, 10)
    .reverse()
    .map((r) => ({
      name: `#${r.id}`,
      p50: Number((r.p50_latency_ms ?? 0).toFixed(1)),
    }));

  if (!data.length) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Query Latency</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="py-8 text-center text-sm text-muted">
            No latency data yet.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Query Latency (p50)</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data}>
              <CartesianGrid strokeDasharray="3 3" stroke={chart.grid} />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: chart.tick }} />
              <YAxis unit="ms" tick={{ fontSize: 11, fill: chart.tick }} />
              <Tooltip
                contentStyle={chart.tooltip}
                formatter={(v) => [`${v} ms`, "p50"]}
              />
              <Line
                type="monotone"
                dataKey="p50"
                stroke={chart.latency}
                strokeWidth={2.5}
                dot={{ r: 4, fill: chart.latency, strokeWidth: 0 }}
                name="p50 latency"
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}

export function ComparisonTable({ runs }: { runs: BenchmarkRunSummary[] }) {
  const completed = runs.filter((r) => r.status === "completed");

  return (
    <Card>
      <CardHeader>
        <CardTitle>Comparison Table</CardTitle>
      </CardHeader>
      <CardContent className="overflow-x-auto p-0">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-app bg-surface-muted text-left text-xs font-semibold uppercase tracking-wider text-muted">
              <th className="px-6 py-3 font-medium">Run</th>
              <th className="px-6 py-3 font-medium">Dataset</th>
              <th className="px-6 py-3 font-medium">Config</th>
              <th className="px-6 py-3 font-medium">Recall@k</th>
              <th className="px-6 py-3 font-medium">MRR</th>
              <th className="px-6 py-3 font-medium">p50 Latency</th>
            </tr>
          </thead>
          <tbody>
            {completed.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-6 py-8 text-center text-muted">
                  No completed runs to compare.
                </td>
              </tr>
            ) : (
              completed.map((r) => (
                <tr key={r.id} className="border-b border-app transition hover:bg-[var(--nav-hover-bg)]">
                  <td className="px-6 py-3 font-mono-metrics font-semibold text-primary">#{r.id}</td>
                  <td className="px-6 py-3">{r.dataset_name}</td>
                  <td className="px-6 py-3 text-xs text-muted">
                    {r.chunking_strategy} · {r.embedding_model} · {r.retrieval_method}
                    {r.reranker_enabled ? " · rerank" : ""} · k={r.top_k}
                  </td>
                  <td className="px-6 py-3">{formatPercent(r.recall_at_k)}</td>
                  <td className="px-6 py-3">{r.mrr?.toFixed(3) ?? "—"}</td>
                  <td className="px-6 py-3">{r.p50_latency_ms?.toFixed(1) ?? "—"} ms</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </CardContent>
    </Card>
  );
}
