"use client";

import * as React from "react";
import { CheckCircle2, Circle, Flame, Lock, Plus } from "lucide-react";
import { habitsApi, type ApiHabit, type ApiHabitHistory } from "@/lib/api";
import { useAppState } from "@/components/providers/app-state-provider";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState, LoadingState } from "@/components/ui/empty-state";
import { HabitCard } from "@/components/dashboard/habits-panel";
import { cn } from "@/lib/utils";

export default function HabitsPage() {
  const {
    authUser,
    activeWorkspaceId,
    dataVersion,
    notifyDataChanged,
    habits: guestHabits,
    toggleHabitToday: toggleGuestHabit,
    openQuickCreate,
    activeWorkspace,
    setActiveWorkspace,
  } = useAppState();

  const [dbHabits, setDbHabits] = React.useState<ApiHabit[]>([]);
  const [selectedHistory, setSelectedHistory] = React.useState<ApiHabitHistory | null>(
    null
  );
  const [loading, setLoading] = React.useState(false);

  const loadHabits = React.useCallback(async () => {
    if (!authUser || !activeWorkspaceId) return;
    setLoading(true);
    try {
      const list = await habitsApi.list(activeWorkspaceId);
      setDbHabits(list);
      if (list[0]) {
        const hist = await habitsApi.history(activeWorkspaceId, list[0].id);
        setSelectedHistory(hist);
      } else {
        setSelectedHistory(null);
      }
    } finally {
      setLoading(false);
    }
  }, [authUser, activeWorkspaceId]);

  React.useEffect(() => {
    void loadHabits();
  }, [loadHabits, dataVersion]);

  const checkInToday = async (habit: ApiHabit) => {
    if (!activeWorkspaceId) return;
    try {
      await habitsApi.checkIn(activeWorkspaceId, habit.id, {
        completed: !habit.completed_today,
        allow_update: habit.completed_today,
        corrected_reason: habit.completed_today ? "Toggled from Habits UI" : undefined,
      });
      notifyDataChanged();
    } catch {
      // duplicate prevented cleanly
    }
  };

  const inspectHabit = async (habitId: string) => {
    if (!activeWorkspaceId) return;
    const hist = await habitsApi.history(activeWorkspaceId, habitId);
    setSelectedHistory(hist);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Habits"
        description="Timezone-aware daily check-ins, duplicate protection, streaks, and 30-day heatmap."
        maturity={authUser ? "active" : "prototype"}
        targetStage="Stage 4"
        actions={
          activeWorkspace === "personal" ? (
            <Button variant="primary" size="sm" onClick={() => openQuickCreate("habit")}>
              <Plus className="h-3.5 w-3.5" />
              Add Habit
            </Button>
          ) : undefined
        }
      />

      {activeWorkspace !== "personal" ? (
        <Card className="border-accent-gold/35">
          <CardContent className="flex flex-wrap items-center justify-between gap-4 pt-5">
            <div className="flex items-start gap-3">
              <Lock className="mt-0.5 h-4 w-4 shrink-0 text-accent-gold" />
              <div>
                <p className="text-sm font-semibold text-text-primary">
                  Personal Workspace Only
                </p>
                <p className="mt-0.5 text-xs text-text-secondary">
                  Personal habits are separated from your Business Workspace.
                </p>
              </div>
            </div>
            <Button
              variant="gold"
              size="sm"
              onClick={() => setActiveWorkspace("personal")}
            >
              Switch to Personal Workspace
            </Button>
          </CardContent>
        </Card>
      ) : authUser ? (
        loading && dbHabits.length === 0 ? (
          <LoadingState message="Loading habits..." />
        ) : dbHabits.length === 0 ? (
          <EmptyState
            icon={Flame}
            title="No habits tracked yet"
            description="Create a habit to start logging honest daily check-ins and streaks."
            actionLabel="Add Habit"
            onAction={() => openQuickCreate("habit")}
          />
        ) : (
          <div className="space-y-6">
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {dbHabits.map((habit) => (
                <div
                  key={habit.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-border-subtle bg-bg-card p-4"
                >
                  <button
                    type="button"
                    onClick={() => void checkInToday(habit)}
                    className="flex min-w-0 flex-1 items-center gap-3 text-left"
                  >
                    {habit.completed_today ? (
                      <CheckCircle2 className="h-5 w-5 shrink-0 text-accent-teal" />
                    ) : (
                      <Circle className="h-5 w-5 shrink-0 text-text-muted" />
                    )}
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-text-primary">
                        {habit.name}
                      </p>
                      <p className="text-xs text-text-secondary">
                        {habit.frequency} • {habit.weekly_completions}/7 days this week
                      </p>
                    </div>
                  </button>

                  <div className="flex items-center gap-2">
                    <Badge tone={habit.current_streak > 0 ? "gold" : "default"}>
                      {habit.current_streak}d streak
                    </Badge>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => void inspectHabit(habit.id)}
                    >
                      Heatmap
                    </Button>
                  </div>
                </div>
              ))}
            </div>

            {selectedHistory ? (
              <Card>
                <CardHeader>
                  <CardTitle>
                    30-Day Heatmap: {selectedHistory.habit.name} (
                    {selectedHistory.monthly_completion_rate}% completion)
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-10 gap-1.5 sm:grid-cols-15">
                    {selectedHistory.heatmap_30d.map((cell) => (
                      <div
                        key={cell.date}
                        title={`${cell.date}: ${cell.completed ? "Completed" : "Missed/Unlogged"}`}
                        className={cn(
                          "h-6 rounded border",
                          cell.completed
                            ? "border-accent-teal/50 bg-accent-teal/40"
                            : "border-border-subtle bg-bg-secondary"
                        )}
                      />
                    ))}
                  </div>
                </CardContent>
              </Card>
            ) : null}
          </div>
        )
      ) : guestHabits.length === 0 ? (
        <EmptyState
          icon={Flame}
          title="No habits added yet"
          description="Sign in to persist habit check-ins, or add a session preview habit."
          actionLabel="Add Habit"
          onAction={() => openQuickCreate("habit")}
        />
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {guestHabits.map((habit) => (
            <HabitCard key={habit.id} habit={habit} onToggle={toggleGuestHabit} />
          ))}
        </div>
      )}
    </div>
  );
}
