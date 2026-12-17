"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { findNavItemByPath } from "@/config/navigation";

export function Breadcrumbs() {
  const pathname = usePathname();
  const current = findNavItemByPath(pathname);

  return (
    <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs">
      <Link
        href="/"
        className="hidden font-medium text-text-secondary transition hover:text-accent-cyan sm:inline"
      >
        THOMU Life OS
      </Link>
      {current ? (
        <>
          <ChevronRight className="hidden h-3.5 w-3.5 text-text-muted sm:inline" />
          <span className="hidden text-text-muted md:inline">{current.group}</span>
          <ChevronRight className="hidden h-3.5 w-3.5 text-text-muted md:inline" />
          <span className="truncate font-semibold text-text-primary">
            {current.label}
          </span>
        </>
      ) : (
        <>
          <ChevronRight className="hidden h-3.5 w-3.5 text-text-muted sm:inline" />
          <span className="truncate font-semibold text-text-primary">Workspace</span>
        </>
      )}
    </nav>
  );
}
