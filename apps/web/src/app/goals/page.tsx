"use client";

import * as React from "react";
import { CheckCircle2, Circle, Plus, Target } from "lucide-react";
import { goalsApi, type ApiGoal, type ApiMilestone } from "@/lib/api";
import { useAppState } from "@/components/providers/app-state-provider";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ProgressBar } from "@/components/ui/progress";
import { EmptyState, LoadingState } from "@/components/ui/empty-state";
import { GoalCard } from "@/components/dashboard/goals-panel";
import { cn } from "@/lib/utils";

export default function GoalsPage() {
  const {
    authUser,
    activeWorkspaceId,
    activeWorkspace,
    dataVersion,
    notifyDataChanged,
    goals: guestGoals,
    openQuickCreate,
  } = useAppState();

  const [dbGoals, setDbGoals] = React.useState<ApiGoal[]>([]);
  const [milestonesByGoal, setMilestonesByGoal] = React.useState<
    Record<string, ApiMilestone[]>
  >({});
  const [newMilestoneTitle, setNewMilestoneTitle] = React.useState<Record<string, string>>({});
  const [loading, setLoading] = React.useState(false);
  const [categoryFilter, setCategoryFilter] = React.useState("all");

  const loadGoals = React.useCallback(async () => {
    if (!authUser || !activeWorkspaceId) return;
    setLoading(true);
    try {
      const qs = categoryFilter !== "all" ? `category=${categoryFilter}` : "";
      const list = await goalsApi.list(activeWorkspaceId, qs);
      setDbGoals(list);
      const entries = await Promise.all(
        list.map(async (g) => [g.id, await goalsApi.milestones(activeWorkspaceId, g.id)] as const)
      );
      setMilestonesByGoal(Object.fromEntries(entries));
    } finally {
      setLoading(false);
    }
  }, [authUser, activeWorkspaceId, categoryFilter]);

  React.useEffect(() => {
    void loadGoals();
  }, [loadGoals, dataVersion]);

  const handleAddMilestone = async (goalId: string) => {
    if (!activeWorkspaceId) return;
    const title = (newMilestoneTitle[goalId] || "").trim();
    if (!title) return;
    await goalsApi.addMilestone(activeWorkspaceId, goalId, { title });
    setNewMilestoneTitle((prev) => ({ ...prev, [goalId]: "" }));
    notifyDataChanged();
  };

  const handleToggleMilestone = async (goalId: string, m: ApiMilestone) => {
    if (!activeWorkspaceId) return;
    await goalsApi.toggleMilestone(activeWorkspaceId, goalId, m.id, !m.is_completed);
    notifyDataChanged();
  };

  const handleBumpProgress = async (goal: ApiGoal, delta: number) => {
    if (!activeWorkspaceId) return;
    const next = Math.max(0, Math.min(100, goal.progress + delta));
    await goalsApi.update(activeWorkspaceId, goal.id, { progress: next });
    notifyDataChanged();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Goals"
        description={`Structured goals, measurable targets, and milestones for your ${activeWorkspace} workspace.`}
        maturity={authUser ? "active" : "prototype"}
        targetStage="Stage 4"
        actions={
          <Button variant="primary" size="sm" onClick={() => openQuickCreate("goal")}>
            <Plus className="h-3.5 w-3.5" />
            Add Goal
          </Button>
        }
      />

      {authUser ? (
        <div className="flex flex-wrap gap-2">
          {[
            "all",
            "personal",
            "financial",
            "business",
            "career",
            "learning",
            "health_fitness",
            "technology",
            "creative",
          ].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={cn(
                "rounded-lg border px-2.5 py-1 text-xs font-medium capitalize transition",
                categoryFilter === cat
                  ? "border-accent-gold/45 bg-accent-gold/10 text-accent-gold"
                  : "border-border-subtle bg-bg-card text-text-secondary hover:text-text-primary"
              )}
            >
              {cat.replace("_", " ")}
            </button>
          ))}
        </div>
      ) : null}

      {authUser ? (
        loading && dbGoals.length === 0 ? (
          <LoadingState message="Loading goals..." />
        ) : dbGoals.length === 0 ? (
          <EmptyState
            icon={Target}
            title="No goals found"
            description="Create a goal with target dates and milestones."
            actionLabel="Add Goal"
            onAction={() => openQuickCreate("goal")}
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {dbGoals.map((goal) => {
              const milestones = milestonesByGoal[goal.id] ?? [];
              return (
                <Card key={goal.id}>
                  <CardContent className="space-y-3 pt-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-text-primary">
                          {goal.title}
                        </p>
                        <p className="text-xs text-text-secondary">
                          {goal.category.replace("_", " ")} •{" "}
                          {goal.target_date ? `Target ${goal.target_date}` : "No target date"}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {goal.is_overdue ? <Badge tone="danger">Overdue</Badge> : null}
                        <Badge tone="gold">{goal.status}</Badge>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <ProgressBar value={goal.progress} tone="gold" label={goal.title} />
                      <span className="text-xs font-semibold tabular-nums text-accent-gold">
                        {goal.progress}%
                      </span>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => void handleBumpProgress(goal, 10)}
                      >
                        +10%
                      </Button>
                    </div>

                    <div className="space-y-1.5 border-t border-border-subtle pt-3">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-text-muted">
                        Milestones ({goal.completed_milestone_count}/{goal.milestone_count})
                      </p>
                      {milestones.map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => void handleToggleMilestone(goal.id, m)}
                          className="flex w-full items-center gap-2 rounded-md bg-bg-secondary px-2.5 py-1.5 text-left text-xs"
                        >
                          {m.is_completed ? (
                            <CheckCircle2 className="h-3.5 w-3.5 text-accent-teal" />
                          ) : (
                            <Circle className="h-3.5 w-3.5 text-text-muted" />
                          )}
                          <span
                            className={
                              m.is_completed
                                ? "text-text-muted line-through"
                                : "text-text-primary"
                            }
                          >
                            {m.title}
                          </span>
                        </button>
                      ))}

                      <div className="flex gap-2 pt-1">
                        <Input
                          value={newMilestoneTitle[goal.id] ?? ""}
                          onChange={(e) =>
                            setNewMilestoneTitle((prev) => ({
                              ...prev,
                              [goal.id]: e.target.value,
                            }))
                          }
                          placeholder="Add milestone..."
                          className="h-8 text-xs"
                        />
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => void handleAddMilestone(goal.id)}
                        >
                          Add
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )
      ) : guestGoals.length === 0 ? (
        <EmptyState
          icon={Target}
          title="No goals in preview"
          description="Sign in to save goals and milestones to PostgreSQL/SQLite."
          actionLabel="Add Goal"
          onAction={() => openQuickCreate("goal")}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {guestGoals.map((goal) => (
            <GoalCard key={goal.id} goal={goal} />
          ))}
        </div>
      )}
    </div>
  );
}
