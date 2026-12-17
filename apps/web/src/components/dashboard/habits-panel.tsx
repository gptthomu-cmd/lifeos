"use client";

import { CheckCircle2, Circle, Flame, Plus } from "lucide-react";
import {
  useAppState,
  type PrototypeHabit,
} from "@/components/providers/app-state-provider";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { SectionHeader } from "@/components/dashboard/section-header";

export function HabitCard({
  habit,
  onToggle,
}: {
  habit: PrototypeHabit;
  onToggle: (id: string) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-lg border border-border-subtle bg-bg-secondary px-3 py-2.5">
      <button
        type="button"
        onClick={() => onToggle(habit.id)}
        className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
      >
        {habit.completedToday ? (
          <CheckCircle2 className="h-4 w-4 shrink-0 text-accent-teal" />
        ) : (
          <Circle className="h-4 w-4 shrink-0 text-text-muted" />
        )}
        <div className="min-w-0">
          <p className="truncate text-xs font-medium text-text-primary">
            {habit.name}
          </p>
          <p className="text-[11px] text-text-muted">{habit.cadence} cadence</p>
        </div>
      </button>

      <Badge tone={habit.streakCount > 0 ? "gold" : "default"}>
        {habit.streakCount} streak
      </Badge>
    </div>
  );
}

export function HabitsPanel() {
  const { habits, toggleHabitToday, openQuickCreate, activeWorkspace } =
    useAppState();
  const completedCount = habits.filter((h) => h.completedToday).length;

  return (
    <Card>
      <CardHeader>
        <div className="w-full">
          <SectionHeader
            title="Habit Tracker"
            subtitle={
              activeWorkspace === "personal"
                ? "Daily completion & honest streak tracking"
                : "Business Workspace active — personal habits stay separated"
            }
            icon={Flame}
            href="/habits"
            action={
              activeWorkspace === "personal" ? (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => openQuickCreate("habit")}
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Habit
                </Button>
              ) : undefined
            }
          />
        </div>
      </CardHeader>

      <CardContent>
        {activeWorkspace === "business" ? (
          <EmptyState
            icon={Flame}
            title="Personal habits hidden in Business Workspace"
            description="To preserve strict Personal/Business separation, personal habit routines remain in your Personal Workspace."
          />
        ) : habits.length === 0 ? (
          <EmptyState
            icon={Flame}
            title="No habits tracked yet"
            description="We never invent fake habit streaks. Add a habit to test today's completion toggle in this session."
            actionLabel="Add Habit"
            onAction={() => openQuickCreate("habit")}
          />
        ) : (
          <div className="space-y-3">
            <p className="text-xs text-text-secondary">
              Today&apos;s completion:{" "}
              <span className="font-semibold text-accent-teal">
                {completedCount}/{habits.length}
              </span>
            </p>
            <div className="space-y-2">
              {habits.slice(0, 4).map((habit) => (
                <HabitCard
                  key={habit.id}
                  habit={habit}
                  onToggle={toggleHabitToday}
                />
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
