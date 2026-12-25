"use client";

import * as React from "react";
import { MotionConfig, motion } from "motion/react";
import { usePathname } from "next/navigation";
import { pageTransitionVariants } from "@/lib/motion";

export function ThomuMotionProvider({ children }: { children: React.ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}

export function PageTransition({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  return (
    <motion.div
      key={pathname}
      initial={pageTransitionVariants.initial}
      animate={pageTransitionVariants.animate}
      className="w-full"
    >
      {children}
    </motion.div>
  );
}
