"use client";

import * as React from "react";
import { Mic, MicOff, Sparkles } from "lucide-react";
import {
  calendarApi,
  goalsApi,
  habitsApi,
  notesApi,
  projectsApi,
  tasksApi,
} from "@/lib/api";
import {
  useAppState,
  type QuickCreateKind,
} from "@/components/providers/app-state-provider";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
  FieldError,
  FieldLabel,
  Input,
  Select,
  Textarea,
} from "@/components/ui/input";

const MODAL_META: Record<QuickCreateKind, { title: string; subtitle: string }> = {
  task: {
    title: "Add Task",
    subtitle: "Create a task in your active workspace.",
  },
  project: {
    title: "Add Project",
    subtitle: "Create a project with progress tracking.",
  },
  goal: {
    title: "Add Goal",
    subtitle: "Define a measurable goal and target date.",
  },
  habit: {
    title: "Add Habit",
    subtitle: "Track daily or weekly consistency.",
  },
  event: {
    title: "Create Calendar Event",
    subtitle: "Scheduled in Asia/Kolkata and stored in UTC.",
  },
  note: {
    title: "Add Note",
    subtitle: "Capture Markdown notes in your active workspace.",
  },
  idea: {
    title: "Capture Idea",
    subtitle: "Saved into Notes under the Idea type.",
  },
  transaction: {
    title: "Record Prototype Transaction (INR ₹)",
    subtitle:
      "Stage 2 frontend prototype only — full Finance DB arrives in Stage 5.",
  },
};

export function QuickCreateModal() {
  const {
    authUser,
    activeWorkspaceId,
    quickCreateKind,
    closeQuickCreate,
    activeWorkspace,
    notifyDataChanged,
    addTask,
    addProject,
    addGoal,
    addHabit,
    addEvent,
    addNote,
    addTransaction,
  } = useAppState();

  const [title, setTitle] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [priority, setPriority] = React.useState<"low" | "medium" | "high" | "urgent">("medium");
  const [category, setCategory] = React.useState("General");
  const [date, setDate] = React.useState("2026-12-17");
  const [time, setTime] = React.useState("14:00");
  const [goalCategory, setGoalCategory] = React.useState("personal");
  const [cadence, setCadence] = React.useState<"daily" | "weekly">("daily");
  const [txType, setTxType] = React.useState<"income" | "expense">("expense");
  const [amount, setAmount] = React.useState("");
  const [tagsText, setTagsText] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [nlInput, setNlInput] = React.useState("");
  const [listening, setListening] = React.useState(false);

  React.useEffect(() => {
    setTitle("");
    setDescription("");
    setPriority("medium");
    setCategory(quickCreateKind === "idea" ? "Idea" : "General");
    setDate(new Date().toISOString().slice(0, 10));
    setTime("14:00");
    setGoalCategory("personal");
    setCadence("daily");
    setTxType("expense");
    setAmount("");
    setTagsText("");
    setSubmitting(false);
    setError(null);
    setNlInput("");
    setListening(false);
  }, [quickCreateKind]);

  const applyNaturalLanguage = React.useCallback(
    (raw: string) => {
      const text = raw.trim();
      if (!text) return;
      if (/\burgent\b/i.test(text)) setPriority("urgent");
      else if (/\bhigh\b/i.test(text)) setPriority("high");
      else if (/\blow\b/i.test(text)) setPriority("low");

      const amountMatch = text.match(/(?:₹|rs\.?|inr)\s*(\d+(?:\.\d{1,2})?)/i);
      if (amountMatch) {
        setAmount(amountMatch[1]);
        if (/\b(income|salary|received|earned)\b/i.test(text)) {
          setTxType("income");
        } else {
          setTxType("expense");
        }
      }

      const cleaned = text
        .replace(/^(task|note|idea|goal|event|spend|spent|paid)\s*[:\-]?\s*/i, "")
        .trim();
      setTitle(cleaned || text);
      setError(null);
    },
    []
  );

  const handleVoiceCapture = () => {
    if (typeof window === "undefined") return;
    const SpeechRec =
      (window as unknown as { SpeechRecognition?: new () => unknown; webkitSpeechRecognition?: new () => unknown })
        .SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => unknown }).webkitSpeechRecognition;
    if (!SpeechRec) {
      setError("Voice input is supported in Chrome/Edge/Android browsers.");
      return;
    }
    const recognition = new (SpeechRec as new () => {
      lang: string;
      interimResults: boolean;
      maxAlternatives: number;
      onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
      onerror: (() => void) | null;
      onend: (() => void) | null;
      start: () => void;
    })();
    recognition.lang = "en-IN";
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    setListening(true);
    recognition.onresult = (e) => {
      const transcript = e.results?.[0]?.[0]?.transcript || "";
      setNlInput(transcript);
      applyNaturalLanguage(transcript);
    };
    recognition.onerror = () => setListening(false);
    recognition.onend = () => setListening(false);
    recognition.start();
  };

  if (!quickCreateKind) return null;

  const meta = MODAL_META[quickCreateKind];
  const isDbBacked = Boolean(authUser && activeWorkspaceId && quickCreateKind !== "transaction");

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setError("Please enter a title or description.");
      return;
    }

    if (quickCreateKind === "transaction") {
      const numericAmount = Number(amount);
      if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
        setError("Please enter a valid positive INR amount.");
        return;
      }
      addTransaction({
        description: trimmedTitle,
        type: txType,
        amountInr: Math.round(numericAmount * 100) / 100,
        category: category.trim() || "General",
        date,
      });
      closeQuickCreate();
      return;
    }

    if (isDbBacked && activeWorkspaceId) {
      setSubmitting(true);
      setError(null);
      const tags = tagsText
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);
      try {
        switch (quickCreateKind) {
          case "task":
            await tasksApi.create(activeWorkspaceId, {
              title: trimmedTitle,
              description: description.trim() || null,
              priority,
              due_date: date || null,
              tags,
            });
            break;
          case "project":
            await projectsApi.create(activeWorkspaceId, {
              title: trimmedTitle,
              description: description.trim() || null,
              priority,
              deadline: date || null,
              category: category.trim() || "General",
              tags,
            });
            break;
          case "goal":
            await goalsApi.create(activeWorkspaceId, {
              title: trimmedTitle,
              description: description.trim() || null,
              category: goalCategory,
              target_date: date || null,
            });
            break;
          case "habit":
            await habitsApi.create(activeWorkspaceId, {
              name: trimmedTitle,
              description: description.trim() || null,
              frequency: cadence,
            });
            break;
          case "event": {
            const start = new Date(`${date}T${time}:00+05:30`);
            const end = new Date(start.getTime() + 60 * 60 * 1000);
            await calendarApi.create(activeWorkspaceId, {
              title: trimmedTitle,
              description: description.trim() || null,
              start_at: start.toISOString(),
              end_at: end.toISOString(),
              category: category.trim() || "schedule",
              timezone: "Asia/Kolkata",
            });
            break;
          }
          case "note":
          case "idea":
            await notesApi.create(activeWorkspaceId, {
              title: trimmedTitle,
              content: description.trim() || trimmedTitle,
              note_type: quickCreateKind === "idea" ? "idea" : "note",
              tags,
            });
            break;
        }
        notifyDataChanged();
        closeQuickCreate();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to save item.");
      } finally {
        setSubmitting(false);
      }
      return;
    }

    // Guest session preview fallback
    const safePriority = priority === "urgent" ? "high" : priority;
    switch (quickCreateKind) {
      case "task":
        addTask({
          title: trimmedTitle,
          priority: safePriority,
          dueDate: date,
          category: category.trim() || "General",
        });
        break;
      case "project":
        addProject({
          name: trimmedTitle,
          status: "active",
          priority: safePriority,
          progress: 0,
          dueDate: date,
          description: description.trim() || "Stage 2 prototype project",
        });
        break;
      case "goal":
        addGoal({
          title: trimmedTitle,
          horizon: "short",
          targetDate: date,
          progress: 0,
          milestoneSummary: description.trim() || "Initial milestone pending",
        });
        break;
      case "habit":
        addHabit({ name: trimmedTitle, cadence });
        break;
      case "event":
        addEvent({
          title: trimmedTitle,
          date,
          time,
          category: category.trim() || "Schedule",
        });
        break;
      case "note":
      case "idea":
        addNote({
          title: trimmedTitle,
          category: quickCreateKind === "idea" ? "Idea" : category.trim() || "General",
          content: description.trim() || trimmedTitle,
        });
        break;
    }
    closeQuickCreate();
  };

  return (
    <Dialog
      open={Boolean(quickCreateKind)}
      onClose={closeQuickCreate}
      title={meta.title}
      description={`${meta.subtitle} ${
        isDbBacked ? "Saves to database" : "Session preview"
      } (${activeWorkspace}).`}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Natural-Language + Voice Quick Parse */}
        <div className="rounded-xl border border-accent-cyan/25 bg-bg-secondary/80 p-2.5">
          <div className="flex items-center gap-2">
            <Sparkles className="h-3.5 w-3.5 shrink-0 text-accent-cyan" />
            <input
              type="text"
              value={nlInput}
              onChange={(e) => setNlInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  applyNaturalLanguage(nlInput);
                }
              }}
              placeholder="Voice or quick phrase (e.g., Urgent: Call NKT vendor)"
              className="min-w-0 flex-1 bg-transparent text-xs text-text-primary placeholder:text-text-muted focus:outline-none"
            />
            <button
              type="button"
              onClick={() => applyNaturalLanguage(nlInput)}
              className="rounded-md border border-border-subtle bg-bg-card px-2 py-1 text-[10px] font-medium text-accent-cyan hover:border-accent-cyan/40"
            >
              Parse
            </button>
            <button
              type="button"
              onClick={handleVoiceCapture}
              aria-label="Voice input"
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md border transition ${
                listening
                  ? "border-status-danger bg-status-danger/15 text-status-danger animate-pulse"
                  : "border-border-subtle bg-bg-card text-text-secondary hover:border-accent-cyan/40 hover:text-accent-cyan"
              }`}
            >
              {listening ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
            </button>
          </div>
        </div>

        <div>
          <FieldLabel htmlFor="qc-title">
            {quickCreateKind === "transaction" ? "Transaction Description" : "Title"}
          </FieldLabel>
          <Input
            id="qc-title"
            autoFocus
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              if (error) setError(null);
            }}
            placeholder={
              quickCreateKind === "transaction"
                ? "e.g., Office internet bill"
                : "Enter title..."
            }
            className="mt-1.5"
          />
          <FieldError message={error} />
        </div>

        {quickCreateKind === "transaction" ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <FieldLabel htmlFor="qc-tx-type">Type</FieldLabel>
              <Select
                id="qc-tx-type"
                value={txType}
                onChange={(e) => setTxType(e.target.value as "income" | "expense")}
                className="mt-1.5"
              >
                <option value="expense">Expense</option>
                <option value="income">Income</option>
              </Select>
            </div>
            <div>
              <FieldLabel htmlFor="qc-amount">Amount (INR ₹)</FieldLabel>
              <Input
                id="qc-amount"
                type="number"
                step="0.01"
                min="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                className="mt-1.5"
              />
            </div>
          </div>
        ) : null}

        {quickCreateKind === "task" || quickCreateKind === "project" ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <FieldLabel htmlFor="qc-priority">Priority</FieldLabel>
              <Select
                id="qc-priority"
                value={priority}
                onChange={(e) =>
                  setPriority(e.target.value as "low" | "medium" | "high" | "urgent")
                }
                className="mt-1.5"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </Select>
            </div>
            <div>
              <FieldLabel htmlFor="qc-date">Due / Deadline Date</FieldLabel>
              <Input
                id="qc-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="mt-1.5"
              />
            </div>
          </div>
        ) : null}

        {quickCreateKind === "goal" ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <FieldLabel htmlFor="qc-goal-cat">Category</FieldLabel>
              <Select
                id="qc-goal-cat"
                value={goalCategory}
                onChange={(e) => setGoalCategory(e.target.value)}
                className="mt-1.5"
              >
                <option value="personal">Personal</option>
                <option value="financial">Financial</option>
                <option value="business">Business</option>
                <option value="career">Career</option>
                <option value="learning">Learning</option>
                <option value="health_fitness">Health &amp; Fitness</option>
                <option value="technology">Technology</option>
                <option value="creative">Creative</option>
              </Select>
            </div>
            <div>
              <FieldLabel htmlFor="qc-target-date">Target Date</FieldLabel>
              <Input
                id="qc-target-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="mt-1.5"
              />
            </div>
          </div>
        ) : null}

        {quickCreateKind === "habit" ? (
          <div>
            <FieldLabel htmlFor="qc-cadence">Cadence</FieldLabel>
            <Select
              id="qc-cadence"
              value={cadence}
              onChange={(e) => setCadence(e.target.value as "daily" | "weekly")}
              className="mt-1.5"
            >
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
            </Select>
          </div>
        ) : null}

        {quickCreateKind === "event" ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <FieldLabel htmlFor="qc-event-date">Date (IST)</FieldLabel>
              <Input
                id="qc-event-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="mt-1.5"
              />
            </div>
            <div>
              <FieldLabel htmlFor="qc-event-time">Start Time (IST)</FieldLabel>
              <Input
                id="qc-event-time"
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="mt-1.5"
              />
            </div>
          </div>
        ) : null}

        {quickCreateKind === "task" ||
        quickCreateKind === "project" ||
        quickCreateKind === "note" ||
        quickCreateKind === "idea" ? (
          <div>
            <FieldLabel htmlFor="qc-tags">Tags (comma separated)</FieldLabel>
            <Input
              id="qc-tags"
              value={tagsText}
              onChange={(e) => setTagsText(e.target.value)}
              placeholder="e.g., priority, mvp"
              className="mt-1.5"
            />
          </div>
        ) : null}

        {quickCreateKind !== "transaction" ? (
          <div>
            <FieldLabel htmlFor="qc-description">Description / Details</FieldLabel>
            <Textarea
              id="qc-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Optional details..."
              className="mt-1.5"
            />
          </div>
        ) : null}

        <div className="flex items-center justify-end gap-2 border-t border-border-subtle pt-4">
          <Button variant="ghost" onClick={closeQuickCreate}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" disabled={submitting}>
            {submitting ? "Saving..." : isDbBacked ? "Save to Database" : "Add to Session"}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
