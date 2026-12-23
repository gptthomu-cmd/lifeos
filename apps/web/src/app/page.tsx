"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  CalendarDays,
  CheckCircle2,
  CheckSquare,
  Circle,
  FileText,
  Flame,
  FolderKanban,
  Lightbulb,
  Plus,
  RefreshCw,
  Server,
  Target,
} from "lucide-react";
import { dashboardApi, financeApi, tasksApi, type ApiFinanceSummary, type DashboardSummary } from "@/lib/api";
import {
  useAppState,
  type QuickCreateKind,
} from "@/components/providers/app-state-provider";
import { DashboardGreeting } from "@/components/dashboard/dashboard-greeting";
import { MobileCommandCenter } from "@/components/dashboard/mobile-command-center";
import { PublicLanding } from "@/components/marketing/public-landing";
import { StatCard } from "@/components/dashboard/stat-card";
import { MyDayPanel } from "@/components/dashboard/my-day-panel";
import { GoalsPanel } from "@/components/dashboard/goals-panel";
import { ProjectsPanel } from "@/components/dashboard/projects-panel";
import { CalendarPreview } from "@/components/dashboard/calendar-preview";
import { HabitsPanel } from "@/components/dashboard/habits-panel";
import { FinanceOverview } from "@/components/dashboard/finance-overview";
import { KnowledgePanel } from "@/components/dashboard/knowledge-panel";
import { AIChatPanel } from "@/components/dashboard/ai-chat-panel";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ProgressBar } from "@/components/ui/progress";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/empty-state";
import { cn, formatINR } from "@/lib/utils";

const QUICK_ACTION_BAR: {
  kind: QuickCreateKind;
  label: string;
  icon: typeof Plus;
}[] = [
  { kind: "task", label: "Add Task", icon: CheckSquare },
  { kind: "project", label: "Add Project", icon: FolderKanban },
  { kind: "goal", label: "Add Goal", icon: Target },
  { kind: "note", label: "Add Note", icon: FileText },
  { kind: "event", label: "Create Event", icon: CalendarDays },
  { kind: "idea", label: "Capture Idea", icon: Lightbulb },
];

export default function DashboardPage() {
  const {
    authLoading,
    authUser,
    activeWorkspaceId,
    activeWorkspace,
    dataVersion,
    notifyDataChanged,
    tasks,
    projects,
    goals,
    events,
    transactions,
    openQuickCreate,
    backend,
  } = useAppState();

  const [summary, setSummary] = React.useState<DashboardSummary | null>(null);
  const [financeSummary, setFinanceSummary] = React.useState<ApiFinanceSummary | null>(null);
  const [showMobileOrDesktopHint, setShowMobileOrDesktopHint] = React.useState(false);
  const [hiddenWidgets, setHiddenWidgets] = React.useState<Record<string, boolean>>({});
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    try {
      const saved = window.localStorage.getItem("thomu_desktop_hidden_widgets");
      if (saved) setHiddenWidgets(JSON.parse(saved) as Record<string, boolean>);
    } catch {
      // ignore
    }
  }, []);

  const toggleWidget = (key: string) => {
    setHiddenWidgets((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      try {
        window.localStorage.setItem("thomu_desktop_hidden_widgets", JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const loadSummary = React.useCallback(async () => {
    if (!authUser || !activeWorkspaceId) {
      setSummary(null);
      setFinanceSummary(null);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const [data, fin] = await Promise.all([
        dashboardApi.summary(activeWorkspaceId),
        financeApi.summary(activeWorkspaceId).catch(() => null),
      ]);
      setSummary(data);
      setFinanceSummary(fin);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load dashboard.");
    } finally {
      setLoading(false);
    }
  }, [authUser, activeWorkspaceId]);

  React.useEffect(() => {
    void loadSummary();
  }, [loadSummary, dataVersion]);

  const toggleDbTask = async (taskId: string, currentlyCompleted: boolean) => {
    if (!activeWorkspaceId) return;
    try {
      if (currentlyCompleted) {
        await tasksApi.reopen(activeWorkspaceId, taskId);
      } else {
        await tasksApi.complete(activeWorkspaceId, taskId);
      }
      notifyDataChanged();
    } catch {
      // handled on refresh
    }
  };

  // Guest fallback counts when not signed in
  const guestCompleted = tasks.filter((t) => t.completed).length;
  const guestGoalAvg =
    goals.length > 0
      ? Math.round(goals.reduce((s, g) => s + g.progress, 0) / goals.length)
      : 0;
  const guestIncome = transactions
    .filter((t) => t.type === "income")
    .reduce((s, t) => s + t.amountInr, 0);
  const guestExpense = transactions
    .filter((t) => t.type === "expense")
    .reduce((s, t) => s + t.amountInr, 0);

  if (!authLoading && !authUser) {
    return <PublicLanding />;
  }

  return (
    <div className="space-y-6">
      <DashboardGreeting />

      {/* Dedicated Mobile OS Interface (< 1024px) */}
      <MobileCommandCenter
        summary={summary}
        financeSummary={financeSummary}
        onToggleDbTask={toggleDbTask}
      />

      {/* Dedicated Desktop Command Center (>= 1024px) */}
      <div className="hidden space-y-6 lg:block">
      <section aria-label="Quick actions" className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-1 text-xs font-semibold uppercase tracking-wider text-text-muted">
            Quick Actions:
          </span>
          {QUICK_ACTION_BAR.map((action) => {
            const Icon = action.icon;
            return (
              <button
                key={action.kind}
                type="button"
                onClick={() => openQuickCreate(action.kind)}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-border-subtle bg-bg-card px-3 py-1.5 text-xs font-medium text-text-primary transition hover:border-accent-cyan/45 hover:text-accent-cyan"
              >
                <Icon className="h-3.5 w-3.5 text-accent-cyan" />
                {action.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowMobileOrDesktopHint((v) => !v)}
          >
            Customize Widgets
          </Button>
          {authUser ? (
            <Button
              variant="outline"
              size="sm"
              onClick={() => void loadSummary()}
              disabled={loading}
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
              Refresh DB
            </Button>
          ) : null}
        </div>
      </section>

      {showMobileOrDesktopHint ? (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border-subtle bg-bg-secondary px-4 py-2.5 text-xs">
          <span className="font-medium text-text-secondary">Desktop Widget Visibility:</span>
          {[
            { key: "kpis", label: "KPI Grid" },
            { key: "panels", label: "Main Modules" },
          ].map((w) => (
            <button
              key={w.key}
              type="button"
              onClick={() => toggleWidget(w.key)}
              className={cn(
                "rounded-md border px-2.5 py-1 text-xs font-medium",
                hiddenWidgets[w.key]
                  ? "border-border-subtle bg-bg-card text-text-muted"
                  : "border-accent-cyan/40 bg-accent-cyan/10 text-accent-cyan"
              )}
            >
              {hiddenWidgets[w.key] ? `Show ${w.label}` : `✓ ${w.label}`}
            </button>
          ))}
        </div>
      ) : null}

      {error ? (
        <ErrorState
          title="Could not load workspace dashboard"
          message={error}
          onRetry={() => void loadSummary()}
        />
      ) : null}

      {authUser ? (
        loading && !summary ? (
          <LoadingState message="Loading live workspace dashboard..." />
        ) : summary ? (
          <>
            {!hiddenWidgets.kpis ? (
              <section aria-label="Database overview metrics">
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard
                  title="Tasks Today"
                  value={String(summary.tasks_today_count)}
                  context={`${summary.weekly_completed_tasks} completed last 7d`}
                  icon={CheckSquare}
                  tone="cyan"
                />
                <StatCard
                  title="Completed Tasks"
                  value={String(summary.completed_tasks_count)}
                  context={`${summary.overdue_tasks_count} overdue`}
                  icon={CheckCircle2}
                  tone="teal"
                />
                <StatCard
                  title="Active Projects"
                  value={String(summary.active_projects_count)}
                  context="Database-backed projects"
                  icon={FolderKanban}
                  tone="cyan"
                />
                <StatCard
                  title="Goals Progress"
                  value={`${summary.avg_goal_progress}%`}
                  context={`${summary.active_goals_count} active goal(s)`}
                  icon={Target}
                  tone="gold"
                />
                <StatCard
                  title="Overdue Tasks"
                  value={String(summary.overdue_tasks_count)}
                  context={
                    summary.overdue_tasks_count > 0
                      ? "Needs attention"
                      : "All caught up"
                  }
                  icon={AlertTriangle}
                  tone={summary.overdue_tasks_count > 0 ? "gold" : "default"}
                />
                <StatCard
                  title="Upcoming Events"
                  value={String(summary.upcoming_events_count)}
                  context="Asia/Kolkata schedule"
                  icon={CalendarDays}
                  tone="cyan"
                />
                <StatCard
                  title="Habit Completion Today"
                  value={`${summary.habits_completed_today_count}/${summary.habits_total_count}`}
                  context="Honest daily check-ins"
                  icon={Flame}
                  tone="teal"
                />
                <StatCard
                  title="Notes Captured"
                  value={String(summary.recent_notes_count)}
                  context="Linked to goals & projects"
                  icon={FileText}
                  tone="default"
                />
              </div>
            </section>
            ) : null}

            {!hiddenWidgets.panels ? (
              <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
              <div className="space-y-6 xl:col-span-7">
                <Card>
                  <CardHeader>
                    <CardTitle>Recent Tasks &amp; Priorities</CardTitle>
                    <Link
                      href="/tasks"
                      className="text-xs font-medium text-accent-cyan hover:underline"
                    >
                      Open Tasks →
                    </Link>
                  </CardHeader>
                  <CardContent>
                    {summary.recent_tasks.length === 0 ? (
                      <EmptyState
                        icon={CheckSquare}
                        title="No tasks yet"
                        description="Create your first database-backed task for this workspace."
                        actionLabel="Add Task"
                        onAction={() => openQuickCreate("task")}
                      />
                    ) : (
                      <ul className="space-y-2">
                        {summary.recent_tasks.map((task) => {
                          const isDone = task.status === "completed";
                          return (
                            <li
                              key={task.id}
                              className="flex items-center justify-between gap-3 rounded-lg border border-border-subtle bg-bg-secondary px-3 py-2.5"
                            >
                              <button
                                type="button"
                                onClick={() => void toggleDbTask(task.id, isDone)}
                                className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                              >
                                {isDone ? (
                                  <CheckCircle2 className="h-4 w-4 shrink-0 text-accent-teal" />
                                ) : (
                                  <Circle className="h-4 w-4 shrink-0 text-text-muted" />
                                )}
                                <div className="min-w-0">
                                  <p
                                    className={cn(
                                      "truncate text-xs font-medium",
                                      isDone
                                        ? "text-text-muted line-through"
                                        : "text-text-primary"
                                    )}
                                  >
                                    {task.title}
                                  </p>
                                  <p className="text-[11px] text-text-muted">
                                    {task.due_date ? `Due ${task.due_date}` : "No due date"} •{" "}
                                    {task.status.replace("_", " ")}
                                  </p>
                                </div>
                              </button>
                              <Badge
                                tone={
                                  task.priority === "urgent" || task.priority === "high"
                                    ? "danger"
                                    : "default"
                                }
                              >
                                {task.priority}
                              </Badge>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Active Projects</CardTitle>
                    <Link
                      href="/projects"
                      className="text-xs font-medium text-accent-cyan hover:underline"
                    >
                      Open Projects →
                    </Link>
                  </CardHeader>
                  <CardContent>
                    {summary.recent_projects.length === 0 ? (
                      <EmptyState
                        icon={FolderKanban}
                        title="No active projects"
                        description="Create a project to link tasks, milestones, and notes."
                        actionLabel="Add Project"
                        onAction={() => openQuickCreate("project")}
                      />
                    ) : (
                      <div className="space-y-3">
                        {summary.recent_projects.map((p) => (
                          <div
                            key={p.id}
                            className="rounded-lg border border-border-subtle bg-bg-secondary p-3.5"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <p className="text-xs font-semibold text-text-primary">
                                {p.title}
                              </p>
                              <Badge tone="cyan">
                                {p.completed_tasks}/{p.total_tasks} tasks
                              </Badge>
                            </div>
                            <div className="mt-2.5 flex items-center gap-3">
                              <ProgressBar value={p.progress} tone="cyan" label={p.title} />
                              <span className="text-xs tabular-nums text-text-secondary">
                                {p.progress}%
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>

                <FinanceOverview />
              </div>

              <div className="space-y-6 xl:col-span-5">
                <Card>
                  <CardHeader>
                    <CardTitle>Upcoming Events</CardTitle>
                    <Link
                      href="/calendar"
                      className="text-xs font-medium text-accent-cyan hover:underline"
                    >
                      Open Calendar →
                    </Link>
                  </CardHeader>
                  <CardContent>
                    {summary.upcoming_events.length === 0 ? (
                      <EmptyState
                        icon={CalendarDays}
                        title="No upcoming events"
                        description="Schedule an event in Asia/Kolkata timezone."
                        actionLabel="Create Event"
                        onAction={() => openQuickCreate("event")}
                      />
                    ) : (
                      <ul className="space-y-2">
                        {summary.upcoming_events.map((ev) => (
                          <li
                            key={ev.id}
                            className="rounded-lg border border-border-subtle bg-bg-secondary p-3 text-xs"
                          >
                            <p className="font-semibold text-text-primary">{ev.title}</p>
                            <p className="mt-0.5 text-text-secondary">
                              {new Date(ev.start_at).toLocaleString("en-IN", {
                                timeZone: "Asia/Kolkata",
                                dateStyle: "medium",
                                timeStyle: "short",
                              })}{" "}
                              IST
                            </p>
                          </li>
                        ))}
                      </ul>
                    )}
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Active Goals</CardTitle>
                    <Link
                      href="/goals"
                      className="text-xs font-medium text-accent-cyan hover:underline"
                    >
                      Open Goals →
                    </Link>
                  </CardHeader>
                  <CardContent>
                    {summary.recent_goals.length === 0 ? (
                      <EmptyState
                        icon={Target}
                        title="No active goals"
                        description="Define a measurable goal and add milestones."
                        actionLabel="Add Goal"
                        onAction={() => openQuickCreate("goal")}
                      />
                    ) : (
                      <div className="space-y-2.5">
                        {summary.recent_goals.map((g) => (
                          <div
                            key={g.id}
                            className="rounded-lg border border-border-subtle bg-bg-secondary p-3"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <p className="text-xs font-semibold text-text-primary">
                                {g.title}
                              </p>
                              <Badge tone="gold">{g.category}</Badge>
                            </div>
                            <div className="mt-2 flex items-center gap-3">
                              <ProgressBar value={g.progress} tone="gold" label={g.title} />
                              <span className="text-xs tabular-nums text-accent-gold">
                                {g.progress}%
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Recent Notes</CardTitle>
                    <Link
                      href="/notes"
                      className="text-xs font-medium text-accent-cyan hover:underline"
                    >
                      Open Notes →
                    </Link>
                  </CardHeader>
                  <CardContent>
                    {summary.recent_notes.length === 0 ? (
                      <EmptyState
                        icon={FileText}
                        title="No notes saved yet"
                        description="Capture Markdown notes and link them to goals or projects."
                        actionLabel="Add Note"
                        onAction={() => openQuickCreate("note")}
                      />
                    ) : (
                      <ul className="space-y-2">
                        {summary.recent_notes.map((n) => (
                          <li
                            key={n.id}
                            className="rounded-lg border border-border-subtle bg-bg-secondary p-3 text-xs"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <p className="truncate font-semibold text-text-primary">
                                {n.title}
                              </p>
                              <Badge tone="cyan">{n.note_type}</Badge>
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </CardContent>
                </Card>

                <AIChatPanel />
              </div>
            </div>
            ) : null}
          </>
        ) : null
      ) : (
        <>
          <section aria-label="Executive overview">
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
              <StatCard
                title="Tasks Today"
                value={String(tasks.length)}
                context="Session preview • Sign in to persist"
                icon={CheckSquare}
                tone="cyan"
              />
              <StatCard
                title="Completed Tasks"
                value={String(guestCompleted)}
                context="Session preview"
                icon={CheckCircle2}
                tone="teal"
              />
              <StatCard
                title="Active Projects"
                value={String(projects.length)}
                context={`${activeWorkspace} preview`}
                icon={FolderKanban}
                tone="cyan"
              />
              <StatCard
                title="Goals Progress"
                value={`${guestGoalAvg}%`}
                context={`${goals.length} goal(s)`}
                icon={Target}
                tone="gold"
              />
              <StatCard
                title="Monthly Income"
                value={formatINR(guestIncome)}
                context="Prototype INR ledger"
                icon={CheckCircle2}
                tone="teal"
              />
              <StatCard
                title="Monthly Expenses"
                value={formatINR(guestExpense)}
                context="Prototype INR ledger"
                icon={AlertTriangle}
                tone="default"
              />
              <StatCard
                title="Savings"
                value={formatINR(guestIncome - guestExpense)}
                context="Session preview"
                icon={Target}
                tone="gold"
              />
              <StatCard
                title="Upcoming Events"
                value={String(events.length)}
                context="Session preview"
                icon={CalendarDays}
                tone="cyan"
              />
            </div>
          </section>

          <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
            <div className="space-y-6 xl:col-span-7">
              <MyDayPanel />
              <ProjectsPanel />
              <FinanceOverview />
            </div>
            <div className="space-y-6 xl:col-span-5">
              <AIChatPanel />
              <CalendarPreview />
              <GoalsPanel />
              <HabitsPanel />
              <KnowledgePanel />
            </div>
          </div>
        </>
      )}

      <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border-subtle bg-bg-secondary px-4 py-3 text-xs">
        <div className="flex items-center gap-2.5 text-text-secondary">
          <Server className="h-4 w-4 text-accent-cyan" />
          <span>
            Backend API:{" "}
            <strong className="text-text-primary">
              {backend.status === "connected"
                ? `${backend.payload?.service ?? "Connected"} • ${backend.payload?.database ?? ""}`
                : backend.status === "checking"
                ? "Checking..."
                : "Offline"}
            </strong>
          </span>
        </div>
        <div className="flex items-center gap-2.5">
          <Badge tone={backend.status === "connected" ? "teal" : "warning"}>
            {backend.status === "connected" ? "API Healthy" : "Check Backend"}
          </Badge>
          <Link href="/integrations" className="font-medium text-accent-cyan hover:underline">
            Inspect API Health →
          </Link>
        </div>
      </section>
      </div>
    </div>
  );
}
