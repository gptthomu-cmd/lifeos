"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { ArrowRight, Bot, Brain, Briefcase, Clock, Cpu, Layers, Orbit, Sliders, Sparkles, Wallet } from "lucide-react";
import {
  aiApi,
  financeApi,
  goalsApi,
  intelligenceApi,
  knowledgeApi,
  projectsApi,
  type ApiAgentDef,
  type ApiAnalyticsSummary,
  type ApiFinanceSummary,
  type ApiGoal,
  type ApiKnowledgeDoc,
  type ApiProject,
} from "@/lib/api";
import { useAppState } from "@/components/providers/app-state-provider";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  QUALITY_SPECS,
  QUALITY_STORAGE_KEY,
  resolveQualityProfile,
  type QualityMode,
  type QualitySpec,
} from "@/lib/quality-profile";
import type { UniverseNode } from "@/components/three/digital-universe-canvas";

const DigitalUniverseCanvas = dynamic(
  () => import("@/components/three/digital-universe-canvas"),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[440px] w-full items-center justify-center rounded-2xl border border-border-subtle bg-bg-secondary text-xs text-text-secondary">
        Loading 3D WebGL Environment...
      </div>
    ),
  }
);

const PhysicsUniverseCanvas = dynamic(
  () => import("@/components/three/physics-universe-canvas"),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[440px] w-full items-center justify-center rounded-2xl border border-border-subtle bg-bg-secondary text-xs text-text-secondary">
        Loading Rapier 3D Physics Engine...
      </div>
    ),
  }
);

class WebGLErrorBoundary extends React.Component<
  { fallback: React.ReactNode; children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { fallback: React.ReactNode; children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    return this.state.hasError ? this.props.fallback : this.props.children;
  }
}

type UniverseMode = "ecosystem" | "ai" | "knowledge" | "business" | "finance" | "timeline";

function orbitPosition(index: number, total: number, radius = 3.2): [number, number, number] {
  const angle = (index / Math.max(total, 1)) * Math.PI * 2;
  const y = ((index % 3) - 1) * 0.65;
  return [Math.cos(angle) * radius, y, Math.sin(angle) * radius];
}

export default function UniversePage() {
  const { authUser, activeWorkspaceId, authorizedWorkspaces } = useAppState();
  const [mode, setMode] = React.useState<UniverseMode>("ecosystem");
  const [physicsEnabled, setPhysicsEnabled] = React.useState(false);
  const [preferredQuality, setPreferredQuality] = React.useState<QualityMode>("auto");
  const [quality, setQuality] = React.useState<QualitySpec>(QUALITY_SPECS.balanced);
  const [analytics, setAnalytics] = React.useState<ApiAnalyticsSummary | null>(null);
  const [agents, setAgents] = React.useState<ApiAgentDef[]>([]);
  const [docs, setDocs] = React.useState<ApiKnowledgeDoc[]>([]);
  const [financeSummary, setFinanceSummary] = React.useState<ApiFinanceSummary | null>(null);
  const [goals, setGoals] = React.useState<ApiGoal[]>([]);
  const [projects, setProjects] = React.useState<ApiProject[]>([]);
  const [selectedNode, setSelectedNode] = React.useState<UniverseNode | null>(null);

  React.useEffect(() => {
    try {
      const saved = window.localStorage.getItem(QUALITY_STORAGE_KEY) as QualityMode | null;
      const pref = saved && (saved === "auto" || saved in QUALITY_SPECS) ? saved : "auto";
      setPreferredQuality(pref);
      setQuality(resolveQualityProfile(pref));
    } catch {
      setQuality(resolveQualityProfile("auto"));
    }
  }, []);

  React.useEffect(() => {
    if (!authUser || !activeWorkspaceId) return;
    Promise.all([
      intelligenceApi.analytics(activeWorkspaceId).catch(() => null),
      aiApi.agents().catch(() => []),
      knowledgeApi.listDocuments(activeWorkspaceId).catch(() => []),
      financeApi.summary(activeWorkspaceId).catch(() => null),
      goalsApi.list(activeWorkspaceId).catch(() => []),
      projectsApi.list(activeWorkspaceId).catch(() => []),
    ]).then(([a, ag, d, fin, g, p]) => {
      setAnalytics(a);
      setAgents(ag);
      setDocs(d);
      setFinanceSummary(fin);
      setGoals(g);
      setProjects(p);
    });
  }, [authUser, activeWorkspaceId]);

  const nodes: UniverseNode[] = React.useMemo(() => {
    if (mode === "ai") {
      const list = agents.length > 0 ? agents.slice(0, 8) : [];
      if (list.length === 0) {
        return [
          {
            id: "ai-assistant",
            label: "AI Assistant",
            subtitle: "Sign in to load live scoped AI agents & tool permissions.",
            href: "/ai-assistant",
            color: "#22D3EE",
            position: [2.8, 0.2, 0],
          },
          {
            id: "ai-agents",
            label: "Agent Directory",
            subtitle: "14 specialized agents governed by READ/SUGGEST/CONFIRM tiers.",
            href: "/ai-agents",
            color: "#14B8A6",
            position: [-2.8, -0.2, 0.6],
          },
        ];
      }
      return list.map((ag, i) => ({
        id: ag.key,
        label: ag.name,
        subtitle: `${ag.purpose} (Max tier: ${ag.max_permission})`,
        href: "/ai-agents",
        color:
          ag.max_permission === "CONFIRM"
            ? "#D6B56D"
            : ag.max_permission === "SUGGEST"
            ? "#14B8A6"
            : "#22D3EE",
        position: orbitPosition(i, list.length, 3.4),
      }));
    }

    if (mode === "knowledge") {
      if (docs.length === 0) {
        return [
          {
            id: "second-brain",
            label: "Second Brain",
            subtitle: "Upload documents or capture notes to populate your 3D Knowledge Galaxy.",
            href: "/second-brain",
            color: "#22D3EE",
            position: [2.6, 0.3, 0.6],
          },
          {
            id: "documents",
            label: "Document Vault",
            subtitle: "Private workspace file storage and chunked retrieval.",
            href: "/documents",
            color: "#14B8A6",
            position: [-2.6, -0.2, 0.8],
          },
          {
            id: "learning",
            label: "Learning OS",
            subtitle: "Courses, lessons, and study progress.",
            href: "/learning",
            color: "#D6B56D",
            position: [0, 0.5, -2.6],
          },
        ];
      }
      return docs.slice(0, 8).map((doc, i) => ({
        id: doc.id,
        label: doc.title,
        subtitle: `${doc.category} · ${Math.max(1, Math.round(doc.size_bytes / 1024))} KB · ${doc.processing_status}`,
        href: "/documents",
        color: i % 2 === 0 ? "#22D3EE" : "#14B8A6",
        position: orbitPosition(i, Math.min(docs.length, 8), 3.3),
      }));
    }

    if (mode === "finance") {
      if (!financeSummary) {
        return [
          {
            id: "fin-accounts",
            label: "INR Accounts",
            subtitle: "Sign in to load live account balances and exact-decimal INR ledger.",
            href: "/finance/accounts",
            color: "#D6B56D",
            position: [2.8, 0.2, 0.4],
          },
          {
            id: "fin-budgets",
            label: "Budgets & Savings",
            subtitle: "Track monthly category limits and emergency fund goals.",
            href: "/finance/budgets",
            color: "#22D3EE",
            position: [-2.8, -0.2, 0.5],
          },
          {
            id: "fin-wealth",
            label: "Net Worth & Wealth",
            subtitle: "Assets, liabilities, and long-term wealth milestones.",
            href: "/finance/wealth",
            color: "#14B8A6",
            position: [0, 0.5, -2.8],
          },
        ];
      }
      return [
        {
          id: "fin-balance",
          label: `Balance ₹${financeSummary.total_balance}`,
          subtitle: "Total liquid balance across active workspace accounts.",
          href: "/finance/accounts",
          color: "#D6B56D",
          position: orbitPosition(0, 5, 3.2),
        },
        {
          id: "fin-income",
          label: `Income ₹${financeSummary.monthly_income}`,
          subtitle: "Monthly recorded income in INR.",
          href: "/finance/transactions",
          color: "#22C55E",
          position: orbitPosition(1, 5, 3.2),
        },
        {
          id: "fin-expense",
          label: `Expenses ₹${financeSummary.monthly_expenses}`,
          subtitle: "Monthly recorded expenses in INR.",
          href: "/finance/transactions",
          color: "#F59E0B",
          position: orbitPosition(2, 5, 3.2),
        },
        {
          id: "fin-savings",
          label: `Savings ₹${financeSummary.monthly_savings}`,
          subtitle: `Allocated savings progress · ${financeSummary.savings_goals_count} goal(s)`,
          href: "/finance/savings",
          color: "#22D3EE",
          position: orbitPosition(3, 5, 3.2),
        },
        {
          id: "fin-networth",
          label: `Cash Flow ₹${financeSummary.net_cash_flow}`,
          subtitle: `Savings rate ${financeSummary.savings_rate_pct}% · Budget utilization ${financeSummary.budget_utilization_pct}%`,
          href: "/finance/wealth",
          color: "#14B8A6",
          position: orbitPosition(4, 5, 3.2),
        },
      ];
    }

    if (mode === "timeline") {
      const timelineItems = [
        ...goals.slice(0, 4).map((g) => ({
          id: `goal-${g.id}`,
          label: g.title,
          subtitle: `Goal (${g.status}) · ${g.progress}% complete`,
          href: "/goals",
          color: "#D6B56D",
        })),
        ...projects.slice(0, 4).map((p) => ({
          id: `proj-${p.id}`,
          label: p.title,
          subtitle: `Project (${p.status}) · ${p.progress}% complete`,
          href: "/projects",
          color: "#22D3EE",
        })),
      ];
      if (timelineItems.length === 0) {
        return [
          {
            id: "tl-goals",
            label: "Future Goals",
            subtitle: "Create goals or projects to populate your 3D Life Timeline.",
            href: "/goals",
            color: "#D6B56D",
            position: [2.7, 0.4, 0],
          },
          {
            id: "tl-sim",
            label: "Future Simulator",
            subtitle: "Model long-term financial & productivity scenarios.",
            href: "/future-simulator",
            color: "#14B8A6",
            position: [-2.7, -0.3, 0.4],
          },
        ];
      }
      return timelineItems.map((item, i) => ({
        ...item,
        position: orbitPosition(i, timelineItems.length, 3.4),
      }));
    }

    if (mode === "business") {
      if (authorizedWorkspaces.length === 0) {
        return [
          {
            id: "biz-os",
            label: "Business OS",
            subtitle: "Sign in to inspect your isolated Personal & NKT Business workspaces.",
            href: "/business",
            color: "#D6B56D",
            position: [2.6, 0, 0.5],
          },
          {
            id: "workspaces",
            label: "NKT Workspaces",
            subtitle: "NKT Group, Vessels House, Nedumpurath Towers, Charge Hub.",
            href: "/workspaces",
            color: "#22D3EE",
            position: [-2.6, 0.3, -0.5],
          },
        ];
      }
      return authorizedWorkspaces.map((ws, i) => ({
        id: ws.id,
        label: ws.name,
        subtitle: `Type: ${ws.workspace_type} · Role: ${ws.role}`,
        href: ws.workspace_type === "business" ? "/business" : "/workspaces",
        color: ws.workspace_type === "business" ? "#D6B56D" : "#22D3EE",
        position: orbitPosition(i, authorizedWorkspaces.length, 3.1),
      }));
    }

    // Ecosystem Overview (connected to real analytics when authenticated)
    return [
      {
        id: "tasks",
        label: "Tasks & Focus",
        subtitle: analytics
          ? `${analytics.productivity.open_tasks} open · ${analytics.productivity.completed_tasks} completed`
          : "Sign in to load live task telemetry.",
        href: "/tasks",
        color: "#22D3EE",
        position: orbitPosition(0, 6, 3.3),
      },
      {
        id: "finance",
        label: "AI CFO (INR)",
        subtitle: analytics
          ? `Balance ₹${analytics.finance.total_balance_inr} · Cashflow ₹${analytics.finance.monthly_cashflow_inr}`
          : "Exact-decimal INR ledger & budgets.",
        href: "/finance",
        color: "#D6B56D",
        position: orbitPosition(1, 6, 3.3),
      },
      {
        id: "projects",
        label: "Projects",
        subtitle: analytics
          ? `${analytics.productivity.active_projects} active · ${analytics.productivity.active_goals} goals`
          : "IDEA → IMPROVE project pipeline.",
        href: "/projects",
        color: "#14B8A6",
        position: orbitPosition(2, 6, 3.3),
      },
      {
        id: "business",
        label: "Business OS",
        subtitle: analytics
          ? `${analytics.operations_and_ai.tracked_assets} assets · ${analytics.operations_and_ai.open_work_orders} work orders`
          : "Isolated NKT business workspaces.",
        href: "/business",
        color: "#D6B56D",
        position: orbitPosition(3, 6, 3.3),
      },
      {
        id: "knowledge",
        label: "Second Brain",
        subtitle: analytics
          ? `${analytics.knowledge.documents_count} docs · ${analytics.knowledge.notes_count} notes`
          : "Documents, notes & cited search.",
        href: "/second-brain",
        color: "#22D3EE",
        position: orbitPosition(4, 6, 3.3),
      },
      {
        id: "ai",
        label: "AI Core",
        subtitle: analytics
          ? `${analytics.operations_and_ai.ai_tool_runs} tool runs · ${analytics.operations_and_ai.active_workflows} workflows`
          : "Local Ollama & scoped agents.",
        href: "/ai-assistant",
        color: "#14B8A6",
        position: orbitPosition(5, 6, 3.3),
      },
    ];
  }, [mode, analytics, agents, docs, authorizedWorkspaces, financeSummary, goals, projects]);

  const handleQualityChange = (next: QualityMode) => {
    setPreferredQuality(next);
    setQuality(resolveQualityProfile(next));
    try {
      window.localStorage.setItem(QUALITY_STORAGE_KEY, next);
    } catch {
      // ignore
    }
  };

  const staticFallback = (
    <div className="grid grid-cols-1 gap-3 rounded-2xl border border-border-subtle bg-bg-secondary p-4 sm:grid-cols-2 lg:grid-cols-3">
      {nodes.map((node) => (
        <Link
          key={node.id}
          href={node.href}
          className="rounded-xl border border-border-subtle bg-bg-card p-4 transition hover:border-accent-cyan/40"
        >
          <p className="text-sm font-semibold text-text-primary">{node.label}</p>
          <p className="mt-1 text-xs text-text-secondary">{node.subtitle}</p>
        </Link>
      ))}
    </div>
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="THOMU Digital Universe (3D)"
        description="Optional WebGL spatial explorer connected to real workspace modules, with adaptive Desktop/Android quality profiles and instant 2D fallback."
        maturity="active"
        targetStage="Next-Gen 3D"
      />

      {/* Mode & Quality Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: "ecosystem", label: "Digital Universe", icon: Layers },
              { id: "finance", label: "Financial Galaxy", icon: Wallet },
              { id: "timeline", label: "Life Timeline 3D", icon: Clock },
              { id: "ai", label: "AI Command 3D", icon: Bot },
              { id: "knowledge", label: "Knowledge Galaxy", icon: Brain },
              { id: "business", label: "Business Universe", icon: Briefcase },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            return (
              <Button
                key={item.id}
                size="sm"
                variant={mode === item.id ? "primary" : "outline"}
                onClick={() => {
                  setMode(item.id);
                  setSelectedNode(null);
                }}
              >
                <Icon className="h-3.5 w-3.5" />
                {item.label}
              </Button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <Button
            size="sm"
            variant={physicsEnabled ? "primary" : "outline"}
            onClick={() => setPhysicsEnabled((v) => !v)}
          >
            {physicsEnabled ? (
              <>
                <Sparkles className="h-3.5 w-3.5" />
                Physics 3D (Rapier)
              </>
            ) : (
              <>
                <Orbit className="h-3.5 w-3.5" />
                Orbital 3D
              </>
            )}
          </Button>
          <Badge tone="cyan">
            <Cpu className="h-3 w-3" />
            Profile: {quality.label}
          </Badge>
          <div className="flex items-center gap-1 rounded-lg border border-border-subtle bg-bg-secondary p-1">
            <Sliders className="ml-1 h-3.5 w-3.5 text-text-muted" />
            {(["auto", "immersive", "lightweight", "static"] as const).map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => handleQualityChange(q)}
                className={`rounded px-2 py-0.5 text-[11px] capitalize ${
                  preferredQuality === q
                    ? "bg-bg-card font-semibold text-accent-cyan"
                    : "text-text-secondary hover:text-text-primary"
                }`}
              >
                {q}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 3D Viewport or Static Fallback */}
      {quality.mode === "static" ? (
        staticFallback
      ) : (
        <WebGLErrorBoundary fallback={staticFallback}>
          {physicsEnabled ? (
            <PhysicsUniverseCanvas
              nodes={nodes}
              quality={quality}
              selectedId={selectedNode?.id ?? null}
              onSelectNode={setSelectedNode}
            />
          ) : (
            <DigitalUniverseCanvas
              nodes={nodes}
              quality={quality}
              selectedId={selectedNode?.id ?? null}
              onSelectNode={setSelectedNode}
            />
          )}
        </WebGLErrorBoundary>
      )}

      {/* Selected Node Inspector */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            {selectedNode ? selectedNode.label : "Click any 3D node to inspect live workspace telemetry"}
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-text-secondary">
            {selectedNode
              ? selectedNode.subtitle
              : "Drag to orbit, scroll to zoom, or select a node to open its underlying module."}
          </p>
          {selectedNode && (
            <Link href={selectedNode.href}>
              <Button size="sm">
                Open Module
                <ArrowRight className="ml-1 h-3.5 w-3.5" />
              </Button>
            </Link>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
