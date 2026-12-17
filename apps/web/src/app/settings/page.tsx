"use client";

import { useAppState } from "@/components/providers/app-state-provider";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { BackendStatusCard } from "@/components/backend-status-card";

export default function SettingsPage() {
  const {
    activeWorkspace,
    setActiveWorkspace,
    sidebarCollapsed,
    setSidebarCollapsed,
  } = useAppState();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings"
        description="Configure non-sensitive interface preferences and verify local API connectivity."
        maturity="active"
      />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Default Workspace View</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap items-center gap-2">
            <Button
              variant={activeWorkspace === "personal" ? "primary" : "outline"}
              size="sm"
              onClick={() => setActiveWorkspace("personal")}
            >
              Personal Workspace
            </Button>
            <Button
              variant={activeWorkspace === "business" ? "gold" : "outline"}
              size="sm"
              onClick={() => setActiveWorkspace("business")}
            >
              Business Workspace
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Desktop Sidebar Layout</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap items-center gap-2">
            <Button
              variant={!sidebarCollapsed ? "primary" : "outline"}
              size="sm"
              onClick={() => setSidebarCollapsed(false)}
            >
              Expanded (Icons + Labels)
            </Button>
            <Button
              variant={sidebarCollapsed ? "primary" : "outline"}
              size="sm"
              onClick={() => setSidebarCollapsed(true)}
            >
              Collapsed (Icon Rail)
            </Button>
          </CardContent>
        </Card>
      </div>

      <BackendStatusCard />
    </div>
  );
}
