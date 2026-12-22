// How far the garden is, from the water logged. It only ever waits: a dry day leaves it where it was, and nothing dies.
import type { Stage } from './homes.ts'
/** `past`: whether water was logged on each of the days before today, newest last; `now`: whether it was today. Any water today ripens it, more does nothing more. */
export const gardenStage = (past: readonly boolean[], now: boolean): Stage => (now ? 5 : (Math.min(4, 1 + past.slice(-6).filter(Boolean).length) as Stage))
