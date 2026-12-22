// Training rhythm (version 24): how steady the last two weeks have been, for the two dials at the camp. A picture of consistency, nothing else:
// it is not fitness, it changes no reward, and nothing is lost when it falls. The plan's sum: 60% this week, 40% the week before.
import type { DayFacts } from './facts.ts'
import { STEPS_GOAL } from './rules.ts'

/** Strength sessions a week that keep the dial full. */
export const STRENGTH_WEEK = 3
export type Rhythm = 'Building' | 'Steady' | 'Due' | 'Resting' | 'No reading'
export interface Pace { share: number; word: Rhythm; /** sessions, or average steps, in the last seven days */ week: number }

export function rhythmOf(facts: readonly DayFacts[]): { strength: Pace; movement: Pace } {
  const last = facts.slice(-7), before = facts.slice(-14, -7)
  const lifted = (f: DayFacts) => ((f.marks?.workouts ?? 0) > 0 || f.habits.some((h) => h.pillar && h.tag === 'fitness' && h.frac >= 1) ? 1 : 0)
  const n = (d: readonly DayFacts[]) => d.reduce((s, f) => s + lifted(f), 0)
  const a = n(last), b = n(before)
  const share = 0.6 * Math.min(1, a / STRENGTH_WEEK) + 0.4 * Math.min(1, b / STRENGTH_WEEK)
  const since = [...facts].reverse().findIndex((f) => lifted(f) > 0)
  // a week and more with none is a rest, said as one: never "missed"
  const strength: Pace = { share, week: a, word: since < 0 || since > 7 ? 'Resting' : share >= 0.85 ? 'Steady' : since >= 3 ? 'Due' : 'Building' }
  // a day with no reading is not a day of no steps; today counts only once it has passed the average
  const steps = (d: readonly DayFacts[]) => d.flatMap((f) => (typeof f.body?.steps === 'number' ? [f.body.steps] : []))
  const mean = (x: number[]) => (x.length ? x.reduce((s, y) => s + y, 0) / x.length : 0)
  const past = steps(facts.slice(-8, -1)), old = steps(facts.slice(-15, -8)), now = facts[facts.length - 1]?.body?.steps ?? 0
  const wk = Math.max(mean(past), past.length ? mean([...past.slice(1), now]) : now)
  const m = 0.6 * Math.min(1, wk / STEPS_GOAL) + 0.4 * Math.min(1, (old.length ? mean(old) : wk) / STEPS_GOAL)
  const movement: Pace = { share: past.length || now ? m : 0, week: Math.round(wk), word: !past.length && !now ? 'No reading' : m >= 0.85 ? 'Steady' : 'Building' }
  return { strength, movement }
}
