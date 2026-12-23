import Link from "next/link";
import {
  Bot,
  Brain,
  Briefcase,
  CheckSquare,
  Gamepad2,
  Layers,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Wallet,
} from "lucide-react";

const MODULES = [
  {
    title: "Command Center",
    desc: "Independent Desktop and Mobile interfaces synced to one workspace account.",
    icon: Layers,
  },
  {
    title: "Life Planner & Projects",
    desc: "Tasks, goals, milestones, habits, calendar blocks, and IDEA → IMPROVE workflows.",
    icon: CheckSquare,
  },
  {
    title: "AI CFO & Personal Finance",
    desc: "Exact-decimal INR (₹) ledger, budgets, savings goals, and strict workspace separation.",
    icon: Wallet,
  },
  {
    title: "Business OS",
    desc: "Isolated workspaces for organizations, vendors, assets, properties, and work orders.",
    icon: Briefcase,
  },
  {
    title: "Second Brain & Learning",
    desc: "Private document storage, cited retrieval, courses, and structured research.",
    icon: Brain,
  },
  {
    title: "Local-First AI & Creator",
    desc: "Ollama/Qwen gateway with approval-gated actions, Creator Studio, and Gaming & Hobbies.",
    icon: Bot,
  },
];

export function PublicLanding() {
  return (
    <div className="min-h-screen bg-bg-primary text-text-primary">
      <header className="sticky top-0 z-30 border-b border-border-subtle bg-bg-secondary/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-accent-cyan/40 bg-bg-card text-xs font-bold text-accent-cyan">
              TL
            </span>
            <span className="text-sm font-semibold tracking-tight">THOMU LIFE OS</span>
          </Link>

          <nav className="hidden items-center gap-6 text-xs font-medium text-text-secondary md:flex">
            <Link href="/features" className="hover:text-text-primary">
              Features
            </Link>
            <Link href="/privacy" className="hover:text-text-primary">
              Privacy
            </Link>
            <Link href="/terms" className="hover:text-text-primary">
              Terms
            </Link>
          </nav>

          <div className="flex items-center gap-2">
            <Link
              href="/login"
              className="rounded-lg border border-border-subtle bg-bg-card px-3 py-1.5 text-xs font-medium text-text-primary hover:border-accent-cyan/40"
            >
              Sign In
            </Link>
            <Link
              href="/register"
              className="rounded-lg bg-accent-cyan px-3 py-1.5 text-xs font-semibold text-bg-primary hover:bg-accent-cyan/90"
            >
              Create Account
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-16 px-4 py-12 sm:px-6 sm:py-16">
        <section className="space-y-6 text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-accent-cyan/30 bg-accent-cyan/10 px-3 py-1 text-xs font-medium text-accent-cyan">
            <Sparkles className="h-3.5 w-3.5" />
            One Ecosystem. One Control Center.
          </div>
          <h1 className="mx-auto max-w-3xl text-3xl font-bold tracking-tight sm:text-5xl">
            Your Unified Personal, Financial &amp; Business Operating System
          </h1>
          <p className="mx-auto max-w-2xl text-sm text-text-secondary sm:text-base">
            THOMU Life OS connects daily planning, exact-decimal INR finance, isolated business
            operations, Second Brain retrieval, and local-first AI inside one privacy-conscious
            platform built for Desktop and Android.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/register"
              className="rounded-xl bg-accent-cyan px-5 py-2.5 text-sm font-semibold text-bg-primary hover:bg-accent-cyan/90"
            >
              Launch Workspace
            </Link>
            <Link
              href="/features"
              className="rounded-xl border border-border-subtle bg-bg-card px-5 py-2.5 text-sm font-medium text-text-primary hover:border-accent-cyan/40"
            >
              Explore Modules
            </Link>
          </div>
        </section>

        <section className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {MODULES.map((m) => {
            const Icon = m.icon;
            return (
              <div
                key={m.title}
                className="rounded-2xl border border-border-subtle bg-bg-card p-5 transition hover:border-accent-cyan/40"
              >
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-accent-cyan/30 bg-accent-cyan/10 text-accent-cyan">
                  <Icon className="h-4 w-4" />
                </span>
                <h2 className="mt-3 text-base font-semibold text-text-primary">{m.title}</h2>
                <p className="mt-1.5 text-xs leading-5 text-text-secondary">{m.desc}</p>
              </div>
            );
          })}
        </section>

        <section className="grid grid-cols-1 gap-4 rounded-2xl border border-border-subtle bg-bg-secondary p-6 md:grid-cols-3">
          <div className="space-y-1.5">
            <Smartphone className="h-5 w-5 text-accent-cyan" />
            <h3 className="text-sm font-semibold">Dedicated Mobile &amp; Desktop UIs</h3>
            <p className="text-xs text-text-secondary">
              Bottom navigation, floating quick-add, swipe metrics, and PWA installability on
              Android alongside full multi-column desktop dashboards.
            </p>
          </div>
          <div className="space-y-1.5">
            <ShieldCheck className="h-5 w-5 text-accent-teal" />
            <h3 className="text-sm font-semibold">Workspace &amp; Role Isolation</h3>
            <p className="text-xs text-text-secondary">
              Server-enforced workspace boundaries keep personal finances, private journals, and
              business records strictly separated.
            </p>
          </div>
          <div className="space-y-1.5">
            <Gamepad2 className="h-5 w-5 text-accent-gold" />
            <h3 className="text-sm font-semibold">Hybrid Cloud + Ubuntu AI</h3>
            <p className="text-xs text-text-secondary">
              Vercel web delivery paired with PostgreSQL and optional self-hosted Ubuntu Ollama
              and n8n automation.
            </p>
          </div>
        </section>
      </main>

      <footer className="border-t border-border-subtle bg-bg-secondary py-6 text-xs text-text-muted">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 sm:px-6">
          <span>THOMU LIFE OS — Built with purpose.</span>
          <div className="flex flex-wrap gap-4">
            <Link href="/features" className="hover:text-text-primary">
              Features
            </Link>
            <Link href="/privacy" className="hover:text-text-primary">
              Privacy Policy
            </Link>
            <Link href="/terms" className="hover:text-text-primary">
              Terms of Service
            </Link>
            <Link href="/login" className="hover:text-text-primary">
              Sign In
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
