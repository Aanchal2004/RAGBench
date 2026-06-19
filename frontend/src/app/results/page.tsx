"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import type { BenchmarkRunSummary } from "@/lib/types";
import { ComparisonTable, LatencyChart, RecallChart } from "@/components/charts";
import { PageHeader } from "@/components/app-shell";
import { EmptyState, Spinner } from "@/components/ui";

export default function ComparePage() {
  const [runs, setRuns] = useState<BenchmarkRunSummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .benchmarks({ status: "completed" })
      .then(setRuns)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex justify-center py-24">
        <Spinner className="h-8 w-8" />
      </div>
    );
  }

  if (runs.length === 0) {
    return (
      <EmptyState
        title="Nothing to compare yet"
        description="Complete at least one benchmark to see comparison charts and tables."
      />
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Compare Runs"
        description="Side-by-side metrics across completed benchmarks."
      />
      <div className="grid gap-6 lg:grid-cols-2">
        <RecallChart runs={runs} />
        <LatencyChart runs={runs} />
      </div>
      <ComparisonTable runs={runs} />
    </div>
  );
}
