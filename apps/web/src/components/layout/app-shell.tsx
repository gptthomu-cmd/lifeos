"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Lock } from "lucide-react";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { MobileSidebar } from "@/components/layout/mobile-sidebar";
import { MobileBottomNav } from "@/components/layout/mobile-bottom-nav";
import { AppHeader } from "@/components/layout/app-header";
import { PageTransition } from "@/components/providers/motion-provider";
import { GlobalSearch } from "@/components/layout/global-search";
import { QuickCreateModal } from "@/components/dashboard/quick-create-modal";
import { useAppState } from "@/components/providers/app-state-provider";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { authLoading, authUser } = useAppState();
  const isAuthRoute =
    pathname === "/login" ||
    pathname === "/register" ||
    pathname === "/auth/callback";
  const isPublicMarketingRoute =
    pathname === "/features" ||
    pathname === "/privacy" ||
    pathname === "/terms" ||
    pathname === "/app" ||
    (pathname === "/" && !authLoading && !authUser);

  React.useEffect(() => {
    try {
      const t = window.localStorage.getItem("thomu_ui_theme");
      const a = window.localStorage.getItem("thomu_ui_accent");
      if (t === "light" || t === "dark") {
        document.documentElement.dataset.theme = t;
      }
      if (a === "cyan" || a === "teal" || a === "gold") {
        document.documentElement.dataset.accent = a;
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  if (isPublicMarketingRoute) {
    return <>{children}</>;
  }

  if (isAuthRoute) {
    return (
      <div className="relative flex min-h-screen w-full flex-col overflow-x-hidden bg-bg-primary text-text-primary">
        <div
          aria-hidden
          className="pointer-events-none fixed inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,rgba(34,211,238,0.1),transparent_55%)]"
        />
        <header className="flex h-16 items-center justify-between border-b border-border-subtle/80 bg-bg-secondary/85 px-4 backdrop-blur-xl sm:px-8">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-accent-cyan/40 bg-bg-card text-xs font-bold text-accent-cyan shadow-[0_0_16px_rgba(34,211,238,0.18)]">
              TL
            </span>
            <div>
              <p className="text-sm font-semibold tracking-tight text-text-primary">
                THOMU LIFE OS
              </p>
              <p className="text-[10px] uppercase tracking-[0.16em] text-text-muted">
                Personal + Business OS
              </p>
            </div>
          </Link>
          <div className="flex items-center gap-2">
            <Link
              href="/universe"
              className="hidden rounded-lg border border-border-subtle bg-bg-card px-3 py-1.5 text-xs font-medium text-text-secondary transition hover:border-accent-cyan/40 hover:text-text-primary sm:inline-flex"
            >
              3D Universe
            </Link>
            <Link
              href="/"
              className="rounded-lg border border-border-subtle bg-bg-card px-3 py-1.5 text-xs font-medium text-text-secondary transition hover:border-accent-cyan/40 hover:text-text-primary"
            >
              Home
            </Link>
          </div>
        </header>

        <main className="flex flex-1 items-center justify-center px-4 py-8 sm:px-6">
          <div className="w-full max-w-md">{children}</div>
        </main>
      </div>
    );
  }

  return (
    <div className="relative flex min-h-screen w-full bg-bg-primary text-text-primary">
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 -z-10 bg-[radial-gradient(ellipse_at_top_right,rgba(34,211,238,0.05),transparent_50%)]"
      />
      <AppSidebar />
      <MobileSidebar />

      <div className="flex min-w-0 flex-1 flex-col">
        <AppHeader />
        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 pb-24 pt-5 sm:px-6 lg:px-8 lg:pb-8 lg:pt-6">
          {!authLoading && !authUser ? (
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-accent-cyan/30 bg-bg-secondary px-4 py-2.5 text-xs">
              <span className="flex items-center gap-2 text-text-secondary">
                <Lock className="h-3.5 w-3.5 shrink-0 text-accent-cyan" />
                <span>
                  You are viewing the local UI preview. Sign in or create an account
                  to save records to the database.
                </span>
              </span>
              <div className="flex items-center gap-2">
                <Link
                  href="/login"
                  className="rounded-md border border-border-subtle bg-bg-card px-2.5 py-1 font-medium text-text-primary hover:border-accent-cyan/40"
                >
                  Sign In
                </Link>
                <Link
                  href="/register"
                  className="rounded-md bg-accent-cyan px-2.5 py-1 font-semibold text-bg-primary hover:bg-accent-cyan/90"
                >
                  Create Account
                </Link>
              </div>
            </div>
          ) : null}

          <PageTransition>{children}</PageTransition>
        </main>
      </div>

      <MobileBottomNav />
      <GlobalSearch />
      <QuickCreateModal />
    </div>
  );
}
