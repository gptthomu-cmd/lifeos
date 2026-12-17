"use client";

import * as React from "react";
import { CalendarDays, Plus } from "lucide-react";
import { useAppState } from "@/components/providers/app-state-provider";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { cn } from "@/lib/utils";

export default function CalendarPage() {
  const { events, tasks, openQuickCreate } = useAppState();
  const [view, setView] = React.useState<"month" | "week" | "agenda">("month");
  const [calendarCells, setCalendarCells] = React.useState<
    { label: string; isToday: boolean }[]
  >([]);

  React.useEffect(() => {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const todayDate = now.getDate();

    setCalendarCells(
      Array.from({ length: daysInMonth }, (_, i) => ({
        label: String(i + 1),
        isToday: i + 1 === todayDate,
      }))
    );
  }, []);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Calendar"
        description="Monthly, weekly, and daily agenda foundation aligned with task deadlines."
        maturity="prototype"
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
            <CardTitle>Current Month Grid</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-7 gap-2">
              {calendarCells.map((cell) => (
                <div
                  key={cell.label}
                  className={cn(
                    "min-h-[68px] rounded-lg border p-2 text-xs",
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

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Scheduled Events ({events.length})</CardTitle>
          </CardHeader>
          <CardContent>
            {events.length === 0 ? (
              <EmptyState
                icon={CalendarDays}
                title="No calendar events yet"
                description="Create a prototype event to populate your daily agenda."
                actionLabel="Create Event"
                onAction={() => openQuickCreate("event")}
              />
            ) : (
              <ul className="space-y-2">
                {events.map((evt) => (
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
            <CardTitle>Task Deadlines ({tasks.length})</CardTitle>
          </CardHeader>
          <CardContent>
            {tasks.length === 0 ? (
              <EmptyState
                icon={CalendarDays}
                title="No task deadlines"
                description="Tasks with due dates appear alongside events here."
                actionLabel="Add Task"
                onAction={() => openQuickCreate("task")}
              />
            ) : (
              <ul className="space-y-2">
                {tasks.map((task) => (
                  <li
                    key={task.id}
                    className="flex items-center justify-between rounded-lg border border-border-subtle bg-bg-secondary px-3 py-2.5 text-xs"
                  >
                    <span className="font-medium text-text-primary">{task.title}</span>
                    <Badge tone="default">Due {task.dueDate}</Badge>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
