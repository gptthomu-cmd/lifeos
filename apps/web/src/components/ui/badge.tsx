import * as React from "react";
import { cn } from "@/lib/utils";

type BadgeTone =
  | "default"
  | "cyan"
  | "teal"
  | "gold"
  | "success"
  | "warning"
  | "danger"
  | "muted";

const TONE_CLASSES: Record<BadgeTone, string> = {
  default: "border-border-subtle bg-bg-secondary text-text-secondary",
  cyan: "border-accent-cyan/35 bg-accent-cyan/10 text-accent-cyan",
  teal: "border-accent-teal/35 bg-accent-teal/10 text-accent-teal",
  gold: "border-accent-gold/40 bg-accent-gold/10 text-accent-gold",
  success: "border-status-success/40 bg-status-success/10 text-status-success",
  warning: "border-status-warning/40 bg-status-warning/10 text-status-warning",
  danger: "border-status-danger/40 bg-status-danger/10 text-status-danger",
  muted: "border-border-subtle bg-bg-elevated text-text-muted",
};

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
}

export function Badge({ className, tone = "default", ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium leading-4",
        TONE_CLASSES[tone],
        className
      )}
      {...props}
    />
  );
}
