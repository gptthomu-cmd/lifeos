"use client";

import { CheckCircle2, Circle, Plus, Sun } from "lucide-react";
import {
  useAppState,
  type PrototypeTask,
} from "@/components/providers/app-state-provider";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { SectionHeader } from "@/components/dashboard/section-header";
import { cn } from "@/lib/utils";

export function TaskCard({
  task,
  onToggle,
}: {
  task: PrototypeTask;
  onToggle: (id: string) => void;
}) {
  const priorityTone =
    task.priority === "high"
      ? "danger"
      : task.priority === "medium"
      ? "warning"
      : "default";

  return (
    <div className="flex items-center justify-between gap-3 rounded-lg border border-border-subtle bg-bg-secondary px-3 py-2.5 transition hover:border-accent-cyan/35">
      <button
        type="button"
        onClick={() => onToggle(task.id)}
        className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
        aria-label={`Mark ${task.title} as ${task.completed ? "pending" : "completed"}`}
      >
        {task.completed ? (
          <CheckCircle2 className="h-4 w-4 shrink-0 text-accent-teal" />
        ) : (
          <Circle className="h-4 w-4 shrink-0 text-text-muted" />
        )}
        <div className="min-w-0">
          <p
            className={cn(
              "truncate text-xs font-medium",
              task.completed
                ? "text-text-muted line-through"
                : "text-text-primary"
            )}
          >
            {task.title}
          </p>
          <p className="text-[11px] text-text-muted">
            Due {task.dueDate} • {task.category}
          </p>
        </div>
      </button>

      <Badge tone={priorityTone}>{task.priority}</Badge>
    </div>
  );
}

export function MyDayPanel() {
  const { tasks, events, toggleTask, openQuickCreate } = useAppState();
  const pending = tasks.filter((t) => !t.completed);
  const completed = tasks.filter((t) => t.completed);

  return (
    <Card>
      <CardHeader>
        <div className="w-full">
          <SectionHeader
            title="My Day"
            subtitle="Today's priorities, scheduled blocks & task status (Stage 2 prototype)"
            icon={Sun}
            href="/my-day"
            action={
              <Button
                variant="outline"
                size="sm"
                onClick={() => openQuickCreate("task")}
              >
                <Plus className="h-3.5 w-3.5" />
                Add Task
              </Button>
            }
          />
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="grid grid-cols-3 gap-2.5">
          <div className="rounded-lg border border-border-subtle bg-bg-secondary p-3">
            <p className="text-[11px] text-text-secondary">Pending</p>
            <p className="mt-1 text-base font-semibold tabular-nums text-text-primary">
              {pending.length}
            </p>
          </div>
          <div className="rounded-lg border border-border-subtle bg-bg-secondary p-3">
            <p className="text-[11px] text-text-secondary">Completed</p>
            <p className="mt-1 text-base font-semibold tabular-nums text-accent-teal">
              {completed.length}
            </p>
          </div>
          <div className="rounded-lg border border-border-subtle bg-bg-secondary p-3">
            <p className="text-[11px] text-text-secondary">Events</p>
            <p className="mt-1 text-base font-semibold tabular-nums text-accent-cyan">
              {events.length}
            </p>
          </div>
        </div>

        {tasks.length === 0 ? (
          <EmptyState
            icon={Sun}
            title="No tasks in your day yet"
            description="Add a prototype task to preview daily priority tracking. Persistent database sync arrives in Stage 4."
            actionLabel="Add First Task"
            onAction={() => openQuickCreate("task")}
          />
        ) : (
          <div className="space-y-2">
            {tasks.slice(0, 5).map((task) => (
              <TaskCard key={task.id} task={task} onToggle={toggleTask} />
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
