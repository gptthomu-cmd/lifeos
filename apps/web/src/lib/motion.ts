/** Central Motion Design System presets for THOMU Life OS (Apple/Linear-inspired restrained motion). */

export const THOMU_EASE = [0.22, 1, 0.36, 1] as const;

export const THOMU_SPRING = {
  type: "spring" as const,
  stiffness: 340,
  damping: 30,
  mass: 0.8,
};

export const pageTransitionVariants = {
  initial: { opacity: 0, y: 8 },
  animate: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.22, ease: THOMU_EASE },
  },
};

export const fadeUpVariants = {
  hidden: { opacity: 0, y: 12 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.28, ease: THOMU_EASE },
  },
};

export const staggerContainerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.05,
    },
  },
};
