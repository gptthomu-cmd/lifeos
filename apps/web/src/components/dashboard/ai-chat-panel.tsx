"use client";

import * as React from "react";
import { Bot, Check, Send, Sparkles, X } from "lucide-react";
import { aiApi, type ApiAiGatewayStatus, type ApiAiToolRun } from "@/lib/api";
import { useAppState } from "@/components/providers/app-state-provider";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SectionHeader } from "@/components/dashboard/section-header";
import { formatINR } from "@/lib/utils";

const SUGGESTED_COMMANDS = [
  "Plan my day",
  "Summarize my tasks",
  "Review my goals",
  "Analyze my spending",
  "Organize my projects",
  "Capture a new idea",
];

export function AIChatPanel() {
  const {
    authUser,
    activeWorkspaceId,
    activeWorkspace,
    notifyDataChanged,
    tasks,
    goals,
    projects,
    transactions,
    openQuickCreate,
  } = useAppState();
  const [prompt, setPrompt] = React.useState("");
  const [response, setResponse] = React.useState<string | null>(null);
  const [pendingRun, setPendingRun] = React.useState<ApiAiToolRun | null>(null);
  const [gwStatus, setGwStatus] = React.useState<ApiAiGatewayStatus | null>(null);
  const [sending, setSending] = React.useState(false);

  React.useEffect(() => {
    void aiApi.gatewayStatus().then(setGwStatus).catch(() => {});
  }, []);

  const runCommand = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;

    if (trimmed.toLowerCase().includes("capture a new idea")) {
      openQuickCreate("idea");
      return;
    }

    if (authUser && activeWorkspaceId) {
      setSending(true);
      try {
        const convs = await aiApi.listConversations(activeWorkspaceId);
        const conv =
          convs[0] ??
          (await aiApi.createConversation(activeWorkspaceId, {
            title: "Quick Command Thread",
            agent_key: "life",
          }));
        const turn = await aiApi.sendMessage(activeWorkspaceId, conv.id, {
          content: trimmed,
          use_memory: true,
        });
        setResponse(turn.assistant_message.content);
        setPendingRun(turn.proposed_tool_run);
        setPrompt("");
      } catch (err) {
        setResponse(
          err instanceof Error ? err.message : "Failed to reach AI Gateway."
        );
      } finally {
        setSending(false);
      }
      return;
    }

    const pendingCount = tasks.filter((t) => !t.completed).length;
    const totalExpense = transactions
      .filter((t) => t.type === "expense")
      .reduce((sum, t) => sum + t.amountInr, 0);

    setResponse(
      `[Stage 2/6 UI Preview — Sign in for persisted AI Gateway conversations]\n` +
        `Received command: "${trimmed}" in ${activeWorkspace} workspace.\n` +
        `Session snapshot: ${pendingCount} pending task(s), ${projects.length} project(s), ${goals.length} goal(s), ${formatINR(
          totalExpense
        )} expenses.`
    );
    setPrompt("");
  };

  const handleApprove = async () => {
    if (!activeWorkspaceId || !pendingRun) return;
    await aiApi.approveToolRun(activeWorkspaceId, pendingRun.id);
    setPendingRun(null);
    notifyDataChanged();
  };

  const handleReject = async () => {
    if (!activeWorkspaceId || !pendingRun) return;
    await aiApi.rejectToolRun(activeWorkspaceId, pendingRun.id);
    setPendingRun(null);
  };

  return (
    <Card className="border-accent-cyan/25 shadow-glowCyan">
      <CardHeader>
        <div className="w-full">
          <SectionHeader
            title="AI Assistant"
            subtitle="Local-first AI gateway (Ollama + Qwen)"
            icon={Bot}
            href="/ai-assistant"
            action={
              <Badge tone={gwStatus?.ollama_online ? "teal" : "warning"}>
                {gwStatus?.ollama_online
                  ? `Ollama Online (${gwStatus.configured_model})`
                  : "Ollama Offline • Gateway Ready"}
              </Badge>
            }
          />
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        <p className="text-sm font-medium text-text-primary">
          How can I help you today?
        </p>

        <div className="flex flex-wrap gap-2">
          {SUGGESTED_COMMANDS.map((cmd) => (
            <button
              key={cmd}
              type="button"
              onClick={() => void runCommand(cmd)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border-subtle bg-bg-secondary px-2.5 py-1.5 text-xs text-text-secondary transition hover:border-accent-cyan/45 hover:text-accent-cyan"
            >
              <Sparkles className="h-3 w-3 text-accent-cyan" />
              {cmd}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void runCommand(prompt);
          }}
          className="flex gap-2"
        >
          <Input
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Ask THOMU AI or type 'create task ...'..."
            aria-label="AI Assistant prompt"
          />
          <Button type="submit" variant="primary" disabled={!prompt.trim() || sending}>
            <Send className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{sending ? "Sending" : "Send"}</span>
          </Button>
        </form>

        {response ? (
          <div className="whitespace-pre-line rounded-lg border border-accent-cyan/25 bg-bg-secondary p-3.5 text-xs leading-relaxed text-text-secondary">
            {response}
          </div>
        ) : null}

        {pendingRun ? (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-accent-gold/40 bg-accent-gold/10 p-3 text-xs">
            <span className="text-text-primary">
              Approve tool <strong>{pendingRun.tool_name}</strong>:{" "}
              <code>{JSON.stringify(pendingRun.input_payload)}</code>
            </span>
            <div className="flex gap-2">
              <Button variant="primary" size="sm" onClick={() => void handleApprove()}>
                <Check className="h-3.5 w-3.5" />
                Approve
              </Button>
              <Button variant="outline" size="sm" onClick={() => void handleReject()}>
                <X className="h-3.5 w-3.5" />
                Reject
              </Button>
            </div>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
