"use client";

import { CalendarPlus, Plus, Sun } from "lucide-react";
import { useAppState } from "@/components/providers/app-state-provider";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { TaskCard } from "@/components/dashboard/my-day-panel";
import { FocusTimerWidget } from "@/components/dashboard/focus-timer-widget";

export default function MyDayPage() {
  const { tasks, events, toggleTask, openQuickCreate, activeWorkspace } =
    useAppState();
  const pending = tasks.filter((t) => !t.completed);
  const completed = tasks.filter((t) => t.completed);

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Day"
        description={`Daily priorities, scheduled events, and task completion for your ${activeWorkspace} workspace.`}
        maturity="prototype"
        targetStage="Stage 4"
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => openQuickCreate("event")}>
              <CalendarPlus className="h-3.5 w-3.5" />
              Add Event
            </Button>
            <Button variant="primary" size="sm" onClick={() => openQuickCreate("task")}>
              <Plus className="h-3.5 w-3.5" />
              Add Task
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle>Today&apos;s Priorities ({pending.length} pending)</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {tasks.length === 0 ? (
              <EmptyState
                icon={Sun}
                title="No tasks planned for today"
                description="Add a task using the button above to test daily focus tracking."
                actionLabel="Add Task"
                onAction={() => openQuickCreate("task")}
              />
            ) : (
              <div className="space-y-2">
                {pending.map((task) => (
                  <TaskCard key={task.id} task={task} onToggle={toggleTask} />
                ))}
                {completed.length > 0 ? (
                  <div className="pt-3">
                    <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-text-muted">
                      Completed ({completed.length})
                    </p>
                    <div className="space-y-2">
                      {completed.map((task) => (
                        <TaskCard key={task.id} task={task} onToggle={toggleTask} />
                      ))}
                    </div>
                  </div>
                ) : null}
              </div>
            )}
          </CardContent>
        </Card>

        <div className="space-y-6 lg:col-span-5">
          <FocusTimerWidget />
          <Card>
            <CardHeader>
              <CardTitle>Scheduled Blocks ({events.length})</CardTitle>
            </CardHeader>
          <CardContent>
            {events.length === 0 ? (
              <EmptyState
                icon={CalendarPlus}
                title="No time blocks scheduled"
                description="Create a calendar event to block focus time or meetings."
                actionLabel="Create Event"
                onAction={() => openQuickCreate("event")}
              />
            ) : (
              <ul className="space-y-2">
                {events.map((evt) => (
                  <li
                    key={evt.id}
                    className="rounded-lg border border-border-subtle bg-bg-secondary p-3 text-xs"
                  >
                    <p className="font-semibold text-text-primary">{evt.title}</p>
                    <p className="mt-0.5 text-text-secondary">
                      {evt.date} at {evt.time} • {evt.category}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
        </div>
      </div>
    </div>
  );
}
