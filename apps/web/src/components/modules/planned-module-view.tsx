"use client";

import Link from "next/link";
import { Lock } from "lucide-react";
import { findNavItemByPath } from "@/config/navigation";
import { useAppState } from "@/components/providers/app-state-provider";
import { PageHeader } from "@/components/layout/page-header";
import { ComingSoon } from "@/components/ui/empty-state";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export function PlannedModuleView({ href }: { href: string }) {
  const item = findNavItemByPath(href);
  const { activeWorkspace, setActiveWorkspace } = useAppState();

  if (!item) {
    return (
      <ComingSoon
        title="Planned Module"
        targetStage="Future Stage"
        description="This module is scheduled for a future development stage."
      />
    );
  }

  const scopeMismatch =
    (item.workspaceScope === "personal" && activeWorkspace !== "personal") ||
    (item.workspaceScope === "business" && activeWorkspace !== "business");

  return (
    <div className="space-y-6">
      <PageHeader
        title={item.label}
        description={item.description}
        maturity={item.maturity}
        targetStage={item.targetStage}
        actions={
          <Link href="/">
            <Button variant="outline" size="sm">
              Back to Dashboard
            </Button>
          </Link>
        }
      />

      {scopeMismatch ? (
        <Card className="border-accent-gold/35">
          <CardContent className="flex flex-wrap items-center justify-between gap-4 pt-5">
            <div className="flex items-start gap-3">
              <Lock className="mt-0.5 h-4 w-4 shrink-0 text-accent-gold" />
              <div>
                <p className="text-sm font-semibold text-text-primary">
                  Workspace Separation Notice
                </p>
                <p className="mt-0.5 text-xs text-text-secondary">
                  {item.label} belongs to the{" "}
                  <strong className="text-text-primary">
                    {item.workspaceScope}
                  </strong>{" "}
                  workspace. Personal and business data remain separated.
                </p>
              </div>
            </div>
            <Button
              variant="gold"
              size="sm"
              onClick={() =>
                setActiveWorkspace(
                  item.workspaceScope === "business" ? "business" : "personal"
                )
              }
            >
              Switch to{" "}
              {item.workspaceScope === "business" ? "Business" : "Personal"} Workspace
            </Button>
          </CardContent>
        </Card>
      ) : null}

      <ComingSoon
        title={item.label}
        targetStage={item.targetStage}
        description={item.description}
        capabilities={item.plannedCapabilities ?? []}
      />
    </div>
  );
}
