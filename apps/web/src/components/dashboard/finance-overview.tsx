"use client";

import { Plus, Shield, Wallet } from "lucide-react";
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
  const { transactions, activeWorkspace, openQuickCreate } = useAppState();

  const income = transactions
    .filter((t) => t.type === "income")
    .reduce((sum, t) => sum + t.amountInr, 0);
  const expenses = transactions
    .filter((t) => t.type === "expense")
    .reduce((sum, t) => sum + t.amountInr, 0);
  const balance = income - expenses;
  const budgetPct = income > 0 ? Math.min(100, Math.round((expenses / income) * 100)) : 0;

  return (
    <Card>
      <CardHeader>
        <div className="w-full">
          <SectionHeader
            title={
              activeWorkspace === "personal"
                ? "Personal Finance Preview (INR ₹)"
                : "Business Finance Preview (INR ₹)"
            }
            subtitle="Workspace-isolated ledger prototype • Real exact-decimal DB arrives in Stage 5"
            icon={Wallet}
            href="/finance"
            action={
              <Button
                variant="outline"
                size="sm"
                onClick={() => openQuickCreate("transaction")}
              >
                <Plus className="h-3.5 w-3.5" />
                Record Prototype Entry
              </Button>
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
              records only. No bank integrations or automated payments enabled.
            </span>
          </span>
          <Badge tone="gold">Stage 2 Prototype</Badge>
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <div className="rounded-lg border border-border-subtle bg-bg-secondary p-3">
            <p className="text-[11px] text-text-secondary">Net Balance</p>
            <p className="mt-1 text-sm font-semibold tabular-nums text-accent-gold">
              {formatINR(balance)}
            </p>
          </div>
          <div className="rounded-lg border border-border-subtle bg-bg-secondary p-3">
            <p className="text-[11px] text-text-secondary">Income</p>
            <p className="mt-1 text-sm font-semibold tabular-nums text-accent-teal">
              {formatINR(income)}
            </p>
          </div>
          <div className="rounded-lg border border-border-subtle bg-bg-secondary p-3">
            <p className="text-[11px] text-text-secondary">Expenses</p>
            <p className="mt-1 text-sm font-semibold tabular-nums text-text-primary">
              {formatINR(expenses)}
            </p>
          </div>
          <div className="rounded-lg border border-border-subtle bg-bg-secondary p-3">
            <p className="text-[11px] text-text-secondary">Outflow Ratio</p>
            <p className="mt-1 text-sm font-semibold tabular-nums text-accent-cyan">
              {budgetPct}%
            </p>
          </div>
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between text-xs text-text-secondary">
            <span>Income vs Outflow Utilization</span>
            <span className="tabular-nums">{budgetPct}%</span>
          </div>
          <ProgressBar
            value={budgetPct}
            tone={budgetPct > 85 ? "gold" : "teal"}
            label="Outflow ratio"
          />
        </div>

        {transactions.length === 0 ? (
          <EmptyState
            icon={Wallet}
            title="No financial entries recorded"
            description="No fake figures are displayed. Add a prototype INR (₹) transaction to test calculations and chart rendering for this session."
            actionLabel="Add Prototype Transaction"
            onAction={() => openQuickCreate("transaction")}
          />
        ) : (
          <div className="space-y-4">
            <FinanceBarChart
              income={income}
              expenses={expenses}
              savings={balance}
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
                {transactions.slice(0, 5).map((tx) => (
                  <TableRow key={tx.id}>
                    <TableCell className="font-medium">{tx.description}</TableCell>
                    <TableCell className="text-text-secondary">
                      {tx.category}
                    </TableCell>
                    <TableCell className="text-text-secondary">{tx.date}</TableCell>
                    <TableCell
                      className={`text-right font-semibold tabular-nums ${
                        tx.type === "income"
                          ? "text-accent-teal"
                          : "text-text-primary"
                      }`}
                    >
                      {tx.type === "income" ? "+" : "-"}
                      {formatINR(tx.amountInr)}
                    </TableCell>
                  </TableRow>
                ))}
              </tbody>
            </ResponsiveTable>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
