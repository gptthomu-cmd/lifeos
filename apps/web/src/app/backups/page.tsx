"use client";

import * as React from "react";
import { Activity, Cpu, Database, Download, HardDrive, ShieldCheck } from "lucide-react";
import { intelligenceApi, type ApiSystemHealth } from "@/lib/api";
import { useAppState } from "@/components/providers/app-state-provider";
import { PageHeader } from "@/components/layout/page-header";
import { StatCard } from "@/components/dashboard/stat-card";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";

export default function BackupsPage() {
  const { authUser, activeWorkspaceId } = useAppState();
  const [health, setHealth] = React.useState<ApiSystemHealth | null>(null);

  const load = React.useCallback(async () => {
    if (!activeWorkspaceId || !authUser) return;
    setHealth(await intelligenceApi.systemHealth(activeWorkspaceId));
  }, [activeWorkspaceId, authUser]);

  React.useEffect(() => {
    load().catch(() => {});
  }, [load]);

  const handleDownloadBackup = () => {
    if (!activeWorkspaceId) return;
    window.open(
      `${intelligenceApi.backupExportUrl()}?workspace_id=${encodeURIComponent(activeWorkspaceId)}`,
      "_blank",
      "noopener,noreferrer"
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="System Health, Backup & Restore"
        description="Live backend diagnostics, local AI & automation readiness, workspace storage footprint, and sanitized JSON metadata backup export."
        maturity={authUser ? "active" : "prototype"}
        targetStage="Stage 10"
        actions={
          authUser && activeWorkspaceId ? (
            <Button size="sm" onClick={handleDownloadBackup}>
              <Download className="mr-1.5 h-3.5 w-3.5" />
              Export Sanitized JSON Snapshot
            </Button>
          ) : undefined
        }
      />

      {!authUser ? (
        <EmptyState
          icon={Activity}
          title="Sign in to inspect System Health & Backups"
          description="Only authorized workspace owners and admins can inspect storage metrics and export backups."
        />
      ) : (
        <>
          {health && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <StatCard
                title="API & Database"
                value={`${health.api.status.toUpperCase()} · ${health.database.engine}`}
                context={health.database.detail}
                icon={Database}
                tone="cyan"
              />
              <StatCard
                title="Local AI (Ollama)"
                value={health.local_ai.status.toUpperCase()}
                context={`${health.local_ai.agents_registered} agents · ${health.local_ai.models_detected.length} local models`}
                icon={Cpu}
                tone="teal"
              />
              <StatCard
                title="Automation (n8n)"
                value={health.automation.n8n_status}
                context={`${health.integrations_count} connector records`}
                icon={Activity}
              />
              <StatCard
                title="Document Storage"
                value={`${health.storage.workspace_files} files`}
                context={`${Math.round(health.storage.workspace_bytes / 1024)} KB used in workspace vault`}
                icon={HardDrive}
                tone="gold"
              />
            </div>
          )}

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <ShieldCheck className="h-4 w-4 text-accent-teal" />
                Backup &amp; Recovery Policy
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm text-text-secondary">
              <div className="flex flex-wrap gap-2">
                <Badge tone="teal">Zero Secrets Exposed</Badge>
                <Badge tone="cyan">PostgreSQL-Ready Ubuntu Scripts</Badge>
              </div>
              <p>
                {health?.backup.recommended_schedule ??
                  "Run daily database backups and periodic restore verification drills."}
              </p>
              <p className="text-xs text-text-muted">
                {health?.backup.encryption_note ??
                  "Encrypt database dumps before syncing off-host."}
              </p>
              <div className="rounded-xl border border-border-subtle bg-bg-secondary p-3 text-xs font-mono text-text-primary">
                # Ubuntu production PostgreSQL backup command example (see docs/BACKUP_AND_RECOVERY.md)
                <br />
                pg_dump -Fc -U thomu_app thomu_life_os &gt; thomu_backup_$(date +%F).dump
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
