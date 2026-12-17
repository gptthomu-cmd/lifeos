"use client";

import { Plus, Target } from "lucide-react";
import {
  useAppState,
  type PrototypeGoal,
} from "@/components/providers/app-state-provider";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ProgressBar } from "@/components/ui/progress";
import { EmptyState } from "@/components/ui/empty-state";
import { SectionHeader } from "@/components/dashboard/section-header";

export function GoalCard({ goal }: { goal: PrototypeGoal }) {
  return (
    <div className="rounded-lg border border-border-subtle bg-bg-secondary p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-semibold text-text-primary">{goal.title}</p>
        <Badge tone="gold">{goal.horizon}-term</Badge>
      </div>
      <p className="mt-1 text-[11px] text-text-secondary">
        {goal.milestoneSummary} • Target {goal.targetDate}
      </p>
      <div className="mt-3 flex items-center gap-3">
        <ProgressBar value={goal.progress} tone="gold" label={goal.title} />
        <span className="text-xs font-medium tabular-nums text-accent-gold">
          {goal.progress}%
        </span>
      </div>
    </div>
  );
}

export function GoalsPanel() {
  const { goals, openQuickCreate } = useAppState();

  return (
    <Card>
      <CardHeader>
        <div className="w-full">
          <SectionHeader
            title="Goals & Milestones"
            subtitle="Short-, medium-, and long-term progress"
            icon={Target}
            href="/goals"
            action={
              <Button
                variant="outline"
                size="sm"
                onClick={() => openQuickCreate("goal")}
              >
                <Plus className="h-3.5 w-3.5" />
                Add Goal
              </Button>
            }
          />
        </div>
      </CardHeader>

      <CardContent>
        {goals.length === 0 ? (
          <EmptyState
            icon={Target}
            title="No active goals recorded"
            description="Create a prototype goal to preview milestone bars and deadlines. Real goal history persists starting in Stage 4."
            actionLabel="Add Goal"
            onAction={() => openQuickCreate("goal")}
          />
        ) : (
          <div className="space-y-2.5">
            {goals.slice(0, 3).map((goal) => (
              <GoalCard key={goal.id} goal={goal} />
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
