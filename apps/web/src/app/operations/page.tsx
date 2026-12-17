"use client";

import * as React from "react";
import { Layers, Plus } from "lucide-react";
import { businessApi, type ApiWorkOrder } from "@/lib/api";
import { useAppState } from "@/components/providers/app-state-provider";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/empty-state";
import { formatINR } from "@/lib/utils";

export default function OperationsPage() {
  const { authUser, activeWorkspaceId } = useAppState();
  const [orders, setOrders] = React.useState<ApiWorkOrder[]>([]);
  const [vendors, setVendors] = React.useState<{ id: string; name: string; category: string }[]>([]);
  const [properties, setProperties] = React.useState<
    { id: string; name: string; property_type: string; units_count: number }[]
  >([]);
  const [woTitle, setWoTitle] = React.useState("");
  const [woType, setWoType] = React.useState("maintenance");
  const [woCost, setWoCost] = React.useState("0");
  const [vendorName, setVendorName] = React.useState("");
  const [propName, setPropName] = React.useState("");

  const load = React.useCallback(async () => {
    if (!authUser || !activeWorkspaceId) return;
    const [wos, vends, props] = await Promise.all([
      businessApi.listWorkOrders(activeWorkspaceId),
      businessApi.listVendors(activeWorkspaceId),
      businessApi.listProperties(activeWorkspaceId),
    ]);
    setOrders(wos);
    setVendors(vends);
    setProperties(props.properties);
  }, [authUser, activeWorkspaceId]);

  React.useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Operations"
        description="Work orders, maintenance logs, vendors, and explicitly entered property foundations."
        maturity={authUser ? "active" : "prototype"}
        targetStage="Stage 8"
      />

      {!authUser ? (
        <EmptyState
          icon={Layers}
          title="Sign in to manage business operations"
          description="Work orders, vendors, and properties are isolated inside your Business Workspace."
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-6">
            <CardHeader>
              <CardTitle>Work Orders &amp; Maintenance ({orders.length})</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!activeWorkspaceId || !woTitle.trim()) return;
                  await businessApi.createWorkOrder(activeWorkspaceId, {
                    title: woTitle.trim(),
                    record_type: woType,
                    estimated_cost_inr: woCost || "0.00",
                  });
                  setWoTitle("");
                  setWoCost("0");
                  await load();
                }}
                className="grid grid-cols-1 gap-2 sm:grid-cols-4"
              >
                <Input
                  value={woTitle}
                  onChange={(e) => setWoTitle(e.target.value)}
                  placeholder="Work order title..."
                  className="sm:col-span-2"
                />
                <Select value={woType} onChange={(e) => setWoType(e.target.value)}>
                  <option value="maintenance">Maintenance</option>
                  <option value="work_order">Work Order</option>
                  <option value="incident">Incident</option>
                </Select>
                <Button type="submit" variant="primary" size="sm">
                  <Plus className="h-3.5 w-3.5" />
                  Add
                </Button>
              </form>

              <ul className="space-y-2">
                {orders.map((o) => (
                  <li
                    key={o.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border-subtle bg-bg-secondary px-3 py-2 text-xs"
                  >
                    <div>
                      <p className="font-medium text-text-primary">{o.title}</p>
                      <p className="text-[11px] text-text-muted">
                        {o.record_type} • Est. {formatINR(Number(o.estimated_cost_inr))}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge tone={o.status === "resolved" ? "teal" : "gold"}>
                        {o.status}
                      </Badge>
                      {o.status !== "resolved" ? (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={async () => {
                            if (!activeWorkspaceId) return;
                            await businessApi.updateWorkOrderStatus(
                              activeWorkspaceId,
                              o.id,
                              "resolved"
                            );
                            await load();
                          }}
                        >
                          Resolve
                        </Button>
                      ) : null}
                    </div>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>

          <div className="space-y-6 lg:col-span-6">
            <Card>
              <CardHeader>
                <CardTitle>Vendors ({vendors.length})</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!activeWorkspaceId || !vendorName.trim()) return;
                    await businessApi.createVendor(activeWorkspaceId, {
                      name: vendorName.trim(),
                    });
                    setVendorName("");
                    await load();
                  }}
                  className="flex gap-2"
                >
                  <Input
                    value={vendorName}
                    onChange={(e) => setVendorName(e.target.value)}
                    placeholder="Vendor name..."
                  />
                  <Button type="submit" variant="outline" size="sm">
                    Add Vendor
                  </Button>
                </form>
                <ul className="space-y-1.5 text-xs">
                  {vendors.map((v) => (
                    <li
                      key={v.id}
                      className="flex items-center justify-between rounded-lg border border-border-subtle bg-bg-secondary px-3 py-2"
                    >
                      <span>{v.name}</span>
                      <Badge tone="default">{v.category}</Badge>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Properties Foundation ({properties.length})</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!activeWorkspaceId || !propName.trim()) return;
                    await businessApi.createProperty(activeWorkspaceId, {
                      name: propName.trim(),
                    });
                    setPropName("");
                    await load();
                  }}
                  className="flex gap-2"
                >
                  <Input
                    value={propName}
                    onChange={(e) => setPropName(e.target.value)}
                    placeholder="Property name..."
                  />
                  <Button type="submit" variant="outline" size="sm">
                    Add Property
                  </Button>
                </form>
                <ul className="space-y-1.5 text-xs">
                  {properties.map((p) => (
                    <li
                      key={p.id}
                      className="flex items-center justify-between rounded-lg border border-border-subtle bg-bg-secondary px-3 py-2"
                    >
                      <span>{p.name}</span>
                      <Badge tone="cyan">{p.property_type}</Badge>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
