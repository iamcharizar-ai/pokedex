// Going out: who goes, what a trip record is while it is being made, and what is kept on this device so a fight can be picked up again.
import { levelOf } from '../../core/rules.ts'
import type { Game, Mon } from '../../core/fold.ts'
import type { Entrant } from '../../core/battle.ts'
import { readTrip, type Biome, type Lead, type TripRecord } from '../../core/trips.ts'
import { kitOf } from '../../core/moves.ts'

export const everyone = (g: Game): Mon[] => [g.partner, ...g.queue, ...g.graduates]
export const monOf = (g: Game, uid: string): Mon | undefined => everyone(g).find((m) => m.uid === uid)
export const called = (m: Mon, name: string): string => m.nick ?? name

const SQUAD_KEY = 'pokedex.squad.v1', TRIP_KEY = 'pokedex.trip.v1'
/** The three who went last, if they are still here; else the strongest of the party with the partner among them. */
export function squadOf(g: Game): string[] {
  let kept: string[] = []
  try { kept = (JSON.parse(localStorage.getItem(SQUAD_KEY) ?? '[]') as string[]).filter((id) => monOf(g, id)) } catch { /* none kept */ }
  const strong = everyone(g).sort((a, b) => b.xp - a.xp).map((m) => m.uid)
  return [...new Set([...kept, ...(kept.length ? [] : [strong[0], g.partner.uid]), ...strong])].slice(0, 3)
}
export const keepSquad = (ids: string[]): void => { try { localStorage.setItem(SQUAD_KEY, JSON.stringify(ids)) } catch { /* chosen again next time */ } }
export const entrant = (m: Mon): Entrant => ({ uid: m.uid, form: m.form, lv: Math.min(100, levelOf(m.xp)), ...(m.shiny ? { shiny: true } : {}), kit: kitOf(m.form, levelOf(m.xp), m.kit) })

export function tripTo(g: Game, squad: string[], place: Biome, way: 0 | 1 | 2 | 'here', lead: Lead | null): TripRecord {
  const w = g.wild
  const foes = way === 'here' ? [{ uid: 'wild', form: w!.form, lv: campLevel(g), ...(w!.shiny ? { shiny: true } : {}) }] : lead!.foes
  return {
    v: 1, n: g.trips.n, place, way, squad: squad.map((id) => entrant(monOf(g, id)!)), foes, edges: g.trips.edges, acts: [],
    ...(way === 'here' ? { hp: w!.hp / w!.max } : {}), ...(foes[0] && g.dex[foes[0].form]?.own ? { owned: true } : {}),
  }
}
/** The one standing by the camp grows with you: a little under your strongest, a legendary a little over. */
export const campLevel = (g: Game): number => Math.max(2, Math.min(70, g.trips.best + (g.wild?.rarity === 'L' ? 2 : -3)))
export const keepTrip = (t: TripRecord | null): void => { try { if (t) localStorage.setItem(TRIP_KEY, JSON.stringify(t)); else localStorage.removeItem(TRIP_KEY) } catch { /* it cannot be picked up again */ } }
export function keptTrip(g: Game): TripRecord | null {
  try {
    const t = readTrip(localStorage.getItem(TRIP_KEY) ?? undefined)
    if (t && t.n === g.trips.n && t.foes.length && t.squad.every((e) => monOf(g, e.uid))) return t
    localStorage.removeItem(TRIP_KEY)
  } catch { /* nothing kept */ }
  return null
}
