"use client";

import * as React from "react";
import { Archive, CheckCircle2, CheckSquare, Circle, Plus, Search } from "lucide-react";
import { tasksApi, type ApiTask } from "@/lib/api";
import { useAppState } from "@/components/providers/app-state-provider";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/input";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/empty-state";
import { TaskCard } from "@/components/dashboard/my-day-panel";
import { cn } from "@/lib/utils";

const STATUS_COLUMNS = ["inbox", "not_started", "in_progress", "waiting", "completed"] as const;

export default function TasksPage() {
  const {
    authUser,
    activeWorkspaceId,
    activeWorkspace,
    dataVersion,
    notifyDataChanged,
    tasks: guestTasks,
    toggleTask: toggleGuestTask,
    openQuickCreate,
  } = useAppState();

  const [dbTasks, setDbTasks] = React.useState<ApiTask[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [view, setView] = React.useState<"list" | "board">("list");
  const [preset, setPreset] = React.useState<string>("all");
  const [search, setSearch] = React.useState("");
  const [priorityFilter, setPriorityFilter] = React.useState("all");

  const loadTasks = React.useCallback(async () => {
    if (!authUser || !activeWorkspaceId) return;
    setLoading(true);
    setError(null);
    const params = new URLSearchParams();
    if (preset !== "all") params.set("view", preset);
    if (priorityFilter !== "all") params.set("priority", priorityFilter);
    if (search.trim()) params.set("search", search.trim());
    try {
      const rows = await tasksApi.list(activeWorkspaceId, params.toString());
      setDbTasks(rows);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load tasks.");
    } finally {
      setLoading(false);
    }
  }, [authUser, activeWorkspaceId, preset, priorityFilter, search]);

  React.useEffect(() => {
    void loadTasks();
  }, [loadTasks, dataVersion]);

  const toggleDbTask = async (task: ApiTask) => {
    if (!activeWorkspaceId) return;
    if (task.status === "completed") {
      await tasksApi.reopen(activeWorkspaceId, task.id);
    } else {
      await tasksApi.complete(activeWorkspaceId, task.id);
    }
    notifyDataChanged();
  };

  const archiveDbTask = async (id: string) => {
    if (!activeWorkspaceId) return;
    await tasksApi.archive(activeWorkspaceId, id);
    notifyDataChanged();
  };

  const filteredGuest = guestTasks.filter((t) => {
    const q = !search.trim() || t.title.toLowerCase().includes(search.trim().toLowerCase());
    const p = priorityFilter === "all" || t.priority === priorityFilter;
    return q && p;
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Tasks"
        description={`Task manager for your ${activeWorkspace} workspace with views, priorities, tags, and database persistence.`}
        maturity={authUser ? "active" : "prototype"}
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

      <div className="flex flex-wrap gap-2">
        {[
          { id: "all", label: "All Tasks" },
          { id: "my_tasks", label: "My Tasks" },
          { id: "today", label: "Today" },
          { id: "upcoming", label: "Upcoming" },
          { id: "overdue", label: "Overdue" },
          { id: "inbox", label: "Inbox" },
          { id: "completed", label: "Completed" },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setPreset(tab.id)}
            className={cn(
              "rounded-lg border px-2.5 py-1 text-xs font-medium transition",
              preset === tab.id
                ? "border-accent-cyan/45 bg-accent-cyan/10 text-accent-cyan"
                : "border-border-subtle bg-bg-card text-text-secondary hover:text-text-primary"
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-text-muted" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search tasks by title or description..."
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
          <option value="urgent">Urgent</option>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </Select>
      </div>

      {error ? <ErrorState message={error} onRetry={() => void loadTasks()} /> : null}

      {authUser ? (
        loading && dbTasks.length === 0 ? (
          <LoadingState message="Loading tasks..." />
        ) : dbTasks.length === 0 ? (
          <EmptyState
            icon={CheckSquare}
            title="No tasks in this view"
            description="Create a task with priority, due date, and tags."
            actionLabel="Add Task"
            onAction={() => openQuickCreate("task")}
          />
        ) : view === "list" ? (
          <Card>
            <CardContent className="space-y-2 pt-5">
              {dbTasks.map((task) => {
                const isDone = task.status === "completed";
                return (
                  <div
                    key={task.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border-subtle bg-bg-secondary px-3 py-2.5"
                  >
                    <button
                      type="button"
                      onClick={() => void toggleDbTask(task)}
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
                            isDone ? "text-text-muted line-through" : "text-text-primary"
                          )}
                        >
                          {task.title}
                        </p>
                        <p className="text-[11px] text-text-muted">
                          {task.status.replace("_", " ")} •{" "}
                          {task.due_date ? `Due ${task.due_date}` : "No due date"}
                          {task.tags.length > 0 ? ` • #${task.tags.join(" #")}` : ""}
                        </p>
                      </div>
                    </button>

                    <div className="flex items-center gap-2">
                      <Badge
                        tone={
                          task.priority === "urgent" || task.priority === "high"
                            ? "danger"
                            : "default"
                        }
                      >
                        {task.priority}
                      </Badge>
                      <button
                        type="button"
                        onClick={() => void archiveDbTask(task.id)}
                        aria-label={`Archive ${task.title}`}
                        className="rounded p-1 text-text-muted hover:text-status-danger"
                      >
                        <Archive className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3 xl:grid-cols-5">
            {STATUS_COLUMNS.map((col) => {
              const colTasks = dbTasks.filter((t) => t.status === col);
              return (
                <Card key={col}>
                  <CardContent className="space-y-2.5 pt-4">
                    <p className="text-xs font-semibold uppercase tracking-wider text-accent-cyan">
                      {col.replace("_", " ")} ({colTasks.length})
                    </p>
                    {colTasks.map((task) => (
                      <div
                        key={task.id}
                        className="rounded-lg border border-border-subtle bg-bg-secondary p-2.5 text-xs"
                      >
                        <button
                          type="button"
                          onClick={() => void toggleDbTask(task)}
                          className="text-left font-medium text-text-primary hover:text-accent-cyan"
                        >
                          {task.title}
                        </button>
                        <p className="mt-1 text-[11px] text-text-muted">
                          {task.priority} {task.due_date ? `• ${task.due_date}` : ""}
                        </p>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )
      ) : filteredGuest.length === 0 ? (
        <EmptyState
          icon={CheckSquare}
          title="No tasks in preview"
          description="Sign in to save tasks to the database, or add a session preview task."
          actionLabel="Add Task"
          onAction={() => openQuickCreate("task")}
        />
      ) : (
        <Card>
          <CardContent className="space-y-2 pt-5">
            {filteredGuest.map((task) => (
              <TaskCard key={task.id} task={task} onToggle={toggleGuestTask} />
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
