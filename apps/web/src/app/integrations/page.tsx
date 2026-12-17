"use client";

import { Bot, Database, Workflow } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { BackendStatusCard } from "@/components/backend-status-card";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default function IntegrationsPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Integrations & System Health"
        description="Live Stage 1 FastAPI backend verification and upcoming service connections."
        maturity="active"
      />

      <BackendStatusCard />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Database className="h-4 w-4 text-accent-cyan" />
              <CardTitle>PostgreSQL</CardTitle>
            </div>
            <Badge tone="gold">Stage 3</Badge>
          </CardHeader>
          <CardContent className="text-xs text-text-secondary">
            Primary relational database with Alembic migrations and workspace_id isolation.
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Bot className="h-4 w-4 text-accent-teal" />
              <CardTitle>Ollama Local AI</CardTitle>
            </div>
            <Badge tone="gold">Stage 6</Badge>
          </CardHeader>
          <CardContent className="text-xs text-text-secondary">
            Local inference runtime with Qwen-compatible gateway abstraction.
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Workflow className="h-4 w-4 text-accent-gold" />
              <CardTitle>Self-Hosted n8n</CardTitle>
            </div>
            <Badge tone="gold">Future Stage</Badge>
          </CardHeader>
          <CardContent className="text-xs text-text-secondary">
            Scheduled personal and business workflow automation over private Tailscale links.
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
