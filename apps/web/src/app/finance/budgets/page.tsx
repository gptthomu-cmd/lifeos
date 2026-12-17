"use client";

import * as React from "react";
import { Gauge, Plus } from "lucide-react";
import { financeApi, type ApiBudget } from "@/lib/api";
import { useAppState } from "@/components/providers/app-state-provider";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FieldError, FieldLabel, Input } from "@/components/ui/input";
import { ProgressBar } from "@/components/ui/progress";
import { EmptyState, LoadingState } from "@/components/ui/empty-state";
import { formatINR } from "@/lib/utils";

export default function BudgetsPage() {
  const { authUser, activeWorkspaceId, activeWorkspace, notifyDataChanged } =
    useAppState();
  const [budgets, setBudgets] = React.useState<ApiBudget[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [name, setName] = React.useState("");
  const [category, setCategory] = React.useState("General");
  const [limitAmount, setLimitAmount] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);

  const load = React.useCallback(async () => {
    if (!authUser || !activeWorkspaceId) return;
    setLoading(true);
    try {
      setBudgets(await financeApi.listBudgets(activeWorkspaceId));
    } finally {
      setLoading(false);
    }
  }, [authUser, activeWorkspaceId]);

  React.useEffect(() => {
    void load();
  }, [load]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeWorkspaceId) return;
    if (!name.trim() || Number(limitAmount) <= 0) {
      setError("Budget name and positive limit are required.");
      return;
    }
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), 1)
      .toISOString()
      .slice(0, 10);
    const end = new Date(now.getFullYear(), now.getMonth() + 1, 0)
      .toISOString()
      .slice(0, 10);
    setError(null);
    await financeApi.createBudget(activeWorkspaceId, {
      name: name.trim(),
      period_type: "monthly",
      category: category.trim() || "General",
      limit_amount: limitAmount,
      start_date: start,
      end_date: end,
      alert_threshold_pct: 80,
    });
    setName("");
    setLimitAmount("");
    notifyDataChanged();
    await load();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Budgets"
        description={`Monthly category budgets & alert thresholds for ${activeWorkspace} workspace.`}
        maturity={authUser ? "active" : "prototype"}
        targetStage="Stage 5"
      />

      {!authUser ? (
        <EmptyState
          icon={Gauge}
          title="Sign in to create category budgets"
          description="Budgets compute real spent vs remaining balances from workspace transactions."
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-4">
            <CardHeader>
              <CardTitle>Create Monthly Budget</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleCreate} className="space-y-3">
                <div>
                  <FieldLabel htmlFor="b-name">Budget Name</FieldLabel>
                  <Input
                    id="b-name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g., Monthly Dining"
                    className="mt-1"
                  />
                </div>
                <div>
                  <FieldLabel htmlFor="b-cat">Expense Category</FieldLabel>
                  <Input
                    id="b-cat"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="mt-1"
                  />
                </div>
                <div>
                  <FieldLabel htmlFor="b-limit">Monthly Limit (₹)</FieldLabel>
                  <Input
                    id="b-limit"
                    type="number"
                    step="0.01"
                    value={limitAmount}
                    onChange={(e) => setLimitAmount(e.target.value)}
                    className="mt-1"
                  />
                </div>
                <FieldError message={error} />
                <Button type="submit" variant="primary" className="w-full">
                  <Plus className="h-4 w-4" />
                  Save Budget
                </Button>
              </form>
            </CardContent>
          </Card>

          <div className="space-y-3 lg:col-span-8">
            {loading && budgets.length === 0 ? (
              <LoadingState message="Loading budgets..." />
            ) : budgets.length === 0 ? (
              <EmptyState
                icon={Gauge}
                title="No budgets created yet"
                description="Create a monthly category cap to track spending utilization."
              />
            ) : (
              budgets.map((b) => (
                <Card key={b.id}>
                  <CardContent className="space-y-2.5 pt-5">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-text-primary">
                          {b.name}
                        </p>
                        <p className="text-xs text-text-secondary">
                          Category: {b.category} • Remaining{" "}
                          {formatINR(Number(b.remaining_amount))}
                        </p>
                      </div>
                      <Badge tone={b.alert_triggered ? "warning" : "teal"}>
                        {b.utilization_pct}% used
                      </Badge>
                    </div>
                    <ProgressBar
                      value={b.utilization_pct}
                      tone={b.alert_triggered ? "gold" : "teal"}
                      label={b.name}
                    />
                    <p className="text-[11px] text-text-muted">
                      {formatINR(Number(b.spent_amount))} spent of{" "}
                      {formatINR(Number(b.limit_amount))}
                    </p>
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
