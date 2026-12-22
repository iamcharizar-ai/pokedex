// What can be done for one Pokemon, worked out once for its page and for the Bag.
import { canCandy, nameOf, type Game, type Mon } from '../../core/fold.ts'
import { EVO_ITEMS, ITEMS } from '../../core/economy.ts'
import { GEAR_IDS } from '../../core/gear.ts'
import { bondLevel, HEART_CAP, HEART_LEVELS } from '../../core/rules.ts'
import { SPECIES } from '../../core/species.ts'
import { berryGain, likesBerry } from '../../core/v22.ts'
import { called, everyone } from './outing.ts'

export const heartsOf = (m: Mon): number => Math.min(HEART_CAP, (m.together ?? 0) + (m.fed ?? 0))
export const berriesIn = (g: Game): string[] => Object.keys(g.inv).filter((id) => ITEMS[id]?.kind === 'berry' && g.inv[id] > 0)
/** The hearts a berry would give it now, and whether it is the one it likes. */
export const treat = (g: Game, m: Mon, berry: string): { hearts: number; likes: boolean } => ({ hearts: Math.min(berryGain(berry, m.form, g.today.day, false), HEART_CAP - heartsOf(m)), likes: likesBerry(berry, m.form, g.today.day) })
/** Hearts as a level and the road to the next. */
export function bondOf(m: Mon): { level: number; have: number; need: number; left: number } {
  const h = heartsOf(m), level = bondLevel(h), from = level ? HEART_LEVELS[level - 1] : 0, to = HEART_LEVELS[level] ?? HEART_CAP
  return { level, have: h - from, need: to - from, left: to - h }
}
/** Everything there is to hold, and who has it now. */
export const gearOf = (g: Game): { id: string; by: Mon | null }[] => {
  const all = everyone(g)
  return GEAR_IDS.flatMap((id) => { const by = all.find((m) => m.held === id) ?? null; return by || (g.inv[id] ?? 0) > 0 ? [{ id, by }] : [] })
}
/** Stones in the Bag that would change it, and into what. Only one in storage that is not fully trained can be changed so. */
export function stonesFor(g: Game, m: Mon): { item: string; form: string }[] {
  if (!g.queue.some((x) => x.uid === m.uid)) return []
  const next = SPECIES[m.form]?.e ?? []
  return Object.keys(EVO_ITEMS).flatMap((item) => {
    if (!(g.inv[item] ?? 0)) return []
    const form = next.find((f) => SPECIES[f] && (EVO_ITEMS[item].types.includes(SPECIES[f].t) || (SPECIES[f].t2 !== undefined && EVO_ITEMS[item].types.includes(SPECIES[f].t2!))))
    return form ? [{ item, form }] : []
  })
}
export const candyFor = (g: Game, m: Mon): boolean => (g.inv['rare-candy'] ?? 0) > 0 && canCandy(g, m.uid, g.today.day)
export const nameFor = (m: Mon): string => called(m, nameOf(m.form))
