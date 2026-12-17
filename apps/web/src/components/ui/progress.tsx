import { cn } from "@/lib/utils";

interface ProgressBarProps {
  value: number;
  max?: number;
  tone?: "cyan" | "teal" | "gold";
  label?: string;
  className?: string;
}

const BAR_COLORS = {
  cyan: "bg-accent-cyan",
  teal: "bg-accent-teal",
  gold: "bg-accent-gold",
};

export function ProgressBar({
  value,
  max = 100,
  tone = "cyan",
  label,
  className,
}: ProgressBarProps) {
  const safeMax = max <= 0 ? 100 : max;
  const pct = Math.max(0, Math.min(100, Math.round((value / safeMax) * 100)));

  return (
    <div
      role="progressbar"
      aria-valuenow={pct}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label ?? "Progress"}
      className={cn("h-2 w-full overflow-hidden rounded-full bg-bg-secondary", className)}
    >
      <div
        className={cn("h-full rounded-full transition-all duration-300", BAR_COLORS[tone])}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}
