"use client";

import * as React from "react";
import { useReducedMotion } from "motion/react";

const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#$%&*";

interface TextScrambleProps {
  children: string;
  className?: string;
  durationMs?: number;
}

/** Smooth character scramble reveal that respects prefers-reduced-motion. */
export function TextScramble({
  children,
  className,
  durationMs = 550,
}: TextScrambleProps) {
  const prefersReduced = useReducedMotion();
  const [display, setDisplay] = React.useState(children);

  React.useEffect(() => {
    if (prefersReduced) {
      setDisplay(children);
      return;
    }

    const totalFrames = Math.max(8, Math.round(durationMs / 28));
    let frame = 0;

    const id = window.setInterval(() => {
      frame += 1;
      const progress = frame / totalFrames;
      const next = children
        .split("")
        .map((char, idx) => {
          if (char === " ") return " ";
          if (idx / children.length < progress) return char;
          return GLYPHS[(idx + frame) % GLYPHS.length];
        })
        .join("");
      setDisplay(next);

      if (frame >= totalFrames) {
        window.clearInterval(id);
        setDisplay(children);
      }
    }, 28);

    return () => window.clearInterval(id);
  }, [children, durationMs, prefersReduced]);

  return <span className={className}>{display}</span>;
}
