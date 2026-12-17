"use client";

import * as React from "react";
import { CalendarDays, Plus, Trash2 } from "lucide-react";
import { calendarApi, tasksApi, type ApiCalendarEvent, type ApiTask } from "@/lib/api";
import { useAppState } from "@/components/providers/app-state-provider";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EmptyState, LoadingState } from "@/components/ui/empty-state";
import { cn } from "@/lib/utils";

export default function CalendarPage() {
  const {
    authUser,
    activeWorkspaceId,
    dataVersion,
    notifyDataChanged,
    events: guestEvents,
    tasks: guestTasks,
    openQuickCreate,
  } = useAppState();

  const [view, setView] = React.useState<"month" | "week" | "agenda">("month");
  const [dbEvents, setDbEvents] = React.useState<ApiCalendarEvent[]>([]);
  const [dbTasks, setDbTasks] = React.useState<ApiTask[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [calendarCells, setCalendarCells] = React.useState<
    { label: string; isToday: boolean }[]
  >([]);

  React.useEffect(() => {
    const now = new Date();
    const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    const todayDate = now.getDate();
    setCalendarCells(
      Array.from({ length: daysInMonth }, (_, i) => ({
        label: String(i + 1),
        isToday: i + 1 === todayDate,
      }))
    );
  }, []);

  const loadCalendar = React.useCallback(async () => {
    if (!authUser || !activeWorkspaceId) return;
    setLoading(true);
    try {
      const [ev, tk] = await Promise.all([
        calendarApi.list(activeWorkspaceId),
        tasksApi.list(activeWorkspaceId),
      ]);
      setDbEvents(ev);
      setDbTasks(tk.filter((t) => Boolean(t.due_date)));
    } finally {
      setLoading(false);
    }
  }, [authUser, activeWorkspaceId]);

  React.useEffect(() => {
    void loadCalendar();
  }, [loadCalendar, dataVersion]);

  const archiveEvent = async (id: string) => {
    if (!activeWorkspaceId) return;
    await calendarApi.archive(activeWorkspaceId, id);
    notifyDataChanged();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Calendar"
        description="UTC-stored calendar events displayed in Asia/Kolkata with task deadline alignment."
        maturity={authUser ? "active" : "prototype"}
        targetStage="Stage 4"
        actions={
          <>
            <div className="flex rounded-lg border border-border-subtle bg-bg-secondary p-0.5">
              {(["month", "week", "agenda"] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setView(mode)}
                  className={cn(
                    "rounded-md px-2.5 py-1 text-xs font-medium capitalize transition",
                    view === mode
                      ? "bg-bg-card text-accent-cyan"
                      : "text-text-secondary hover:text-text-primary"
                  )}
                >
                  {mode}
                </button>
              ))}
            </div>
            <Button variant="primary" size="sm" onClick={() => openQuickCreate("event")}>
              <Plus className="h-3.5 w-3.5" />
              Create Event
            </Button>
          </>
        }
      />

      {view === "month" ? (
        <Card>
          <CardHeader>
            <CardTitle>Current Month Grid (Asia/Kolkata)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-7 gap-2">
              {calendarCells.map((cell) => (
                <div
                  key={cell.label}
                  className={cn(
                    "min-h-[64px] rounded-lg border p-2 text-xs",
                    cell.isToday
                      ? "border-accent-cyan/50 bg-accent-cyan/10 text-accent-cyan"
                      : "border-border-subtle bg-bg-secondary text-text-secondary"
                  )}
                >
                  <span className="font-semibold tabular-nums">{cell.label}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      ) : null}

      {authUser ? (
        loading && dbEvents.length === 0 ? (
          <LoadingState message="Loading calendar..." />
        ) : (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Scheduled Events ({dbEvents.length})</CardTitle>
              </CardHeader>
              <CardContent>
                {dbEvents.length === 0 ? (
                  <EmptyState
                    icon={CalendarDays}
                    title="No calendar events yet"
                    description="Create an event to schedule time blocks."
                    actionLabel="Create Event"
                    onAction={() => openQuickCreate("event")}
                  />
                ) : (
                  <ul className="space-y-2">
                    {dbEvents.map((ev) => (
                      <li
                        key={ev.id}
                        className="flex items-center justify-between gap-2 rounded-lg border border-border-subtle bg-bg-secondary px-3 py-2.5 text-xs"
                      >
                        <div>
                          <p className="font-medium text-text-primary">{ev.title}</p>
                          <p className="text-text-muted">
                            {new Date(ev.start_at).toLocaleString("en-IN", {
                              timeZone: "Asia/Kolkata",
                              dateStyle: "medium",
                              timeStyle: "short",
                            })}{" "}
                            IST
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge tone="cyan">{ev.category}</Badge>
                          <button
                            type="button"
                            onClick={() => void archiveEvent(ev.id)}
                            aria-label={`Archive ${ev.title}`}
                            className="text-text-muted hover:text-status-danger"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Task Deadlines ({dbTasks.length})</CardTitle>
              </CardHeader>
              <CardContent>
                {dbTasks.length === 0 ? (
                  <EmptyState
                    icon={CalendarDays}
                    title="No task deadlines"
                    description="Tasks with due dates appear here automatically."
                    actionLabel="Add Task"
                    onAction={() => openQuickCreate("task")}
                  />
                ) : (
                  <ul className="space-y-2">
                    {dbTasks.map((t) => (
                      <li
                        key={t.id}
                        className="flex items-center justify-between rounded-lg border border-border-subtle bg-bg-secondary px-3 py-2.5 text-xs"
                      >
                        <span className="font-medium text-text-primary">{t.title}</span>
                        <Badge tone="default">Due {t.due_date}</Badge>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          </div>
        )
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Scheduled Events ({guestEvents.length})</CardTitle>
            </CardHeader>
            <CardContent>
              {guestEvents.length === 0 ? (
                <EmptyState
                  icon={CalendarDays}
                  title="No calendar events yet"
                  description="Sign in to persist events, or add a preview event."
                  actionLabel="Create Event"
                  onAction={() => openQuickCreate("event")}
                />
              ) : (
                <ul className="space-y-2">
                  {guestEvents.map((evt) => (
                    <li
                      key={evt.id}
                      className="flex items-center justify-between rounded-lg border border-border-subtle bg-bg-secondary px-3 py-2.5 text-xs"
                    >
                      <div>
                        <p className="font-medium text-text-primary">{evt.title}</p>
                        <p className="text-text-muted">
                          {evt.date} • {evt.time}
                        </p>
                      </div>
                      <Badge tone="cyan">{evt.category}</Badge>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Task Deadlines ({guestTasks.length})</CardTitle>
            </CardHeader>
            <CardContent>
              {guestTasks.length === 0 ? (
                <EmptyState
                  icon={CalendarDays}
                  title="No task deadlines"
                  description="Tasks with due dates appear here."
                  actionLabel="Add Task"
                  onAction={() => openQuickCreate("task")}
                />
              ) : (
                <ul className="space-y-2">
                  {guestTasks.map((t) => (
                    <li
                      key={t.id}
                      className="flex items-center justify-between rounded-lg border border-border-subtle bg-bg-secondary px-3 py-2.5 text-xs"
                    >
                      <span className="font-medium text-text-primary">{t.title}</span>
                      <Badge tone="default">Due {t.dueDate}</Badge>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
