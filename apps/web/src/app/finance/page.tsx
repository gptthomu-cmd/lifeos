"use client";

import { Plus } from "lucide-react";
import { useAppState } from "@/components/providers/app-state-provider";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { FinanceOverview } from "@/components/dashboard/finance-overview";

export default function FinancePage() {
  const { openQuickCreate, activeWorkspace } = useAppState();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Financial Dashboard"
        description={`INR (₹) financial overview scoped strictly to your ${activeWorkspace} workspace.`}
        maturity="prototype"
        targetStage="Stage 5"
        actions={
          <Button
            variant="primary"
            size="sm"
            onClick={() => openQuickCreate("transaction")}
          >
            <Plus className="h-3.5 w-3.5" />
            Record Transaction (₹)
          </Button>
        }
      />

      <FinanceOverview />
    </div>
  );
}
