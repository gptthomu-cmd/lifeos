import { Layers, ShieldCheck, Terminal } from "lucide-react";
import { BackendStatusCard } from "@/components/backend-status-card";

const STAGE_ROADMAP = [
  { stage: "Stage 1", title: "Environment, Monorepo, Frontend + FastAPI Health Check", status: "Active" },
  { stage: "Stage 2", title: "Design System, Responsive Sidebar & Dashboard Layout", status: "Planned" },
  { stage: "Stage 3", title: "PostgreSQL, Auth & Workspace Isolation", status: "Planned" },
  { stage: "Stage 4", title: "Tasks, Goals, Habits, Calendar, Notes & Projects", status: "Planned" },
  { stage: "Stage 5", title: "Personal Finance Foundation (INR ₹)", status: "Planned" },
  { stage: "Stage 6", title: "Local AI Gateway (Ollama + Qwen)", status: "Planned" },
];

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-4xl flex-col gap-6 px-4 py-10 sm:px-6">
      <header className="rounded-xl border border-border-subtle bg-bg-secondary p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent-gold">
              Stage 1 Foundation
            </p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-text-primary">
              THOMU Life OS
            </h1>
            <p className="mt-1 text-sm text-text-secondary">
              YOUR LIFE. YOUR SYSTEM. YOUR FUTURE.
            </p>
          </div>
          <span className="inline-flex items-center gap-2 rounded-lg border border-accent-cyan/30 bg-bg-card px-3 py-1.5 text-xs font-medium text-accent-cyan">
            <Terminal className="h-3.5 w-3.5" />
            v0.1.0 • Development
          </span>
        </div>
      </header>

      <BackendStatusCard />

      <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-border-subtle bg-bg-card p-5">
          <div className="flex items-center gap-2.5 text-sm font-semibold text-text-primary">
            <Layers className="h-4 w-4 text-accent-teal" />
            Modular Monolith Foundation
          </div>
          <p className="mt-2 text-sm leading-relaxed text-text-secondary">
            The Next.js frontend and FastAPI backend are running independently and
            communicating over HTTP. Core productivity, finance, and AI modules will
            be built incrementally across Stages 2–6.
          </p>
        </div>

        <div className="rounded-xl border border-border-subtle bg-bg-card p-5">
          <div className="flex items-center gap-2.5 text-sm font-semibold text-text-primary">
            <ShieldCheck className="h-4 w-4 text-accent-gold" />
            Privacy & Security Principles
          </div>
          <p className="mt-2 text-sm leading-relaxed text-text-secondary">
            Local-first AI with Ollama, strict personal/business workspace isolation,
            and environment-based configuration keep credentials outside source control.
          </p>
        </div>
      </section>

      <section className="rounded-xl border border-border-subtle bg-bg-card p-6">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-text-secondary">
          Build Roadmap
        </h2>
        <ul className="mt-4 space-y-2.5">
          {STAGE_ROADMAP.map((item) => (
            <li
              key={item.stage}
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border-subtle bg-bg-secondary px-4 py-2.5 text-sm"
            >
              <div>
                <span className="font-semibold text-accent-cyan">{item.stage}:</span>{" "}
                <span className="text-text-primary">{item.title}</span>
              </div>
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                  item.status === "Active"
                    ? "border border-accent-teal/40 bg-accent-teal/10 text-accent-teal"
                    : "border border-border-subtle bg-bg-card text-text-secondary"
                }`}
              >
                {item.status}
              </span>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
