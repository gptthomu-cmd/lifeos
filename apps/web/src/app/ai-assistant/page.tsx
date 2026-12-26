"use client";

import * as React from "react";
import {
  Bot,
  Brain,
  Check,
  MessageSquarePlus,
  Send,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";
import {
  aiApi,
  type ApiAiConversation,
  type ApiAiGatewayStatus,
  type ApiAiMemory,
  type ApiAiMessage,
  type ApiAiToolRun,
} from "@/lib/api";
import { useAppState } from "@/components/providers/app-state-provider";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/empty-state";
import { Spotlight } from "@/components/motion-primitives/spotlight";
import { cn } from "@/lib/utils";

export default function AIAssistantPage() {
  const { authUser, activeWorkspaceId, notifyDataChanged } = useAppState();
  const [gw, setGw] = React.useState<ApiAiGatewayStatus | null>(null);
  const [conversations, setConversations] = React.useState<ApiAiConversation[]>([]);
  const [activeConvId, setActiveConvId] = React.useState<string | null>(null);
  const [messages, setMessages] = React.useState<ApiAiMessage[]>([]);
  const [toolRuns, setToolRuns] = React.useState<ApiAiToolRun[]>([]);
  const [memories, setMemories] = React.useState<ApiAiMemory[]>([]);
  const [prompt, setPrompt] = React.useState("");
  const [useMemory, setUseMemory] = React.useState(true);
  const [selectedModel, setSelectedModel] = React.useState("qwen2.5:7b");
  const [memTitle, setMemTitle] = React.useState("");
  const [memContent, setMemContent] = React.useState("");
  const [memCat, setMemCat] = React.useState("preferences");

  const loadAll = React.useCallback(async () => {
    const status = await aiApi.gatewayStatus().catch(() => null);
    setGw(status);
    if (!authUser || !activeWorkspaceId) return;
    const [convs, runs, mems] = await Promise.all([
      aiApi.listConversations(activeWorkspaceId),
      aiApi.listToolRuns(activeWorkspaceId),
      aiApi.listMemory(activeWorkspaceId),
    ]);
    setConversations(convs);
    setToolRuns(runs);
    setMemories(mems);
    const chosenId =
      activeConvId && convs.some((c) => c.id === activeConvId)
        ? activeConvId
        : convs[0]?.id ?? null;
    setActiveConvId(chosenId);
    if (chosenId) {
      setMessages(await aiApi.listMessages(activeWorkspaceId, chosenId));
    } else {
      setMessages([]);
    }
  }, [authUser, activeWorkspaceId, activeConvId]);

  React.useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleNewConv = async () => {
    if (!activeWorkspaceId) return;
    const c = await aiApi.createConversation(activeWorkspaceId, {
      title: `Session ${conversations.length + 1}`,
      model_name: selectedModel,
    });
    setActiveConvId(c.id);
    await loadAll();
  };

  const handleDeleteConv = async (id: string) => {
    if (!activeWorkspaceId) return;
    await aiApi.deleteConversation(activeWorkspaceId, id);
    if (activeConvId === id) setActiveConvId(null);
    await loadAll();
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeWorkspaceId || !prompt.trim()) return;
    let convId = activeConvId;
    if (!convId) {
      const c = await aiApi.createConversation(activeWorkspaceId, {
        title: prompt.trim().slice(0, 40),
        model_name: selectedModel,
      });
      convId = c.id;
      setActiveConvId(convId);
    }
    await aiApi.sendMessage(activeWorkspaceId, convId, {
      content: prompt.trim(),
      use_memory: useMemory,
    });
    setPrompt("");
    await loadAll();
  };

  const handleApproveRun = async (runId: string) => {
    if (!activeWorkspaceId) return;
    await aiApi.approveToolRun(activeWorkspaceId, runId);
    notifyDataChanged();
    await loadAll();
  };

  const handleRejectRun = async (runId: string) => {
    if (!activeWorkspaceId) return;
    await aiApi.rejectToolRun(activeWorkspaceId, runId);
    await loadAll();
  };

  const handleAddMemory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeWorkspaceId || !memTitle.trim() || !memContent.trim()) return;
    await aiApi.createMemory(activeWorkspaceId, {
      category: memCat,
      title: memTitle.trim(),
      content: memContent.trim(),
    });
    setMemTitle("");
    setMemContent("");
    await loadAll();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="AI Assistant & Local Gateway"
        description="Local-first AI with Ollama + Qwen, inspectable memory, and explicit approval for write actions."
        maturity="active"
        actions={
          <Badge tone={gw?.ollama_online ? "teal" : "warning"}>
            {gw?.ollama_online
              ? `Ollama Online (${gw.available_models.length} models)`
              : "Ollama Offline • Safe Gateway Fallback"}
          </Badge>
        }
      />

      {!authUser ? (
        <EmptyState
          icon={Bot}
          title="Sign in to use the persisted AI Assistant"
          description="Conversations, inspectable memory, and approval-gated tool runs are scoped to your workspace."
        />
      ) : (
        <div className="space-y-6">
          {/* Quick Agent Presets */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { name: "Personal Assistant", prompt: "Summarize my top priorities for today." },
              { name: "AI CFO Agent", prompt: "Review my monthly INR cash flow and savings rate." },
              { name: "NKT Business Ops", prompt: "Check open work orders and business tasks." },
              { name: "Second Brain", prompt: "Search my workspace notes for recent project ideas." },
            ].map((agent) => (
              <button
                key={agent.name}
                type="button"
                onClick={() => setPrompt(agent.prompt)}
                className="group relative overflow-hidden rounded-2xl border border-border-subtle bg-bg-card/90 p-3.5 text-left transition hover:border-accent-cyan/40"
              >
                <Spotlight size={140} />
                <div className="relative z-10 flex items-center gap-2">
                  <Bot className="h-3.5 w-3.5 text-accent-cyan" />
                  <span className="text-xs font-semibold text-text-primary">{agent.name}</span>
                </div>
                <p className="relative z-10 mt-1 truncate text-[11px] text-text-muted">
                  {agent.prompt}
                </p>
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          {/* Left: Conversations & Memory */}
          <div className="space-y-6 xl:col-span-4">
            <Card>
              <CardHeader>
                <CardTitle>Conversations</CardTitle>
                <Button variant="outline" size="sm" onClick={() => void handleNewConv()}>
                  <MessageSquarePlus className="h-3.5 w-3.5" />
                  New
                </Button>
              </CardHeader>
              <CardContent className="space-y-2">
                {conversations.length === 0 ? (
                  <p className="text-xs text-text-secondary">
                    Start typing to create your first conversation.
                  </p>
                ) : (
                  conversations.map((c) => (
                    <div
                      key={c.id}
                      className={cn(
                        "flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs",
                        c.id === activeConvId
                          ? "border-accent-cyan/45 bg-accent-cyan/10 text-accent-cyan"
                          : "border-border-subtle bg-bg-secondary text-text-primary"
                      )}
                    >
                      <button
                        type="button"
                        onClick={() => setActiveConvId(c.id)}
                        className="flex-1 truncate text-left font-medium"
                      >
                        {c.title}
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDeleteConv(c.id)}
                        aria-label={`Delete ${c.title}`}
                        className="text-text-muted hover:text-status-danger"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <Brain className="h-4 w-4 text-accent-gold" />
                  <CardTitle>Inspectable AI Memory</CardTitle>
                </div>
                <label className="flex items-center gap-1.5 text-xs text-text-secondary">
                  <input
                    type="checkbox"
                    checked={useMemory}
                    onChange={(e) => setUseMemory(e.target.checked)}
                  />
                  Enabled
                </label>
              </CardHeader>
              <CardContent className="space-y-3">
                <form onSubmit={handleAddMemory} className="space-y-2">
                  <Select
                    value={memCat}
                    onChange={(e) => setMemCat(e.target.value)}
                    aria-label="Memory category"
                  >
                    <option value="preferences">Preferences</option>
                    <option value="project_context">Project Context</option>
                    <option value="goals">Long-term Goals</option>
                    <option value="work_context">Work Context</option>
                    <option value="approved_facts">Approved Facts</option>
                    <option value="business_context">Business Context</option>
                  </Select>
                  <Input
                    value={memTitle}
                    onChange={(e) => setMemTitle(e.target.value)}
                    placeholder="Memory title"
                  />
                  <Input
                    value={memContent}
                    onChange={(e) => setMemContent(e.target.value)}
                    placeholder="Approved context detail..."
                  />
                  <Button type="submit" variant="outline" size="sm" className="w-full">
                    Save Approved Memory
                  </Button>
                </form>

                <ul className="space-y-1.5">
                  {memories.map((m) => (
                    <li
                      key={m.id}
                      className="flex items-start justify-between gap-2 rounded-lg border border-border-subtle bg-bg-secondary p-2.5 text-xs"
                    >
                      <div>
                        <p className="font-medium text-text-primary">{m.title}</p>
                        <p className="text-[11px] text-text-secondary">{m.content}</p>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          if (!activeWorkspaceId) return;
                          await aiApi.deleteMemory(activeWorkspaceId, m.id);
                          await loadAll();
                        }}
                        aria-label={`Delete memory ${m.title}`}
                        className="text-text-muted hover:text-status-danger"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          </div>

          {/* Right: Chat & Tool Approval Queue */}
          <div className="space-y-6 xl:col-span-8">
            <Card>
              <CardHeader>
                <CardTitle>Chat Thread</CardTitle>
                <div className="flex items-center gap-2">
                  <Select
                    value={selectedModel}
                    onChange={(e) => setSelectedModel(e.target.value)}
                    className="h-8 w-40 text-xs"
                    aria-label="Select local model"
                  >
                    <option value="qwen2.5:7b">qwen2.5:7b</option>
                    {gw?.available_models.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </Select>
                  <Badge tone="teal">
                    <ShieldCheck className="h-3 w-3" />
                    Private Local-First
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="max-h-[360px] space-y-2.5 overflow-y-auto rounded-lg border border-border-subtle bg-bg-secondary p-3">
                  {messages.length === 0 ? (
                    <p className="text-xs text-text-secondary">
                      Try asking &quot;Plan my day&quot; or &quot;create task Review weekly budget&quot;.
                    </p>
                  ) : (
                    messages.map((m) => (
                      <div
                        key={m.id}
                        className={cn(
                          "rounded-lg p-3 text-xs leading-relaxed",
                          m.role === "user"
                            ? "ml-8 border border-accent-cyan/30 bg-accent-cyan/10 text-text-primary"
                            : "mr-8 border border-border-subtle bg-bg-card text-text-secondary"
                        )}
                      >
                        <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-text-muted">
                          {m.role}
                          {m.model_used ? ` • ${m.model_used}` : ""}
                        </p>
                        <p className="whitespace-pre-line">{m.content}</p>
                      </div>
                    ))
                  )}
                </div>

                <form onSubmit={handleSend} className="flex gap-2">
                  <Input
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    placeholder="Ask THOMU AI (e.g. 'create task Prepare monthly review')..."
                  />
                  <Button type="submit" variant="primary" disabled={!prompt.trim()}>
                    <Send className="h-3.5 w-3.5" />
                    Send
                  </Button>
                </form>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Tool Approval &amp; Execution Log</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {toolRuns.length === 0 ? (
                  <p className="text-xs text-text-secondary">
                    No AI tool executions yet. Write actions always wait for approval here.
                  </p>
                ) : (
                  toolRuns.map((run) => (
                    <div
                      key={run.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border-subtle bg-bg-secondary p-3 text-xs"
                    >
                      <div>
                        <p className="font-semibold text-text-primary">
                          {run.tool_name}{" "}
                          <span className="text-text-muted">({run.permission_level})</span>
                        </p>
                        <p className="text-[11px] text-text-secondary">
                          {JSON.stringify(run.input_payload)}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge
                          tone={
                            run.status === "approved_executed"
                              ? "teal"
                              : run.status === "pending_approval"
                              ? "gold"
                              : "default"
                          }
                        >
                          {run.status}
                        </Badge>
                        {run.status === "pending_approval" ? (
                          <>
                            <Button
                              variant="primary"
                              size="sm"
                              onClick={() => void handleApproveRun(run.id)}
                            >
                              <Check className="h-3.5 w-3.5" />
                              Approve
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => void handleRejectRun(run.id)}
                            >
                              <X className="h-3.5 w-3.5" />
                              Reject
                            </Button>
                          </>
                        ) : null}
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>
        </div>
        </div>
      )}
    </div>
  );
}
