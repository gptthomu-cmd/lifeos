"use client";

import * as React from "react";
import { Bot, Send, Sparkles } from "lucide-react";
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
    activeWorkspace,
    tasks,
    goals,
    projects,
    transactions,
    openQuickCreate,
  } = useAppState();
  const [prompt, setPrompt] = React.useState("");
  const [response, setResponse] = React.useState<string | null>(null);

  const runPreviewCommand = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;

    if (trimmed.toLowerCase().includes("capture a new idea")) {
      openQuickCreate("idea");
      return;
    }

    const pendingCount = tasks.filter((t) => !t.completed).length;
    const totalExpense = transactions
      .filter((t) => t.type === "expense")
      .reduce((sum, t) => sum + t.amountInr, 0);

    setResponse(
      `[Stage 2 UI Preview — Local Ollama + Qwen connects in Stage 6]\n` +
        `Received command: "${trimmed}" in ${activeWorkspace} workspace.\n` +
        `Current session snapshot: ${pendingCount} pending task(s), ${projects.length} project(s), ${goals.length} goal(s), ${formatINR(
          totalExpense
        )} recorded prototype expenses.`
    );
    setPrompt("");
  };

  return (
    <Card className="border-accent-cyan/25 shadow-glowCyan">
      <CardHeader>
        <div className="w-full">
          <SectionHeader
            title="AI Assistant"
            subtitle="Local-first AI command interface (UI preview — Ollama connects in Stage 6)"
            icon={Bot}
            href="/ai-assistant"
            action={<Badge tone="warning">AI Not Connected (Stage 6)</Badge>}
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
              onClick={() => runPreviewCommand(cmd)}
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
            runPreviewCommand(prompt);
          }}
          className="flex gap-2"
        >
          <Input
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Ask THOMU AI (UI preview only)..."
            aria-label="AI Assistant prompt"
          />
          <Button type="submit" variant="primary" disabled={!prompt.trim()}>
            <Send className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Preview</span>
          </Button>
        </form>

        {response ? (
          <div className="whitespace-pre-line rounded-lg border border-accent-cyan/25 bg-bg-secondary p-3.5 text-xs leading-relaxed text-text-secondary">
            {response}
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
