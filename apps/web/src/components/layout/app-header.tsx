"use client";

import * as React from "react";
import Link from "next/link";
import { Bot, Menu, Moon, PanelLeft, Search, Sun } from "lucide-react";
import { useAppState } from "@/components/providers/app-state-provider";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { WorkspaceSwitcher } from "@/components/layout/workspace-switcher";
import { NotificationMenu } from "@/components/layout/notification-menu";
import { UserMenu } from "@/components/layout/user-menu";
import { QuickActionMenu } from "@/components/dashboard/quick-action-menu";
import { ShortcutsModal } from "@/components/layout/shortcuts-modal";

export function AppHeader() {
  const {
    toggleSidebarCollapsed,
    setMobileSidebarOpen,
    setSearchOpen,
  } = useAppState();
  const [theme, setTheme] = React.useState<"dark" | "light">("dark");

  React.useEffect(() => {
    try {
      const saved = window.localStorage.getItem("thomu_ui_theme");
      if (saved === "light" || saved === "dark") setTheme(saved);
    } catch {
      // ignore
    }
  }, []);

  const toggleTheme = () => {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    document.documentElement.dataset.theme = next;
    try {
      window.localStorage.setItem("thomu_ui_theme", next);
    } catch {
      // ignore
    }
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-2 border-b border-border-subtle/80 bg-bg-secondary/80 px-3 backdrop-blur-xl sm:px-5">
      {/* Left: Mobile Drawer Trigger / Desktop Collapse + Breadcrumbs */}
      <div className="flex min-w-0 items-center gap-2.5">
        <button
          type="button"
          onClick={() => setMobileSidebarOpen(true)}
          aria-label="Open navigation menu"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border-subtle bg-bg-card text-text-secondary hover:border-accent-cyan/40 hover:text-text-primary lg:hidden"
        >
          <Menu className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={toggleSidebarCollapsed}
          aria-label="Toggle sidebar width"
          className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border-subtle bg-bg-card text-text-secondary hover:border-accent-cyan/40 hover:text-text-primary lg:flex"
        >
          <PanelLeft className="h-4 w-4" />
        </button>

        <div className="min-w-0">
          <Breadcrumbs />
        </div>
      </div>

      {/* Centre: Global Search */}
      <div className="hidden max-w-sm flex-1 md:block">
        <button
          type="button"
          onClick={() => setSearchOpen(true)}
          className="flex h-9 w-full items-center justify-between rounded-lg border border-border-subtle bg-bg-card px-3 text-xs text-text-secondary transition hover:border-accent-cyan/40 hover:text-text-primary"
        >
          <span className="flex items-center gap-2">
            <Search className="h-3.5 w-3.5 text-text-muted" />
            <span>Search pages, actions, session...</span>
          </span>
          <kbd className="rounded border border-border-subtle bg-bg-secondary px-1.5 py-0.5 text-[10px] text-text-muted">
            Ctrl K
          </kbd>
        </button>
      </div>

      {/* Right: Actions & Controls */}
      <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
        <button
          type="button"
          onClick={() => setSearchOpen(true)}
          aria-label="Search"
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-border-subtle bg-bg-card text-text-secondary hover:border-accent-cyan/40 hover:text-text-primary md:hidden"
        >
          <Search className="h-4 w-4" />
        </button>

        <QuickActionMenu />

        <button
          type="button"
          onClick={toggleTheme}
          aria-label="Toggle dark or light theme"
          title={`Switch to ${theme === "dark" ? "Light" : "Dark"} mode`}
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-border-subtle bg-bg-card text-text-secondary transition hover:border-accent-cyan/40 hover:text-text-primary"
        >
          {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>

        <ShortcutsModal />

        <Link
          href="/ai-assistant"
          aria-label="Open AI Assistant"
          title="AI Assistant (UI Preview)"
          className="hidden h-9 items-center gap-1.5 rounded-lg border border-border-subtle bg-bg-card px-2.5 text-xs font-medium text-accent-teal transition hover:border-accent-teal/50 sm:inline-flex"
        >
          <Bot className="h-3.5 w-3.5" />
          <span className="hidden xl:inline">AI</span>
        </Link>

        <NotificationMenu />
        <WorkspaceSwitcher />
        <UserMenu />
      </div>
    </header>
  );
}
