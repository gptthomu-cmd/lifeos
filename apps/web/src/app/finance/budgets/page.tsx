"use client";

import { Gauge, Plus } from "lucide-react";
import { useAppState } from "@/components/providers/app-state-provider";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatINR } from "@/lib/utils";

export default function BudgetsPage() {
  const { transactions, openQuickCreate, activeWorkspace } = useAppState();
  const totalExpenses = transactions
    .filter((t) => t.type === "expense")
    .reduce((sum, t) => sum + t.amountInr, 0);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Budgets"
        description={`Monthly category budgets for ${activeWorkspace} workspace (Stage 5 PostgreSQL foundation).`}
        maturity="prototype"
        targetStage="Stage 5"
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={() => openQuickCreate("transaction")}
          >
            <Plus className="h-3.5 w-3.5" />
            Record Expense (₹)
          </Button>
        }
      />

      <Card>
        <CardHeader>
          <CardTitle>
            Session Outflow Total: {formatINR(totalExpenses)}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <EmptyState
            icon={Gauge}
            title="Category budget caps arrive in Stage 5"
            description="Once PostgreSQL financial tables are active, you will be able to define monthly INR limits per category and track real utilization."
          />
        </CardContent>
      </Card>
    </div>
  );
}
