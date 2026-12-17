"use client";

import * as React from "react";
import { Cpu } from "lucide-react";
import { aiApi, type ApiAgentDef } from "@/lib/api";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default function AIAgentsPage() {
  const [agents, setAgents] = React.useState<ApiAgentDef[]>([]);

  React.useEffect(() => {
    void aiApi.agents().then(setAgents).catch(() => {});
  }, []);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Specialized AI Agents"
        description="14 modular agent configurations orchestrated through one central permission-checked AI Gateway."
        maturity="active"
      />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {agents.map((agent) => (
          <Card key={agent.key}>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Cpu className="h-4 w-4 text-accent-cyan" />
                <CardTitle>{agent.name}</CardTitle>
              </div>
              <Badge
                tone={
                  agent.max_permission === "READ"
                    ? "teal"
                    : agent.max_permission === "SUGGEST"
                    ? "cyan"
                    : "gold"
                }
              >
                Max: {agent.max_permission}
              </Badge>
            </CardHeader>
            <CardContent className="space-y-2.5 text-xs">
              <p className="text-text-secondary">{agent.purpose}</p>
              <div className="flex flex-wrap gap-1.5">
                {agent.supported_tools.map((tool) => (
                  <Badge key={tool} tone="default">
                    {tool}
                  </Badge>
                ))}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
