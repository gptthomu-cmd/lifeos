"use client";

import * as React from "react";
import { Compass, Info } from "lucide-react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { intelligenceApi, type ApiScenario } from "@/lib/api";
import { formatINR } from "@/lib/utils";
import { useAppState } from "@/components/providers/app-state-provider";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/empty-state";

export default function FutureSimulatorPage() {
  const { authUser, activeWorkspaceId } = useAppState();
  const [name, setName] = React.useState("12M Savings & Runway Check");
  const [scenarioType, setScenarioType] = React.useState("savings_projection");
  const [horizonMonths, setHorizonMonths] = React.useState("12");
  const [startingBal, setStartingBal] = React.useState("100000");
  const [income, setIncome] = React.useState("80000");
  const [expense, setExpense] = React.useState("45000");
  const [contribution, setContribution] = React.useState("10000");
  const [bestGrowth, setBestGrowth] = React.useState("10");
  const [downShock, setDownShock] = React.useState("20");
  const [targetAmt, setTargetAmt] = React.useState("500000");

  const [activeScenario, setActiveScenario] = React.useState<ApiScenario | null>(null);
  const [savedList, setSavedList] = React.useState<ApiScenario[]>([]);
  const [busy, setBusy] = React.useState(false);

  const loadScenarios = React.useCallback(async () => {
    if (!activeWorkspaceId || !authUser) return;
    const rows = await intelligenceApi.listScenarios(activeWorkspaceId);
    setSavedList(rows);
    if (rows.length > 0 && !activeScenario) {
      setActiveScenario(rows[0]);
    }
  }, [activeWorkspaceId, authUser, activeScenario]);

  React.useEffect(() => {
    loadScenarios().catch(() => {});
  }, [loadScenarios]);

  const handleRun = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeWorkspaceId) return;
    setBusy(true);
    try {
      const res = await intelligenceApi.runSimulator(activeWorkspaceId, {
        name: name.trim() || "Scenario",
        scenario_type: scenarioType,
        horizon_months: Number(horizonMonths) || 12,
        starting_balance_inr: startingBal || "0",
        monthly_income_inr: income || "0",
        monthly_expense_inr: expense || "0",
        monthly_contribution_inr: contribution || "0",
        best_case_growth_pct: bestGrowth || "0",
        downside_shock_pct: downShock || "0",
        target_amount_inr: targetAmt ? targetAmt : null,
        save_scenario: true,
      });
      setActiveScenario(res);
      const rows = await intelligenceApi.listScenarios(activeWorkspaceId);
      setSavedList(rows);
    } finally {
      setBusy(false);
    }
  };

  const chartData =
    activeScenario?.results.monthly_series.map((pt) => ({
      month: `M${pt.month}`,
      Best: Number(pt.best_case_inr),
      Base: Number(pt.base_case_inr),
      Downside: Number(pt.downside_inr),
    })) ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Future Simulator"
        description="Deterministic Best / Base / Downside scenario planner with explicit formulas and transparent limitations."
        maturity={authUser ? "active" : "prototype"}
        targetStage="Stage 10"
      />

      {!authUser ? (
        <EmptyState
          icon={Compass}
          title="Sign in to simulate scenarios"
          description="Scenario runs and assumptions are saved strictly inside your active workspace."
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <Card className="lg:col-span-1">
            <CardHeader>
              <CardTitle className="text-base">Scenario Assumptions</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleRun} className="space-y-3">
                <div>
                  <label className="text-xs text-text-secondary">Scenario Name</label>
                  <Input value={name} onChange={(e) => setName(e.target.value)} required />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-xs text-text-secondary">Type</label>
                    <Select value={scenarioType} onChange={(e) => setScenarioType(e.target.value)}>
                      <option value="savings_projection">Savings Projection</option>
                      <option value="budget_change">Budget Change</option>
                      <option value="goal_timeline">Goal Timeline</option>
                      <option value="business_runway">Business Runway</option>
                    </Select>
                  </div>
                  <div>
                    <label className="text-xs text-text-secondary">Months (1-60)</label>
                    <Input
                      type="number"
                      min={1}
                      max={60}
                      value={horizonMonths}
                      onChange={(e) => setHorizonMonths(e.target.value)}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-xs text-text-secondary">Start Balance (₹)</label>
                    <Input type="number" min={0} value={startingBal} onChange={(e) => setStartingBal(e.target.value)} />
                  </div>
                  <div>
                    <label className="text-xs text-text-secondary">Target (₹ optional)</label>
                    <Input type="number" min={0} value={targetAmt} onChange={(e) => setTargetAmt(e.target.value)} />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-xs text-text-secondary">Monthly Income (₹)</label>
                    <Input type="number" min={0} value={income} onChange={(e) => setIncome(e.target.value)} />
                  </div>
                  <div>
                    <label className="text-xs text-text-secondary">Monthly Expense (₹)</label>
                    <Input type="number" min={0} value={expense} onChange={(e) => setExpense(e.target.value)} />
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="text-xs text-text-secondary">Extra Add (₹)</label>
                    <Input type="number" min={0} value={contribution} onChange={(e) => setContribution(e.target.value)} />
                  </div>
                  <div>
                    <label className="text-xs text-text-secondary">Best +%</label>
                    <Input type="number" value={bestGrowth} onChange={(e) => setBestGrowth(e.target.value)} />
                  </div>
                  <div>
                    <label className="text-xs text-text-secondary">Down -%</label>
                    <Input type="number" min={0} max={90} value={downShock} onChange={(e) => setDownShock(e.target.value)} />
                  </div>
                </div>
                <Button type="submit" className="w-full" disabled={busy}>
                  {busy ? "Calculating..." : "Run & Save Scenario"}
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle className="text-base">
                {activeScenario ? activeScenario.name : "Projection Output"}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {!activeScenario ? (
                <p className="text-sm text-text-muted">
                  Enter your assumptions and run a scenario to inspect Best, Base, and Downside trajectories.
                </p>
              ) : (
                <>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div className="rounded-xl border border-accent-teal/30 bg-bg-secondary p-3">
                      <p className="text-xs text-text-secondary">Best Case (M{activeScenario.horizon_months})</p>
                      <p className="mt-1 text-lg font-semibold text-accent-teal">
                        {formatINR(Number(activeScenario.results.horizon_end_balance.best_case_inr))}
                      </p>
                    </div>
                    <div className="rounded-xl border border-accent-cyan/30 bg-bg-secondary p-3">
                      <p className="text-xs text-text-secondary">Base Case (M{activeScenario.horizon_months})</p>
                      <p className="mt-1 text-lg font-semibold text-accent-cyan">
                        {formatINR(Number(activeScenario.results.horizon_end_balance.base_case_inr))}
                      </p>
                    </div>
                    <div className="rounded-xl border border-accent-gold/30 bg-bg-secondary p-3">
                      <p className="text-xs text-text-secondary">Downside (M{activeScenario.horizon_months})</p>
                      <p className="mt-1 text-lg font-semibold text-accent-gold">
                        {formatINR(Number(activeScenario.results.horizon_end_balance.downside_inr))}
                      </p>
                    </div>
                  </div>

                  <div className="h-64 w-full rounded-xl border border-border-subtle bg-bg-secondary p-3">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={chartData}>
                        <CartesianGrid stroke="#29313A" strokeDasharray="3 3" />
                        <XAxis dataKey="month" stroke="#9AA6B2" fontSize={11} />
                        <YAxis stroke="#9AA6B2" fontSize={11} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: "#15191E",
                            borderColor: "#29313A",
                            color: "#F4F7FA",
                          }}
                        />
                        <Line type="monotone" dataKey="Best" stroke="#14B8A6" strokeWidth={2} dot={false} />
                        <Line type="monotone" dataKey="Base" stroke="#22D3EE" strokeWidth={2} dot={false} />
                        <Line type="monotone" dataKey="Downside" stroke="#D6B56D" strokeWidth={2} dot={false} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>

                  <div className="rounded-xl border border-border-subtle bg-bg-secondary p-3 text-xs text-text-secondary">
                    <div className="flex items-center gap-1.5 font-medium text-text-primary">
                      <Info className="h-3.5 w-3.5 text-accent-cyan" />
                      Formula &amp; Explicit Limitations
                    </div>
                    <p className="mt-1">{activeScenario.results.formula_summary}</p>
                    {activeScenario.results.base_target_reached_month !== null && (
                      <p className="mt-1 text-accent-teal">
                        Base case reaches target in Month {activeScenario.results.base_target_reached_month}.
                      </p>
                    )}
                    <ul className="mt-1 list-disc space-y-0.5 pl-4">
                      {activeScenario.results.limitations.map((l) => (
                        <li key={l}>{l}</li>
                      ))}
                    </ul>
                  </div>
                </>
              )}

              {savedList.length > 0 && (
                <div className="border-t border-border-subtle pt-3">
                  <p className="mb-2 text-xs font-medium text-text-secondary">Recent Saved Scenarios</p>
                  <div className="flex flex-wrap gap-2">
                    {savedList.slice(0, 6).map((s) => (
                      <button
                        key={s.id ?? s.name}
                        type="button"
                        onClick={() => setActiveScenario(s)}
                        className="rounded-lg border border-border-subtle bg-bg-secondary px-2.5 py-1 text-xs text-text-secondary hover:border-accent-cyan/50 hover:text-text-primary"
                      >
                        {s.name} <Badge tone="default">{s.horizon_months}M</Badge>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
