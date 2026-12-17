"use client";

import * as React from "react";
import Link from "next/link";
import {
  Bot,
  Gauge,
  Landmark,
  PiggyBank,
  ReceiptIndianRupee,
  TrendingUp,
} from "lucide-react";
import {
  financeApi,
  type ApiAiCfoInsights,
  type ApiFinanceSummary,
} from "@/lib/api";
import { useAppState } from "@/components/providers/app-state-provider";
import { PageHeader } from "@/components/layout/page-header";
import { FinanceOverview } from "@/components/dashboard/finance-overview";
import { StatCard } from "@/components/dashboard/stat-card";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatINR } from "@/lib/utils";

export default function FinancePage() {
  const { authUser, activeWorkspaceId, activeWorkspace, dataVersion } =
    useAppState();
  const [summary, setSummary] = React.useState<ApiFinanceSummary | null>(null);
  const [cfo, setCfo] = React.useState<ApiAiCfoInsights | null>(null);

  React.useEffect(() => {
    if (!authUser || !activeWorkspaceId) {
      setSummary(null);
      setCfo(null);
      return;
    }
    void financeApi.summary(activeWorkspaceId).then(setSummary).catch(() => {});
    void financeApi.aiCfoInsights(activeWorkspaceId).then(setCfo).catch(() => {});
  }, [authUser, activeWorkspaceId, dataVersion]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Financial Dashboard"
        description={`INR (₹) exact-decimal intelligence scoped strictly to your ${activeWorkspace} workspace.`}
        maturity={authUser ? "active" : "prototype"}
        targetStage="Stage 5"
        actions={
          <div className="flex flex-wrap gap-2">
            <Link href="/finance/accounts">
              <Button variant="outline" size="sm">
                <Landmark className="h-3.5 w-3.5" />
                Accounts
              </Button>
            </Link>
            <Link href="/finance/transactions">
              <Button variant="primary" size="sm">
                <ReceiptIndianRupee className="h-3.5 w-3.5" />
                Transactions
              </Button>
            </Link>
            <Link href="/finance/budgets">
              <Button variant="outline" size="sm">
                <Gauge className="h-3.5 w-3.5" />
                Budgets
              </Button>
            </Link>
            <Link href="/finance/savings">
              <Button variant="outline" size="sm">
                <PiggyBank className="h-3.5 w-3.5" />
                Savings
              </Button>
            </Link>
            <Link href="/finance/wealth">
              <Button variant="outline" size="sm">
                <TrendingUp className="h-3.5 w-3.5" />
                Wealth
              </Button>
            </Link>
          </div>
        }
      />

      {summary ? (
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            title="Available Balance"
            value={formatINR(Number(summary.total_balance))}
            context={`${summary.accounts_count} active account(s)`}
            icon={Landmark}
            tone="gold"
          />
          <StatCard
            title="Net Cash Flow"
            value={formatINR(Number(summary.net_cash_flow))}
            context={`Savings rate: ${summary.savings_rate_pct}%`}
            icon={TrendingUp}
            tone="teal"
          />
          <StatCard
            title="Budget Utilization"
            value={`${summary.budget_utilization_pct}%`}
            context={`${summary.budgets_count} active budget(s)`}
            icon={Gauge}
            tone="cyan"
          />
          <StatCard
            title="Emergency Fund"
            value={`${summary.emergency_fund_progress_pct}%`}
            context={`${summary.savings_goals_count} savings goal(s)`}
            icon={PiggyBank}
            tone="gold"
          />
        </div>
      ) : null}

      <FinanceOverview />

      {cfo ? (
        <Card className="border-accent-cyan/25">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Bot className="h-4 w-4 text-accent-cyan" />
              <CardTitle>AI CFO Foundation Insights</CardTitle>
            </div>
            <Badge tone="cyan">Advisory Only</Badge>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            {cfo.top_spending_category ? (
              <p className="text-text-secondary">
                Top monthly expense category:{" "}
                <strong className="text-text-primary">
                  {cfo.top_spending_category}
                </strong>
              </p>
            ) : null}
            {cfo.budget_alerts.map((alert) => (
              <div
                key={alert}
                className="rounded-lg border border-status-warning/35 bg-status-warning/10 p-2.5 text-status-warning"
              >
                {alert}
              </div>
            ))}
            {cfo.unusual_transactions.map((u) => (
              <div
                key={u}
                className="rounded-lg border border-accent-gold/35 bg-accent-gold/10 p-2.5 text-accent-gold"
              >
                {u}
              </div>
            ))}
            <ul className="space-y-1.5 text-text-secondary">
              {cfo.suggestions.map((s) => (
                <li
                  key={s}
                  className="rounded-lg border border-border-subtle bg-bg-secondary px-3 py-2"
                >
                  {s}
                </li>
              ))}
            </ul>
            <p className="text-[11px] text-text-muted">{cfo.disclaimer}</p>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
