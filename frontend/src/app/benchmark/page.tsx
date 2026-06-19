"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api, pollBenchmark } from "@/lib/api";
import type { BenchmarkRequest, ConfigOptions, DatasetInfo } from "@/lib/types";
import { formatLabel } from "@/lib/utils";
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Select,
  Spinner,
} from "@/components/ui";
import { PageHeader } from "@/components/app-shell";
import { useToast } from "@/components/toast";

export default function BenchmarkPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [datasets, setDatasets] = useState<DatasetInfo[]>([]);
  const [config, setConfig] = useState<ConfigOptions | null>(null);
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);
  const [form, setForm] = useState<BenchmarkRequest>({
    dataset_name: "",
    chunking_strategy: "fixed_size",
    embedding_model: "minilm",
    retrieval_method: "faiss",
    reranker_enabled: false,
    top_k: 5,
  });

  useEffect(() => {
    Promise.all([api.datasets(), api.config()])
      .then(([ds, cfg]) => {
        setDatasets(ds);
        setConfig(cfg);
        if (ds.length > 0) {
          setForm((f) => ({ ...f, dataset_name: ds[0].name }));
        }
      })
      .catch((e) => toast(e.message, "error"))
      .finally(() => setLoading(false));
  }, [toast]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.dataset_name) {
      toast("Please select a dataset", "error");
      return;
    }
    setRunning(true);
    try {
      const run = await api.createBenchmark(form);
      toast("Benchmark started", "success");
      pollBenchmark(run.id, (updated) => {
        if (updated.status === "completed") {
          toast("Benchmark completed!", "success");
          router.push(`/results/${updated.id}`);
        } else if (updated.status === "failed") {
          toast(updated.error_message || "Benchmark failed", "error");
          setRunning(false);
        }
      });
      router.push(`/results/${run.id}`);
    } catch (e) {
      toast(e instanceof Error ? e.message : "Failed to start benchmark", "error");
      setRunning(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Spinner className="h-8 w-8" />
      </div>
    );
  }

  const selectedDataset = datasets.find((d) => d.name === form.dataset_name);

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <PageHeader
        title="New Benchmark"
        description="Configure and run a RAG retrieval benchmark."
      />

      <form onSubmit={handleSubmit}>
        <Card>
          <CardHeader>
            <CardTitle>Configuration</CardTitle>
            <CardDescription>
              Choose one option per axis. Each run tests a single RAG configuration.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <Field label="Dataset">
              <Select
                value={form.dataset_name}
                onChange={(e) => setForm({ ...form, dataset_name: e.target.value })}
              >
                {datasets.map((d) => (
                  <option key={d.name} value={d.name}>
                    {formatLabel(d.name)} ({d.document_count} docs, {d.query_count} queries)
                  </option>
                ))}
              </Select>
              {selectedDataset && (
                <p className="mt-1 text-xs text-stone-400">{selectedDataset.description}</p>
              )}
            </Field>

            <Field label="Chunking Strategy">
              <Select
                value={form.chunking_strategy}
                onChange={(e) => setForm({ ...form, chunking_strategy: e.target.value })}
              >
                {config?.chunking_strategies.map((s) => (
                  <option key={s} value={s}>
                    {formatLabel(s)}
                  </option>
                ))}
              </Select>
            </Field>

            <Field label="Embedding Model">
              <Select
                value={form.embedding_model}
                onChange={(e) => setForm({ ...form, embedding_model: e.target.value })}
              >
                {config?.embedding_models.map((m) => (
                  <option key={m} value={m}>
                    {m === "minilm" ? "MiniLM-L6-v2 (fast)" : "MPNet-base-v2 (accurate)"}
                  </option>
                ))}
              </Select>
            </Field>

            <Field label="Retrieval Method">
              <Select
                value={form.retrieval_method}
                onChange={(e) => setForm({ ...form, retrieval_method: e.target.value })}
              >
                {config?.retrieval_methods.map((m) => (
                  <option key={m} value={m}>
                    {m === "faiss" ? "FAISS (dense vector)" : "BM25 (sparse keyword)"}
                  </option>
                ))}
              </Select>
            </Field>

            <Field label="Top-K">
              <Select
                value={form.top_k}
                onChange={(e) => setForm({ ...form, top_k: Number(e.target.value) })}
              >
                {config?.top_k_options.map((k) => (
                  <option key={k} value={k}>
                    {k}
                  </option>
                ))}
              </Select>
            </Field>

            <label className="flex items-center gap-3 rounded-xl border border-app bg-surface-muted px-4 py-3.5 transition hover:border-teal-500/30">
              <input
                type="checkbox"
                checked={form.reranker_enabled}
                onChange={(e) => setForm({ ...form, reranker_enabled: e.target.checked })}
                className="h-4 w-4 rounded border-app text-teal-700 focus:ring-teal-500"
              />
              <div>
                <p className="text-sm font-semibold text-app">Enable reranker</p>
                <p className="text-xs text-muted">
                  Cross-encoder reranking improves ranking at the cost of query latency.
                </p>
              </div>
            </label>

            <Button type="submit" className="w-full" disabled={running}>
              {running ? (
                <>
                  <Spinner className="h-4 w-4 border-white border-t-transparent" />
                  Running benchmark…
                </>
              ) : (
                "Run Benchmark"
              )}
            </Button>
          </CardContent>
        </Card>
      </form>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="mb-1.5 block text-sm font-semibold text-app">{label}</label>
      {children}
    </div>
  );
}
