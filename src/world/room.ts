// The room as it is seen: what was put in its place by hand (core/room.ts), and the rest arranged by itself from the keepsakes there are. Pure.
import { nameOf, type Game, type Mon } from '../../core/fold.ts'
import type { DayFacts } from '../../core/facts.ts'
import { LEAGUES } from '../../core/gyms.ts'
import { badgeId, COMPANY, LOOK_KINDS, LOOKS, SPOTS, type LookKind, type RoomRow, type Spot } from '../../core/room.ts'
import { badgeName } from '../lib/art.ts'
import type { Deed } from './deeds.ts'
import { keepsakesOf } from './journal.ts'

export const EMPTY: RoomRow = { at: {}, look: {} }
/** A thing that can stand in the room: a keepsake, or a badge. `with`: who was there. `art`: what its picture is made from. */
export interface Own { id: string; name: string; day: string; text: string; with: string[]; art: string; form?: string; badge?: true }
export const SPOT_NAME: Record<Spot, string> = { s1: 'On the top shelf', s2: 'On the middle shelf', s3: 'On the bottom shelf', t1: 'On the windowsill, left', t2: 'In the middle of the windowsill', t3: 'On the windowsill, right', w1: 'On the wall', w2: 'On the wall, on the right', d1: 'On the desk', d2: 'At the end of the desk', f1: 'On the stool to the left', f2: 'On the stool to the right' }

/** Everything there is to put somewhere, oldest first, each once: the first badge is a keepsake already. */
export function ownedOf(g: Game, facts: readonly DayFacts[], deeds: readonly Deed[]): Own[] {
  const gyms = g.moments.flatMap((m) => (m.kind === 'gym' && m.slot < (LEAGUES[m.league]?.gyms.length ?? 0) ? [m] : [])), first = gyms[0]
  const all = new Set([g.partner, ...g.queue, ...g.graduates].map((m) => m.uid))
  const by = (league: number, slot: number) => (g.trips.log.find((l) => l.gym?.league === league && l.gym.slot === slot && l.how === 'won')?.fought ?? []).filter((u) => all.has(u)).slice(0, 3)
  const out: Own[] = keepsakesOf(g, facts, deeds).map((k) => ({ id: k.id, name: k.name, day: k.day, text: k.text, with: k.uid && all.has(k.uid) ? [k.uid] : k.id === 'badge' && first ? by(first.league, first.slot) : [], art: k.id === 'badge' && first ? badgeId(first.league, first.slot) : k.id, ...(k.id === 'photo' ? { form: k.form } : {}), ...(k.id === 'badge' ? { badge: true as const } : {}) }))
  const seen = new Set(first ? [badgeId(first.league, first.slot)] : [])
  for (const m of gyms) {
    const id = badgeId(m.league, m.slot), l = LEAGUES[m.league].gyms[m.slot]
    if (seen.has(id)) continue
    seen.add(id)
    out.push({ id, name: badgeName(l), day: m.day, text: `From ${l.name}, of the ${LEAGUES[m.league].name} league.`, with: by(m.league, m.slot), art: id, badge: true })
  }
  return out.sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : 0))
}

/** Where each keepsake likes to stand, best first. What finds no place of its own stays in the case until it is put somewhere. */
const LIKES: Record<string, Spot[]> = {
  start: ['t2', 's2'], badge: ['s1', 't1'], shell: ['t3', 's3'], chip: ['t1', 'd1'], photo: ['w1', 'w2'], ribbon: ['s3', 'd2'], plate: ['f1', 'f2'], chalk: ['d2', 's3'], flute: ['d1', 's2'], pick: ['s2', 'd2'], laces: ['f2', 'f1'],
  feather: ['d1', 'd2'], star: ['d2', 's2'], cup: ['s1', 't1'], glint: ['t1', 's3'], map: ['w1', 'd1'], 'town-dewfall': ['t3', 's2'], 'town-halt': ['f1', 's3'], 'town-gate': ['f2', 'd1'],
}
const FIRST = ['cup', 'photo', 'start', 'plate', 'laces', 'feather', 'star', 'badge', 'chip']
const rank = (id: string) => (id.startsWith('hall-') ? 1.5 : FIRST.includes(id) ? FIRST.indexOf(id) : 20)
export interface Shown { at: Partial<Record<Spot, Own>>; mons: (Mon | undefined)[]; look: Record<LookKind, string> }
/** What is seen. A place set by hand is as it was set; the others fill themselves with what is left. */
export function arranged(r: RoomRow, owned: readonly Own[], g: Game): Shown {
  const by = new Map(owned.map((o) => [o.id, o])), at: Shown['at'] = {}, used = new Set<string>()
  for (const s of SPOTS) { const id = r.at[s], o = id ? by.get(id) : undefined; if (o && !used.has(o.id)) { at[s] = o; used.add(o.id) } }
  const free = (s: Spot) => !at[s] && r.at[s] === undefined
  for (const o of [...owned].sort((a, b) => rank(a.id) - rank(b.id))) {
    if (used.has(o.id)) continue
    const s = (o.id.startsWith('hall-') ? ['w2', 'w1'] as Spot[] : LIKES[o.id] ?? []).find(free)
    if (s) { at[s] = o; used.add(o.id) }
  }
  // a bare stretch of wall takes the badges won last
  for (const s of ['w1', 'w2'] as const) if (free(s)) { const o = [...owned].reverse().find((x) => x.badge && !used.has(x.id)); if (o) { at[s] = o; used.add(o.id) } }
  const all = [g.partner, ...g.queue, ...g.graduates], find = (u: string) => all.find((m) => m.uid === u)
  const friend = all.filter((m) => m.uid !== g.partner.uid && (m.together ?? 0) > 0).sort((a, b) => (b.together ?? 0) - (a.together ?? 0))[0]
  return { at, mons: r.mons ? r.mons.map(find) : [g.partner, friend, undefined], look: Object.fromEntries(LOOK_KINDS.map((k) => [k, r.look[k] ?? Object.keys(LOOKS[k])[0]])) as Shown['look'] }
}
/** Before the first thing is moved by hand, everything that found its own place is pinned where it is seen, so only what you touch moves. */
export const pinned = (r: RoomRow, s: Shown): RoomRow => ({ ...r, at: { ...Object.fromEntries(SPOTS.flatMap((k) => (s.at[k] ? [[k, s.at[k]!.id]] : []))), ...Object.fromEntries(Object.entries(r.at).filter(([k, v]) => v === '' || s.at[k as Spot])) } })
/** Put a thing in a place. What stood there goes where the thing came from, or back in the case. */
export function put(r: RoomRow, s: Shown, spot: Spot, id: string | null): RoomRow {
  const p = pinned(r, s), at = { ...p.at }, was = s.at[spot]?.id, from = id ? SPOTS.find((k) => s.at[k]?.id === id) : undefined
  if (from && from !== spot) at[from] = was ?? ''
  at[spot] = id ?? ''
  return { ...p, at }
}
export function seat(r: RoomRow, s: Shown, i: number, uid: string | null): RoomRow {
  const mons = Array.from({ length: COMPANY }, (_, n) => s.mons[n]?.uid ?? ''), from = uid ? mons.indexOf(uid) : -1
  if (from >= 0 && from !== i) mons[from] = mons[i]
  mons[i] = uid ?? ''
  return { ...r, mons }
}
export const monName = (m: Mon): string => m.nick ?? nameOf(m.form)

// ── where everything stands, on a grid `w` by `h`. `front`: rows at the bottom that a bar covers ──
export interface Plan { w: number; h: number; floor: number; side: number; sill: number; desk: number; shelves: [number, number, number]; win: { x: number; y: number; w: number; h: number }; lamp: [number, number]; rug: { x: number; y: number; a: number; b: number }; you: [number, number]; at: Record<Spot, [number, number]>; mons: [number, number][] }
export function planOf(w: number, h: number, front = 30): Plan {
  const H = h - front, floor = Math.round(H * (H > 230 ? 0.55 : 0.56)), side = Math.round(Math.min(58, w * (H > 230 ? 0.27 : 0.25))), roomy = floor > 130
  const sill = floor - (roomy ? 50 : 40), desk = floor - (roomy ? 27 : 22), top = roomy ? 30 : 9, rows = Math.min(42, Math.floor((floor - (roomy ? 22 : 8)) / 3)), mid = Math.round(w / 2)
  const wx = side + 7, ww = w - 2 * (side + 7) - (roomy ? 0 : 10), pane = Math.round(wx + ww / 2), deep = H - floor
  const y = Math.round(floor + deep * (roomy ? 0.67 : 0.68)), book: [number, number, number] = [floor - 4 - 2 * rows, floor - 4 - rows, floor - 4]
  return {
    w, h, floor, side, sill, desk, shelves: book, win: { x: wx, y: top, w: ww, h: sill - top }, lamp: [pane, roomy ? 32 : 17], rug: { x: mid, y: Math.round(floor + deep * 0.62), a: Math.min(78, Math.round(w * 0.39)), b: Math.round(deep * 0.3) }, you: [Math.round(w * 0.42), y],
    at: {
      s1: [17, book[0]], s2: [side - 17, book[1]], s3: [17, book[2]], t1: [pane - Math.round(ww * 0.36), sill], t2: [pane, sill], t3: [pane + Math.round(ww * 0.36), sill],
...(roomy ? { w1: [w - Math.round(side / 2) + 1, top + 32], w2: [w - Math.round(side / 2) + 1, top + 70] } : { w1: [w - 39, 38], w2: [w - 13, 38] }) as { w1: [number, number]; w2: [number, number] }, d1: [w - 38, desk], d2: [w - 13, desk], f1: [17, H - 16], f2: [w - 17, H - 16],
    },
    mons: [[Math.round(w * 0.78), y - 2], [Math.round(w * 0.2), Math.round(floor + deep * (roomy ? 0.36 : 0.42))], [Math.round(w * 0.6), H - 5]],
  }
}
