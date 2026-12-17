"use client";

import * as React from "react";
import { Plug } from "lucide-react";
import { automationsApi, type ApiIntegrationConnection } from "@/lib/api";
import { useAppState } from "@/components/providers/app-state-provider";
import { PageHeader } from "@/components/layout/page-header";
import { BackendStatusCard } from "@/components/backend-status-card";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default function IntegrationsPage() {
  const { authUser, activeWorkspaceId } = useAppState();
  const [connectors, setConnectors] = React.useState<ApiIntegrationConnection[]>([]);

  React.useEffect(() => {
    if (!authUser || !activeWorkspaceId) {
      setConnectors([]);
      return;
    }
    void automationsApi.listIntegrations(activeWorkspaceId).then(setConnectors).catch(() => {});
  }, [authUser, activeWorkspaceId]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Integrations & System Health"
        description="Live backend diagnostics and optional connector registry (all external connectors remain unconfigured until explicitly connected)."
        maturity="active"
      />

      <BackendStatusCard />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {connectors.length > 0 ? (
          connectors.map((c) => (
            <Card key={c.provider}>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <Plug className="h-4 w-4 text-accent-cyan" />
                  <CardTitle>{c.display_name}</CardTitle>
                </div>
                <Badge tone={c.status === "configured" ? "teal" : "default"}>
                  {c.status}
                </Badge>
              </CardHeader>
              <CardContent className="text-xs text-text-secondary">
                Optional OAuth / webhook connector scoped to active workspace.
              </CardContent>
            </Card>
          ))
        ) : (
          <Card className="sm:col-span-2 lg:col-span-4">
            <CardContent className="pt-5 text-xs text-text-secondary">
              Sign in to inspect workspace connector statuses (Google Calendar, Google Drive, Gmail, GitHub, Notion, Telegram, Discord, Self-Hosted n8n).
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
