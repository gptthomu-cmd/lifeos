"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { NAV_GROUPS } from "@/config/navigation";
import { useAppState } from "@/components/providers/app-state-provider";
import { cn } from "@/lib/utils";

export function AppSidebar() {
  const pathname = usePathname();
  const { sidebarCollapsed, toggleSidebarCollapsed, backend, activeWorkspace } =
    useAppState();

  return (
    <aside
      aria-label="Primary sidebar navigation"
      className={cn(
        "hidden lg:flex lg:flex-col lg:shrink-0 border-r border-border-subtle/80 bg-bg-secondary/85 backdrop-blur-xl transition-all duration-200",
        sidebarCollapsed ? "lg:w-[76px]" : "lg:w-64"
      )}
    >
      {/* Brand Bar */}
      <div className="flex h-16 items-center justify-between border-b border-border-subtle px-3.5">
        <Link
          href="/"
          className="flex items-center gap-2.5 overflow-hidden rounded-lg px-1 py-1"
          title="THOMU Life OS"
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-accent-cyan/40 bg-bg-card text-xs font-bold tracking-wider text-accent-cyan shadow-glowCyan">
            TL
          </span>
          {!sidebarCollapsed ? (
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold tracking-wide text-text-primary">
                THOMU LIFE OS
              </p>
              <p className="truncate text-[10px] uppercase tracking-[0.16em] text-accent-gold">
                {activeWorkspace === "personal" ? "Personal OS" : "Business OS"}
              </p>
            </div>
          ) : null}
        </Link>

        <button
          type="button"
          onClick={toggleSidebarCollapsed}
          aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          title={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-border-subtle bg-bg-card text-text-secondary transition hover:border-accent-cyan/40 hover:text-accent-cyan"
        >
          {sidebarCollapsed ? (
            <ChevronRight className="h-3.5 w-3.5" />
          ) : (
            <ChevronLeft className="h-3.5 w-3.5" />
          )}
        </button>
      </div>

      {/* Navigation Groups */}
      <nav className="flex-1 space-y-5 overflow-y-auto px-2.5 py-4">
        {NAV_GROUPS.map((group) => (
          <div key={group.id}>
            {!sidebarCollapsed ? (
              <p className="mb-1.5 px-2.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-text-muted">
                {group.label}
              </p>
            ) : (
              <div className="mx-auto mb-2 h-px w-6 bg-border-subtle" />
            )}

            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const isActive = pathname === item.href;
                const isPlanned = item.maturity === "planned";

                return (
                  <li key={item.id} className="group relative">
                    <Link
                      href={item.href}
                      title={
                        sidebarCollapsed
                          ? `${item.label}${isPlanned ? ` (${item.targetStage})` : ""}`
                          : undefined
                      }
                      aria-current={isActive ? "page" : undefined}
                      className={cn(
                        "relative flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-[13px] font-medium transition-colors duration-150",
                        sidebarCollapsed && "justify-center px-2",
                        isActive
                          ? "text-accent-cyan"
                          : "text-text-secondary hover:bg-bg-card/80 hover:text-text-primary"
                      )}
                    >
                      {isActive && (
                        <motion.span
                          layoutId="sidebar-active-pill"
                          transition={{ type: "spring", stiffness: 360, damping: 30 }}
                          className="absolute inset-0 rounded-xl border border-accent-cyan/35 bg-accent-cyan/10 shadow-[0_0_16px_rgba(34,211,238,0.12)]"
                        />
                      )}
                      <Icon
                        strokeWidth={1.85}
                        className={cn(
                          "relative z-10 h-4 w-4 shrink-0 transition-transform duration-150 group-hover:scale-105",
                          isActive
                            ? "text-accent-cyan"
                            : isPlanned
                            ? "text-text-muted group-hover:text-text-secondary"
                            : "text-text-secondary group-hover:text-text-primary"
                        )}
                      />

                      {!sidebarCollapsed ? (
                        <>
                          <span className="relative z-10 flex-1 truncate">{item.label}</span>
                          {isPlanned ? (
                            <span className="relative z-10 rounded bg-bg-elevated px-1.5 py-0.5 text-[10px] font-normal text-text-muted">
                              Soon
                            </span>
                          ) : null}
                        </>
                      ) : null}
                    </Link>

                    {/* Collapsed mode tooltip */}
                    {sidebarCollapsed ? (
                      <span
                        role="tooltip"
                        className="pointer-events-none absolute left-full top-1/2 z-40 ml-2.5 hidden -translate-y-1/2 whitespace-nowrap rounded-md border border-border-subtle bg-bg-elevated px-2.5 py-1 text-xs font-medium text-text-primary shadow-lg group-hover:block"
                      >
                        {item.label}
                        {isPlanned ? ` • ${item.targetStage}` : ""}
                      </span>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* Footer Connection Indicator */}
      <div className="border-t border-border-subtle p-3">
        <Link
          href="/integrations"
          title="Inspect FastAPI Backend Status"
          className={cn(
            "flex items-center gap-2.5 rounded-lg border border-border-subtle bg-bg-card px-2.5 py-2 text-xs transition hover:border-accent-cyan/40",
            sidebarCollapsed && "justify-center px-2"
          )}
        >
          <span
            className={cn(
              "h-2 w-2 shrink-0 rounded-full",
              backend.status === "connected"
                ? "bg-accent-teal"
                : backend.status === "checking"
                ? "animate-pulse bg-accent-cyan"
                : "bg-status-danger"
            )}
          />
          {!sidebarCollapsed ? (
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium text-text-primary">
                FastAPI{" "}
                {backend.status === "connected"
                  ? "Connected"
                  : backend.status === "checking"
                  ? "Checking..."
                  : "Offline"}
              </p>
              <p className="truncate text-[10px] text-text-muted">Supabase + FastAPI • v1.1</p>
            </div>
          ) : null}
        </Link>
      </div>
    </aside>
  );
}
