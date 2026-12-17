"use client";

import { ShieldCheck } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { AIChatPanel } from "@/components/dashboard/ai-chat-panel";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function AIAssistantPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="AI Assistant"
        description="Local-first AI executive assistant interface. Ollama + Qwen gateway integration and explicit-approval tool calling arrive in Stage 6."
        maturity="prototype"
        targetStage="Stage 6"
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <AIChatPanel />
        </div>

        <Card className="lg:col-span-4">
          <CardHeader>
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-accent-teal" />
              <CardTitle>Stage 6 AI Safety Guardrails</CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2.5 text-xs leading-relaxed text-text-secondary">
              <li className="rounded-lg border border-border-subtle bg-bg-secondary p-3">
                <strong className="text-text-primary">Local AI First:</strong>{" "}
                Runs locally on your Ubuntu server via Ollama (Qwen model family).
              </li>
              <li className="rounded-lg border border-border-subtle bg-bg-secondary p-3">
                <strong className="text-text-primary">No Direct DB Access:</strong>{" "}
                Models interact only through typed, permission-checked FastAPI tools.
              </li>
              <li className="rounded-lg border border-border-subtle bg-bg-secondary p-3">
                <strong className="text-text-primary">Approval Required:</strong>{" "}
                Task or record creation requires explicit user confirmation.
              </li>
            </ul>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
