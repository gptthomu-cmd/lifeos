"use client";

import * as React from "react";
import { Boxes, Plus } from "lucide-react";
import { businessApi, type ApiBusinessAsset } from "@/lib/api";
import { useAppState } from "@/components/providers/app-state-provider";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FieldLabel, Input, Select } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/empty-state";
import { formatINR } from "@/lib/utils";

export default function AssetsPage() {
  const { authUser, activeWorkspaceId } = useAppState();
  const [assets, setAssets] = React.useState<ApiBusinessAsset[]>([]);
  const [name, setName] = React.useState("");
  const [category, setCategory] = React.useState("equipment");
  const [estValue, setEstValue] = React.useState("");
  const [maintDate, setMaintDate] = React.useState("");

  const load = React.useCallback(async () => {
    if (!authUser || !activeWorkspaceId) return;
    setAssets(await businessApi.listAssets(activeWorkspaceId));
  }, [authUser, activeWorkspaceId]);

  React.useEffect(() => {
    void load();
  }, [load]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeWorkspaceId || !name.trim()) return;
    await businessApi.createAsset(activeWorkspaceId, {
      name: name.trim(),
      asset_category: category,
      estimated_value: estValue || "0.00",
      next_maintenance_date: maintDate || null,
    });
    setName("");
    setEstValue("");
    setMaintDate("");
    await load();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Assets"
        description="Track equipment, computers, vehicles, properties, EV charging infrastructure, and digital assets."
        maturity={authUser ? "active" : "prototype"}
        targetStage="Stage 8"
      />

      {!authUser ? (
        <EmptyState
          icon={Boxes}
          title="Sign in to manage workspace assets"
          description="Assets and maintenance schedules are scoped strictly by workspace."
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-4">
            <CardHeader>
              <CardTitle>Register Asset</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleCreate} className="space-y-3">
                <div>
                  <FieldLabel htmlFor="as-name">Asset Name</FieldLabel>
                  <Input
                    id="as-name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g., Ubuntu Server / EV Charger"
                    className="mt-1"
                  />
                </div>
                <div>
                  <FieldLabel htmlFor="as-cat">Category</FieldLabel>
                  <Select
                    id="as-cat"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="mt-1"
                  >
                    <option value="equipment">Equipment</option>
                    <option value="computers">Computers</option>
                    <option value="vehicles">Vehicles</option>
                    <option value="buildings">Buildings</option>
                    <option value="properties">Properties</option>
                    <option value="ev_charging">EV Charging Infrastructure</option>
                    <option value="furniture">Furniture</option>
                    <option value="digital">Digital Assets</option>
                    <option value="custom">Custom</option>
                  </Select>
                </div>
                <div>
                  <FieldLabel htmlFor="as-val">Estimated Value (₹)</FieldLabel>
                  <Input
                    id="as-val"
                    type="number"
                    step="0.01"
                    value={estValue}
                    onChange={(e) => setEstValue(e.target.value)}
                    className="mt-1"
                  />
                </div>
                <div>
                  <FieldLabel htmlFor="as-maint">Next Maintenance Date</FieldLabel>
                  <Input
                    id="as-maint"
                    type="date"
                    value={maintDate}
                    onChange={(e) => setMaintDate(e.target.value)}
                    className="mt-1"
                  />
                </div>
                <Button type="submit" variant="primary" className="w-full">
                  <Plus className="h-4 w-4" />
                  Save Asset
                </Button>
              </form>
            </CardContent>
          </Card>

          <div className="space-y-3 lg:col-span-8">
            {assets.length === 0 ? (
              <EmptyState
                icon={Boxes}
                title="No assets registered yet"
                description="Register hardware, vehicles, properties, or EV infrastructure."
              />
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {assets.map((a) => (
                  <Card key={a.id}>
                    <CardContent className="space-y-2 pt-5">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-semibold text-text-primary">
                          {a.name}
                        </p>
                        <Badge tone="cyan">{a.asset_category}</Badge>
                      </div>
                      <p className="text-base font-semibold tabular-nums text-accent-gold">
                        {formatINR(Number(a.estimated_value))}
                      </p>
                      <p className="text-[11px] text-text-muted">
                        Status: {a.status}
                        {a.next_maintenance_date
                          ? ` • Maint: ${a.next_maintenance_date}`
                          : ""}
                      </p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
