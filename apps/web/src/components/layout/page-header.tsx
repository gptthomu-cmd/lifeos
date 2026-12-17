import * as React from "react";
import { Badge } from "@/components/ui/badge";
import type { ModuleMaturity } from "@/config/navigation";

interface PageHeaderProps {
  title: string;
  description: string;
  maturity?: ModuleMaturity;
  targetStage?: string;
  actions?: React.ReactNode;
}

export function PageHeader({
  title,
  description,
  maturity = "prototype",
  targetStage,
  actions,
}: PageHeaderProps) {
  const badgeTone =
    maturity === "active"
      ? "teal"
      : maturity === "prototype"
      ? "cyan"
      : "gold";

  const badgeText =
    maturity === "active"
      ? "Active"
      : maturity === "prototype"
      ? `Stage 2 Prototype${targetStage ? ` • DB in ${targetStage}` : ""}`
      : `Planned • ${targetStage ?? "Future Stage"}`;

  return (
    <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border-subtle pb-5">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="text-xl font-semibold tracking-tight text-text-primary sm:text-2xl">
            {title}
          </h1>
          <Badge tone={badgeTone}>{badgeText}</Badge>
        </div>
        <p className="mt-1.5 max-w-2xl text-sm text-text-secondary">
          {description}
        </p>
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}
