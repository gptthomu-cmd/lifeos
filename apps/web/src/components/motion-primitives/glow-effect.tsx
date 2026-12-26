"use client";

import * as React from "react";
import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

interface GlowEffectProps {
  colors?: string[];
  className?: string;
  blur?: "soft" | "medium" | "strong";
}

/** Subtle ambient gradient glow behind interactive cards and 3D viewports. */
export function GlowEffect({
  colors = ["#22D3EE", "#14B8A6", "#D6B56D"],
  className,
  blur = "soft",
}: GlowEffectProps) {
  const prefersReduced = useReducedMotion();
  const blurClass =
    blur === "strong" ? "blur-2xl" : blur === "medium" ? "blur-xl" : "blur-lg";

  return (
    <motion.div
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute -inset-0.5 rounded-[inherit] opacity-30",
        blurClass,
        className
      )}
      style={{
        background: `linear-gradient(120deg, ${colors.join(", ")})`,
        backgroundSize: "200% 200%",
      }}
      animate={
        prefersReduced
          ? undefined
          : { backgroundPosition: ["0% 50%", "100% 50%", "0% 50%"] }
      }
      transition={{ duration: 10, repeat: Infinity, ease: "linear" }}
    />
  );
}
