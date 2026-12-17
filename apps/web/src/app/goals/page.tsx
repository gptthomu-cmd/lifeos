"use client";

import * as React from "react";
import { Plus, Target } from "lucide-react";
import { useAppState } from "@/components/providers/app-state-provider";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { GoalCard } from "@/components/dashboard/goals-panel";
import { cn } from "@/lib/utils";

export default function GoalsPage() {
  const { goals, openQuickCreate, activeWorkspace } = useAppState();
  const [horizon, setHorizon] = React.useState<"all" | "short" | "medium" | "long">(
    "all"
  );

  const filtered = goals.filter(
    (g) => horizon === "all" || g.horizon === horizon
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Goals"
        description={`Short-, medium-, and long-term outcomes for your ${activeWorkspace} workspace.`}
        maturity="prototype"
        targetStage="Stage 4"
        actions={
          <Button variant="primary" size="sm" onClick={() => openQuickCreate("goal")}>
            <Plus className="h-3.5 w-3.5" />
            Add Goal
          </Button>
        }
      />

      <div className="flex flex-wrap gap-2">
        {(["all", "short", "medium", "long"] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setHorizon(tab)}
            className={cn(
              "rounded-lg border px-3 py-1.5 text-xs font-medium capitalize transition",
              horizon === tab
                ? "border-accent-gold/45 bg-accent-gold/10 text-accent-gold"
                : "border-border-subtle bg-bg-card text-text-secondary hover:text-text-primary"
            )}
          >
            {tab === "all" ? "All Horizons" : `${tab}-term`}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Target}
          title="No goals in this view"
          description="Create a prototype goal with a target date and initial milestone summary."
          actionLabel="Add Goal"
          onAction={() => openQuickCreate("goal")}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filtered.map((goal) => (
            <GoalCard key={goal.id} goal={goal} />
          ))}
        </div>
      )}
    </div>
  );
}
