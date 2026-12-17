import * as React from "react";
import Link from "next/link";
import type { LucideIcon } from "lucide-react";

interface SectionHeaderProps {
  title: string;
  subtitle?: string;
  icon?: LucideIcon;
  href?: string;
  hrefLabel?: string;
  action?: React.ReactNode;
}

export function SectionHeader({
  title,
  subtitle,
  icon: Icon,
  href,
  hrefLabel = "Open",
  action,
}: SectionHeaderProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div className="flex items-center gap-2.5">
        {Icon ? (
          <span className="flex h-7 w-7 items-center justify-center rounded-md border border-border-subtle bg-bg-secondary text-accent-cyan">
            <Icon className="h-3.5 w-3.5" />
          </span>
        ) : null}
        <div>
          <h2 className="text-sm font-semibold text-text-primary">{title}</h2>
          {subtitle ? (
            <p className="text-xs text-text-secondary">{subtitle}</p>
          ) : null}
        </div>
      </div>

      <div className="flex items-center gap-2">
        {action}
        {href ? (
          <Link
            href={href}
            className="text-xs font-medium text-accent-cyan transition hover:underline"
          >
            {hrefLabel} →
          </Link>
        ) : null}
      </div>
    </div>
  );
}
