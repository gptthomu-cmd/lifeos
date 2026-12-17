"use client";

import { Flame, Lock, Plus } from "lucide-react";
import { useAppState } from "@/components/providers/app-state-provider";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { HabitCard } from "@/components/dashboard/habits-panel";

export default function HabitsPage() {
  const {
    habits,
    toggleHabitToday,
    openQuickCreate,
    activeWorkspace,
    setActiveWorkspace,
  } = useAppState();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Habits"
        description="Daily and weekly habit tracker with honest completion tracking (zero invented streaks)."
        maturity="prototype"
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
      ) : habits.length === 0 ? (
        <EmptyState
          icon={Flame}
          title="No habits added yet"
          description="Add a habit to test daily completion and streak increments in this session."
          actionLabel="Add Habit"
          onAction={() => openQuickCreate("habit")}
        />
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {habits.map((habit) => (
            <HabitCard
              key={habit.id}
              habit={habit}
              onToggle={toggleHabitToday}
            />
          ))}
        </div>
      )}
    </div>
  );
}
