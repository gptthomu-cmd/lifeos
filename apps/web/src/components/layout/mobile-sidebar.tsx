"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { X } from "lucide-react";
import { NAV_GROUPS } from "@/config/navigation";
import { useAppState } from "@/components/providers/app-state-provider";
import { cn } from "@/lib/utils";

export function MobileSidebar() {
  const pathname = usePathname();
  const { mobileSidebarOpen, setMobileSidebarOpen, activeWorkspace, backend } =
    useAppState();

  React.useEffect(() => {
    setMobileSidebarOpen(false);
  }, [pathname, setMobileSidebarOpen]);

  React.useEffect(() => {
    if (!mobileSidebarOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileSidebarOpen(false);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [mobileSidebarOpen, setMobileSidebarOpen]);

  if (!mobileSidebarOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex lg:hidden"
      role="dialog"
      aria-modal="true"
      aria-label="Mobile navigation drawer"
    >
      <div
        className="fixed inset-0 bg-black/70 backdrop-blur-[2px]"
        onClick={() => setMobileSidebarOpen(false)}
      />

      <aside className="relative z-10 flex h-full w-72 max-w-[85vw] flex-col border-r border-border-subtle bg-bg-secondary shadow-2xl">
        <div className="flex h-16 items-center justify-between border-b border-border-subtle px-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-accent-cyan/40 bg-bg-card text-xs font-bold text-accent-cyan">
              TL
            </span>
            <div>
              <p className="text-sm font-semibold text-text-primary">THOMU LIFE OS</p>
              <p className="text-[10px] uppercase tracking-[0.16em] text-accent-gold">
                {activeWorkspace === "personal" ? "Personal" : "Business"} Workspace
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setMobileSidebarOpen(false)}
            aria-label="Close navigation menu"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-border-subtle bg-bg-card text-text-secondary hover:text-text-primary"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
          {NAV_GROUPS.map((group) => (
            <div key={group.id}>
              <p className="mb-1.5 px-2.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-text-muted">
                {group.label}
              </p>
              <ul className="space-y-0.5">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const isActive = pathname === item.href;
                  const isPlanned = item.maturity === "planned";

                  return (
                    <li key={item.id}>
                      <Link
                        href={item.href}
                        onClick={() => setMobileSidebarOpen(false)}
                        aria-current={isActive ? "page" : undefined}
                        className={cn(
                          "flex min-h-[40px] items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors",
                          isActive
                            ? "border border-accent-cyan/35 bg-accent-cyan/10 text-accent-cyan"
                            : "border border-transparent text-text-secondary hover:bg-bg-card hover:text-text-primary"
                        )}
                      >
                        <Icon className="h-4 w-4 shrink-0" />
                        <span className="flex-1 truncate">{item.label}</span>
                        {isPlanned ? (
                          <span className="rounded bg-bg-elevated px-1.5 py-0.5 text-[10px] text-text-muted">
                            Soon
                          </span>
                        ) : null}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        <div className="border-t border-border-subtle p-3">
          <div className="flex items-center gap-2 rounded-lg border border-border-subtle bg-bg-card px-3 py-2 text-xs text-text-secondary">
            <span
              className={cn(
                "h-2 w-2 rounded-full",
                backend.status === "connected"
                  ? "bg-accent-teal"
                  : backend.status === "checking"
                  ? "animate-pulse bg-accent-cyan"
                  : "bg-status-danger"
              )}
            />
            <span>
              Backend:{" "}
              {backend.status === "connected"
                ? "Connected"
                : backend.status === "checking"
                ? "Checking..."
                : "Offline"}
            </span>
          </div>
        </div>
      </aside>
    </div>
  );
}
