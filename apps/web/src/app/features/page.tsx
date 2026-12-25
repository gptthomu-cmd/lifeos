import Link from "next/link";
import type { Metadata } from "next";
import {
  Bot,
  Box,
  Brain,
  Briefcase,
  CheckSquare,
  Gamepad2,
  Layers,
  ShieldCheck,
  Users,
  Wallet,
} from "lucide-react";

export const metadata: Metadata = {
  title: "Features | THOMU Life OS",
  description:
    "Explore Personal OS, Business OS, AI CFO, Second Brain, 3D Universe, and Creator Studio modules.",
};

const CAPABILITIES = [
  {
    title: "Command Center",
    desc: "Separate Mobile and Desktop dashboards with customizable widgets, offline read snapshots, and Ctrl+K command palette.",
    icon: Layers,
    href: "/app",
  },
  {
    title: "Life Planner & Projects",
    desc: "Tasks, subtasks, dependencies, goals, milestones, habits, calendar blocks, and IDEA → IMPROVE project tracking.",
    icon: CheckSquare,
    href: "/projects",
  },
  {
    title: "AI CFO & Personal Finance",
    desc: "Exact Decimal INR (₹) ledger, CSV import preview, budgets, savings goals, and manual net worth tracking.",
    icon: Wallet,
    href: "/finance",
  },
  {
    title: "NKT Business OS",
    desc: "Isolated workspaces for NKT Group entities, vendors, customers, assets, properties, leases, and work orders.",
    icon: Briefcase,
    href: "/business",
  },
  {
    title: "AI Command Center",
    desc: "Local-first Ollama + Qwen gateway with deterministic fallback, cited workspace retrieval, and approval-gated tools.",
    icon: Bot,
    href: "/ai-assistant",
  },
  {
    title: "Second Brain & Creator",
    desc: "Private document uploads, chunked search, Learning courses, Creator drafts, and Future Simulator.",
    icon: Brain,
    href: "/second-brain",
  },
  {
    title: "3D Spatial Universe",
    desc: "Interactive Three.js ecosystem map, AI Command 3D, Knowledge Galaxy, and Business Universe with adaptive quality.",
    icon: Box,
    href: "/universe",
  },
  {
    title: "Netflix-Style Profiles",
    desc: "Add secondary family or team profiles under one primary account with optional PIN protection and audit logs.",
    icon: Users,
    href: "/profiles",
  },
  {
    title: "Gaming, Hardware & 3D Printing",
    desc: "Track game backlogs, PC/console hardware specs, and 3D printer filaments inside your personal workspace.",
    icon: Gamepad2,
    href: "/hobbies",
  },
  {
    title: "Security & Supabase RLS",
    desc: "Workspace-scoped authorization, PostgreSQL Row Level Security, session tracking, and encrypted backup exports.",
    icon: ShieldCheck,
    href: "/security",
  },
];

export default function FeaturesPage() {
  return (
    <div className="min-h-screen bg-bg-primary px-4 py-12 text-text-primary sm:px-6">
      <div className="mx-auto max-w-5xl space-y-10">
        <div className="flex items-center justify-between border-b border-border-subtle pb-4">
          <Link href="/" className="text-sm font-semibold text-accent-cyan hover:underline">
            ← Back to THOMU Life OS
          </Link>
          <div className="flex items-center gap-2">
            <Link
              href="/universe"
              className="rounded-lg border border-border-subtle bg-bg-card px-3.5 py-1.5 text-xs font-medium text-text-primary hover:border-accent-cyan/40"
            >
              3D Universe
            </Link>
            <Link
              href="/register"
              className="rounded-lg bg-accent-cyan px-3.5 py-1.5 text-xs font-semibold text-bg-primary hover:bg-accent-cyan/90"
            >
              Get Started
            </Link>
          </div>
        </div>

        <header className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent-cyan">
            Complete Ecosystem
          </p>
          <h1 className="text-3xl font-bold tracking-tight">Platform Capabilities</h1>
          <p className="max-w-2xl text-sm text-text-secondary">
            Every module shares unified authentication, strict Personal/Business workspace
            boundaries, and PostgreSQL persistence.
          </p>
        </header>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {CAPABILITIES.map((cap) => {
            const Icon = cap.icon;
            return (
              <Link
                key={cap.title}
                href={cap.href}
                className="group rounded-2xl border border-border-subtle bg-bg-card p-5 transition hover:-translate-y-0.5 hover:border-accent-cyan/40"
              >
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-accent-cyan/30 bg-accent-cyan/10 text-accent-cyan">
                    <Icon className="h-4 w-4" />
                  </span>
                  <h2 className="text-base font-semibold text-text-primary group-hover:text-accent-cyan">
                    {cap.title}
                  </h2>
                </div>
                <p className="mt-2.5 text-xs leading-5 text-text-secondary">{cap.desc}</p>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
