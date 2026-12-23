"use client";

import * as React from "react";
import Link from "next/link";
import {
  Bot,
  CalendarDays,
  CheckCircle2,
  CheckSquare,
  Circle,
  FolderKanban,
  Mic,
  Plus,
  Sparkles,
  Target,
  Wallet,
  Wifi,
  WifiOff,
} from "lucide-react";
import { type ApiFinanceSummary, type DashboardSummary } from "@/lib/api";
import {
  useAppState,
  type QuickCreateKind,
} from "@/components/providers/app-state-provider";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { ProgressBar } from "@/components/ui/progress";
import { cn, formatINR } from "@/lib/utils";

type MobileTab = "focus" | "money" | "projects" | "ai";

interface MobileCommandCenterProps {
  summary: DashboardSummary | null;
  financeSummary?: ApiFinanceSummary | null;
  onToggleDbTask: (taskId: string, currentlyCompleted: boolean) => Promise<void>;
}

const OFFLINE_CACHE_KEY = "thomu_mobile_snapshot_v1";

export function MobileCommandCenter({
  summary,
  financeSummary,
  onToggleDbTask,
}: MobileCommandCenterProps) {
  const {
    authUser,
    activeWorkspace,
    tasks,
    goals,
    projects,
    transactions,
    openQuickCreate,
    toggleTask,
  } = useAppState();

  const [tab, setTab] = React.useState<MobileTab>("focus");
  const [isOnline, setIsOnline] = React.useState(true);
  const [cachedSummary, setCachedSummary] = React.useState<DashboardSummary | null>(null);
  const [voiceNote, setVoiceNote] = React.useState<string | null>(null);
  const [listening, setListening] = React.useState(false);

  React.useEffect(() => {
    setIsOnline(typeof navigator !== "undefined" ? navigator.onLine : true);
    const goOnline = () => setIsOnline(true);
    const goOffline = () => setIsOnline(false);
    window.addEventListener("online", goOnline);
    window.addEventListener("offline", goOffline);
    try {
      const raw = window.localStorage.getItem(OFFLINE_CACHE_KEY);
      if (raw) {
        setCachedSummary(JSON.parse(raw) as DashboardSummary);
      }
    } catch {
      // ignore storage issues
    }
    return () => {
      window.removeEventListener("online", goOnline);
      window.removeEventListener("offline", goOffline);
    };
  }, []);

  React.useEffect(() => {
    if (summary) {
      setCachedSummary(summary);
      try {
        window.localStorage.setItem(OFFLINE_CACHE_KEY, JSON.stringify(summary));
      } catch {
        // ignore quota issues
      }
    }
  }, [summary]);

  const activeData = summary ?? (!isOnline ? cachedSummary : null);

  const handleVoiceCapture = () => {
    const win = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
      };
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) {
      setVoiceNote("Voice dictation is not supported in this browser — opening Quick Capture.");
      openQuickCreate("task");
      return;
    }
    const rec = new SpeechRec();
    rec.lang = "en-IN";
    setListening(true);
    setVoiceNote("Listening...");
    rec.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript;
      if (transcript) {
        setVoiceNote(`Captured: "${transcript}"`);
        openQuickCreate("task");
      }
    };
    rec.onerror = () => {
      setListening(false);
      setVoiceNote("Could not hear microphone input.");
    };
    rec.onend = () => setListening(false);
    rec.start();
  };

  const guestCompleted = tasks.filter((t) => t.completed).length;
  const guestBalance =
    transactions.filter((t) => t.type === "income").reduce((s, t) => s + t.amountInr, 0) -
    transactions.filter((t) => t.type === "expense").reduce((s, t) => s + t.amountInr, 0);

  const cards = [
    {
      label: "Open Tasks",
      value: activeData ? String(activeData.tasks_today_count) : String(tasks.length),
      sub: activeData
        ? `${activeData.completed_tasks_count} completed`
        : `${guestCompleted} completed`,
      tone: "text-accent-cyan border-accent-cyan/30",
    },
    {
      label: "Overdue",
      value: activeData ? String(activeData.overdue_tasks_count) : "0",
      sub: "Needs attention",
      tone: "text-accent-gold border-accent-gold/30",
    },
    {
      label: "Goals",
      value: activeData ? `${activeData.avg_goal_progress}%` : `${goals.length}`,
      sub: activeData
        ? `${activeData.active_goals_count} active`
        : "Preview goals",
      tone: "text-accent-teal border-accent-teal/30",
    },
    {
      label: "Balance",
      value: financeSummary
        ? formatINR(Number(financeSummary.total_balance))
        : formatINR(guestBalance),
      sub: `${activeWorkspace} ledger`,
      tone: "text-accent-gold border-accent-gold/30",
    },
  ];

  const quickActions: { kind: QuickCreateKind; label: string }[] = [
    { kind: "task", label: "+ Task" },
    { kind: "transaction", label: "+ ₹ Entry" },
    { kind: "note", label: "+ Note" },
    { kind: "goal", label: "+ Goal" },
  ];

  return (
    <div className="space-y-4 lg:hidden">
      {/* Offline / Voice Header Pill */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border-subtle bg-bg-card px-3.5 py-2.5">
        <div className="flex items-center gap-2 text-xs">
          {isOnline ? (
            <Wifi className="h-3.5 w-3.5 text-accent-teal" />
          ) : (
            <WifiOff className="h-3.5 w-3.5 text-status-warning" />
          )}
          <span className="font-medium text-text-primary">
            {isOnline
              ? "Live Sync Active"
              : "Offline Mode — Cached Read View"}
          </span>
        </div>
        <button
          type="button"
          onClick={handleVoiceCapture}
          className={cn(
            "inline-flex min-h-[34px] items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition active:scale-95",
            listening
              ? "border-accent-cyan bg-accent-cyan/20 text-accent-cyan"
              : "border-border-subtle bg-bg-secondary text-text-secondary"
          )}
        >
          <Mic className="h-3.5 w-3.5" />
          {listening ? "Listening..." : "Voice Add"}
        </button>
      </div>

      {voiceNote && (
        <p className="rounded-xl border border-accent-cyan/30 bg-accent-cyan/10 px-3 py-2 text-xs text-accent-cyan">
          {voiceNote}
        </p>
      )}

      {/* Horizontal Swipe KPI Rail */}
      <div
        aria-label="Mobile executive swipe metrics"
        className="-mx-1 flex snap-x snap-mandatory gap-3 overflow-x-auto px-1 pb-1"
      >
        {cards.map((c) => (
          <div
            key={c.label}
            className={cn(
              "min-w-[148px] shrink-0 snap-start rounded-2xl border bg-bg-card p-3.5",
              c.tone
            )}
          >
            <p className="text-[11px] font-medium uppercase tracking-wider text-text-secondary">
              {c.label}
            </p>
            <p className="mt-1 text-xl font-bold tabular-nums text-text-primary">
              {c.value}
            </p>
            <p className="mt-0.5 text-[11px] text-text-muted">{c.sub}</p>
          </div>
        ))}
      </div>

      {/* Quick Pill Row */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {quickActions.map((qa) => (
          <button
            key={qa.kind}
            type="button"
            onClick={() => openQuickCreate(qa.kind)}
            className="min-h-[36px] shrink-0 rounded-full border border-border-subtle bg-bg-secondary px-3.5 text-xs font-medium text-text-primary active:scale-95"
          >
            {qa.label}
          </button>
        ))}
      </div>

      {/* One-Handed Segmented Tabs */}
      <div className="grid grid-cols-4 gap-1 rounded-xl border border-border-subtle bg-bg-secondary p-1">
        {(
          [
            { id: "focus", label: "Focus", icon: CheckSquare },
            { id: "money", label: "Money", icon: Wallet },
            { id: "projects", label: "Work", icon: FolderKanban },
            { id: "ai", label: "AI", icon: Bot },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={cn(
                "flex min-h-[38px] items-center justify-center gap-1 rounded-lg text-xs font-medium transition",
                active
                  ? "bg-bg-card text-accent-cyan shadow-sm"
                  : "text-text-secondary"
              )}
            >
              <Icon className="h-3.5 w-3.5" />
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      {tab === "focus" && (
        <Card>
          <CardContent className="space-y-3 pt-4">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-text-primary">Today&apos;s Priorities</p>
              <Link href="/tasks" className="text-xs text-accent-cyan">
                All Tasks →
              </Link>
            </div>
            {authUser && activeData ? (
              activeData.recent_tasks.length === 0 ? (
                <p className="text-xs text-text-muted">No open tasks for today.</p>
              ) : (
                <ul className="space-y-2">
                  {activeData.recent_tasks.slice(0, 5).map((t) => {
                    const done = t.status === "completed";
                    return (
                      <li
                        key={t.id}
                        className="flex items-center justify-between gap-2 rounded-xl border border-border-subtle bg-bg-secondary px-3 py-2.5"
                      >
                        <button
                          type="button"
                          onClick={() => void onToggleDbTask(t.id, done)}
                          className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                        >
                          {done ? (
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-accent-teal" />
                          ) : (
                            <Circle className="h-4 w-4 shrink-0 text-text-muted" />
                          )}
                          <span
                            className={cn(
                              "truncate text-xs font-medium",
                              done ? "text-text-muted line-through" : "text-text-primary"
                            )}
                          >
                            {t.title}
                          </span>
                        </button>
                        <Badge tone="cyan">{t.priority}</Badge>
                      </li>
                    );
                  })}
                </ul>
              )
            ) : tasks.length === 0 ? (
              <p className="text-xs text-text-muted">Tap + to add your first task.</p>
            ) : (
              <ul className="space-y-2">
                {tasks.slice(0, 4).map((t) => (
                  <li
                    key={t.id}
                    className="flex items-center gap-2 rounded-xl border border-border-subtle bg-bg-secondary px-3 py-2.5"
                  >
                    <button
                      type="button"
                      onClick={() => toggleTask(t.id)}
                      className="flex min-w-0 flex-1 items-center gap-2 text-left text-xs text-text-primary"
                    >
                      {t.completed ? (
                        <CheckCircle2 className="h-4 w-4 text-accent-teal" />
                      ) : (
                        <Circle className="h-4 w-4 text-text-muted" />
                      )}
                      <span className="truncate">{t.title}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}

            <div className="flex items-center justify-between border-t border-border-subtle pt-2 text-xs text-text-secondary">
              <span className="flex items-center gap-1.5">
                <CalendarDays className="h-3.5 w-3.5 text-accent-cyan" />
                {activeData
                  ? `${activeData.upcoming_events.length} upcoming event(s)`
                  : "Calendar synced on sign-in"}
              </span>
              <Link href="/calendar" className="text-accent-cyan">
                Calendar →
              </Link>
            </div>
          </CardContent>
        </Card>
      )}

      {tab === "money" && (
        <Card>
          <CardContent className="space-y-3 pt-4">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-text-primary">
                INR Ledger ({activeWorkspace})
              </p>
              <Link href="/finance" className="text-xs text-accent-gold">
                Open CFO →
              </Link>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-xl border border-border-subtle bg-bg-secondary p-3">
                <p className="text-[11px] text-text-secondary">Monthly Income</p>
                <p className="mt-0.5 text-base font-semibold text-accent-teal">
                  {financeSummary
                    ? formatINR(Number(financeSummary.monthly_income))
                    : "₹0.00"}
                </p>
              </div>
              <div className="rounded-xl border border-border-subtle bg-bg-secondary p-3">
                <p className="text-[11px] text-text-secondary">Monthly Expenses</p>
                <p className="mt-0.5 text-base font-semibold text-text-primary">
                  {financeSummary
                    ? formatINR(Number(financeSummary.monthly_expenses))
                    : "₹0.00"}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => openQuickCreate("transaction")}
              className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl border border-accent-cyan/40 bg-accent-cyan/10 text-xs font-semibold text-accent-cyan"
            >
              <Plus className="h-4 w-4" />
              Record Transaction (₹)
            </button>
          </CardContent>
        </Card>
      )}

      {tab === "projects" && (
        <Card>
          <CardContent className="space-y-3 pt-4">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-text-primary">Projects &amp; Goals</p>
              <Link href="/projects" className="text-xs text-accent-cyan">
                Manage →
              </Link>
            </div>
            {authUser && activeData ? (
              activeData.recent_projects.length === 0 ? (
                <p className="text-xs text-text-muted">No active projects yet.</p>
              ) : (
                <div className="space-y-2.5">
                  {activeData.recent_projects.slice(0, 4).map((p) => (
                    <div
                      key={p.id}
                      className="rounded-xl border border-border-subtle bg-bg-secondary p-3"
                    >
                      <div className="flex items-center justify-between text-xs font-medium text-text-primary">
                        <span className="truncate">{p.title}</span>
                        <span>{p.progress}%</span>
                      </div>
                      <ProgressBar value={p.progress} tone="cyan" label={p.title} className="mt-2" />
                    </div>
                  ))}
                </div>
              )
            ) : (
              <p className="text-xs text-text-muted">
                {projects.length} preview project(s). Sign in for DB sync.
              </p>
            )}
            <Link
              href="/goals"
              className="flex items-center justify-between rounded-xl border border-border-subtle bg-bg-secondary px-3 py-2 text-xs text-text-secondary"
            >
              <span className="flex items-center gap-1.5">
                <Target className="h-3.5 w-3.5 text-accent-gold" />
                View Milestones &amp; Goals
              </span>
              <span className="text-accent-cyan">Open →</span>
            </Link>
          </CardContent>
        </Card>
      )}

      {tab === "ai" && (
        <Card>
          <CardContent className="space-y-3 pt-4">
            <div className="flex items-center justify-between">
              <p className="flex items-center gap-1.5 text-sm font-semibold text-text-primary">
                <Sparkles className="h-4 w-4 text-accent-cyan" />
                Mobile AI Command
              </p>
              <Link href="/ai-assistant" className="text-xs text-accent-cyan">
                Full Chat →
              </Link>
            </div>
            <p className="text-xs text-text-secondary">
              Launch an orchestrated workspace summary, spend check, or Second Brain search tailored for mobile.
            </p>
            <div className="grid grid-cols-2 gap-2">
              <Link
                href="/analytics"
                className="flex min-h-[42px] items-center justify-center rounded-xl border border-border-subtle bg-bg-secondary px-3 text-xs font-medium text-text-primary"
              >
                Command Centre
              </Link>
              <Link
                href="/future-simulator"
                className="flex min-h-[42px] items-center justify-center rounded-xl border border-accent-cyan/40 bg-accent-cyan/10 px-3 text-xs font-medium text-accent-cyan"
              >
                Future Simulator
              </Link>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
