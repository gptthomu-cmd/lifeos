"use client";

import { Briefcase, CheckCircle2, Lock, User } from "lucide-react";
import { useAppState } from "@/components/providers/app-state-provider";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export default function WorkspacesPage() {
  const { activeWorkspace, setActiveWorkspace } = useAppState();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Workspaces"
        description="Isolated Personal and Business environments. Real PostgreSQL row-level isolation via workspace_id arrives in Stage 3."
        maturity="prototype"
        targetStage="Stage 3"
      />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Card
          className={
            activeWorkspace === "personal" ? "border-accent-cyan/50" : undefined
          }
        >
          <CardHeader>
            <div className="flex items-center gap-2.5">
              <User className="h-4 w-4 text-accent-cyan" />
              <CardTitle>Personal Workspace</CardTitle>
            </div>
            {activeWorkspace === "personal" ? (
              <Badge tone="cyan">
                <CheckCircle2 className="h-3 w-3" />
                Active
              </Badge>
            ) : null}
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-xs leading-relaxed text-text-secondary">
              Manages personal tasks, habits, wellness, goals, and personal INR
              finances separately from business operations.
            </p>
            <Button
              variant={activeWorkspace === "personal" ? "secondary" : "primary"}
              size="sm"
              disabled={activeWorkspace === "personal"}
              onClick={() => setActiveWorkspace("personal")}
            >
              {activeWorkspace === "personal"
                ? "Currently Active"
                : "Activate Personal Workspace"}
            </Button>
          </CardContent>
        </Card>

        <Card
          className={
            activeWorkspace === "business" ? "border-accent-gold/50" : undefined
          }
        >
          <CardHeader>
            <div className="flex items-center gap-2.5">
              <Briefcase className="h-4 w-4 text-accent-gold" />
              <CardTitle>Business Workspace</CardTitle>
            </div>
            {activeWorkspace === "business" ? (
              <Badge tone="gold">
                <CheckCircle2 className="h-3 w-3" />
                Active
              </Badge>
            ) : null}
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-xs leading-relaxed text-text-secondary">
              Dedicated to ventures, operations, business projects, and business INR
              accounting without mixing personal entries.
            </p>
            <Button
              variant={activeWorkspace === "business" ? "secondary" : "gold"}
              size="sm"
              disabled={activeWorkspace === "business"}
              onClick={() => setActiveWorkspace("business")}
            >
              {activeWorkspace === "business"
                ? "Currently Active"
                : "Activate Business Workspace"}
            </Button>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="flex items-start gap-3 pt-5 text-xs text-text-secondary">
          <Lock className="mt-0.5 h-4 w-4 shrink-0 text-accent-teal" />
          <p>
            <strong className="text-text-primary">Architecture Rule:</strong>{" "}
            Frontend workspace switching is for Stage 2 UI organization only. In
            Stage 3, every database query will enforce{" "}
            <code className="rounded bg-bg-secondary px-1 py-0.5 text-accent-cyan">
              workspace_id
            </code>{" "}
            authorization on the FastAPI backend.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
