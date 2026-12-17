"use client";

import * as React from "react";
import { Archive, FileUp, Upload } from "lucide-react";
import { knowledgeApi, type ApiKnowledgeDoc } from "@/lib/api";
import { useAppState } from "@/components/providers/app-state-provider";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FieldError, FieldLabel, Input, Textarea } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/empty-state";

export default function DocumentsPage() {
  const { authUser, activeWorkspaceId } = useAppState();
  const [docs, setDocs] = React.useState<ApiKnowledgeDoc[]>([]);
  const [file, setFile] = React.useState<File | null>(null);
  const [textTitle, setTextTitle] = React.useState("");
  const [textBody, setTextBody] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);

  const load = React.useCallback(async () => {
    if (!authUser || !activeWorkspaceId) return;
    setDocs(await knowledgeApi.listDocuments(activeWorkspaceId));
  }, [authUser, activeWorkspaceId]);

  React.useEffect(() => {
    void load();
  }, [load]);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeWorkspaceId || !file) return;
    setError(null);
    try {
      await knowledgeApi.uploadDocument(activeWorkspaceId, file);
      setFile(null);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
    }
  };

  const handleIngestText = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeWorkspaceId || !textTitle.trim() || !textBody.trim()) return;
    setError(null);
    await knowledgeApi.ingestText(activeWorkspaceId, {
      title: textTitle.trim(),
      filename: `${textTitle.trim().toLowerCase().replace(/\s+/g, "_")}.md`,
      content: textBody,
    });
    setTextTitle("");
    setTextBody("");
    await load();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Documents"
        description="Safe file validation, private workspace storage, text extraction, and chunk indexing."
        maturity={authUser ? "active" : "prototype"}
        targetStage="Stage 9"
      />

      {!authUser ? (
        <EmptyState
          icon={Archive}
          title="Sign in to manage private documents"
          description="Uploaded files are validated and stored outside public web directories."
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-5">
            <Card>
              <CardHeader>
                <CardTitle>Upload File (.txt, .md, .csv, .json, .pdf, .docx)</CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleUpload} className="space-y-3">
                  <input
                    type="file"
                    onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                    className="block w-full text-xs text-text-secondary"
                  />
                  <FieldError message={error} />
                  <Button type="submit" variant="primary" size="sm" disabled={!file}>
                    <Upload className="h-3.5 w-3.5" />
                    Upload &amp; Process
                  </Button>
                </form>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Ingest Markdown Knowledge</CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleIngestText} className="space-y-3">
                  <div>
                    <FieldLabel htmlFor="doc-title">Document Title</FieldLabel>
                    <Input
                      id="doc-title"
                      value={textTitle}
                      onChange={(e) => setTextTitle(e.target.value)}
                      placeholder="e.g., Ubuntu Deployment Checklist"
                      className="mt-1"
                    />
                  </div>
                  <Textarea
                    value={textBody}
                    onChange={(e) => setTextBody(e.target.value)}
                    placeholder="Paste text or Markdown..."
                  />
                  <Button type="submit" variant="outline" size="sm">
                    <FileUp className="h-3.5 w-3.5" />
                    Index Text
                  </Button>
                </form>
              </CardContent>
            </Card>
          </div>

          <div className="space-y-3 lg:col-span-7">
            {docs.length === 0 ? (
              <EmptyState
                icon={Archive}
                title="No documents uploaded yet"
                description="Upload or index a document to populate cited Second Brain search."
              />
            ) : (
              docs.map((d) => (
                <Card key={d.id}>
                  <CardContent className="flex flex-wrap items-center justify-between gap-2 pt-5 text-xs">
                    <div>
                      <p className="text-sm font-semibold text-text-primary">{d.title}</p>
                      <p className="text-text-secondary">
                        {d.filename} • {d.size_bytes} bytes • {d.category}
                      </p>
                      {d.error_message ? (
                        <p className="mt-1 text-[11px] text-status-warning">
                          {d.error_message}
                        </p>
                      ) : null}
                    </div>
                    <Badge tone={d.processing_status === "processed" ? "teal" : "gold"}>
                      {d.processing_status}
                    </Badge>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
