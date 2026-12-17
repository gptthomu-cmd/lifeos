"use client";

import { useCallback, useEffect, useState } from "react";
import { Activity, CheckCircle2, RefreshCw, Server, XCircle } from "lucide-react";

interface HealthPayload {
  status: string;
  service: string;
  version: string;
  stage: string;
  environment: string;
  timestamp: string;
  database: string;
  ai_gateway: string;
}

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") || "http://127.0.0.1:8000";

export function BackendStatusCard() {
  const [data, setData] = useState<HealthPayload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const checkHealth = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`${API_BASE_URL}/api/v1/health`, {
        cache: "no-store",
      });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status} ${response.statusText}`);
      }
      const payload: HealthPayload = await response.json();
      setData(payload);
    } catch (err) {
      setData(null);
      setError(
        err instanceof Error
          ? err.message
          : "Unable to reach the FastAPI backend."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void checkHealth();
  }, [checkHealth]);

  const isConnected = Boolean(data && data.status === "ok" && !error);

  return (
    <section className="rounded-xl border border-border-subtle bg-bg-card p-6 shadow-[0_0_30px_rgba(34,211,238,0.06)]">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border-subtle pb-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-accent-cyan/30 bg-bg-secondary text-accent-cyan">
            <Server className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-text-primary">
              FastAPI Backend Connectivity
            </h2>
            <p className="text-xs text-text-secondary">
              Target endpoint:{" "}
              <code className="rounded bg-bg-secondary px-1.5 py-0.5 text-accent-cyan">
                {API_BASE_URL}/api/v1/health
              </code>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {loading ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border-subtle bg-bg-secondary px-3 py-1 text-xs font-medium text-text-secondary">
              <Activity className="h-3.5 w-3.5 animate-pulse text-accent-cyan" />
              Checking...
            </span>
          ) : isConnected ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-accent-teal/40 bg-accent-teal/10 px-3 py-1 text-xs font-medium text-accent-teal">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Connected
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-red-500/40 bg-red-500/10 px-3 py-1 text-xs font-medium text-red-400">
              <XCircle className="h-3.5 w-3.5" />
              Disconnected
            </span>
          )}

          <button
            type="button"
            onClick={() => void checkHealth()}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border-subtle bg-bg-secondary px-3 py-1.5 text-xs font-medium text-text-primary transition hover:border-accent-cyan/50 hover:text-accent-cyan disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Re-check
          </button>
        </div>
      </div>

      {error ? (
        <div className="mt-4 rounded-lg border border-red-500/30 bg-red-500/5 p-4 text-sm text-red-300">
          <p className="font-medium">Could not connect to FastAPI backend</p>
          <p className="mt-1 text-xs text-red-300/80">{error}</p>
        </div>
      ) : data ? (
        <dl className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="rounded-lg border border-border-subtle bg-bg-secondary p-3">
            <dt className="text-xs text-text-secondary">Service</dt>
            <dd className="mt-1 text-sm font-medium text-text-primary">
              {data.service} ({data.version})
            </dd>
          </div>
          <div className="rounded-lg border border-border-subtle bg-bg-secondary p-3">
            <dt className="text-xs text-text-secondary">Active Stage</dt>
            <dd className="mt-1 text-sm font-medium text-accent-cyan">
              {data.stage}
            </dd>
          </div>
          <div className="rounded-lg border border-border-subtle bg-bg-secondary p-3">
            <dt className="text-xs text-text-secondary">Database</dt>
            <dd className="mt-1 text-sm text-text-primary">{data.database}</dd>
          </div>
          <div className="rounded-lg border border-border-subtle bg-bg-secondary p-3">
            <dt className="text-xs text-text-secondary">AI Gateway</dt>
            <dd className="mt-1 text-sm text-text-primary">{data.ai_gateway}</dd>
          </div>
          <div className="rounded-lg border border-border-subtle bg-bg-secondary p-3 sm:col-span-2">
            <dt className="text-xs text-text-secondary">Last Backend Timestamp (UTC)</dt>
            <dd className="mt-1 font-mono text-xs text-text-primary">
              {data.timestamp}
            </dd>
          </div>
        </dl>
      ) : null}
    </section>
  );
}
