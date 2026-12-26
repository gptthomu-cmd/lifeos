"use client";

import * as React from "react";
import Link from "next/link";
import {
  Boxes,
  Briefcase,
  Building2,
  FolderKanban,
  Lock,
  TrendingUp,
  Wrench,
  Zap,
} from "lucide-react";
import { Spotlight } from "@/components/motion-primitives/spotlight";
import { businessApi, type ApiBusinessDashboard } from "@/lib/api";
import { useAppState } from "@/components/providers/app-state-provider";
import { PageHeader } from "@/components/layout/page-header";
import { StatCard } from "@/components/dashboard/stat-card";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ProjectsPanel } from "@/components/dashboard/projects-panel";
import { FinanceOverview } from "@/components/dashboard/finance-overview";
import { formatINR } from "@/lib/utils";

export default function BusinessPage() {
  const {
    authUser,
    activeWorkspaceId,
    activeWorkspace,
    setActiveWorkspace,
  } = useAppState();
  const [dash, setDash] = React.useState<ApiBusinessDashboard | null>(null);
  const [companyName, setCompanyName] = React.useState("");
  const [industry, setIndustry] = React.useState("");

  const load = React.useCallback(async () => {
    if (!authUser || !activeWorkspaceId || activeWorkspace !== "business") return;
    const d = await businessApi.dashboard(activeWorkspaceId);
    setDash(d);
    if (d.profile) {
      setCompanyName(d.profile.company_name);
      setIndustry(d.profile.industry || "");
    }
  }, [authUser, activeWorkspaceId, activeWorkspace]);

  React.useEffect(() => {
    void load();
  }, [load]);

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeWorkspaceId || !companyName.trim()) return;
    await businessApi.upsertProfile(activeWorkspaceId, {
      company_name: companyName.trim(),
      industry: industry.trim() || null,
    });
    await load();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Business Dashboard"
        description="Dedicated Business OS command surface isolated from personal life & personal finance."
        maturity={authUser ? "active" : "prototype"}
        targetStage="Stage 8"
        actions={
          activeWorkspace === "business" ? (
            <div className="flex gap-2">
              <Link href="/assets">
                <Button variant="outline" size="sm">
                  Assets
                </Button>
              </Link>
              <Link href="/operations">
                <Button variant="primary" size="sm">
                  Operations
                </Button>
              </Link>
            </div>
          ) : undefined
        }
      />

      {activeWorkspace !== "business" ? (
        <Card className="border-accent-gold/35">
          <CardContent className="flex flex-wrap items-center justify-between gap-4 pt-5">
            <div className="flex items-start gap-3">
              <Lock className="mt-0.5 h-4 w-4 shrink-0 text-accent-gold" />
              <div>
                <p className="text-sm font-semibold text-text-primary">
                  Business Workspace Not Active
                </p>
                <p className="mt-0.5 text-xs text-text-secondary">
                  Switch to Business Workspace to inspect business finances, assets,
                  properties, and operations.
                </p>
              </div>
            </div>
            <Button
              variant="gold"
              size="sm"
              onClick={() => setActiveWorkspace("business")}
            >
              <Briefcase className="h-3.5 w-3.5" />
              Switch to Business Workspace
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          {dash ? (
            <>
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard
                  title="Business Cash Flow"
                  value={formatINR(Number(dash.cash_flow_inr))}
                  context={`Rev ${formatINR(Number(dash.revenue_inr))} • Exp ${formatINR(
                    Number(dash.expenses_inr)
                  )}`}
                  icon={TrendingUp}
                  tone="teal"
                />
                <StatCard
                  title="Active Projects"
                  value={String(dash.active_projects_count)}
                  context={`${dash.pending_tasks_count} pending task(s)`}
                  icon={FolderKanban}
                  tone="cyan"
                />
                <StatCard
                  title="Business Assets"
                  value={String(dash.assets_count)}
                  context={`Est. value ${formatINR(Number(dash.total_asset_value_inr))}`}
                  icon={Boxes}
                  tone="gold"
                />
                <StatCard
                  title="Open Work Orders"
                  value={String(dash.open_work_orders_count)}
                  context={`${dash.maintenance_alerts.length} maintenance alert(s)`}
                  icon={Wrench}
                  tone="default"
                />
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
                {[
                  {
                    name: "NKT Group",
                    role: "Holding & Group Operations",
                    href: "/workspaces",
                    icon: Briefcase,
                    tone: "text-accent-gold",
                  },
                  {
                    name: "NKT Vessels House",
                    role: "Commercial Retail & Inventory",
                    href: "/operations",
                    icon: Building2,
                    tone: "text-accent-cyan",
                  },
                  {
                    name: "Nedumpurath Towers",
                    role: "Real Estate, Leases & Maintenance",
                    href: "/assets",
                    icon: Building2,
                    tone: "text-accent-teal",
                  },
                  {
                    name: "NKT Charge Hub",
                    role: "EV Charging Stations & Energy",
                    href: "/operations",
                    icon: Zap,
                    tone: "text-accent-cyan",
                  },
                ].map((entity) => {
                  const Icon = entity.icon;
                  return (
                    <Link
                      key={entity.name}
                      href={entity.href}
                      className="group relative overflow-hidden rounded-2xl border border-border-subtle bg-bg-card/90 p-4 transition hover:-translate-y-0.5 hover:border-accent-cyan/40"
                    >
                      <Spotlight size={160} />
                      <div className="relative z-10 flex items-center justify-between">
                        <Icon className={`h-4 w-4 ${entity.tone}`} strokeWidth={1.85} />
                        <span className="rounded border border-border-subtle bg-bg-secondary px-1.5 py-0.5 text-[10px] text-text-muted">
                          NKT OS
                        </span>
                      </div>
                      <p className="relative z-10 mt-3 text-sm font-semibold text-text-primary">
                        {entity.name}
                      </p>
                      <p className="relative z-10 mt-0.5 text-[11px] text-text-secondary">
                        {entity.role}
                      </p>
                    </Link>
                  );
                })}
              </div>

              <Card>
                <CardHeader>
                  <CardTitle>Business Profile &amp; GST Foundation</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <form
                    onSubmit={saveProfile}
                    className="grid grid-cols-1 gap-2 sm:grid-cols-3"
                  >
                    <Input
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      placeholder="Business / Company Name"
                    />
                    <Input
                      value={industry}
                      onChange={(e) => setIndustry(e.target.value)}
                      placeholder="Industry"
                    />
                    <Button type="submit" variant="primary" size="sm">
                      Save Business Profile
                    </Button>
                  </form>
                  <p className="text-[11px] text-text-muted">
                    {dash.gst_foundation_note}
                  </p>
                </CardContent>
              </Card>
            </>
          ) : null}

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <ProjectsPanel />
            <FinanceOverview />
          </div>
        </div>
      )}
    </div>
  );
}
