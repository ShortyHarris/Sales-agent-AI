import { m, type HTMLMotionProps } from "framer-motion"

// The public page's motion, in one place: short fades with a small lift, played once.
// MotionConfig on the page drops the lift for people who ask for reduced motion.
export const EASE_OUT = [0.23, 1, 0.32, 1] as const

const HIDDEN = { opacity: 0, y: 12 }
const SHOWN = { opacity: 1, y: 0 }
const VIEWPORT = { once: true, margin: "0px 0px -64px 0px" }

const timing = (delay: number) => ({ duration: 0.5, ease: EASE_OUT, delay })

/** Fades up when it scrolls into view. */
export function Reveal({ delay = 0, ...props }: HTMLMotionProps<"div"> & { delay?: number }) {
  return <m.div initial={HIDDEN} whileInView={SHOWN} viewport={VIEWPORT} transition={timing(delay)} {...props} />
}

/** Fades up as the page opens, for what is already on screen. */
export function Enter({ delay = 0, ...props }: HTMLMotionProps<"div"> & { delay?: number }) {
  return <m.div initial={HIDDEN} animate={SHOWN} transition={timing(delay)} {...props} />
}
