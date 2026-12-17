"use client";

import * as React from "react";
import Link from "next/link";
import { Landmark, Plus } from "lucide-react";
import { financeApi, type ApiFinanceAccount } from "@/lib/api";
import { useAppState } from "@/components/providers/app-state-provider";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FieldError, FieldLabel, Input, Select } from "@/components/ui/input";
import { EmptyState, LoadingState } from "@/components/ui/empty-state";
import { formatINR } from "@/lib/utils";

export default function FinanceAccountsPage() {
  const { authUser, activeWorkspaceId, activeWorkspace, notifyDataChanged } =
    useAppState();
  const [accounts, setAccounts] = React.useState<ApiFinanceAccount[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [name, setName] = React.useState("");
  const [accountType, setAccountType] = React.useState("savings");
  const [institution, setInstitution] = React.useState("");
  const [openingBalance, setOpeningBalance] = React.useState("0.00");
  const [error, setError] = React.useState<string | null>(null);

  const load = React.useCallback(async () => {
    if (!authUser || !activeWorkspaceId) return;
    setLoading(true);
    try {
      setAccounts(await financeApi.listAccounts(activeWorkspaceId));
    } finally {
      setLoading(false);
    }
  }, [authUser, activeWorkspaceId]);

  React.useEffect(() => {
    void load();
  }, [load]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeWorkspaceId) return;
    if (!name.trim()) {
      setError("Account name is required.");
      return;
    }
    setError(null);
    try {
      await financeApi.createAccount(activeWorkspaceId, {
        name: name.trim(),
        account_type: accountType,
        institution: institution.trim() || null,
        currency: "INR",
        opening_balance: openingBalance || "0.00",
      });
      setName("");
      setInstitution("");
      setOpeningBalance("0.00");
      notifyDataChanged();
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create account.");
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Accounts"
        description={`Manual accounts for your ${activeWorkspace} workspace in INR (₹). No bank credentials stored.`}
        maturity={authUser ? "active" : "prototype"}
        targetStage="Stage 5"
      />

      {!authUser ? (
        <EmptyState
          icon={Landmark}
          title="Sign in to manage financial accounts"
          description="Accounts are stored privately per workspace with backend authorization."
          actionLabel="Sign In"
          onAction={() => {}}
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-4">
            <CardHeader>
              <CardTitle>Add Manual Account</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleCreate} className="space-y-3">
                <div>
                  <FieldLabel htmlFor="acc-name">Account Name</FieldLabel>
                  <Input
                    id="acc-name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g., Primary Savings"
                    className="mt-1"
                  />
                </div>
                <div>
                  <FieldLabel htmlFor="acc-type">Account Type</FieldLabel>
                  <Select
                    id="acc-type"
                    value={accountType}
                    onChange={(e) => setAccountType(e.target.value)}
                    className="mt-1"
                  >
                    <option value="savings">Savings</option>
                    <option value="current">Current</option>
                    <option value="cash">Cash</option>
                    <option value="digital_wallet">Digital Wallet</option>
                    <option value="investment">Investment</option>
                    <option value="custom">Custom</option>
                  </Select>
                </div>
                <div>
                  <FieldLabel htmlFor="acc-inst">Institution (optional)</FieldLabel>
                  <Input
                    id="acc-inst"
                    value={institution}
                    onChange={(e) => setInstitution(e.target.value)}
                    placeholder="e.g., HDFC / Cash"
                    className="mt-1"
                  />
                </div>
                <div>
                  <FieldLabel htmlFor="acc-bal">Opening Balance (INR ₹)</FieldLabel>
                  <Input
                    id="acc-bal"
                    type="number"
                    step="0.01"
                    value={openingBalance}
                    onChange={(e) => setOpeningBalance(e.target.value)}
                    className="mt-1"
                  />
                </div>
                <FieldError message={error} />
                <Button type="submit" variant="primary" className="w-full">
                  <Plus className="h-4 w-4" />
                  Create Account
                </Button>
              </form>
            </CardContent>
          </Card>

          <div className="space-y-3 lg:col-span-8">
            {loading && accounts.length === 0 ? (
              <LoadingState message="Loading accounts..." />
            ) : accounts.length === 0 ? (
              <EmptyState
                icon={Landmark}
                title="No accounts created yet"
                description="Create your first Cash, Savings, or Business Current account to record transactions."
              />
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {accounts.map((acc) => (
                  <Card key={acc.id}>
                    <CardContent className="space-y-2 pt-5">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-semibold text-text-primary">
                          {acc.name}
                        </p>
                        <Badge tone="cyan">{acc.account_type}</Badge>
                      </div>
                      <p className="text-lg font-semibold tabular-nums text-accent-gold">
                        {formatINR(Number(acc.current_balance))}
                      </p>
                      <p className="text-[11px] text-text-muted">
                        {acc.institution || "Manual ledger"} • Opening{" "}
                        {formatINR(Number(acc.opening_balance))}
                      </p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
            <Link
              href="/finance/transactions"
              className="inline-block text-xs font-medium text-accent-cyan hover:underline"
            >
              Go to Transactions Ledger →
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
