"use client";

import * as React from "react";
import {
  Bot,
  CheckCircle2,
  Cpu,
  FileCheck2,
  LineChart,
  Sparkles,
  UserCheck,
  AlertTriangle,
} from "lucide-react";
import {
  intelligenceApi,
  type ApiAnalyticsSummary,
  type ApiCommandResponse,
  type ApiLifeTwin,
  type ApiReviewReport,
} from "@/lib/api";
import { formatINR } from "@/lib/utils";
import { useAppState } from "@/components/providers/app-state-provider";
import { PageHeader } from "@/components/layout/page-header";
import { StatCard } from "@/components/dashboard/stat-card";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/empty-state";

const COMMAND_PROMPTS = [
  "What should I focus on today?",
  "How is my spending and cashflow?",
  "What documents or notes relate to my setup?",
  "Create task to verify weekly server backup",
];

export default function AnalyticsPage() {
  const { authUser, activeWorkspaceId } = useAppState();
  const [analytics, setAnalytics] = React.useState<ApiAnalyticsSummary | null>(null);
  const [reviews, setReviews] = React.useState<ApiReviewReport[]>([]);
  const [editingReviewId, setEditingReviewId] = React.useState<string | null>(null);
  const [reviewDraftText, setReviewDraftText] = React.useState("");

  const [twin, setTwin] = React.useState<ApiLifeTwin | null>(null);
  const [twinHours, setTwinHours] = React.useState("35.00");
  const [twinIncome, setTwinIncome] = React.useState("0.00");
  const [twinSavings, setTwinSavings] = React.useState("0.00");
  const [twinPriorities, setTwinPriorities] = React.useState("");
  const [twinSavedMsg, setTwinSavedMsg] = React.useState<string | null>(null);

  const [cmdPrompt, setCmdPrompt] = React.useState("");
  const [cmdResult, setCmdResult] = React.useState<ApiCommandResponse | null>(null);
  const [busy, setBusy] = React.useState(false);

  const loadAll = React.useCallback(async () => {
    if (!activeWorkspaceId || !authUser) return;
    const [a, revs, lt] = await Promise.all([
      intelligenceApi.analytics(activeWorkspaceId),
      intelligenceApi.listReviews(activeWorkspaceId),
      intelligenceApi.getLifeTwin(activeWorkspaceId),
    ]);
    setAnalytics(a);
    setReviews(revs);
    setTwin(lt);
    setTwinHours(lt.weekly_focus_hours);
    setTwinIncome(lt.monthly_income_target);
    setTwinSavings(lt.monthly_savings_target);
    setTwinPriorities(lt.active_priorities_note ?? "");
  }, [activeWorkspaceId, authUser]);

  React.useEffect(() => {
    loadAll().catch(() => {});
  }, [loadAll]);

  const handleGenerateReview = async (periodType: "weekly" | "monthly") => {
    if (!activeWorkspaceId) return;
    setBusy(true);
    try {
      const created = await intelligenceApi.generateReview(activeWorkspaceId, periodType);
      setEditingReviewId(created.id);
      setReviewDraftText(created.summary_markdown);
      await loadAll();
    } finally {
      setBusy(false);
    }
  };

  const handleSaveReview = async (id: string) => {
    if (!activeWorkspaceId) return;
    await intelligenceApi.updateReview(activeWorkspaceId, id, {
      summary_markdown: reviewDraftText,
      status: "saved",
    });
    setEditingReviewId(null);
    await loadAll();
  };

  const handleSaveTwin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeWorkspaceId) return;
    setTwinSavedMsg(null);
    await intelligenceApi.updateLifeTwin(activeWorkspaceId, {
      weekly_focus_hours: twinHours,
      monthly_income_target: twinIncome,
      monthly_savings_target: twinSavings,
      active_priorities_note: twinPriorities,
    });
    setTwinSavedMsg("Digital Life Twin assumptions updated.");
    await loadAll();
  };

  const handleRunCommand = async (promptToSend?: string) => {
    const q = (promptToSend ?? cmdPrompt).trim();
    if (!activeWorkspaceId || !q) return;
    setBusy(true);
    try {
      const res = await intelligenceApi.command(activeWorkspaceId, q);
      setCmdResult(res);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Central Intelligence & Life Analytics"
        description="Unified DB-backed analytics, AI Command Centre orchestration, editable weekly/monthly reviews, and your transparent Digital Life Twin."
        maturity={authUser ? "active" : "prototype"}
        targetStage="Stage 10"
      />

      {!authUser ? (
        <EmptyState
          icon={LineChart}
          title="Sign in to view workspace intelligence"
          description="All analytics, reviews, Digital Life Twin settings, and AI commands are strictly scoped to your authenticated workspace."
        />
      ) : (
        <>
          {analytics && !analytics.data_coverage.has_sufficient_data && (
            <div className="rounded-xl border border-status-warning/35 bg-status-warning/10 p-3 text-xs text-text-secondary">
              <div className="flex items-center gap-2 font-medium text-status-warning">
                <AlertTriangle className="h-4 w-4" />
                Honest Data Coverage Notice
              </div>
              <ul className="mt-1 list-disc space-y-0.5 pl-5">
                {analytics.data_coverage.warnings.map((w) => (
                  <li key={w}>{w}</li>
                ))}
              </ul>
            </div>
          )}

          {analytics && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <StatCard
                title="Task Completion"
                value={`${analytics.productivity.completion_rate_pct}%`}
                context={`${analytics.productivity.completed_tasks}/${analytics.productivity.total_tasks} completed · ${analytics.productivity.overdue_tasks} overdue`}
                icon={CheckCircle2}
                tone="cyan"
              />
              <StatCard
                title="Monthly Net Cashflow"
                value={formatINR(Number(analytics.finance.monthly_cashflow_inr))}
                context={`Savings rate ${analytics.finance.savings_rate_pct}% · Bal ${formatINR(Number(analytics.finance.total_balance_inr))}`}
                icon={LineChart}
                tone="gold"
              />
              <StatCard
                title="Second Brain & Learning"
                value={`${analytics.knowledge.documents_count + analytics.knowledge.notes_count} items`}
                context={`${analytics.knowledge.courses_count} courses (${analytics.knowledge.avg_learning_progress_pct}% avg)`}
                icon={FileCheck2}
                tone="teal"
              />
              <StatCard
                title="Automation & AI Runs"
                value={`${analytics.operations_and_ai.ai_tool_runs} AI / ${analytics.operations_and_ai.automation_executions} Auto`}
                context={`${analytics.operations_and_ai.active_workflows} active workflows · ${analytics.operations_and_ai.open_work_orders} open work orders`}
                icon={Cpu}
              />
            </div>
          )}

          {/* AI Command Centre */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Bot className="h-4 w-4 text-accent-cyan" />
                AI Command Centre (Orchestrated &amp; Cited)
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex flex-wrap gap-2">
                {COMMAND_PROMPTS.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => {
                      setCmdPrompt(p);
                      handleRunCommand(p);
                    }}
                    className="rounded-lg border border-border-subtle bg-bg-secondary px-2.5 py-1 text-xs text-text-secondary hover:border-accent-cyan/50 hover:text-text-primary"
                  >
                    {p}
                  </button>
                ))}
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleRunCommand();
                }}
                className="flex flex-col gap-2 sm:flex-row"
              >
                <Input
                  value={cmdPrompt}
                  onChange={(e) => setCmdPrompt(e.target.value)}
                  placeholder="Ask across tasks, goals, spending, projects, or Second Brain..."
                />
                <Button type="submit" disabled={busy || !cmdPrompt.trim()}>
                  <Sparkles className="mr-1.5 h-3.5 w-3.5" />
                  Orchestrate
                </Button>
              </form>

              {cmdResult && (
                <div className="space-y-2 rounded-xl border border-border-subtle bg-bg-secondary p-4 text-sm">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone="cyan">Agent: {cmdResult.selected_agent}</Badge>
                    <Badge tone={cmdResult.approval_required ? "gold" : "teal"}>
                      Tier: {cmdResult.permission_tier}
                    </Badge>
                    {cmdResult.approval_required && (
                      <Badge tone="warning">Explicit Approval Required Before Write</Badge>
                    )}
                  </div>
                  <pre className="whitespace-pre-wrap font-sans text-sm text-text-primary">
                    {cmdResult.answer_markdown}
                  </pre>
                  {cmdResult.citations.length > 0 && (
                    <div className="border-t border-border-subtle pt-2 text-xs text-text-secondary">
                      <span className="font-semibold text-text-primary">Verified Citations:</span>
                      <ul className="mt-1 space-y-1">
                        {cmdResult.citations.map((c, idx) => (
                          <li key={`${c.source_type}-${idx}`}>
                            [{c.source_type}] <span className="text-accent-cyan">{c.label}</span>{" "}
                            {c.detail ?? c.excerpt ?? ""}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Digital Life Twin */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <UserCheck className="h-4 w-4 text-accent-teal" />
                  Digital Life Twin (Transparent Model)
                </CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSaveTwin} className="space-y-3">
                  {twin && (
                    <div className="grid grid-cols-2 gap-2 rounded-lg border border-border-subtle bg-bg-secondary p-3 text-xs text-text-secondary">
                      <div>Observed Open Tasks: {twin.observed_context.open_tasks}</div>
                      <div>Active Goals: {twin.observed_context.active_goals}</div>
                      <div>Active Projects: {twin.observed_context.active_projects}</div>
                      <div>Month Cashflow: {formatINR(Number(twin.observed_context.monthly_cashflow_inr))}</div>
                    </div>
                  )}
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div>
                      <label className="text-xs text-text-secondary">Weekly Focus Hrs</label>
                      <Input value={twinHours} onChange={(e) => setTwinHours(e.target.value)} />
                    </div>
                    <div>
                      <label className="text-xs text-text-secondary">Income Target (₹)</label>
                      <Input value={twinIncome} onChange={(e) => setTwinIncome(e.target.value)} />
                    </div>
                    <div>
                      <label className="text-xs text-text-secondary">Savings Target (₹)</label>
                      <Input value={twinSavings} onChange={(e) => setTwinSavings(e.target.value)} />
                    </div>
                  </div>
                  <div>
                    <label className="text-xs text-text-secondary">Active Priorities &amp; Commitments</label>
                    <Textarea
                      rows={3}
                      value={twinPriorities}
                      onChange={(e) => setTwinPriorities(e.target.value)}
                      placeholder="Explicit user-controlled priorities..."
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-text-muted">
                      Editable model only — assumptions never override real DB facts.
                    </span>
                    <Button type="submit" size="sm">
                      Save Twin
                    </Button>
                  </div>
                  {twinSavedMsg && <p className="text-xs text-status-success">{twinSavedMsg}</p>}
                </form>
              </CardContent>
            </Card>

            {/* Weekly & Monthly Reviews */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="text-base">Weekly &amp; Monthly Reviews</CardTitle>
                <div className="flex gap-2">
                  <Button size="sm" variant="outline" onClick={() => handleGenerateReview("weekly")} disabled={busy}>
                    + Weekly Draft
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => handleGenerateReview("monthly")} disabled={busy}>
                    + Monthly Draft
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                {reviews.length === 0 ? (
                  <p className="text-sm text-text-muted">
                    No review drafts yet. Click &quot;+ Weekly Draft&quot; to synthesize one from your workspace records.
                  </p>
                ) : (
                  reviews.slice(0, 4).map((rev) => (
                    <div key={rev.id} className="rounded-xl border border-border-subtle bg-bg-secondary p-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-medium text-text-primary">{rev.title}</span>
                        <div className="flex items-center gap-2">
                          <Badge tone={rev.status === "saved" ? "teal" : "gold"}>{rev.status}</Badge>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => {
                              setEditingReviewId(rev.id);
                              setReviewDraftText(rev.summary_markdown);
                            }}
                          >
                            Edit
                          </Button>
                        </div>
                      </div>
                      {editingReviewId === rev.id ? (
                        <div className="mt-2 space-y-2">
                          <Textarea
                            rows={6}
                            value={reviewDraftText}
                            onChange={(e) => setReviewDraftText(e.target.value)}
                          />
                          <div className="flex justify-end gap-2">
                            <Button size="sm" variant="ghost" onClick={() => setEditingReviewId(null)}>
                              Cancel
                            </Button>
                            <Button size="sm" onClick={() => handleSaveReview(rev.id)}>
                              Save Review
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <pre className="mt-2 max-h-40 overflow-auto whitespace-pre-wrap font-sans text-xs text-text-secondary">
                          {rev.summary_markdown}
                        </pre>
                      )}
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
