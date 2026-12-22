// Where the next shard comes from. Pure: a colour and a game in, the ways that are open today out, the nearest first. Every way here is one the fold pays
// (core/fold.ts): a full track, the week's three moves, the den's second star, and the Comets, which fit any colour. A place still shut, a prize already
// taken and a week with too few days left are not said at all, so nothing here ever sends anybody to a closed door.
import { ARENA_IDS, ARENAS, prizeOf, ARENA_PRIZES, ROUNDS, type ArenaId } from '../../../core/arena.ts'
import { COMET_SHARD, FORGE_COINS, itemName, labCost, MARKS, MARK_TAGS, type MarkTag } from '../../../core/economy.ts'
import { emptyFacets, facetsFull, facetsSet, FACETS, placeFor } from '../../../core/facets.ts'
import { isShelved, nameOf, type Game, type Mon } from '../../../core/fold.ts'
import type { DoorId } from '../../../core/doors.ts'
import { PLACE_IDS } from '../../../core/trips.ts'
import { giantOf, raidPrize } from '../../../core/raid.ts'
import { evolveAt, graduateAt, HEART_CAP, LAB_BASE, levelOf } from '../../../core/rules.ts'
import { SPECIES } from '../../../core/species.ts'
import { MOVES, weeklyMoves } from '../../../core/techniques.ts'
import { TRIAL_BADGES, TRIAL_IDS } from '../../../core/trials.ts'
import { recipeOf } from '../../../core/v23.ts'

/** Where a tap leads: a room, a hall of the Frontier, a tab, somebody's own page, or Life OS, where the work itself is done. */
export type Go = { k: 'room'; id: 'day' | 'boss' | 'trials' | 'lab' | 'forge' } | { k: 'arena'; id: ArenaId } | { k: 'tab'; id: 'home' | 'map' } | { k: 'mon'; uid: string } | { k: 'lifeos' }
/** One thing to do next, as a tag on the bench says it: what, how far along, and where. */
export interface Step { id: string; icon: string; /** its picture is somebody, not a thing */ mon?: string; what: string; how: string; have: number; of: number; go: Go }
/** A way to a shard. `gives` is the shard it pays; `near` is about how many days off it is, to sort by, never shown. */
export interface Way extends Step { gives: string; near: number }

const n_ = (n: number, one: string, many = one + 's'): string => `${n} ${n === 1 ? one : many}`
const TRACK: Record<string, string> = { code: 'Code', fitness: 'Gym', guitar: 'Guitar', arbor: 'Arbor' }
const HALL: Record<ArenaId, string> = Object.fromEntries(ARENA_IDS.map((id) => [id, ARENAS[id].name])) as Record<ArenaId, string>
const open = (g: Game, d: DoorId): boolean => !g.trips.doors || g.trips.doors[d].open
const weekday = (day: string): number => (new Date(day + 'T12:00:00Z').getUTCDay() + 6) % 7
const lastOfMonth = (day: string): number => { const [y, m] = day.split('-').map(Number); return new Date(Date.UTC(y, m, 0)).getUTCDate() }

/** Every way open now to a shard that fits a place of this colour, the nearest first. */
export function waysTo(kind: string, g: Game): Way[] {
  const out: Way[] = [], add = (w: Way) => { if (w.have < w.of) out.push(w) }, day = g.today.day, bank = g.trips.bank
  // earned already, and not yet picked up. One that is a choice pays its shard only if the shard is chosen
  for (const h of g.held) for (const give of [kind, COMET_SHARD]) {
    const has = (items: [string, number][]) => items.some(([id, n]) => id === give && n > 0)
    if (has(h.items) || h.choice?.some((o) => has(o.items))) { add({ id: `held:${h.key}`, icon: 'loot-sack', gives: give, what: 'Waiting in Collect', how: h.choice ? `Choose the ${itemName(give)}` : h.title, have: 0, of: 1, near: 0, go: { k: 'tab', id: 'home' } }); break }
  }
  // seven days of the work it is made of
  const tag = MARK_TAGS.find((t: MarkTag) => MARKS[t].shard === kind)
  if (tag && g.v22 && !isShelved(g, tag)) {
    const t = g.tracks[tag], left = t.of - t.pips
    add({ id: `track:${tag}`, icon: MARKS[tag].icon, gives: kind, what: `${TRACK[tag]} track`, how: `${t.pips} of ${t.of} ${tag === 'fitness' ? 'routines' : 'days'}`, have: t.pips, of: t.of, near: left - (g.worked[tag] ? 0 : 1) + 0.2, go: { k: 'room', id: 'day' } })
  }
  if (g.v22) {
    const w = weeklyMoves(g.days, day), left = MOVES.length - w.moves.size, used = Boolean(g.today.technique), days = 7 - weekday(day) - (used ? 1 : 0)
    if (w.shard === kind && left <= days) add({ id: 'moves', icon: 'focus-sash', gives: kind, what: 'All three moves', how: `${w.moves.size} of ${MOVES.length} this week`, have: w.moves.size, of: MOVES.length, near: left - (used ? 0 : 1) + 0.3, go: { k: 'room', id: 'day' } })
  }
  if (g.trips.on) {
    const r = g.trips.raid
    if (open(g, 'boss') && raidPrize({ week: r.week, star: 1 }).items.some(([id]) => id === kind)) {
      const left = 2 - r.stars
      add({ id: 'den', icon: kind, mon: SPECIES[giantOf(r.week)].gm, gives: kind, what: `Giant ${nameOf(giantOf(r.week))}`, how: r.stars === 1 ? 'Win its second star this week' : 'Win two stars this week', have: r.stars, of: 2, near: left * 0.5 + r.tries * 0.5 + (bank < left ? 1 : 0), go: { k: 'room', id: 'boss' } })
    }
    if (open(g, 'frontier')) for (const id of ARENA_IDS) {
      const s = g.trips.arena[id], may = g.trips.badges >= ARENAS[id].badges || s.best > 0 || s.round > 0
      const top = ARENA_PRIZES.some((p) => p.at === ROUNDS && prizeOf(id, p).some(([x]) => x === COMET_SHARD))
      if (!may) continue
      if (top && s.best < ROUNDS) add({ id: `hall:${id}`, icon: 'member-card', gives: COMET_SHARD, what: HALL[id], how: s.round > 0 ? `${s.round} of ${ROUNDS} won, go on` : `Win ${ROUNDS} in a row${s.best ? `, best ${s.best}` : ''}`, have: s.round, of: ROUNDS, near: 4 + ROUNDS - Math.max(s.best, s.round), go: { k: 'arena', id } })
      else if (s.clears === 1) add({ id: `gold:${id}`, icon: 'member-card', gives: COMET_SHARD, what: `${HALL[id]}, gold`, how: s.round > 0 ? `${s.round} of ${ROUNDS} won, go on` : 'Win it a second time', have: s.round, of: ROUNDS, near: 9 - s.round / 2, go: { k: 'arena', id } })
    }
    const won = Object.keys(g.trips.trials.won).length, next = [5, 10].find((n) => n > won && n <= TRIAL_IDS.length)
    if (g.trips.badges >= TRIAL_BADGES && next) add({ id: 'trials', icon: 'letter', gives: COMET_SHARD, what: 'Leaders’ challenges', how: `${won} of ${next} won`, have: won, of: next, near: (next - won) * 1.6, go: { k: 'room', id: 'trials' } })
    const seen = PLACE_IDS.filter((b) => g.trips.done[b]).length
    add({ id: 'region', icon: 'town-map', gives: COMET_SHARD, what: 'The whole region', how: `${seen} of ${PLACE_IDS.length} places finished`, have: seen, of: PLACE_IDS.length, near: (PLACE_IDS.length - seen) * 3, go: { k: 'tab', id: 'map' } })
  }
  if (g.v22 && open(g, 'lab') && g.lab.members > 0) {
    const next = (Math.floor(g.lab.rank / 10) + 1) * 10
    let need = -g.lab.points
    for (let r = g.lab.rank; r < next; r++) need += labCost(r)
    add({ id: 'lab', icon: 'data-card', gives: COMET_SHARD, what: 'Lab research', how: `Rank ${g.lab.rank}, a Comet at ${next}`, have: g.lab.rank % 10, of: 10, near: need / Math.max(1, g.lab.today, LAB_BASE + g.lab.strength), go: { k: 'room', id: 'lab' } })
  }
  // the month's own review, asked for on its last day
  const last = lastOfMonth(day), wait = last - Number(day.slice(8)), done = g.moments.some((m) => m.kind === 'review' && m.day === day)
  if (!done) add({ id: 'review', icon: 'journal', gives: COMET_SHARD, what: 'Month review', how: wait === 0 ? 'Today, in Life OS' : `In Life OS, in ${n_(wait, 'day')}`, have: 0, of: 1, near: wait + 0.4, go: { k: 'lifeos' } })
  return out.sort((a, b) => a.near - b.near || a.id.localeCompare(b.id))
}

export const hearts = (m: Mon): number => Math.min(HEART_CAP, (m.together ?? 0) + (m.fed ?? 0))
export interface Need extends Step { name: string; ok: boolean }
/** What the forging asks for besides the three shards, met or not, each with how to meet it. */
export function needsOf(g: Game, m: Mon): Need[] {
  const page: Go = { k: 'mon', uid: m.uid }, who = m.nick ?? nameOf(m.form), top = graduateAt(SPECIES[m.base]?.x ?? 1), lv = levelOf(m.xp), h = hearts(m), coins = Math.floor(g.wallet.coins)
  const run = Math.min(7, Math.max(0, ...Object.values(g.runs).map((r) => r.cur))), waits = g.held.some((x) => x.items.some(([id]) => id === 'key-stone')), inr = (n: number) => n.toLocaleString('en-IN')
  return [
    { id: 'key', icon: 'key-stone', name: 'Key Stone', ok: Boolean(g.keyStone), what: 'Key Stone', how: waits ? 'Waiting in Collect' : 'One kind of work, seven days running', have: run, of: 7, go: waits ? { k: 'tab', id: 'home' } : { k: 'room', id: 'day' } },
    { id: 'trained', icon: 'rare-candy', name: m.graduated ? 'Trained' : `Lv ${lv}/${top}`, ok: Boolean(m.graduated), what: `Train ${who}`, how: lv >= top ? 'Finishes as your partner' : `Lv ${lv} of ${top}, on trips`, have: Math.min(lv, top), of: top, go: page },
    { id: 'hearts', icon: 'soothe-bell', name: `${h}/${HEART_CAP} ♥`, ok: h >= HEART_CAP, what: 'Best Friend', how: `${n_(HEART_CAP - h, 'heart')} to go: berries, wins`, have: h, of: HEART_CAP, go: page },
    { id: 'coins', icon: 'coin', name: inr(FORGE_COINS), ok: g.wallet.coins >= FORGE_COINS, what: `${inr(FORGE_COINS)} coins`, how: `${inr(Math.max(1, FORGE_COINS - coins))} more, from trips`, have: Math.min(coins, FORGE_COINS), of: FORGE_COINS, go: { k: 'tab', id: 'map' } },
  ]
}

/** A stone and whose it is. `later`: the form it has to grow into first; until then nothing can be set in it. */
export interface Slot { m: Mon; mega: string; later?: string }
export const keyOf = (s: Slot): string => `${s.m.uid}:${s.mega}`
export const made = (s: Slot): boolean => Boolean(s.m.megas?.includes(s.mega))
/** The forms a Pokemon can still become that have a Mega, the first of each line. */
const grows = (form: string): [string, string][] => (SPECIES[form]?.e ?? []).flatMap((to) => [...(SPECIES[to]?.m ?? []).map((mega): [string, string] => [mega, to]), ...grows(to)])
/** Every stone that can be worked on. When nobody here has a Mega yet, the ones they will have once they have grown. */
export function slotsOf(g: Game): Slot[] {
  const seen = new Set<string>(), all = [g.partner, ...g.graduates, ...g.queue].filter((m) => !seen.has(m.uid) && Boolean(seen.add(m.uid)))
  const now = all.flatMap((m) => (SPECIES[m.form]?.m ?? []).map((mega): Slot => ({ m, mega })))
  if (now.length) return now
  const kinds = new Set<string>()
  return all.flatMap((m) => grows(m.form).filter(([mega]) => !kinds.has(mega) && Boolean(kinds.add(mega))).map(([mega, later]): Slot => ({ m, mega, later }))).slice(0, 8)
}
/** What has to happen before the first shard of a stone can be set. */
export function growStep(s: Slot): Step {
  const r = SPECIES[s.m.form], at = evolveAt(SPECIES[s.m.base]?.x ?? 1, r?.s ?? 1), lv = levelOf(s.m.xp), next = r?.e?.find((x) => x === s.later || grows(x).some(([, to]) => to === s.later)) ?? s.later!
  return { id: 'grow', icon: 'rare-candy', mon: s.m.form, what: `Raise ${s.m.nick ?? nameOf(s.m.form)}`, how: at === null ? `It grows into ${nameOf(s.later!)}` : next === s.later ? `Lv ${lv} of ${at}` : `Lv ${lv} of ${at}, to ${nameOf(next)}`, have: Math.min(lv, at ?? lv), of: at ?? lv + 1, go: { k: 'mon', uid: s.m.uid } }
}

export interface Goal { uid: string; form: string; /** facets set */ have: number; need: number; /** the one thing to do next; the forging itself, when all is ready */ next: Step }
/** How the stone being worked towards stands. Null when there is none, when it is finished, or while the Forge is shut. */
export function goalOf(g: Game, key: string | null): Goal | null {
  const s = key && open(g, 'forge') ? slotsOf(g).find((x) => keyOf(x) === key) : undefined
  if (!s || made(s)) return null
  const set = s.m.facets?.[s.mega] ?? emptyFacets(), forge: Go = { k: 'room', id: 'forge' }, at = { uid: s.m.uid, form: s.mega, have: facetsSet(set), need: FACETS }
  if (s.later) return { ...at, next: growStep(s) }
  if (facetsFull(set)) { const { name: _, ok: __, ...short } = needsOf(g, s.m).find((x) => !x.ok) ?? { name: '', ok: true, id: 'forge', icon: 'key-stone', what: 'Light the forge', how: 'Everything is ready', have: 1, of: 1, go: forge }; return { ...at, next: short } }
  const want = recipeOf(s.mega).filter((_, i) => !set[i]), held = [...want, COMET_SHARD].find((k) => (g.inv[k] ?? 0) > 0 && placeFor(s.mega, set, k) >= 0)
  if (held) return { ...at, next: { id: 'set', icon: held, what: `Set the ${itemName(held)}`, how: 'It is in your Bag', have: at.have, of: FACETS, go: forge } }
  const { gives: _, near: __, ...next } = [...new Set(want)].flatMap((k) => waysTo(k, g)).sort((a, b) => a.near - b.near)[0] ?? { id: 'forge', icon: want[0], what: itemName(want[0]), how: 'Look in the workshop', have: at.have, of: FACETS, go: forge, gives: '', near: 0 }
  return { ...at, next }
}
