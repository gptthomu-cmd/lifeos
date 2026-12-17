"use client";

import * as React from "react";
import { Plus, ReceiptIndianRupee } from "lucide-react";
import { useAppState } from "@/components/providers/app-state-provider";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import {
  ResponsiveTable,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from "@/components/ui/table";
import { formatINR } from "@/lib/utils";
import { cn } from "@/lib/utils";

export default function TransactionsPage() {
  const { transactions, openQuickCreate, activeWorkspace } = useAppState();
  const [typeFilter, setTypeFilter] = React.useState<"all" | "income" | "expense">(
    "all"
  );

  const filtered = transactions.filter(
    (t) => typeFilter === "all" || t.type === typeFilter
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Transactions"
        description={`Session ledger for your ${activeWorkspace} workspace in INR (₹). Exact decimal persistence arrives in Stage 5.`}
        maturity="prototype"
        targetStage="Stage 5"
        actions={
          <Button
            variant="primary"
            size="sm"
            onClick={() => openQuickCreate("transaction")}
          >
            <Plus className="h-3.5 w-3.5" />
            Add Transaction
          </Button>
        }
      />

      <div className="flex gap-2">
        {(["all", "income", "expense"] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setTypeFilter(tab)}
            className={cn(
              "rounded-lg border px-3 py-1.5 text-xs font-medium capitalize transition",
              typeFilter === tab
                ? "border-accent-cyan/45 bg-accent-cyan/10 text-accent-cyan"
                : "border-border-subtle bg-bg-card text-text-secondary hover:text-text-primary"
            )}
          >
            {tab}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={ReceiptIndianRupee}
          title="No transactions recorded"
          description="Add a prototype income or expense transaction in INR (₹) to test table formatting and calculations."
          actionLabel="Record Transaction"
          onAction={() => openQuickCreate("transaction")}
        />
      ) : (
        <ResponsiveTable>
          <TableHead>
            <TableRow>
              <TableHeaderCell>Description</TableHeaderCell>
              <TableHeaderCell>Type</TableHeaderCell>
              <TableHeaderCell>Category</TableHeaderCell>
              <TableHeaderCell>Date</TableHeaderCell>
              <TableHeaderCell className="text-right">Amount (INR)</TableHeaderCell>
            </TableRow>
          </TableHead>
          <tbody>
            {filtered.map((tx) => (
              <TableRow key={tx.id}>
                <TableCell className="font-medium">{tx.description}</TableCell>
                <TableCell>
                  <Badge tone={tx.type === "income" ? "teal" : "default"}>
                    {tx.type}
                  </Badge>
                </TableCell>
                <TableCell className="text-text-secondary">{tx.category}</TableCell>
                <TableCell className="text-text-secondary">{tx.date}</TableCell>
                <TableCell
                  className={cn(
                    "text-right font-semibold tabular-nums",
                    tx.type === "income" ? "text-accent-teal" : "text-text-primary"
                  )}
                >
                  {tx.type === "income" ? "+" : "-"}
                  {formatINR(tx.amountInr)}
                </TableCell>
              </TableRow>
            ))}
          </tbody>
        </ResponsiveTable>
      )}
    </div>
  );
}
