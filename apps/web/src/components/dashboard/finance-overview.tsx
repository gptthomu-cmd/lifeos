"use client";

import * as React from "react";
import Link from "next/link";
import { Plus, Shield, Wallet } from "lucide-react";
import { financeApi, type ApiFinanceSummary } from "@/lib/api";
import { useAppState } from "@/components/providers/app-state-provider";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ProgressBar } from "@/components/ui/progress";
import { EmptyState } from "@/components/ui/empty-state";
import {
  ResponsiveTable,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from "@/components/ui/table";
import { SectionHeader } from "@/components/dashboard/section-header";
import { FinanceBarChart } from "@/components/charts/finance-bar-chart";
import { formatINR } from "@/lib/utils";

export function FinanceOverview() {
  const {
    authUser,
    activeWorkspaceId,
    dataVersion,
    transactions,
    activeWorkspace,
    openQuickCreate,
  } = useAppState();
  const [dbSummary, setDbSummary] = React.useState<ApiFinanceSummary | null>(null);

  React.useEffect(() => {
    if (!authUser || !activeWorkspaceId) {
      setDbSummary(null);
      return;
    }
    void financeApi
      .summary(activeWorkspaceId)
      .then(setDbSummary)
      .catch(() => setDbSummary(null));
  }, [authUser, activeWorkspaceId, dataVersion]);

  const income = dbSummary
    ? Number(dbSummary.monthly_income)
    : transactions
        .filter((t) => t.type === "income")
        .reduce((sum, t) => sum + t.amountInr, 0);
  const expenses = dbSummary
    ? Number(dbSummary.monthly_expenses)
    : transactions
        .filter((t) => t.type === "expense")
        .reduce((sum, t) => sum + t.amountInr, 0);
  const balance = dbSummary ? Number(dbSummary.total_balance) : income - expenses;
  const budgetPct = dbSummary
    ? dbSummary.budget_utilization_pct
    : income > 0
    ? Math.min(100, Math.round((expenses / income) * 100))
    : 0;

  return (
    <Card>
      <CardHeader>
        <div className="w-full">
          <SectionHeader
            title={
              activeWorkspace === "personal"
                ? "Personal Finance (INR ₹)"
                : "Business Finance (INR ₹)"
            }
            subtitle={
              authUser
                ? "Exact-decimal workspace ledger backed by database"
                : "Sign in for database persistence, or test session preview"
            }
            icon={Wallet}
            href="/finance"
            action={
              authUser ? (
                <Link href="/finance/transactions">
                  <Button variant="outline" size="sm">
                    <Plus className="h-3.5 w-3.5" />
                    Ledger
                  </Button>
                </Link>
              ) : (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => openQuickCreate("transaction")}
                >
                  <Plus className="h-3.5 w-3.5" />
                  Prototype Entry
                </Button>
              )
            }
          />
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border-subtle bg-bg-secondary px-3 py-2 text-xs">
          <span className="flex items-center gap-2 text-text-secondary">
            <Shield className="h-3.5 w-3.5 text-accent-teal" />
            <span>
              Viewing{" "}
              <strong className="text-text-primary">
                {activeWorkspace === "personal" ? "Personal" : "Business"}
              </strong>{" "}
              records only. Manual accounts &amp; entries; no bank auto-connections.
            </span>
          </span>
          <Badge tone={authUser ? "teal" : "gold"}>
            {authUser ? "DB Active (INR)" : "Preview"}
          </Badge>
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <div className="rounded-lg border border-border-subtle bg-bg-secondary p-3">
            <p className="text-[11px] text-text-secondary">Total Balance</p>
            <p className="mt-1 text-sm font-semibold tabular-nums text-accent-gold">
              {formatINR(balance)}
            </p>
          </div>
          <div className="rounded-lg border border-border-subtle bg-bg-secondary p-3">
            <p className="text-[11px] text-text-secondary">Monthly Income</p>
            <p className="mt-1 text-sm font-semibold tabular-nums text-accent-teal">
              {formatINR(income)}
            </p>
          </div>
          <div className="rounded-lg border border-border-subtle bg-bg-secondary p-3">
            <p className="text-[11px] text-text-secondary">Monthly Expenses</p>
            <p className="mt-1 text-sm font-semibold tabular-nums text-text-primary">
              {formatINR(expenses)}
            </p>
          </div>
          <div className="rounded-lg border border-border-subtle bg-bg-secondary p-3">
            <p className="text-[11px] text-text-secondary">Budget Utilization</p>
            <p className="mt-1 text-sm font-semibold tabular-nums text-accent-cyan">
              {budgetPct}%
            </p>
          </div>
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between text-xs text-text-secondary">
            <span>Budget Utilization</span>
            <span className="tabular-nums">{budgetPct}%</span>
          </div>
          <ProgressBar
            value={budgetPct}
            tone={budgetPct > 85 ? "gold" : "teal"}
            label="Budget utilization"
          />
        </div>

        {dbSummary ? (
          dbSummary.recent_transactions.length === 0 ? (
            <EmptyState
              icon={Wallet}
              title="No transactions recorded yet"
              description="Add an account and record your first INR (₹) transaction in the Finance ledger."
            />
          ) : (
            <div className="space-y-4">
              <FinanceBarChart
                income={income}
                expenses={expenses}
                savings={Number(dbSummary.monthly_savings)}
              />
              <ResponsiveTable>
                <TableHead>
                  <TableRow>
                    <TableHeaderCell>Description</TableHeaderCell>
                    <TableHeaderCell>Category</TableHeaderCell>
                    <TableHeaderCell>Date</TableHeaderCell>
                    <TableHeaderCell className="text-right">Amount</TableHeaderCell>
                  </TableRow>
                </TableHead>
                <tbody>
                  {dbSummary.recent_transactions.slice(0, 5).map((tx) => (
                    <TableRow key={tx.id}>
                      <TableCell className="font-medium">
                        {tx.description}
                        {tx.is_reversed ? " (Reversed)" : ""}
                      </TableCell>
                      <TableCell className="text-text-secondary">
                        {tx.category}
                      </TableCell>
                      <TableCell className="text-text-secondary">{tx.tx_date}</TableCell>
                      <TableCell
                        className={`text-right font-semibold tabular-nums ${
                          tx.transaction_type === "income" ||
                          tx.transaction_type === "refund"
                            ? "text-accent-teal"
                            : "text-text-primary"
                        }`}
                      >
                        {tx.transaction_type === "income" ||
                        tx.transaction_type === "refund"
                          ? "+"
                          : "-"}
                        {formatINR(Number(tx.amount))}
                      </TableCell>
                    </TableRow>
                  ))}
                </tbody>
              </ResponsiveTable>
            </div>
          )
        ) : transactions.length === 0 ? (
          <EmptyState
            icon={Wallet}
            title="No financial entries recorded"
            description="Sign in to use persistent accounts & ledgers, or add a session preview INR entry."
            actionLabel="Add Prototype Transaction"
            onAction={() => openQuickCreate("transaction")}
          />
        ) : (
          <div className="space-y-4">
            <FinanceBarChart income={income} expenses={expenses} savings={balance} />
          </div>
        )}
      </CardContent>
    </Card>
  );
}
