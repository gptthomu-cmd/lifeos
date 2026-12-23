"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bot, CheckSquare, LayoutDashboard, Menu, Plus, Wallet } from "lucide-react";
import { useAppState } from "@/components/providers/app-state-provider";
import { cn } from "@/lib/utils";

const MOBILE_ITEMS = [
  { href: "/", label: "Home", icon: LayoutDashboard },
  { href: "/tasks", label: "Tasks", icon: CheckSquare },
  { href: "/finance", label: "Finance", icon: Wallet },
  { href: "/ai-assistant", label: "AI", icon: Bot },
] as const;

export function MobileBottomNav() {
  const pathname = usePathname();
  const { setMobileSidebarOpen, openQuickCreate } = useAppState();

  return (
    <>
      {/* Mobile Floating Quick-Action Button */}
      <button
        type="button"
        onClick={() => openQuickCreate("task")}
        aria-label="Quick create action"
        className="fixed bottom-20 right-4 z-30 flex h-12 w-12 items-center justify-center rounded-full bg-accent-cyan text-bg-primary shadow-glowCyan transition-transform hover:scale-105 active:scale-95 lg:hidden"
      >
        <Plus className="h-5 w-5" />
      </button>

      <nav
        aria-label="Mobile quick navigation"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-border-subtle bg-bg-secondary/95 backdrop-blur-md lg:hidden"
      >
        <div className="mx-auto grid max-w-md grid-cols-5 px-1 pb-[max(0.35rem,env(safe-area-inset-bottom))] pt-1.5">
          {MOBILE_ITEMS.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-lg px-1 text-[11px] font-medium transition-colors active:scale-95",
                  active
                    ? "text-accent-cyan"
                    : "text-text-secondary hover:text-text-primary"
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}

          <button
            type="button"
            onClick={() => setMobileSidebarOpen(true)}
            aria-label="Open full module menu"
            className="flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-lg px-1 text-[11px] font-medium text-text-secondary transition-colors hover:text-text-primary active:scale-95"
          >
            <Menu className="h-4 w-4 shrink-0" />
            <span>Menu</span>
          </button>
        </div>
      </nav>
    </>
  );
}
