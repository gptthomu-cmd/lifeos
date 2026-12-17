"use client";

import * as React from "react";
import { Plus, TrendingUp } from "lucide-react";
import { financeApi, type ApiWealthSummary } from "@/lib/api";
import { useAppState } from "@/components/providers/app-state-provider";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FieldLabel, Input, Select } from "@/components/ui/input";
import { EmptyState, LoadingState } from "@/components/ui/empty-state";
import { formatINR } from "@/lib/utils";

export default function FinanceWealthPage() {
  const { authUser, activeWorkspaceId } = useAppState();
  const [wealth, setWealth] = React.useState<ApiWealthSummary | null>(null);
  const [loading, setLoading] = React.useState(false);
  const [assetName, setAssetName] = React.useState("");
  const [assetClass, setAssetClass] = React.useState("equity");
  const [assetVal, setAssetVal] = React.useState("");
  const [liabName, setLiabName] = React.useState("");
  const [liabVal, setLiabVal] = React.useState("");

  const load = React.useCallback(async () => {
    if (!authUser || !activeWorkspaceId) return;
    setLoading(true);
    try {
      setWealth(await financeApi.wealthSummary(activeWorkspaceId));
    } finally {
      setLoading(false);
    }
  }, [authUser, activeWorkspaceId]);

  React.useEffect(() => {
    void load();
  }, [load]);

  const addAsset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeWorkspaceId || !assetName.trim() || !assetVal) return;
    await financeApi.createWealthAsset(activeWorkspaceId, {
      name: assetName.trim(),
      asset_class: assetClass,
      valuation_source: "manual",
      current_value: assetVal,
    });
    setAssetName("");
    setAssetVal("");
    await load();
  };

  const addLiability = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeWorkspaceId || !liabName.trim() || !liabVal) return;
    await financeApi.createWealthLiability(activeWorkspaceId, {
      name: liabName.trim(),
      liability_type: "loan",
      balance_owed: liabVal,
    });
    setLiabName("");
    setLiabVal("");
    await load();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Wealth Overview"
        description="Assets, liabilities, and manual net worth tracking in INR (₹)."
        maturity={authUser ? "active" : "prototype"}
        targetStage="Stage 5"
      />

      {!authUser ? (
        <EmptyState
          icon={TrendingUp}
          title="Sign in to track net worth"
          description="Assets and liabilities are isolated by workspace."
        />
      ) : loading && !wealth ? (
        <LoadingState message="Calculating net worth..." />
      ) : wealth ? (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
            <Card>
              <CardContent className="pt-5">
                <p className="text-xs text-text-secondary">Account Cash</p>
                <p className="mt-1 text-lg font-semibold tabular-nums text-text-primary">
                  {formatINR(Number(wealth.total_account_cash))}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-5">
                <p className="text-xs text-text-secondary">Total Assets</p>
                <p className="mt-1 text-lg font-semibold tabular-nums text-accent-teal">
                  {formatINR(Number(wealth.total_assets))}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-5">
                <p className="text-xs text-text-secondary">Total Liabilities</p>
                <p className="mt-1 text-lg font-semibold tabular-nums text-status-danger">
                  {formatINR(Number(wealth.total_liabilities))}
                </p>
              </CardContent>
            </Card>
            <Card className="border-accent-gold/40">
              <CardContent className="pt-5">
                <p className="text-xs text-text-secondary">Net Worth</p>
                <p className="mt-1 text-lg font-semibold tabular-nums text-accent-gold">
                  {formatINR(Number(wealth.net_worth))}
                </p>
              </CardContent>
            </Card>
          </div>

          <p className="text-xs text-text-muted">{wealth.valuation_disclaimer}</p>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Assets &amp; Holdings</CardTitle>
                <Badge tone="teal">Manual Valuation</Badge>
              </CardHeader>
              <CardContent className="space-y-4">
                <form onSubmit={addAsset} className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  <div>
                    <FieldLabel htmlFor="wa-name">Asset Name</FieldLabel>
                    <Input
                      id="wa-name"
                      value={assetName}
                      onChange={(e) => setAssetName(e.target.value)}
                      placeholder="Nifty 50 Index"
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <FieldLabel htmlFor="wa-class">Class</FieldLabel>
                    <Select
                      id="wa-class"
                      value={assetClass}
                      onChange={(e) => setAssetClass(e.target.value)}
                      className="mt-1"
                    >
                      <option value="equity">Equity</option>
                      <option value="mutual_fund">Mutual Fund</option>
                      <option value="fixed_income">Fixed Income</option>
                      <option value="gold">Gold</option>
                      <option value="property">Property</option>
                      <option value="other">Other</option>
                    </Select>
                  </div>
                  <div>
                    <FieldLabel htmlFor="wa-val">Value (₹)</FieldLabel>
                    <div className="mt-1 flex gap-1.5">
                      <Input
                        id="wa-val"
                        type="number"
                        step="0.01"
                        value={assetVal}
                        onChange={(e) => setAssetVal(e.target.value)}
                      />
                      <Button type="submit" variant="primary" size="icon" aria-label="Add asset">
                        <Plus className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </form>

                <ul className="space-y-2">
                  {wealth.assets.map((a) => (
                    <li
                      key={a.id}
                      className="flex items-center justify-between rounded-lg border border-border-subtle bg-bg-secondary px-3 py-2 text-xs"
                    >
                      <span>
                        {a.name}{" "}
                        <span className="text-text-muted">({a.valuation_source})</span>
                      </span>
                      <span className="font-semibold tabular-nums text-accent-teal">
                        {formatINR(Number(a.current_value))}
                      </span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Liabilities</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <form onSubmit={addLiability} className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <div>
                    <FieldLabel htmlFor="wl-name">Liability Name</FieldLabel>
                    <Input
                      id="wl-name"
                      value={liabName}
                      onChange={(e) => setLiabName(e.target.value)}
                      placeholder="e.g., Equipment Loan"
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <FieldLabel htmlFor="wl-val">Balance Owed (₹)</FieldLabel>
                    <div className="mt-1 flex gap-1.5">
                      <Input
                        id="wl-val"
                        type="number"
                        step="0.01"
                        value={liabVal}
                        onChange={(e) => setLiabVal(e.target.value)}
                      />
                      <Button type="submit" variant="outline" size="icon" aria-label="Add liability">
                        <Plus className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </form>

                <ul className="space-y-2">
                  {wealth.liabilities.map((l) => (
                    <li
                      key={l.id}
                      className="flex items-center justify-between rounded-lg border border-border-subtle bg-bg-secondary px-3 py-2 text-xs"
                    >
                      <span>{l.name}</span>
                      <span className="font-semibold tabular-nums text-status-danger">
                        {formatINR(Number(l.balance_owed))}
                      </span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          </div>
        </div>
      ) : null}
    </div>
  );
}
