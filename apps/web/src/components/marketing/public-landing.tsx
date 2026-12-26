"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowRight,
  Bot,
  Box,
  Brain,
  Briefcase,
  CheckSquare,
  Cpu,
  Database,
  Gamepad2,
  Globe,
  Layers,
  Lock,
  Menu,
  Server,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { THOMU_EASE } from "@/lib/motion";
import { LenisProvider } from "@/components/providers/lenis-provider";
import { Spotlight } from "@/components/motion-primitives/spotlight";
import { BorderTrail } from "@/components/motion-primitives/border-trail";
import { TextScramble } from "@/components/motion-primitives/text-scramble";
import { AnimatedTabs } from "@/components/motion-primitives/animated-tabs";

const HeroSpatialCore = dynamic(
  () => import("@/components/three/hero-spatial-core").then((m) => m.HeroSpatialCore),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[360px] w-full items-center justify-center rounded-2xl border border-border-subtle bg-bg-secondary/60 sm:h-[440px]">
        <div className="h-24 w-24 animate-pulse rounded-full border border-accent-cyan/40 bg-accent-cyan/10" />
      </div>
    ),
  }
);

const HERO_METRICS = [
  { value: "59", label: "RLS Tables" },
  { value: "14", label: "AI Agents" },
  { value: "₹ INR", label: "Exact Decimal" },
  { value: "2", label: "Isolated OS" },
];

const MODULES = [
  {
    title: "Command Center",
    desc: "Independent Desktop and Android-first Mobile interfaces synced to one workspace account with offline snapshots.",
    icon: Layers,
    accent: "text-accent-cyan border-accent-cyan/30 bg-accent-cyan/10",
    spotlight: "rgba(34, 211, 238, 0.16)",
    href: "/app",
    badge: "Core",
  },
  {
    title: "Life Planner & Projects",
    desc: "Tasks, subtasks, goals, milestones, habits, calendar blocks, and IDEA → IMPROVE project pipelines.",
    icon: CheckSquare,
    accent: "text-accent-teal border-accent-teal/30 bg-accent-teal/10",
    spotlight: "rgba(20, 184, 166, 0.16)",
    href: "/projects",
    badge: "Productivity",
  },
  {
    title: "AI CFO & INR Finance",
    desc: "Exact-decimal INR (₹) ledger, CSV import preview, budgets, savings goals, and strict workspace separation.",
    icon: Wallet,
    accent: "text-accent-gold border-accent-gold/30 bg-accent-gold/10",
    spotlight: "rgba(214, 181, 109, 0.16)",
    href: "/finance",
    badge: "Finance",
  },
  {
    title: "NKT Business OS",
    desc: "Isolated workspaces for NKT Group, Vessels House, Nedumpurath Towers, Charge Hub, vendors, and properties.",
    icon: Briefcase,
    accent: "text-accent-cyan border-accent-cyan/30 bg-accent-cyan/10",
    spotlight: "rgba(34, 211, 238, 0.16)",
    href: "/business",
    badge: "Enterprise",
  },
  {
    title: "Second Brain & Learning",
    desc: "Private document storage, cited workspace retrieval, courses, research topics, and Future Simulator.",
    icon: Brain,
    accent: "text-accent-teal border-accent-teal/30 bg-accent-teal/10",
    spotlight: "rgba(20, 184, 166, 0.16)",
    href: "/second-brain",
    badge: "Knowledge",
  },
  {
    title: "3D Universe, AI & Hobbies",
    desc: "Interactive Three.js ecosystem map, local-first Ollama/Qwen AI gateway, Netflix-style profiles, and 3D printing.",
    icon: Box,
    accent: "text-accent-gold border-accent-gold/30 bg-accent-gold/10",
    spotlight: "rgba(214, 181, 109, 0.16)",
    href: "/universe",
    badge: "Spatial 3D",
  },
];

const EXPERIENCE_MODES = [
  {
    id: "desktop" as const,
    label: "Desktop OS",
    icon: <Layers className="h-3.5 w-3.5" />,
    title: "Multi-Column Command Workspace",
    summary:
      "Collapsible sidebar, Ctrl+K global command palette, customizable dashboard widgets, and full keyboard navigation.",
    highlights: [
      "Personal + NKT Business workspace switcher",
      "Netflix-style secondary profiles with optional PIN lock",
      "Interactive Recharts financial & analytics panels",
    ],
  },
  {
    id: "mobile" as const,
    label: "Android PWA",
    icon: <Smartphone className="h-3.5 w-3.5" />,
    title: "One-Handed Mobile Experience",
    summary:
      "Designed independently for Android phones — not a shrunk desktop page. Bottom navigation, swipeable KPI rail, and Voice Add.",
    highlights: [
      "Installable PWA with manifest & offline read cache",
      "Touch-friendly 1-handed tabs & floating quick-create",
      "Fast dark & light themes with Cyan, Teal, or Gold accents",
    ],
  },
  {
    id: "spatial" as const,
    label: "3D Universe",
    icon: <Box className="h-3.5 w-3.5" />,
    title: "Interactive Three.js Spatial Map",
    summary:
      "Explore your live workspaces, AI Command 3D, Knowledge Galaxy, and Business Universe in WebGL with device-aware quality.",
    highlights: [
      "Instanced starfield & smooth OrbitControls camera focus",
      "Automatic Full / Balanced / Lightweight quality profiles",
      "Respects prefers-reduced-motion with zero-crash fallbacks",
    ],
  },
];

const ARCHITECTURE_STACK = [
  {
    step: "01",
    title: "Vercel Edge UI",
    desc: "Next.js 15 + Three.js + Motion Primitives served globally with PWA support.",
    icon: Globe,
    tone: "text-accent-cyan",
  },
  {
    step: "02",
    title: "FastAPI Core",
    desc: "Workspace-scoped REST API, Pydantic validation, and exact Decimal accounting.",
    icon: Server,
    tone: "text-accent-teal",
  },
  {
    step: "03",
    title: "Supabase RLS",
    desc: "PostgreSQL 17 with Row Level Security enabled across all 59 tables.",
    icon: Database,
    tone: "text-accent-gold",
  },
  {
    step: "04",
    title: "Ubuntu Local AI",
    desc: "Private Ollama + Qwen runtime with approval-gated tool execution.",
    icon: Cpu,
    tone: "text-accent-cyan",
  },
];

export function PublicLanding() {
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);
  const [activeMode, setActiveMode] = React.useState<"desktop" | "mobile" | "spatial">("desktop");
  const containerRef = React.useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      if (
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ) {
        return;
      }
      gsap.from(".gsap-metric", {
        y: 10,
        opacity: 0,
        duration: 0.45,
        stagger: 0.06,
        ease: "power2.out",
      });
    },
    { scope: containerRef }
  );

  const currentMode =
    EXPERIENCE_MODES.find((m) => m.id === activeMode) ?? EXPERIENCE_MODES[0];

  return (
    <LenisProvider>
      <div
        ref={containerRef}
        className="relative min-h-screen overflow-x-hidden bg-bg-primary text-text-primary"
      >
        {/* Native CSS Scroll-Driven Progress Bar */}
        <div aria-hidden="true" className="scroll-progress-bar" />

        {/* Subtle ambient background */}
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,rgba(34,211,238,0.09),transparent_55%),radial-gradient(ellipse_at_bottom_right,rgba(20,184,166,0.06),transparent_50%)]"
        />

        {/* Sticky Glassmorphic Header */}
        <header className="sticky top-0 z-40 border-b border-border-subtle/80 bg-bg-secondary/80 backdrop-blur-xl">
          <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
            <Link href="/" className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-accent-cyan/40 bg-bg-card text-xs font-bold text-accent-cyan shadow-[0_0_16px_rgba(34,211,238,0.18)]">
                TL
              </span>
              <div>
                <span className="block text-sm font-semibold tracking-tight">THOMU LIFE OS</span>
                <span className="hidden text-[10px] uppercase tracking-[0.16em] text-text-muted sm:block">
                  Spatial Personal &amp; Business OS
                </span>
              </div>
            </Link>

            <nav className="hidden items-center gap-6 text-xs font-medium text-text-secondary md:flex">
              <a href="#platforms" className="transition hover:text-text-primary">
                Platforms
              </a>
              <a href="#modules" className="transition hover:text-text-primary">
                Modules
              </a>
              <a href="#architecture" className="transition hover:text-text-primary">
                Architecture
              </a>
              <Link href="/universe" className="transition hover:text-text-primary">
                3D Universe
              </Link>
              <Link href="/features" className="transition hover:text-text-primary">
                Capabilities
              </Link>
            </nav>

            <div className="hidden items-center gap-2 sm:flex">
              <Link
                href="/login"
                className="rounded-lg border border-border-subtle bg-bg-card px-3.5 py-1.5 text-xs font-medium text-text-primary transition hover:border-accent-cyan/40"
              >
                Sign In
              </Link>
              <Link
                href="/register"
                className="rounded-lg bg-accent-cyan px-3.5 py-1.5 text-xs font-semibold text-bg-primary transition hover:bg-accent-cyan/90"
              >
                Launch OS
              </Link>
            </div>

            <button
              type="button"
              aria-label="Toggle navigation menu"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-border-subtle bg-bg-card text-text-primary sm:hidden"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>

          <AnimatePresence>
            {mobileMenuOpen && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.2, ease: THOMU_EASE }}
                className="overflow-hidden border-t border-border-subtle bg-bg-secondary px-4 py-4 sm:hidden"
              >
                <div className="flex flex-col gap-3 text-sm">
                  <a href="#platforms" onClick={() => setMobileMenuOpen(false)} className="text-text-secondary hover:text-text-primary">
                    Platforms
                  </a>
                  <a href="#modules" onClick={() => setMobileMenuOpen(false)} className="text-text-secondary hover:text-text-primary">
                    Modules
                  </a>
                  <a href="#architecture" onClick={() => setMobileMenuOpen(false)} className="text-text-secondary hover:text-text-primary">
                    Architecture
                  </a>
                  <Link href="/universe" onClick={() => setMobileMenuOpen(false)} className="text-text-secondary hover:text-text-primary">
                    3D Universe
                  </Link>
                  <Link href="/features" onClick={() => setMobileMenuOpen(false)} className="text-text-secondary hover:text-text-primary">
                    Capabilities
                  </Link>
                  <div className="mt-2 flex gap-2">
                    <Link
                      href="/login"
                      className="flex-1 rounded-lg border border-border-subtle bg-bg-card py-2 text-center text-xs font-medium text-text-primary"
                    >
                      Sign In
                    </Link>
                    <Link
                      href="/register"
                      className="flex-1 rounded-lg bg-accent-cyan py-2 text-center text-xs font-semibold text-bg-primary"
                    >
                      Launch OS
                    </Link>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </header>

        <main className="mx-auto max-w-6xl space-y-24 px-4 py-10 sm:px-6 sm:py-16">
          {/* 1. Spatial Hero + Interactive 3D Core */}
          <section className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-10">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, ease: THOMU_EASE }}
              className="space-y-6 lg:col-span-6"
            >
              <div className="inline-flex items-center gap-2 rounded-full border border-accent-cyan/30 bg-accent-cyan/10 px-3 py-1 text-xs font-medium text-accent-cyan">
                <Sparkles className="h-3.5 w-3.5" />
                <TextScramble>ONE ECOSYSTEM. ONE CONTROL CENTER.</TextScramble>
              </div>

              <h1 className="text-3xl font-bold tracking-tight sm:text-5xl sm:leading-[1.1]">
                Your Unified{" "}
                <span className="text-accent-cyan">Personal, Financial</span> &amp;{" "}
                <span className="text-accent-gold">Business</span> Operating System
              </h1>

              <p className="max-w-xl text-sm leading-relaxed text-text-secondary sm:text-base">
                THOMU Life OS unifies daily planning, exact-decimal INR finance, isolated NKT
                business operations, Second Brain retrieval, and local-first AI inside an
                interactive Three.js interface built for Desktop and Android.
              </p>

              <div className="flex flex-wrap items-center gap-3">
                <Link
                  href="/register"
                  className="inline-flex items-center gap-2 rounded-xl bg-accent-cyan px-5 py-2.5 text-sm font-semibold text-bg-primary shadow-[0_0_24px_rgba(34,211,238,0.28)] transition hover:bg-accent-cyan/90"
                >
                  Launch Workspace
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/universe"
                  className="inline-flex items-center gap-2 rounded-xl border border-border-subtle bg-bg-card px-5 py-2.5 text-sm font-medium text-text-primary transition hover:border-accent-cyan/40"
                >
                  <Box className="h-4 w-4 text-accent-cyan" />
                  Explore 3D Universe
                </Link>
              </div>

              {/* GSAP-animated system metrics */}
              <div className="grid grid-cols-2 gap-2.5 pt-2 sm:grid-cols-4">
                {HERO_METRICS.map((m) => (
                  <div
                    key={m.label}
                    className="gsap-metric rounded-xl border border-border-subtle bg-bg-secondary/75 px-3 py-2.5"
                  >
                    <p className="text-sm font-bold text-text-primary">{m.value}</p>
                    <p className="text-[10px] uppercase tracking-wider text-text-muted">
                      {m.label}
                    </p>
                  </div>
                ))}
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.45, ease: THOMU_EASE, delay: 0.08 }}
              className="relative rounded-2xl lg:col-span-6"
            >
              <BorderTrail size={90} duration={7} />
              <HeroSpatialCore className="h-[360px] w-full sm:h-[440px]" />
            </motion.div>
          </section>

          {/* 2. Interactive Platform Experience Switcher */}
          <section
            id="platforms"
            className="rounded-2xl border border-border-subtle bg-bg-secondary/70 p-5 backdrop-blur-sm sm:p-8"
          >
            <div className="flex flex-col justify-between gap-4 border-b border-border-subtle pb-5 sm:flex-row sm:items-center">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent-cyan">
                  Cross-Platform Architecture
                </p>
                <h2 className="mt-1 text-xl font-bold sm:text-2xl">
                  Designed Independently for Every Screen
                </h2>
              </div>

              <AnimatedTabs
                items={EXPERIENCE_MODES}
                value={activeMode}
                onChange={setActiveMode}
                layoutId="landing-experience-tabs"
              />
            </div>

            <div className="mt-6 grid grid-cols-1 items-center gap-6 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={currentMode.id}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.2, ease: THOMU_EASE }}
                    className="space-y-4"
                  >
                    <h3 className="text-lg font-semibold text-text-primary">{currentMode.title}</h3>
                    <p className="text-sm leading-relaxed text-text-secondary">
                      {currentMode.summary}
                    </p>
                    <ul className="space-y-2 text-xs text-text-secondary">
                      {currentMode.highlights.map((item) => (
                        <li key={item} className="flex items-center gap-2">
                          <span className="h-1.5 w-1.5 rounded-full bg-accent-teal" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </motion.div>
                </AnimatePresence>
              </div>

              <div className="grid grid-cols-2 gap-3 lg:col-span-5">
                {[
                  { label: "Workspaces", value: "Personal + NKT", icon: Briefcase },
                  { label: "Profiles", value: "Multi-User PIN", icon: Users },
                  { label: "AI Runtime", value: "Ollama / Qwen", icon: Bot },
                  { label: "Persistence", value: "Supabase + RLS", icon: Lock },
                ].map((stat) => {
                  const StatIcon = stat.icon;
                  return (
                    <div
                      key={stat.label}
                      className="group relative overflow-hidden rounded-xl border border-border-subtle bg-bg-card p-3.5"
                    >
                      <Spotlight size={140} />
                      <StatIcon className="relative z-10 h-4 w-4 text-accent-cyan" strokeWidth={1.85} />
                      <p className="relative z-10 mt-2 text-[11px] text-text-muted">{stat.label}</p>
                      <p className="relative z-10 text-xs font-semibold text-text-primary">
                        {stat.value}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          {/* 3. Modular Bento Grid */}
          <section id="modules" className="space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent-teal">
                  Modular Monolith
                </p>
                <h2 className="mt-1 text-2xl font-bold">Core Operating Modules</h2>
              </div>
              <Link
                href="/features"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-accent-cyan hover:underline"
              >
                View all capabilities
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {MODULES.map((m, idx) => {
                const Icon = m.icon;
                return (
                  <motion.div
                    key={m.title}
                    initial={{ opacity: 0, y: 12 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, margin: "-40px" }}
                    transition={{ duration: 0.28, delay: idx * 0.04, ease: THOMU_EASE }}
                  >
                    <Link
                      href={m.href}
                      className="group relative flex h-full flex-col justify-between overflow-hidden rounded-2xl border border-border-subtle bg-bg-card p-5 transition hover:-translate-y-0.5 hover:border-accent-cyan/40"
                    >
                      <Spotlight color={m.spotlight} size={220} />
                      <div className="relative z-10">
                        <div className="flex items-center justify-between">
                          <span
                            className={`inline-flex h-10 w-10 items-center justify-center rounded-xl border ${m.accent}`}
                          >
                            <Icon className="h-5 w-5" strokeWidth={1.85} />
                          </span>
                          <div className="flex items-center gap-2">
                            <span className="rounded-md border border-border-subtle bg-bg-secondary px-2 py-0.5 text-[10px] font-medium text-text-muted">
                              {m.badge}
                            </span>
                            <ArrowRight className="h-4 w-4 text-text-muted transition group-hover:translate-x-0.5 group-hover:text-accent-cyan" />
                          </div>
                        </div>
                        <h3 className="mt-4 text-base font-semibold text-text-primary">
                          {m.title}
                        </h3>
                        <p className="mt-1.5 text-xs leading-5 text-text-secondary">{m.desc}</p>
                      </div>
                    </Link>
                  </motion.div>
                );
              })}
            </div>
          </section>

          {/* 4. Hybrid Cloud + Ubuntu Privacy Pipeline */}
          <section id="architecture" className="space-y-6">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent-gold">
                Hybrid Infrastructure
              </p>
              <h2 className="mt-1 text-2xl font-bold">End-to-End Architecture</h2>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {ARCHITECTURE_STACK.map((node) => {
                const Icon = node.icon;
                return (
                  <div
                    key={node.step}
                    className="group relative overflow-hidden rounded-2xl border border-border-subtle bg-bg-secondary/75 p-5"
                  >
                    <Spotlight size={170} />
                    <div className="relative z-10 flex items-center justify-between">
                      <Icon className={`h-5 w-5 ${node.tone}`} strokeWidth={1.85} />
                      <span className="font-mono text-[11px] text-text-muted">{node.step}</span>
                    </div>
                    <h3 className="relative z-10 mt-3 text-sm font-semibold text-text-primary">
                      {node.title}
                    </h3>
                    <p className="relative z-10 mt-1.5 text-xs leading-5 text-text-secondary">
                      {node.desc}
                    </p>
                  </div>
                );
              })}
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {[
                {
                  icon: ShieldCheck,
                  title: "Strict Data Isolation",
                  desc: "Personal life, finances, and NKT business entities are separated at the workspace and PostgreSQL RLS layer.",
                  color: "text-accent-cyan",
                },
                {
                  icon: Cpu,
                  title: "Local-First AI Core",
                  desc: "Ollama & Qwen run privately on your Ubuntu server with approval-gated tool execution and audit logs.",
                  color: "text-accent-teal",
                },
                {
                  icon: Gamepad2,
                  title: "Built for Real Life",
                  desc: "From invoices and INR cash flow to 3D printing filaments, gaming logs, and daily habits — all in one place.",
                  color: "text-accent-gold",
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="group relative overflow-hidden rounded-2xl border border-border-subtle bg-bg-card/80 p-5"
                  >
                    <Spotlight size={180} />
                    <Icon className={`relative z-10 h-5 w-5 ${item.color}`} strokeWidth={1.85} />
                    <h3 className="relative z-10 mt-3 text-sm font-semibold text-text-primary">
                      {item.title}
                    </h3>
                    <p className="relative z-10 mt-1.5 text-xs leading-5 text-text-secondary">
                      {item.desc}
                    </p>
                  </div>
                );
              })}
            </div>
          </section>
        </main>

        <footer className="border-t border-border-subtle bg-bg-secondary/60">
          <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-4 py-8 text-xs text-text-secondary sm:flex-row sm:items-center sm:px-6">
            <div className="flex items-center gap-2.5">
              <span className="flex h-6 w-6 items-center justify-center rounded border border-accent-cyan/40 bg-bg-card text-[10px] font-bold text-accent-cyan">
                TL
              </span>
              <span>THOMU Life OS — One Ecosystem. One Control Center.</span>
            </div>
            <div className="flex flex-wrap items-center gap-5">
              <Link href="/features" className="hover:text-text-primary">
                Features
              </Link>
              <Link href="/universe" className="hover:text-text-primary">
                3D Universe
              </Link>
              <Link href="/privacy" className="hover:text-text-primary">
                Privacy
              </Link>
              <Link href="/terms" className="hover:text-text-primary">
                Terms
              </Link>
              <Link href="/login" className="hover:text-text-primary">
                Sign In
              </Link>
            </div>
          </div>
        </footer>
      </div>
    </LenisProvider>
  );
}
