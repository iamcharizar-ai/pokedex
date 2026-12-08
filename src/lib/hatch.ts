// Which hatches are still owed an opening (Reveal.tsx opens them).
import { addDays } from '../../core/facts.ts'
import type { Moment } from '../../core/fold.ts'

export type Hatch = Extract<Moment, { kind: 'hatch' }>
/** A hatch nobody opened is still opened when the app next starts, for this many days; an older one is history. */
export const HATCH_OWED_DAYS = 7

/** The hatches still owed an opening: not opened on this device, and recent enough to be news. */
export const owedHatches = (all: Hatch[], opened: Set<string>, today: string): Hatch[] => {
  const since = addDays(today, -HATCH_OWED_DAYS)
  return all.filter((h) => !opened.has(h.uid) && h.day >= since)
}
