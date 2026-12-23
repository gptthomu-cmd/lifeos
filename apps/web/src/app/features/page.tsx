import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Features | THOMU Life OS",
  description: "Explore Personal OS, Business OS, AI CFO, Second Brain, and Creator Studio modules.",
};

export default function FeaturesPage() {
  return (
    <div className="min-h-screen bg-bg-primary px-4 py-12 text-text-primary sm:px-6">
      <div className="mx-auto max-w-4xl space-y-8">
        <div className="flex items-center justify-between border-b border-border-subtle pb-4">
          <Link href="/" className="text-sm font-semibold text-accent-cyan">
            ← Back to THOMU Life OS
          </Link>
          <Link
            href="/register"
            className="rounded-lg bg-accent-cyan px-3.5 py-1.5 text-xs font-semibold text-bg-primary"
          >
            Get Started
          </Link>
        </div>

        <header className="space-y-2">
          <h1 className="text-3xl font-bold">Platform Capabilities</h1>
          <p className="text-sm text-text-secondary">
            Every implemented module shares unified authentication, workspace boundaries, and
            PostgreSQL/SQLAlchemy persistence.
          </p>
        </header>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {[
            ["Command Center", "Separate Mobile and Desktop dashboards with customizable widgets, offline read snapshots, and Ctrl+K command palette."],
            ["Life Planner & Projects", "Tasks, subtasks, dependencies, goals, milestones, habits, calendar blocks, and IDEA → IMPROVE project tracking."],
            ["AI CFO & Personal Finance", "Exact Decimal INR (₹) ledger, CSV import preview, budgets, savings goals, and manual net worth tracking."],
            ["Business OS", "Isolated workspaces for NKT Group entities, vendors, customers, assets, properties, leases, and work orders."],
            ["AI Command Center", "Local-first Ollama + Qwen gateway with deterministic fallback, cited workspace retrieval, and approval-gated tools."],
            ["Second Brain, Creator & Hobbies", "Private document uploads, chunked search, Learning courses, Creator drafts, and Gaming/3D Printing tracker."],
          ].map(([title, desc]) => (
            <div key={title} className="rounded-xl border border-border-subtle bg-bg-card p-5">
              <h2 className="text-base font-semibold text-text-primary">{title}</h2>
              <p className="mt-1.5 text-xs leading-5 text-text-secondary">{desc}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
