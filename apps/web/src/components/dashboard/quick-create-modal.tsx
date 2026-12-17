"use client";

import * as React from "react";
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
    subtitle: "Stage 2 frontend prototype — stored in current browser session only.",
  },
  project: {
    title: "Add Project",
    subtitle: "Stage 2 frontend prototype — stored in current browser session only.",
  },
  goal: {
    title: "Add Goal",
    subtitle: "Stage 2 frontend prototype — stored in current browser session only.",
  },
  habit: {
    title: "Add Habit",
    subtitle: "Stage 2 frontend prototype — stored in current browser session only.",
  },
  event: {
    title: "Create Calendar Event",
    subtitle: "Stage 2 frontend prototype — stored in current browser session only.",
  },
  note: {
    title: "Add Note",
    subtitle: "Stage 2 frontend prototype — stored in current browser session only.",
  },
  idea: {
    title: "Capture Idea",
    subtitle: "Saved into Notes under the Idea category for this session.",
  },
  transaction: {
    title: "Record Prototype Transaction (INR ₹)",
    subtitle:
      "Stage 2 frontend prototype only — no bank integration, no permanent database persistence until Stage 5.",
  },
};

export function QuickCreateModal() {
  const {
    quickCreateKind,
    closeQuickCreate,
    activeWorkspace,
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
  const [priority, setPriority] = React.useState<"low" | "medium" | "high">("medium");
  const [category, setCategory] = React.useState("General");
  const [date, setDate] = React.useState("2026-12-17");
  const [time, setTime] = React.useState("14:00");
  const [horizon, setHorizon] = React.useState<"short" | "medium" | "long">("short");
  const [cadence, setCadence] = React.useState<"daily" | "weekly">("daily");
  const [txType, setTxType] = React.useState<"income" | "expense">("expense");
  const [amount, setAmount] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    setTitle("");
    setDescription("");
    setPriority("medium");
    setCategory(quickCreateKind === "idea" ? "Idea" : "General");
    setDate("2026-12-17");
    setTime("14:00");
    setHorizon("short");
    setCadence("daily");
    setTxType("expense");
    setAmount("");
    setError(null);
  }, [quickCreateKind]);

  if (!quickCreateKind) return null;

  const meta = MODAL_META[quickCreateKind];

  const handleSubmit = (event: React.FormEvent) => {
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

    switch (quickCreateKind) {
      case "task":
        addTask({
          title: trimmedTitle,
          priority,
          dueDate: date,
          category: category.trim() || "General",
        });
        break;
      case "project":
        addProject({
          name: trimmedTitle,
          status: "active",
          priority,
          progress: 10,
          dueDate: date,
          description: description.trim() || "Stage 2 prototype project",
        });
        break;
      case "goal":
        addGoal({
          title: trimmedTitle,
          horizon,
          targetDate: date,
          progress: 0,
          milestoneSummary: description.trim() || "Initial milestone pending",
        });
        break;
      case "habit":
        addHabit({
          name: trimmedTitle,
          cadence,
        });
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
      description={`${meta.subtitle} Active workspace: ${
        activeWorkspace === "personal" ? "Personal" : "Business"
      }.`}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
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
                  setPriority(e.target.value as "low" | "medium" | "high")
                }
                className="mt-1.5"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </Select>
            </div>
            <div>
              <FieldLabel htmlFor="qc-date">Due Date</FieldLabel>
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
              <FieldLabel htmlFor="qc-horizon">Horizon</FieldLabel>
              <Select
                id="qc-horizon"
                value={horizon}
                onChange={(e) =>
                  setHorizon(e.target.value as "short" | "medium" | "long")
                }
                className="mt-1.5"
              >
                <option value="short">Short-term</option>
                <option value="medium">Medium-term</option>
                <option value="long">Long-term</option>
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
              <FieldLabel htmlFor="qc-event-date">Date</FieldLabel>
              <Input
                id="qc-event-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="mt-1.5"
              />
            </div>
            <div>
              <FieldLabel htmlFor="qc-event-time">Time</FieldLabel>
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

        {quickCreateKind === "project" ||
        quickCreateKind === "goal" ||
        quickCreateKind === "note" ||
        quickCreateKind === "idea" ? (
          <div>
            <FieldLabel htmlFor="qc-description">
              {quickCreateKind === "goal" ? "Initial Milestone Summary" : "Notes / Details"}
            </FieldLabel>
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
          <Button type="submit" variant="primary">
            Add to Session
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
