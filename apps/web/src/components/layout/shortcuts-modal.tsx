"use client";

import * as React from "react";
import { Keyboard } from "lucide-react";
import { Dialog } from "@/components/ui/dialog";

const SHORTCUTS = [
  { keys: "Ctrl + K", desc: "Open Global Command Palette & Search" },
  { keys: "?", desc: "Open Keyboard Shortcuts Cheat Sheet" },
  { keys: "Esc", desc: "Close Active Dialog or Search Palette" },
  { keys: "Enter", desc: "Parse Natural-Language Quick Capture" },
];

export function ShortcutsModal() {
  const [open, setOpen] = React.useState(false);

  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInput =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);
      if (!isInput && e.key === "?") {
        e.preventDefault();
        setOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Keyboard shortcuts"
        title="Keyboard shortcuts (?)"
        className="hidden h-9 w-9 items-center justify-center rounded-lg border border-border-subtle bg-bg-card text-text-secondary transition hover:border-accent-cyan/40 hover:text-text-primary sm:flex"
      >
        <Keyboard className="h-4 w-4" />
      </button>

      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title="Keyboard Shortcuts"
        description="Fast navigation across THOMU Life OS."
      >
        <div className="space-y-2">
          {SHORTCUTS.map((item) => (
            <div
              key={item.keys}
              className="flex items-center justify-between gap-3 rounded-xl border border-border-subtle bg-bg-secondary px-3.5 py-2.5 text-xs"
            >
              <span className="text-text-secondary">{item.desc}</span>
              <kbd className="rounded-md border border-border-subtle bg-bg-card px-2 py-0.5 font-mono text-[11px] font-medium text-accent-cyan">
                {item.keys}
              </kbd>
            </div>
          ))}
        </div>
      </Dialog>
    </>
  );
}
