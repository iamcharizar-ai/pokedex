// Going out: who goes, what a trip record is while it is being made, and what is kept on this device so a fight can be picked up again.
import { mine } from '../lib/mine.ts'
import { levelOf } from '../../core/rules.ts'
import type { Game, Mon } from '../../core/fold.ts'
import { itemOf, TRIP_BALLS, type Entrant } from '../../core/battle.ts'
import { FREE_PLACE, placeFolk } from '../../core/places.ts'
import { readTrip, type Biome, type Lead, type Pace, type TripRecord } from '../../core/trips.ts'
import { ARENA_IDS, ARENA_LV, arenaFoes, arenaNumber, ARENAS, hallTier, roomOf, type ArenaId, type ArenaKey } from '../../core/arena.ts'
import { moodOf } from '../../core/halls.ts'
import { gymFoes, gymLeader, gymPlace, readGymNumber } from '../../core/gymfight.ts'
import { kitOf, MOVE_LIST } from '../../core/moves.ts'
import { effect } from '../../core/types.ts'
import { isGear } from '../../core/gear.ts'
import { SPECIES } from '../../core/species.ts'
import { readLairNumber } from '../../core/quests.ts'
import { isRaidTrip, raidNumber } from '../../core/raid.ts'
import { isTrialTrip, readTrialNumber, trialFoes, trialNumber, TRIALS, type TrialId, type TrialMon } from '../../core/trials.ts'

export const everyone = (g: Game): Mon[] => [g.partner, ...g.queue, ...g.graduates]
export const monOf = (g: Game, uid: string): Mon | undefined => everyone(g).find((m) => m.uid === uid)
export const called = (m: Mon, name: string): string => m.nick ?? name

/** Where the camp says to go next, and why. The last place you went, until another has been found that you have never walked in, or everybody who lives in
 *  this one is yours and somebody elsewhere is not. Nowhere is too far: who is met is never far above your best (levelAt). */
export function whereNext(g: Game, last: Biome): { place: Biome; why: 'new' | 'more' | null } {
  const t = g.trips, lone = (b: Biome) => placeFolk(b).filter((id) => (SPECIES[id].g ?? 9) <= g.regions && !g.dex[id]?.own).length
  const been = new Set(t.log.filter((x) => !x.gym).map((x) => x.place)), else_ = t.open.filter((b) => b !== last)
  const fresh = else_.find((b) => !been.has(b) && placeFolk(b).some((id) => (SPECIES[id].g ?? 9) <= g.regions))
  // one new land a day is enough to be sent to; the map goes as fast as you like
  const today = t.log.some((x, i) => x.day === g.today.day && !x.gym && x.place !== FREE_PLACE && !t.log.slice(0, i).some((y) => !y.gym && y.place === x.place))
  if (fresh && !today) return { place: fresh, why: 'new' }
  if (lone(last) > 0) return { place: last, why: null }
  const more = else_.map((b) => [b, lone(b)] as const).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1])[0]
  return more ? { place: more[0], why: 'more' } : { place: last, why: null }
}

const SQUAD_KEY = 'pokedex.squad.v1', TRIP_KEY = 'pokedex.trip.v1'
/** The three who went last, if they are still here; else the strongest of the party with the partner among them. */
export function squadOf(g: Game): string[] {
  let kept: string[] = []
  try { kept = (JSON.parse(localStorage.getItem(mine(SQUAD_KEY)) ?? '[]') as string[]).filter((id) => monOf(g, id)) } catch { /* none kept */ }
  const strong = everyone(g).sort((a, b) => b.xp - a.xp).map((m) => m.uid)
  return [...new Set([...kept, ...(kept.length ? [] : [strong[0], g.partner.uid]), ...strong])].slice(0, 3)
}
export const keepSquad = (ids: string[]): void => { try { localStorage.setItem(mine(SQUAD_KEY), JSON.stringify(ids)) } catch { /* chosen again next time */ } }
/** The four it takes into battle: what counts, for a team and against a foe. What it could learn or has put aside is not in the fight. */
export const kitNow = (m: Mon): string[] => kitOf(m.form, levelOf(m.xp), m.kit)
export const hitsHard = (m: Mon, types: string[]): boolean => types.length > 0 && kitNow(m).some((id) => MOVE_LIST[id].p && effect(MOVE_LIST[id].t, types) > 1)
/** As it stands at the camp today: a Mega on the days its stone is on the Momentum row (fold.ts megasToday). In a fight it is up to you (battle.ts MEGA_TURNS). */
export const formNow = (g: Game, m: Mon): string => g.megas.find((x) => x.uid === m.uid)?.form ?? m.form
/** What it holds goes into the fight with it, when it does anything there. */
const gearIn = (m: Mon): { gear?: string } => (m.held && isGear(m.held) ? { gear: m.held } : {})
/** The Mega forms it can take in a fight, the preferred one first. */
export const megasOf = (m: Mon): string[] => { const own = (SPECIES[m.form]?.m ?? []).filter((f) => m.megas?.includes(f)); return m.preferredMega && own.includes(m.preferredMega) ? [m.preferredMega, ...own.filter((f) => f !== m.preferredMega)] : own }
/** Its stone shines on the Momentum row today: a Mega of it lasts the whole battle. */
export const litToday = (g: Game, m: Mon): boolean => g.megas.some((x) => x.uid === m.uid)
const stonesIn = (m: Mon, lit: boolean): Pick<Entrant, 'megas' | 'lit'> => { const own = megasOf(m); return own.length ? { megas: own, ...(lit ? { lit: true } : {}) } : {} }
export const entrant = (g: Game, m: Mon): Entrant => ({ uid: m.uid, form: m.form, lv: Math.min(100, levelOf(m.xp)), ...(m.shiny ? { shiny: true } : {}), kit: kitNow(m), ...gearIn(m), ...stonesIn(m, litToday(g, m)) })

export function tripTo(g: Game, squad: string[], place: Biome, way: 0 | 1 | 2 | 'here', lead: Lead | null, pace?: Pace): TripRecord {
  const w = g.wild
  const foes = way === 'here' ? [{ uid: 'wild', form: w!.form, lv: campLevel(g), ...(w!.shiny ? { shiny: true } : {}) }] : lead!.foes
  return {
    v: 1, n: g.trips.n, place, way, squad: squad.map((id) => entrant(g, monOf(g, id)!)), foes, edges: g.trips.edges, acts: [],
    ...(way === 'here' ? { hp: w!.hp / w!.max, since: w!.from } : pace ? { pace } : {}), ...(foes[0] && g.dex[foes[0].form]?.own ? { owned: true } : {}), ...(everyone(g).length === 1 ? { alone: true as const } : {}), fair: true,
  }
}
/** A gym leader's challenge: the same team at every try. */
export function gymTrip(g: Game, squad: string[]): TripRecord {
  const key = readGymNumber(g.league.n)!
  return { v: 1, n: g.league.n, place: gymPlace(gymLeader(key)!), way: 0, squad: squad.map((id) => entrant(g, monOf(g, id)!)), foes: gymFoes(key), edges: g.trips.edges, acts: [] }
}
/** Yours, as it stands in the Tower: at the level everyone has there. */
export const levelled = (m: Mon): Entrant => ({ uid: m.uid, form: m.form, lv: ARENA_LV, ...(m.shiny ? { shiny: true } : {}), kit: kitOf(m.form, ARENA_LV, m.kit), ...gearIn(m), ...stonesIn(m, false) })
export const arenaKey = (g: Game, id: ArenaId): ArenaKey => ({ id, run: g.trips.arena[id].run, round: g.trips.arena[id].round })
/** The next fight of a run. Today's work gives no edge here: everyone starts even. */
export const arenaTrip = (g: Game, id: ArenaId, squad: Entrant[]): TripRecord => { const k = arenaKey(g, id); return { v: 1, n: arenaNumber(k), place: ARENAS[id].place, way: 0, squad, foes: arenaFoes(k, hallTier(g.trips.arena[id])), edges: [], acts: [] } }
/** Its temper, as the Palace sees it. */
export const temper = (m: Mon) => moodOf(m.uid, m.nature?.up)
/** Into the Pike or the Pyramid by one of the three ways; `use`: what was found there and is used first. */
export const roomTrip = (g: Game, id: ArenaId, squad: Entrant[], way: 0 | 1 | 2, use: [string, string][] = []): TripRecord => { const k = arenaKey(g, id); return { v: 1, n: arenaNumber(k), place: ARENAS[id].place, way, squad, foes: roomOf(k, way, hallTier(g.trips.arena[id]))?.foes ?? [], edges: [], acts: [], ...(use.length ? { use } : {}) } }
/** The one standing by the camp grows with you: a little under your strongest, a legendary a little over. */
export const campLevel = (g: Game): number => Math.max(2, Math.min(70, g.trips.best + (g.wild?.rarity === 'L' ? 2 : -3)))
/** A Pokemon as the leaders' challenges judge it. */
export const trialMon = (m: Mon): TrialMon => ({ uid: m.uid, form: m.form, base: m.base, origin: m.origin, hearts: (m.together ?? 0) + (m.fed ?? 0) })
export const trialTrip = (g: Game, id: TrialId, squad: string[]): TripRecord => ({ v: 1, n: trialNumber(id, g.trips.trials.tries), place: TRIALS[id].place, way: 0, squad: squad.map((u) => levelled(monOf(g, u)!)), foes: trialFoes(id), edges: [], acts: [] })
export const keepTrip = (t: TripRecord | null): void => { try { if (t) localStorage.setItem(mine(TRIP_KEY), JSON.stringify(t)); else localStorage.removeItem(mine(TRIP_KEY)) } catch { /* it cannot be picked up again */ } }
/** Is the one this fight is with still by the camp? It may have been caught on another device, or have moved on with the day. */
export const campStands = (g: Game, t: TripRecord): boolean =>
  t.way !== 'here' || Boolean(g.wild && !g.wild.caught && g.wild.form === t.foes[0]?.form && (t.since === undefined || t.since === g.wild.from))
/** The choices made so far, up to the first ball or berry that is no longer in the Bag (used on another device since): the fight goes on from there. */
export function stillHeld(g: Game, acts: readonly string[]): string[] {
  const used: Record<string, number> = {}
  const cut = acts.findIndex((a) => { const id = itemOf(a); return id !== null && (used[id] = (used[id] ?? 0) + 1) > (id === 'poke-ball' ? TRIP_BALLS : g.inv[id] ?? 0) })
  return cut < 0 ? [...acts] : acts.slice(0, cut)
}
/** The leader's or the legend's next try, by whichever rule it was begun under: a fight left half way is finished, and paid, as it began. */
function nextTry(g: Game, n: number): boolean {
  const a = readGymNumber(n), b = readGymNumber(g.league.n), l = readLairNumber(n), q = g.trips.quests.now
  return Boolean((a && b && a.league === b.league && a.slot === b.slot && a.lap === b.lap && a.tries === b.tries) || (l && q && l.quest === q.id && l.tries === q.tries))
}
export function keptTrip(g: Game): TripRecord | null {
  try {
    const t = readTrip(localStorage.getItem(mine(TRIP_KEY)) ?? undefined)
    if (t && isTrialTrip(t.n)) { const k = readTrialNumber(t.n); if (k && t.n === trialNumber(k.id, g.trips.trials.tries) && !g.trips.trials.won[k.id] && t.squad.every((e) => monOf(g, e.uid))) return t; localStorage.removeItem(mine(TRIP_KEY)); return null }
    // a Frontier fight: its squad may be rented, and it is only the next one of its run
    if (t && ARENA_IDS.some((id) => t.n === arenaNumber(arenaKey(g, id)))) return t
    if (t && isRaidTrip(t.n)) { if (t.n === raidNumber(g.today.day, g.trips.raid.stars, g.trips.raid.tries) && t.squad.every((e) => monOf(g, e.uid))) return t; localStorage.removeItem(mine(TRIP_KEY)); return null }
    if (t && (t.n === g.trips.n || nextTry(g, t.n)) && t.foes.length && t.squad.every((e) => monOf(g, e.uid)) && campStands(g, t)) return { ...t, acts: stillHeld(g, t.acts) }
    localStorage.removeItem(mine(TRIP_KEY))
  } catch { /* nothing kept */ }
  return null
}
