import type { Transition, Variants } from "motion/react";

const EASE_ENTER: [number, number, number, number] = [0.22, 1, 0.36, 1];
const EASE_EXIT: [number, number, number, number] = [0.4, 0, 1, 1];

export const t = {
  fast: { duration: 0.12, ease: EASE_EXIT },
  base: { duration: 0.32, ease: EASE_ENTER },
  slow: { duration: 0.5, ease: EASE_ENTER },
} as const satisfies Record<string, Transition>;

export const fadeUp: Variants = {
  hidden: { opacity: 0, y: 18 },
  show: { opacity: 1, y: 0, transition: t.base },
};

export const staggerContainer = (stagger = 0.08, delay = 0): Variants => ({
  hidden: {},
  show: { transition: { staggerChildren: stagger, delayChildren: delay } },
});
