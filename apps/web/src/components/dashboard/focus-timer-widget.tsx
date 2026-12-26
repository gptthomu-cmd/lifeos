"use client";

import * as React from "react";
import { Pause, Play, RotateCcw, Timer } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Spotlight } from "@/components/motion-primitives/spotlight";

const PRESETS = [
  { label: "25m Focus", seconds: 25 * 60 },
  { label: "50m Flow", seconds: 50 * 60 },
  { label: "5m Break", seconds: 5 * 60 },
] as const;

export function FocusTimerWidget() {
  const [duration, setDuration] = React.useState<number>(PRESETS[0].seconds);
  const [remaining, setRemaining] = React.useState<number>(PRESETS[0].seconds);
  const [running, setRunning] = React.useState(false);

  React.useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setRemaining((prev) => {
        if (prev <= 1) {
          setRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running]);

  const selectPreset = (sec: number) => {
    setRunning(false);
    setDuration(sec);
    setRemaining(sec);
  };

  const mins = String(Math.floor(remaining / 60)).padStart(2, "0");
  const secs = String(remaining % 60).padStart(2, "0");
  const pct = duration > 0 ? Math.round(((duration - remaining) / duration) * 100) : 0;

  return (
    <Card className="group relative overflow-hidden">
      <Spotlight size={180} />
      <CardHeader className="relative z-10">
        <CardTitle className="flex items-center gap-2">
          <Timer className="h-4 w-4 text-accent-cyan" />
          Deep Work Focus Timer
        </CardTitle>
        <span className="font-mono text-[11px] text-text-muted">{pct}% complete</span>
      </CardHeader>

      <CardContent className="relative z-10 space-y-4">
        <div className="flex flex-wrap gap-1.5">
          {PRESETS.map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => selectPreset(p.seconds)}
              className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium transition ${
                duration === p.seconds
                  ? "border-accent-cyan/45 bg-accent-cyan/10 text-accent-cyan"
                  : "border-border-subtle bg-bg-secondary text-text-secondary hover:text-text-primary"
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="flex items-center justify-between gap-4 rounded-xl border border-border-subtle bg-bg-secondary/80 px-4 py-3">
          <div>
            <p className="font-mono text-3xl font-bold tracking-tight text-text-primary tabular-nums">
              {mins}:{secs}
            </p>
            <p className="text-[11px] text-text-muted">
              {remaining === 0
                ? "Session complete"
                : running
                ? "Focus session active"
                : "Ready to start"}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant="primary"
              onClick={() => setRunning((v) => !v)}
            >
              {running ? (
                <>
                  <Pause className="h-3.5 w-3.5" />
                  Pause
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5" />
                  Start
                </>
              )}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              aria-label="Reset focus timer"
              onClick={() => {
                setRunning(false);
                setRemaining(duration);
              }}
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
