"use client";

import * as React from "react";
import { Pause, Play, Plus, Workflow } from "lucide-react";
import {
  automationsApi,
  type ApiAutomationSummary,
  type ApiAutomationTemplate,
  type ApiAutomationWorkflow,
} from "@/lib/api";
import { useAppState } from "@/components/providers/app-state-provider";
import { PageHeader } from "@/components/layout/page-header";
import { StatCard } from "@/components/dashboard/stat-card";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/empty-state";

export default function AutomationsPage() {
  const { authUser, activeWorkspaceId } = useAppState();
  const [summary, setSummary] = React.useState<ApiAutomationSummary | null>(null);
  const [workflows, setWorkflows] = React.useState<ApiAutomationWorkflow[]>([]);
  const [templates, setTemplates] = React.useState<ApiAutomationTemplate[]>([]);
  const [name, setName] = React.useState("");
  const [category, setCategory] = React.useState("personal");
  const [triggerType, setTriggerType] = React.useState("manual");
  const [newSecret, setNewSecret] = React.useState<string | null>(null);

  const load = React.useCallback(async () => {
    setTemplates(await automationsApi.templates().catch(() => []));
    if (!authUser || !activeWorkspaceId) return;
    const [sum, wfs] = await Promise.all([
      automationsApi.summary(activeWorkspaceId),
      automationsApi.listWorkflows(activeWorkspaceId),
    ]);
    setSummary(sum);
    setWorkflows(wfs);
  }, [authUser, activeWorkspaceId]);

  React.useEffect(() => {
    void load();
  }, [load]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeWorkspaceId || !name.trim()) return;
    const created = await automationsApi.createWorkflow(activeWorkspaceId, {
      name: name.trim(),
      category,
      trigger_type: triggerType,
    });
    setNewSecret(created.generated_webhook_secret ?? null);
    setName("");
    await load();
  };

  const handleFromTemplate = async (tpl: ApiAutomationTemplate) => {
    if (!activeWorkspaceId) return;
    const created = await automationsApi.createWorkflow(activeWorkspaceId, {
      name: tpl.name,
      description: tpl.description,
      category: tpl.category,
      trigger_type: tpl.trigger_type,
      schedule_cron: tpl.schedule_cron,
    });
    setNewSecret(created.generated_webhook_secret ?? null);
    await load();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Automations & n8n Engine"
        description="Workflow management, execution logs, secured webhooks, and initial Personal/Business/AI templates."
        maturity={authUser ? "active" : "prototype"}
        targetStage="Stage 7"
      />

      {!authUser ? (
        <EmptyState
          icon={Workflow}
          title="Sign in to manage automation workflows"
          description="Workflows, webhook secrets, and execution logs are isolated per workspace."
        />
      ) : (
        <div className="space-y-6">
          {summary ? (
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
              <StatCard
                title="Active Workflows"
                value={String(summary.active_workflows)}
                context={summary.n8n_status}
                icon={Play}
                tone="teal"
              />
              <StatCard
                title="Paused Workflows"
                value={String(summary.paused_workflows)}
                context="Disabled triggers"
                icon={Pause}
                tone="default"
              />
              <StatCard
                title="Failed Executions"
                value={String(summary.failed_executions)}
                context="Recent workspace runs"
                icon={Workflow}
                tone="gold"
              />
            </div>
          ) : null}

          {newSecret ? (
            <div className="rounded-xl border border-accent-gold/40 bg-accent-gold/10 p-4 text-xs">
              <p className="font-semibold text-accent-gold">
                One-time Webhook Secret (copy now; stored hashed in DB):
              </p>
              <code className="mt-1 block font-mono text-text-primary">{newSecret}</code>
            </div>
          ) : null}

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <Card className="lg:col-span-5">
              <CardHeader>
                <CardTitle>Create Workflow</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <form onSubmit={handleCreate} className="space-y-2.5">
                  <Input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Workflow name..."
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <Select value={category} onChange={(e) => setCategory(e.target.value)}>
                      <option value="personal">Personal</option>
                      <option value="business">Business</option>
                      <option value="knowledge">Knowledge</option>
                      <option value="ai">AI</option>
                    </Select>
                    <Select value={triggerType} onChange={(e) => setTriggerType(e.target.value)}>
                      <option value="manual">Manual</option>
                      <option value="schedule">Schedule</option>
                      <option value="webhook">Webhook</option>
                    </Select>
                  </div>
                  <Button type="submit" variant="primary" size="sm" className="w-full">
                    <Plus className="h-3.5 w-3.5" />
                    Create Workflow
                  </Button>
                </form>

                <div className="border-t border-border-subtle pt-3">
                  <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-text-muted">
                    Template Library
                  </p>
                  <div className="space-y-2">
                    {templates.map((tpl) => (
                      <div
                        key={tpl.key}
                        className="flex items-center justify-between gap-2 rounded-lg border border-border-subtle bg-bg-secondary p-2.5 text-xs"
                      >
                        <div>
                          <p className="font-medium text-text-primary">{tpl.name}</p>
                          <p className="text-[11px] text-text-secondary">
                            {tpl.category} • {tpl.trigger_type}
                          </p>
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => void handleFromTemplate(tpl)}
                        >
                          Use
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>

            <div className="space-y-6 lg:col-span-7">
              <Card>
                <CardHeader>
                  <CardTitle>Workspace Workflows ({workflows.length})</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {workflows.length === 0 ? (
                    <p className="text-xs text-text-secondary">
                      No workflows yet. Create one or instantiate a template.
                    </p>
                  ) : (
                    workflows.map((wf) => (
                      <div
                        key={wf.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border-subtle bg-bg-secondary p-3 text-xs"
                      >
                        <div>
                          <p className="font-semibold text-text-primary">{wf.name}</p>
                          <p className="text-[11px] text-text-secondary">
                            {wf.category} • {wf.trigger_type}
                            {wf.schedule_cron ? ` (${wf.schedule_cron})` : ""}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge tone={wf.is_enabled ? "teal" : "default"}>
                            {wf.is_enabled ? "Active" : "Paused"}
                          </Badge>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={async () => {
                              if (!activeWorkspaceId) return;
                              await automationsApi.toggleWorkflow(
                                activeWorkspaceId,
                                wf.id,
                                !wf.is_enabled
                              );
                              await load();
                            }}
                          >
                            {wf.is_enabled ? "Pause" : "Enable"}
                          </Button>
                          {wf.is_enabled ? (
                            <Button
                              variant="primary"
                              size="sm"
                              onClick={async () => {
                                if (!activeWorkspaceId) return;
                                await automationsApi.runWorkflow(activeWorkspaceId, wf.id);
                                await load();
                              }}
                            >
                              Run
                            </Button>
                          ) : null}
                        </div>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Recent Executions</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {!summary || summary.recent_executions.length === 0 ? (
                    <p className="text-xs text-text-secondary">No executions yet.</p>
                  ) : (
                    summary.recent_executions.map((ex) => (
                      <div
                        key={ex.id}
                        className="flex items-center justify-between rounded-lg border border-border-subtle bg-bg-secondary px-3 py-2 text-xs"
                      >
                        <span>{ex.output_summary || ex.trigger_source}</span>
                        <Badge tone={ex.status === "succeeded" ? "teal" : "danger"}>
                          {ex.status}
                        </Badge>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
