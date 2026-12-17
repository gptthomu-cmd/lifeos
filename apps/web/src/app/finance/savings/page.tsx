"use client";

import * as React from "react";
import { PiggyBank, Plus } from "lucide-react";
import { financeApi, type ApiSavingsGoal } from "@/lib/api";
import { useAppState } from "@/components/providers/app-state-provider";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FieldLabel, Input, Select } from "@/components/ui/input";
import { ProgressBar } from "@/components/ui/progress";
import { EmptyState, LoadingState } from "@/components/ui/empty-state";
import { formatINR } from "@/lib/utils";

export default function FinanceSavingsPage() {
  const { authUser, activeWorkspaceId, notifyDataChanged } = useAppState();
  const [goals, setGoals] = React.useState<ApiSavingsGoal[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [name, setName] = React.useState("");
  const [goalType, setGoalType] = React.useState("emergency_fund");
  const [target, setTarget] = React.useState("");
  const [contribByGoal, setContribByGoal] = React.useState<Record<string, string>>({});

  const load = React.useCallback(async () => {
    if (!authUser || !activeWorkspaceId) return;
    setLoading(true);
    try {
      setGoals(await financeApi.listSavingsGoals(activeWorkspaceId));
    } finally {
      setLoading(false);
    }
  }, [authUser, activeWorkspaceId]);

  React.useEffect(() => {
    void load();
  }, [load]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeWorkspaceId || !name.trim() || Number(target) <= 0) return;
    await financeApi.createSavingsGoal(activeWorkspaceId, {
      name: name.trim(),
      goal_type: goalType,
      target_amount: target,
    });
    setName("");
    setTarget("");
    notifyDataChanged();
    await load();
  };

  const handleContribute = async (goalId: string) => {
    if (!activeWorkspaceId) return;
    const amt = contribByGoal[goalId];
    if (!amt || Number(amt) <= 0) return;
    await financeApi.contributeSavings(activeWorkspaceId, goalId, { amount: amt });
    setContribByGoal((prev) => ({ ...prev, [goalId]: "" }));
    notifyDataChanged();
    await load();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Savings Goals"
        description="Emergency fund, gear, vehicle, education, and business capital reserves in INR (₹)."
        maturity={authUser ? "active" : "prototype"}
        targetStage="Stage 5"
      />

      {!authUser ? (
        <EmptyState
          icon={PiggyBank}
          title="Sign in to track savings goals"
          description="Savings goals and contributions are saved per workspace."
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-4">
            <CardHeader>
              <CardTitle>New Savings Goal</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleCreate} className="space-y-3">
                <div>
                  <FieldLabel htmlFor="sg-name">Goal Name</FieldLabel>
                  <Input
                    id="sg-name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g., 6-Month Emergency Fund"
                    className="mt-1"
                  />
                </div>
                <div>
                  <FieldLabel htmlFor="sg-type">Type</FieldLabel>
                  <Select
                    id="sg-type"
                    value={goalType}
                    onChange={(e) => setGoalType(e.target.value)}
                    className="mt-1"
                  >
                    <option value="emergency_fund">Emergency Fund</option>
                    <option value="gear">Gear Fund</option>
                    <option value="vehicle">Vehicle Fund</option>
                    <option value="education">Education Fund</option>
                    <option value="business_capital">Business Capital</option>
                    <option value="custom">Custom</option>
                  </Select>
                </div>
                <div>
                  <FieldLabel htmlFor="sg-target">Target Amount (₹)</FieldLabel>
                  <Input
                    id="sg-target"
                    type="number"
                    step="0.01"
                    value={target}
                    onChange={(e) => setTarget(e.target.value)}
                    className="mt-1"
                  />
                </div>
                <Button type="submit" variant="primary" className="w-full">
                  <Plus className="h-4 w-4" />
                  Create Savings Goal
                </Button>
              </form>
            </CardContent>
          </Card>

          <div className="space-y-3 lg:col-span-8">
            {loading && goals.length === 0 ? (
              <LoadingState message="Loading savings goals..." />
            ) : goals.length === 0 ? (
              <EmptyState
                icon={PiggyBank}
                title="No savings goals yet"
                description="Define your emergency fund or capital target."
              />
            ) : (
              goals.map((g) => (
                <Card key={g.id}>
                  <CardContent className="space-y-3 pt-5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-text-primary">{g.name}</p>
                      <Badge tone="gold">{g.progress_pct}%</Badge>
                    </div>
                    <ProgressBar value={g.progress_pct} tone="gold" label={g.name} />
                    <p className="text-xs text-text-secondary">
                      {formatINR(Number(g.current_amount))} saved of{" "}
                      {formatINR(Number(g.target_amount))}
                    </p>
                    <div className="flex gap-2">
                      <Input
                        type="number"
                        step="0.01"
                        value={contribByGoal[g.id] ?? ""}
                        onChange={(e) =>
                          setContribByGoal((prev) => ({
                            ...prev,
                            [g.id]: e.target.value,
                          }))
                        }
                        placeholder="Add contribution (₹)"
                        className="h-8 text-xs"
                      />
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => void handleContribute(g.id)}
                      >
                        Contribute
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
