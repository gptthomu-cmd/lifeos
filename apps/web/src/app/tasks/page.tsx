"use client";

import * as React from "react";
import { CheckSquare, Plus, Search } from "lucide-react";
import { useAppState } from "@/components/providers/app-state-provider";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/empty-state";
import { TaskCard } from "@/components/dashboard/my-day-panel";
import { cn } from "@/lib/utils";

export default function TasksPage() {
  const { tasks, toggleTask, openQuickCreate, activeWorkspace } = useAppState();
  const [view, setView] = React.useState<"list" | "board">("list");
  const [search, setSearch] = React.useState("");
  const [priorityFilter, setPriorityFilter] = React.useState<string>("all");

  const filtered = tasks.filter((task) => {
    const matchesQuery =
      !search.trim() ||
      task.title.toLowerCase().includes(search.trim().toLowerCase());
    const matchesPriority =
      priorityFilter === "all" || task.priority === priorityFilter;
    return matchesQuery && matchesPriority;
  });

  const pending = filtered.filter((t) => !t.completed);
  const completed = filtered.filter((t) => t.completed);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Tasks"
        description={`Manage tasks for your ${activeWorkspace} workspace. List and Board layout preview ready for Stage 4 PostgreSQL sync.`}
        maturity="prototype"
        targetStage="Stage 4"
        actions={
          <>
            <div className="flex rounded-lg border border-border-subtle bg-bg-secondary p-0.5">
              {(["list", "board"] as const).map((mode) => (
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
            <Button variant="primary" size="sm" onClick={() => openQuickCreate("task")}>
              <Plus className="h-3.5 w-3.5" />
              New Task
            </Button>
          </>
        }
      />

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-text-muted" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter tasks..."
            className="pl-9"
          />
        </div>
        <Select
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value)}
          className="w-40"
          aria-label="Filter by priority"
        >
          <option value="all">All priorities</option>
          <option value="high">High priority</option>
          <option value="medium">Medium priority</option>
          <option value="low">Low priority</option>
        </Select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={CheckSquare}
          title="No tasks match your view"
          description="Add a prototype task to test List and Board views in this workspace."
          actionLabel="Add Task"
          onAction={() => openQuickCreate("task")}
        />
      ) : view === "list" ? (
        <Card>
          <CardContent className="space-y-2 pt-5">
            {filtered.map((task) => (
              <TaskCard key={task.id} task={task} onToggle={toggleTask} />
            ))}
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Card>
            <CardContent className="space-y-2.5 pt-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-accent-cyan">
                Pending ({pending.length})
              </p>
              {pending.map((task) => (
                <TaskCard key={task.id} task={task} onToggle={toggleTask} />
              ))}
            </CardContent>
          </Card>
          <Card>
            <CardContent className="space-y-2.5 pt-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-accent-teal">
                Completed ({completed.length})
              </p>
              {completed.map((task) => (
                <TaskCard key={task.id} task={task} onToggle={toggleTask} />
              ))}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
