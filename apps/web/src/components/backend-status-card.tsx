"use client";

import { Activity, CheckCircle2, RefreshCw, Server, XCircle } from "lucide-react";
import { useAppState } from "@/components/providers/app-state-provider";
import { API_BASE_URL } from "@/lib/api";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ErrorState } from "@/components/ui/empty-state";

export function BackendStatusCard() {
  const { backend, recheckBackend } = useAppState();
  const isChecking = backend.status === "checking";
  const isConnected = backend.status === "connected" && Boolean(backend.payload);

  return (
    <Card className="shadow-glowCyan">
      <CardHeader className="border-b border-border-subtle pb-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-accent-cyan/30 bg-bg-secondary text-accent-cyan">
            <Server className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-text-primary">
              FastAPI Backend Connectivity (Stage 1 Integration)
            </h2>
            <p className="text-xs text-text-secondary">
              Target:{" "}
              <code className="rounded bg-bg-secondary px-1.5 py-0.5 text-accent-cyan">
                {API_BASE_URL}/api/v1/health
              </code>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          {isChecking ? (
            <Badge tone="cyan">
              <Activity className="h-3 w-3 animate-pulse" />
              Checking...
            </Badge>
          ) : isConnected ? (
            <Badge tone="teal">
              <CheckCircle2 className="h-3 w-3" />
              Connected
            </Badge>
          ) : (
            <Badge tone="danger">
              <XCircle className="h-3 w-3" />
              Disconnected
            </Badge>
          )}

          <Button
            variant="outline"
            size="sm"
            onClick={() => void recheckBackend()}
            disabled={isChecking}
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isChecking ? "animate-spin" : ""}`} />
            Re-check
          </Button>
        </div>
      </CardHeader>

      <CardContent className="pt-4">
        {backend.error ? (
          <ErrorState
            title="Could not connect to FastAPI backend"
            message={backend.error}
            onRetry={() => void recheckBackend()}
          />
        ) : backend.payload ? (
          <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-lg border border-border-subtle bg-bg-secondary p-3">
              <dt className="text-xs text-text-secondary">Service</dt>
              <dd className="mt-1 text-sm font-medium text-text-primary">
                {backend.payload.service} ({backend.payload.version})
              </dd>
            </div>
            <div className="rounded-lg border border-border-subtle bg-bg-secondary p-3">
              <dt className="text-xs text-text-secondary">Backend Stage</dt>
              <dd className="mt-1 text-sm font-medium text-accent-cyan">
                {backend.payload.stage}
              </dd>
            </div>
            <div className="rounded-lg border border-border-subtle bg-bg-secondary p-3">
              <dt className="text-xs text-text-secondary">Database</dt>
              <dd className="mt-1 text-xs text-text-primary">
                {backend.payload.database}
              </dd>
            </div>
            <div className="rounded-lg border border-border-subtle bg-bg-secondary p-3">
              <dt className="text-xs text-text-secondary">AI Gateway</dt>
              <dd className="mt-1 text-xs text-text-primary">
                {backend.payload.ai_gateway}
              </dd>
            </div>
            <div className="rounded-lg border border-border-subtle bg-bg-secondary p-3 sm:col-span-2">
              <dt className="text-xs text-text-secondary">
                Last Backend Timestamp (UTC)
              </dt>
              <dd className="mt-1 font-mono text-xs text-text-primary">
                {backend.payload.timestamp}
              </dd>
            </div>
          </dl>
        ) : null}
      </CardContent>
    </Card>
  );
}
