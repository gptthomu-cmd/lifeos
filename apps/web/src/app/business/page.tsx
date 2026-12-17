"use client";

import { Briefcase, Lock, Plus } from "lucide-react";
import { useAppState } from "@/components/providers/app-state-provider";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ProjectsPanel } from "@/components/dashboard/projects-panel";
import { FinanceOverview } from "@/components/dashboard/finance-overview";

export default function BusinessPage() {
  const { activeWorkspace, setActiveWorkspace, openQuickCreate } = useAppState();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Business Dashboard"
        description="Dedicated Business OS command surface separated from personal life & personal finance records."
        maturity="prototype"
        targetStage="Stage 4+"
        actions={
          activeWorkspace === "business" ? (
            <Button
              variant="primary"
              size="sm"
              onClick={() => openQuickCreate("project")}
            >
              <Plus className="h-3.5 w-3.5" />
              New Business Project
            </Button>
          ) : undefined
        }
      />

      {activeWorkspace !== "business" ? (
        <Card className="border-accent-gold/35">
          <CardContent className="flex flex-wrap items-center justify-between gap-4 pt-5">
            <div className="flex items-start gap-3">
              <Lock className="mt-0.5 h-4 w-4 shrink-0 text-accent-gold" />
              <div>
                <p className="text-sm font-semibold text-text-primary">
                  Business Workspace Not Active
                </p>
                <p className="mt-0.5 text-xs text-text-secondary">
                  You are currently viewing Personal Workspace. Switch to Business
                  Workspace to work with business projects and business INR records.
                </p>
              </div>
            </div>
            <Button
              variant="gold"
              size="sm"
              onClick={() => setActiveWorkspace("business")}
            >
              <Briefcase className="h-3.5 w-3.5" />
              Switch to Business Workspace
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <ProjectsPanel />
          <FinanceOverview />
        </div>
      )}
    </div>
  );
}
