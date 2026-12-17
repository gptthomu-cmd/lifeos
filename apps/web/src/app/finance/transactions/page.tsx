"use client";

import * as React from "react";
import Link from "next/link";
import { Plus, ReceiptIndianRupee, RotateCcw, Upload } from "lucide-react";
import {
  financeApi,
  type ApiFinanceAccount,
  type ApiFinanceTransaction,
  type CsvPreviewResponse,
} from "@/lib/api";
import { useAppState } from "@/components/providers/app-state-provider";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FieldError, FieldLabel, Input, Select, Textarea } from "@/components/ui/input";
import { EmptyState, LoadingState } from "@/components/ui/empty-state";
import {
  ResponsiveTable,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from "@/components/ui/table";
import { cn, formatINR } from "@/lib/utils";

export default function TransactionsPage() {
  const { authUser, activeWorkspaceId, activeWorkspace, notifyDataChanged } =
    useAppState();
  const [accounts, setAccounts] = React.useState<ApiFinanceAccount[]>([]);
  const [txs, setTxs] = React.useState<ApiFinanceTransaction[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [accountId, setAccountId] = React.useState("");
  const [txType, setTxType] = React.useState("expense");
  const [amount, setAmount] = React.useState("");
  const [category, setCategory] = React.useState("General");
  const [description, setDescription] = React.useState("");
  const [txDate, setTxDate] = React.useState(() => new Date().toISOString().slice(0, 10));
  const [csvText, setCsvText] = React.useState("");
  const [csvPreview, setCsvPreview] = React.useState<CsvPreviewResponse | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  const load = React.useCallback(async () => {
    if (!authUser || !activeWorkspaceId) return;
    setLoading(true);
    try {
      const [accs, list] = await Promise.all([
        financeApi.listAccounts(activeWorkspaceId),
        financeApi.listTransactions(activeWorkspaceId),
      ]);
      setAccounts(accs);
      setTxs(list);
      if (!accountId && accs[0]) {
        setAccountId(accs[0].id);
      }
    } finally {
      setLoading(false);
    }
  }, [authUser, activeWorkspaceId, accountId]);

  React.useEffect(() => {
    void load();
  }, [load]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeWorkspaceId || !accountId) {
      setError("Please select or create an account first.");
      return;
    }
    if (!description.trim() || Number(amount) <= 0) {
      setError("Enter a description and positive INR amount.");
      return;
    }
    setError(null);
    try {
      await financeApi.createTransaction(activeWorkspaceId, {
        account_id: accountId,
        transaction_type: txType,
        amount,
        tx_date: txDate,
        category: category.trim() || "General",
        description: description.trim(),
      });
      setAmount("");
      setDescription("");
      notifyDataChanged();
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save transaction.");
    }
  };

  const handleReverse = async (id: string) => {
    if (!activeWorkspaceId) return;
    await financeApi.reverseTransaction(activeWorkspaceId, id);
    notifyDataChanged();
    await load();
  };

  const handlePreviewCsv = async () => {
    if (!activeWorkspaceId || !accountId || !csvText.trim()) return;
    const prev = await financeApi.previewCsv(activeWorkspaceId, {
      account_id: accountId,
      csv_text: csvText,
    });
    setCsvPreview(prev);
  };

  const handleConfirmCsv = async () => {
    if (!activeWorkspaceId || !accountId || !csvPreview) return;
    await financeApi.confirmCsv(activeWorkspaceId, {
      account_id: accountId,
      rows: csvPreview.rows,
    });
    setCsvPreview(null);
    setCsvText("");
    notifyDataChanged();
    await load();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Transactions"
        description={`Exact-decimal INR (₹) ledger for your ${activeWorkspace} workspace.`}
        maturity={authUser ? "active" : "prototype"}
        targetStage="Stage 5"
      />

      {!authUser ? (
        <EmptyState
          icon={ReceiptIndianRupee}
          title="Sign in to record financial transactions"
          description="Ledger entries are stored in PostgreSQL/SQLite with strict workspace isolation."
        />
      ) : accounts.length === 0 ? (
        <Card>
          <CardContent className="flex flex-wrap items-center justify-between gap-4 pt-5">
            <p className="text-xs text-text-secondary">
              Create an account first before recording income or expenses.
            </p>
            <Link href="/finance/accounts">
              <Button variant="primary" size="sm">
                Create Account
              </Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <Card className="lg:col-span-5">
              <CardHeader>
                <CardTitle>Record Transaction</CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleCreate} className="space-y-3">
                  <div>
                    <FieldLabel htmlFor="tx-acc">Account</FieldLabel>
                    <Select
                      id="tx-acc"
                      value={accountId}
                      onChange={(e) => setAccountId(e.target.value)}
                      className="mt-1"
                    >
                      {accounts.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.name} ({formatINR(Number(a.current_balance))})
                        </option>
                      ))}
                    </Select>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <FieldLabel htmlFor="tx-type">Type</FieldLabel>
                      <Select
                        id="tx-type"
                        value={txType}
                        onChange={(e) => setTxType(e.target.value)}
                        className="mt-1"
                      >
                        <option value="expense">Expense</option>
                        <option value="income">Income</option>
                        <option value="refund">Refund</option>
                        <option value="adjustment">Adjustment</option>
                      </Select>
                    </div>
                    <div>
                      <FieldLabel htmlFor="tx-amt">Amount (₹)</FieldLabel>
                      <Input
                        id="tx-amt"
                        type="number"
                        step="0.01"
                        min="0.01"
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                        className="mt-1"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <FieldLabel htmlFor="tx-cat">Category</FieldLabel>
                      <Input
                        id="tx-cat"
                        value={category}
                        onChange={(e) => setCategory(e.target.value)}
                        className="mt-1"
                      />
                    </div>
                    <div>
                      <FieldLabel htmlFor="tx-date">Date</FieldLabel>
                      <Input
                        id="tx-date"
                        type="date"
                        value={txDate}
                        onChange={(e) => setTxDate(e.target.value)}
                        className="mt-1"
                      />
                    </div>
                  </div>
                  <div>
                    <FieldLabel htmlFor="tx-desc">Description</FieldLabel>
                    <Input
                      id="tx-desc"
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="e.g., Server hosting or Client invoice"
                      className="mt-1"
                    />
                  </div>
                  <FieldError message={error} />
                  <Button type="submit" variant="primary" className="w-full">
                    <Plus className="h-4 w-4" />
                    Save Transaction
                  </Button>
                </form>
              </CardContent>
            </Card>

            <Card className="lg:col-span-7">
              <CardHeader>
                <CardTitle>CSV Import (Preview Before Saving)</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-xs text-text-secondary">
                  Columns: <code className="text-accent-cyan">date,type,amount,category,description,merchant</code>
                </p>
                <Textarea
                  value={csvText}
                  onChange={(e) => setCsvText(e.target.value)}
                  placeholder={"date,type,amount,category,description,merchant\n2026-12-17,expense,450.00,Software,Domain renewal,Namecheap"}
                  className="font-mono text-xs"
                />
                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => void handlePreviewCsv()}
                    disabled={!csvText.trim()}
                  >
                    <Upload className="h-3.5 w-3.5" />
                    Preview CSV
                  </Button>
                  {csvPreview && csvPreview.valid_count > 0 ? (
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => void handleConfirmCsv()}
                    >
                      Confirm Import ({csvPreview.valid_count} valid)
                    </Button>
                  ) : null}
                </div>
                {csvPreview ? (
                  <p className="text-xs text-text-secondary">
                    Valid: {csvPreview.valid_count} • Errors: {csvPreview.error_count} •
                    Duplicates flagged: {csvPreview.duplicate_count}
                  </p>
                ) : null}
              </CardContent>
            </Card>
          </div>

          {loading && txs.length === 0 ? (
            <LoadingState message="Loading transactions..." />
          ) : txs.length === 0 ? (
            <EmptyState
              icon={ReceiptIndianRupee}
              title="No transactions recorded yet"
              description="Record an income, expense, or refund entry above."
            />
          ) : (
            <ResponsiveTable>
              <TableHead>
                <TableRow>
                  <TableHeaderCell>Description</TableHeaderCell>
                  <TableHeaderCell>Type</TableHeaderCell>
                  <TableHeaderCell>Category</TableHeaderCell>
                  <TableHeaderCell>Date</TableHeaderCell>
                  <TableHeaderCell className="text-right">Amount</TableHeaderCell>
                  <TableHeaderCell className="text-right">Action</TableHeaderCell>
                </TableRow>
              </TableHead>
              <tbody>
                {txs.map((tx) => (
                  <TableRow key={tx.id}>
                    <TableCell className="font-medium">
                      {tx.description}
                      {tx.is_reversed ? (
                        <span className="ml-2 text-xs text-text-muted">(Reversed)</span>
                      ) : null}
                    </TableCell>
                    <TableCell>
                      <Badge tone={tx.transaction_type === "income" ? "teal" : "default"}>
                        {tx.transaction_type}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-text-secondary">{tx.category}</TableCell>
                    <TableCell className="text-text-secondary">{tx.tx_date}</TableCell>
                    <TableCell
                      className={cn(
                        "text-right font-semibold tabular-nums",
                        tx.transaction_type === "income" ||
                          tx.transaction_type === "refund"
                          ? "text-accent-teal"
                          : "text-text-primary"
                      )}
                    >
                      {formatINR(Number(tx.amount))}
                    </TableCell>
                    <TableCell className="text-right">
                      {!tx.is_reversed ? (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => void handleReverse(tx.id)}
                          title="Safe reversal"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                        </Button>
                      ) : null}
                    </TableCell>
                  </TableRow>
                ))}
              </tbody>
            </ResponsiveTable>
          )}
        </div>
      )}
    </div>
  );
}
