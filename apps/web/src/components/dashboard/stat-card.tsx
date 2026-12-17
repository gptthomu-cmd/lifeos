import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface StatCardProps {
  title: string;
  value: string;
  context: string;
  icon: LucideIcon;
  tone?: "cyan" | "teal" | "gold" | "default";
}

const ICON_TONE = {
  cyan: "border-accent-cyan/30 text-accent-cyan bg-accent-cyan/10",
  teal: "border-accent-teal/30 text-accent-teal bg-accent-teal/10",
  gold: "border-accent-gold/35 text-accent-gold bg-accent-gold/10",
  default: "border-border-subtle text-text-secondary bg-bg-secondary",
};

export function StatCard({
  title,
  value,
  context,
  icon: Icon,
  tone = "default",
}: StatCardProps) {
  return (
    <div className="rounded-xl border border-border-subtle bg-bg-card p-4 shadow-panel transition-colors hover:border-border-subtle/80">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-xs font-medium text-text-secondary">{title}</p>
          <p className="mt-2 truncate text-xl font-semibold tabular-nums tracking-tight text-text-primary">
            {value}
          </p>
        </div>
        <div
          className={cn(
            "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border",
            ICON_TONE[tone]
          )}
        >
          <Icon className="h-4 w-4" />
        </div>
      </div>
      <p className="mt-2 truncate text-[11px] text-text-muted">{context}</p>
    </div>
  );
}
