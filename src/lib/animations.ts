import type { Transition, Variants } from 'framer-motion'

export const transitions = {
  smooth: { type: 'spring', stiffness: 260, damping: 30, mass: 0.8 } as Transition,
  snappy: { type: 'spring', stiffness: 420, damping: 32 } as Transition,
  slow: { type: 'spring', stiffness: 120, damping: 22 } as Transition,
  ease: { duration: 0.18, ease: [0.4, 0, 0.2, 1] } as Transition,
  easeOut: { duration: 0.22, ease: [0, 0, 0.2, 1] } as Transition
}

export const variants = {
  fadeUp: {
    initial: { opacity: 0, y: 8 },
    animate: { opacity: 1, y: 0 },
    exit: { opacity: 0, y: -6 }
  } satisfies Variants,
  fadeScale: {
    initial: { opacity: 0, scale: 0.96 },
    animate: { opacity: 1, scale: 1 },
    exit: { opacity: 0, scale: 0.97 }
  } satisfies Variants,
  slideRight: {
    initial: { opacity: 0, x: 280 },
    animate: { opacity: 1, x: 0 },
    exit: { opacity: 0, x: 280 }
  } satisfies Variants,
  slideLeft: {
    initial: { opacity: 0, x: -260 },
    animate: { opacity: 1, x: 0 },
    exit: { opacity: 0, x: -260 }
  } satisfies Variants,
  tabSwitch: {
    initial: { opacity: 0, y: 6 },
    animate: { opacity: 1, y: 0 },
    exit: { opacity: 0, y: -4 }
  } satisfies Variants
}
