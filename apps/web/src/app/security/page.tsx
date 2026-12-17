"use client";

import { KeyRound, Lock, ShieldCheck } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { BackendStatusCard } from "@/components/backend-status-card";

const SECURITY_CONTROLS = [
  {
    title: "Personal & Business Workspace Separation",
    status: "UI Enforced (DB in Stage 3)",
    detail:
      "Personal and Business prototype states are filtered by workspace today and will enforce backend workspace_id authorization in Stage 3.",
  },
  {
    title: "Secret Hygiene & Environment Isolation",
    status: "Active",
    detail:
      "Only template files (.env.example) are tracked in Git. Real .env and .env.local files are excluded via .gitignore.",
  },
  {
    title: "Browser Storage Restraint",
    status: "Active",
    detail:
      "Only non-sensitive UI preferences (sidebar width and active workspace label) are saved in localStorage; no credentials or financial records are stored.",
  },
];

export default function SecurityPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Security Centre"
        description="Privacy-first controls, workspace boundaries, and secret hygiene status."
        maturity="active"
      />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {SECURITY_CONTROLS.map((ctrl) => (
          <Card key={ctrl.title}>
            <CardHeader>
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-accent-teal" />
                <CardTitle>{ctrl.title}</CardTitle>
              </div>
              <Badge tone="teal">{ctrl.status}</Badge>
            </CardHeader>
            <CardContent className="text-xs leading-relaxed text-text-secondary">
              {ctrl.detail}
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-accent-gold" />
            <CardTitle>Stage 3–8 Security Roadmap</CardTitle>
          </div>
          <Badge tone="gold">
            <Lock className="h-3 w-3" />
            Planned
          </Badge>
        </CardHeader>
        <CardContent className="text-xs leading-relaxed text-text-secondary">
          Authentication, password hashing, protected sessions, API rate limiting,
          audit logs, automated PostgreSQL backups, and Tailscale private Ubuntu
          networking are scheduled across Stages 3, 7, and 8.
        </CardContent>
      </Card>

      <BackendStatusCard />
    </div>
  );
}
