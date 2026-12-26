"use client";

import type { LucideIcon } from "lucide-react";
import { motion } from "motion/react";
import { Spotlight } from "@/components/motion-primitives/spotlight";
import { THOMU_EASE } from "@/lib/motion";
import { cn } from "@/lib/utils";

interface StatCardProps {
  title: string;
  value: string;
  context: string;
  icon: LucideIcon;
  tone?: "cyan" | "teal" | "gold" | "default";
}

const ICON_TONE = {
  cyan: "border-accent-cyan/35 text-accent-cyan bg-accent-cyan/10 shadow-[0_0_14px_rgba(34,211,238,0.16)]",
  teal: "border-accent-teal/35 text-accent-teal bg-accent-teal/10 shadow-[0_0_14px_rgba(20,184,166,0.16)]",
  gold: "border-accent-gold/40 text-accent-gold bg-accent-gold/10 shadow-[0_0_14px_rgba(214,181,109,0.16)]",
  default: "border-border-subtle text-text-secondary bg-bg-secondary",
};

const SPOTLIGHT_TONE = {
  cyan: "rgba(34, 211, 238, 0.14)",
  teal: "rgba(20, 184, 166, 0.14)",
  gold: "rgba(214, 181, 109, 0.14)",
  default: "rgba(148, 163, 184, 0.1)",
};

export function StatCard({
  title,
  value,
  context,
  icon: Icon,
  tone = "default",
}: StatCardProps) {
  return (
    <motion.div
      whileHover={{ y: -2 }}
      transition={{ duration: 0.18, ease: THOMU_EASE }}
      className="group relative overflow-hidden rounded-2xl border border-border-subtle bg-bg-card/90 p-4 shadow-panel backdrop-blur-sm transition-colors hover:border-accent-cyan/35"
    >
      <Spotlight size={170} color={SPOTLIGHT_TONE[tone]} />
      <div className="relative z-10 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-xs font-medium text-text-secondary">{title}</p>
          <p className="mt-2 truncate text-xl font-semibold tabular-nums tracking-tight text-text-primary">
            {value}
          </p>
        </div>
        <div
          className={cn(
            "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition-transform duration-200 group-hover:scale-105",
            ICON_TONE[tone]
          )}
        >
          <Icon className="h-4 w-4" strokeWidth={1.85} />
        </div>
      </div>
      <p className="relative z-10 mt-2 truncate text-[11px] text-text-muted">{context}</p>
    </motion.div>
  );
}
