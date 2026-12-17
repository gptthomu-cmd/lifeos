"use client";

import Link from "next/link";
import {
  CalendarDays,
  CheckCircle2,
  CheckSquare,
  FileText,
  FolderKanban,
  Lightbulb,
  PiggyBank,
  Plus,
  ReceiptIndianRupee,
  Server,
  Target,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import {
  useAppState,
  type QuickCreateKind,
} from "@/components/providers/app-state-provider";
import { DashboardGreeting } from "@/components/dashboard/dashboard-greeting";
import { StatCard } from "@/components/dashboard/stat-card";
import { MyDayPanel } from "@/components/dashboard/my-day-panel";
import { GoalsPanel } from "@/components/dashboard/goals-panel";
import { ProjectsPanel } from "@/components/dashboard/projects-panel";
import { CalendarPreview } from "@/components/dashboard/calendar-preview";
import { HabitsPanel } from "@/components/dashboard/habits-panel";
import { FinanceOverview } from "@/components/dashboard/finance-overview";
import { KnowledgePanel } from "@/components/dashboard/knowledge-panel";
import { AIChatPanel } from "@/components/dashboard/ai-chat-panel";
import { Badge } from "@/components/ui/badge";
import { formatINR } from "@/lib/utils";

const QUICK_ACTION_BAR: {
  kind: QuickCreateKind;
  label: string;
  icon: typeof Plus;
}[] = [
  { kind: "task", label: "Add Task", icon: CheckSquare },
  { kind: "project", label: "Add Project", icon: FolderKanban },
  { kind: "goal", label: "Add Goal", icon: Target },
  { kind: "note", label: "Add Note", icon: FileText },
  { kind: "transaction", label: "Add Transaction", icon: ReceiptIndianRupee },
  { kind: "event", label: "Create Event", icon: CalendarDays },
  { kind: "idea", label: "Capture Idea", icon: Lightbulb },
];

export default function DashboardPage() {
  const {
    tasks,
    projects,
    goals,
    events,
    transactions,
    openQuickCreate,
    backend,
    activeWorkspace,
  } = useAppState();

  const completedTasks = tasks.filter((t) => t.completed).length;
  const pendingTasks = tasks.filter((t) => !t.completed).length;
  const avgGoalProgress =
    goals.length > 0
      ? Math.round(goals.reduce((sum, g) => sum + g.progress, 0) / goals.length)
      : 0;

  const monthlyIncome = transactions
    .filter((t) => t.type === "income")
    .reduce((sum, t) => sum + t.amountInr, 0);
  const monthlyExpenses = transactions
    .filter((t) => t.type === "expense")
    .reduce((sum, t) => sum + t.amountInr, 0);
  const savings = monthlyIncome - monthlyExpenses;

  return (
    <div className="space-y-6">
      <DashboardGreeting />

      {/* Quick Actions Strip */}
      <section aria-label="Quick actions" className="flex flex-wrap items-center gap-2">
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
      </section>

      {/* Executive Overview Cards (8 metrics derived strictly from active session) */}
      <section aria-label="Executive overview">
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            title="Tasks Today"
            value={String(tasks.length)}
            context={`${pendingTasks} pending • Stage 2 session`}
            icon={CheckSquare}
            tone="cyan"
          />
          <StatCard
            title="Completed Tasks"
            value={String(completedTasks)}
            context={
              tasks.length > 0
                ? `${Math.round((completedTasks / tasks.length) * 100)}% completion`
                : "No tasks recorded yet"
            }
            icon={CheckCircle2}
            tone="teal"
          />
          <StatCard
            title="Active Projects"
            value={String(projects.length)}
            context={`${activeWorkspace} workspace • DB in Stage 4`}
            icon={FolderKanban}
            tone="cyan"
          />
          <StatCard
            title="Goals Progress"
            value={`${avgGoalProgress}%`}
            context={`${goals.length} active goal${goals.length === 1 ? "" : "s"}`}
            icon={Target}
            tone="gold"
          />
          <StatCard
            title="Monthly Income"
            value={formatINR(monthlyIncome)}
            context="Prototype INR ledger • DB in Stage 5"
            icon={TrendingUp}
            tone="teal"
          />
          <StatCard
            title="Monthly Expenses"
            value={formatINR(monthlyExpenses)}
            context="Prototype INR ledger • DB in Stage 5"
            icon={TrendingDown}
            tone="default"
          />
          <StatCard
            title="Savings"
            value={formatINR(savings)}
            context="Income minus expenses (session)"
            icon={PiggyBank}
            tone="gold"
          />
          <StatCard
            title="Upcoming Events"
            value={String(events.length)}
            context="Calendar preview • DB in Stage 4"
            icon={CalendarDays}
            tone="cyan"
          />
        </div>
      </section>

      {/* Main Command Centre Grid */}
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

      {/* Live Stage 1 Backend Strip */}
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border-subtle bg-bg-secondary px-4 py-3 text-xs">
        <div className="flex items-center gap-2.5 text-text-secondary">
          <Server className="h-4 w-4 text-accent-cyan" />
          <span>
            Stage 1 FastAPI Backend:{" "}
            <strong className="text-text-primary">
              {backend.status === "connected"
                ? `${backend.payload?.service ?? "Connected"}`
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
          <Link
            href="/integrations"
            className="font-medium text-accent-cyan hover:underline"
          >
            Inspect API Health →
          </Link>
        </div>
      </section>
    </div>
  );
}
