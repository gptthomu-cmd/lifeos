import * as React from "react";
import type { LucideIcon } from "lucide-react";
import { AlertTriangle, Clock, Loader2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  className?: string;
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  actionLabel,
  onAction,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-xl border border-dashed border-border-subtle bg-bg-secondary/60 px-5 py-8 text-center",
        className
      )}
    >
      <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-border-subtle bg-bg-card text-accent-cyan">
        <Icon className="h-5 w-5" />
      </div>
      <p className="mt-3 text-sm font-medium text-text-primary">{title}</p>
      <p className="mt-1 max-w-md text-xs leading-relaxed text-text-secondary">
        {description}
      </p>
      {actionLabel && onAction ? (
        <Button variant="outline" size="sm" onClick={onAction} className="mt-4">
          {actionLabel}
        </Button>
      ) : null}
    </div>
  );
}

export function LoadingState({ message = "Loading..." }: { message?: string }) {
  return (
    <div className="flex items-center gap-2.5 rounded-xl border border-border-subtle bg-bg-secondary px-4 py-5 text-sm text-text-secondary">
      <Loader2 className="h-4 w-4 animate-spin text-accent-cyan" />
      <span>{message}</span>
    </div>
  );
}

export function ErrorState({
  title = "Something went wrong",
  message,
  onRetry,
}: {
  title?: string;
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div className="rounded-xl border border-status-danger/35 bg-status-danger/10 p-4">
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-status-danger" />
        <div className="flex-1">
          <p className="text-sm font-medium text-text-primary">{title}</p>
          <p className="mt-1 text-xs text-text-secondary">{message}</p>
          {onRetry ? (
            <Button variant="outline" size="sm" onClick={onRetry} className="mt-3">
              Retry
            </Button>
          ) : null}
        </div>
      </div>
    </div>
  );
}

export function ComingSoon({
  title,
  targetStage,
  description,
  capabilities = [],
}: {
  title: string;
  targetStage: string;
  description: string;
  capabilities?: string[];
}) {
  return (
    <div className="rounded-xl border border-border-subtle bg-bg-card p-6 shadow-panel">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-subtle pb-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-accent-gold/30 bg-bg-secondary text-accent-gold">
            <Clock className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-text-primary">{title}</h2>
            <p className="text-xs text-text-secondary">Planned module — not yet backed by database persistence</p>
          </div>
        </div>
        <Badge tone="gold">Coming in {targetStage}</Badge>
      </div>

      <p className="mt-4 text-sm leading-relaxed text-text-secondary">{description}</p>

      {capabilities.length > 0 ? (
        <div className="mt-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-text-muted">
            Planned Capabilities
          </p>
          <ul className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {capabilities.map((cap) => (
              <li
                key={cap}
                className="flex items-center gap-2 rounded-lg border border-border-subtle bg-bg-secondary px-3 py-2 text-xs text-text-primary"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-accent-cyan" />
                {cap}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
