// The search for a legend, and what each place asks.   node --test core/quests.test.ts
import test from 'node:test'
import assert from 'node:assert/strict'
import { foldGame, type Game } from './fold.ts'
import { addDays, type DayFacts, type HabitFact, type ItemUse } from './facts.ts'
import { begin, catchChance, step } from './battle.ts'
import { LEGEND_KEYS } from './economy.ts'
import { underway } from './journey.ts'
import { lairLevel, lairNumber, readLairNumber, RUMOUR, signsFor, signText } from './quests.ts'
import { leadsOf, PLACE_IDS, readTrip, setupOf, type TripRecord } from './trips.ts'
import { isArenaTrip } from './arena.ts'
import { isGymTrip } from './gymfight.ts'

const FROM = '2026-12-22', START = '2026-10-03'
const P: [string, HabitFact['tag']][] = [['leetcode', 'code'], ['gym', 'fitness'], ['guitar', 'guitar'], ['arbor', 'arbor']]
const full = (day: string, uses: ItemUse[] = []): DayFacts => ({ day, uses, marks: {}, habits: P.map(([id, tag]) => ({ id, tag, worth: 100, pillar: true, frac: 1, done: true })) })
const BEFORE = Array.from({ length: 80 }, (_, i) => full(addDays(START, i)))
/** `days`: what is done on each day of the journey. */
const fold = (days: ItemUse[][], from: string | null = FROM): Game => foldGame(underway([...BEFORE, ...days.map((u, i) => full(addDays(FROM, i), u.map((x) => ({ ...x, day: addDays(FROM, i) }))))], from), { instant: true })
const u = (what: string, item = '', to = ''): ItemUse => ({ day: FROM, what, uid: '', to, item })
const g0 = fold([[]]), KEY = Object.keys(LEGEND_KEYS).find((k) => (g0.inv[k] ?? 0) > 0)!, FORM = LEGEND_KEYS[KEY]?.forms[0], me = [...g0.graduates, g0.partner].sort((a, b) => b.xp - a.xp)[0]
const squad = [{ uid: me.uid, form: me.form, lv: 50 }]
const walk = (g: Game, place: Game['trips']['open'][number], act = 'run'): TripRecord => { const l = leadsOf(place, g.trips.n, { regions: g.regions, badges: 0, own: () => false, best: 30 })[0]; return { v: 1, n: g.trips.n, place, way: 0, squad, foes: l.foes, edges: [], acts: [act] } }
const trip = (t: TripRecord): ItemUse => u('trip', '', JSON.stringify(t))

test('the made-up game holds a key; every key has its story, and every place its signs', () => {
  assert.ok(KEY && FORM)
  for (const k of Object.keys(LEGEND_KEYS)) assert.ok(RUMOUR[k]?.length > 30, k)
  for (const b of PLACE_IDS) for (let i = 1; i <= 5; i++) assert.ok(signText(b, i).length > 12)
})
test('the three kinds of fight with a number of their own never share one', () => {
  for (const [q, t] of [[0, 0], [7, 3], [999, 999]]) { const n = lairNumber(q, t); assert.deepEqual(readLairNumber(n), { quest: q, tries: t }); assert.ok(!isArenaTrip(n) && !isGymTrip(n)) }
  assert.equal(readLairNumber(5), null)
})
/** The search from its start to its lair, a trip at a time, over as many days as it needs. */
function searched(): { days: ItemUse[][]; g: Game } {
  const days: ItemUse[][] = [[u('quest', KEY, FORM)]]
  let g = fold(days)
  for (let i = 0; i < 40 && g.trips.quests.now!.signs < signsFor(KEY); i++) { days.push([trip(walk(g, g.trips.quests.now!.place))]); g = fold(days) }
  return { days, g }
}
test('a key starts a search and is used by it; the same key twice, a second search and a wrong legend change nothing', () => {
  const g = fold([[u('quest', KEY, FORM)]])
  assert.equal(g.inv[KEY] ?? 0, g0.inv[KEY] - 1); assert.equal(g.trips.quests.now!.form, FORM)
  for (const more of [u('quest', KEY, FORM), u('quest', KEY, 'bidoof')]) assert.deepEqual(fold([[u('quest', KEY, FORM), more]]).inv, g.inv)
  assert.equal(fold([[u('quest', KEY, 'bidoof')]]).trips.quests.now, null)
  assert.equal(fold([[u('quest', KEY, FORM)]], null).inv[KEY], fold([[]], null).inv[KEY], 'before the journey a key is not touched')
})
test('put down, the key comes back, and only once', () => {
  const g = fold([[u('quest', KEY, FORM), u('quest'), u('quest')]])
  assert.equal(g.inv[KEY], g0.inv[KEY]); assert.equal(g.trips.quests.now, null)
})
test('only a trip to where it lives finds a sign, and none before the search', () => {
  const start = fold([[u('quest', KEY, FORM)]]), at = start.trips.quests.now!.place, other = PLACE_IDS.find((b) => b !== at)!
  assert.equal(fold([[u('quest', KEY, FORM)], [trip(walk(start, other))]]).trips.quests.now!.signs, 0)
  const g = fold([[u('quest', KEY, FORM)], [trip(walk(start, at))]])
  assert.equal(g.trips.quests.now!.signs, 1); assert.equal(g.trips.log.at(-1)!.sign, 1)
})
test('the lair: not before the signs, one trip a try, wounds kept, the same try twice is one, and a ball ends it', () => {
  const { days, g } = searched(), q = g.trips.quests.now!
  const lair = (k: number, hp: number, acts: string[], over: Partial<TripRecord> = {}): TripRecord => ({ v: 1, n: lairNumber(q.id, k), place: q.place, way: 0, squad, foes: [{ uid: 'wild', form: FORM, lv: lairLevel(50) }], hp, edges: [], acts, ...over })
  assert.ok(readTrip(JSON.stringify(lair(0, 1, ['run']))))
  const early = fold([[u('quest', KEY, FORM), trip(lair(0, 1, ['m0']))]]); assert.equal(early.trips.quests.now!.tries, 0); assert.equal(early.trips.log.length, 0)
  const once = fold([...days, [trip(lair(0, 1, ['m0', 'm1', 'run']))]]), after = once.trips.quests.now!
  assert.equal(after.tries, 1); assert.ok(after.hp < 1); assert.equal(once.trips.log.at(-1)!.lair!.left, after.hp)
  assert.deepEqual(fold([...days, [trip(lair(0, 1, ['m0', 'm1', 'run'])), trip(lair(0, 1, ['m0', 'm0', 'm0']))]]).trips, once.trips)
  // somebody else's legend, or the wrong place
  for (const o of [{ foes: [{ uid: 'wild', form: 'magikarp', lv: 5 }] }, { place: PLACE_IDS.find((b) => b !== q.place)! }]) assert.equal(fold([...days, [trip(lair(0, 1, ['m0'], o))]]).trips.quests.now!.tries, 0)
  // a worn one takes a plain ball: play it down over as many tries as it needs
  const more = [...days]; let now = g
  for (let k = 0; k < 14 && now.trips.quests.now; k++) {
    const w = now.trips.quests.now!, t = lair(w.tries, w.hp, []); let b = begin(setupOf(t, false))
    for (let i = 0; i < 40 && !b.over; i++) { const a = catchChance(b, 'poke-ball') > 0.12 && b.spent.length < 3 ? 'b:poke-ball' : 'm0'; const r = step(b, a), s = r.ok ? r : step(b, 'm1').ok ? step(b, 'm1') : step(b, 'run'); t.acts.push(r.ok ? a : step(b, 'm1').ok ? 'm1' : 'run'); b = s.next }
    more.push([trip(t)]); now = fold(more)
  }
  const best = now
  assert.equal(best.trips.quests.now, null, 'caught in the end')
  const d = best.trips.quests.done[0]; assert.equal(d.form, FORM); assert.ok([best.partner, ...best.queue, ...best.graduates].some((m) => m.uid === d.uid && m.form === FORM)); assert.ok(best.dex[FORM].own)
  assert.equal(best.inv[KEY] ?? 0, g0.inv[KEY] - 1)
})
test('a legend hardly looks at a ball while it is fresh, and is roused below half', () => {
  const at = (hp: number) => begin(setupOf({ v: 1, n: lairNumber(0, 0), place: 'meadow', way: 0, squad, foes: [{ uid: 'wild', form: 'groudon', lv: 53 }], hp, edges: [], acts: [] }, false))
  assert.ok(catchChance(at(0.45), 'ultra-ball') > catchChance(at(0.55), 'ultra-ball') * 8)
})
test('a place finished with pays once, and going there more pays nothing', () => {
  let days: ItemUse[][] = [[]], g = fold(days)
  for (let i = 0; i < 40 && !g.trips.done.meadow; i++) { days = [...days, [trip({ ...walk(g, 'meadow'), ...(i % 2 ? duel(g) : {}) })]]; g = fold(days) }
  if (!g.trips.done.meadow) { assert.ok(g.trips.at.meadow! > 5); return }
  const more = fold([...days, [trip(walk(g, 'meadow'))]])
  assert.equal(more.trips.done.meadow, g.trips.done.meadow)
})
function duel(g: Game): Partial<TripRecord> {
  const l = leadsOf('meadow', g.trips.n, { regions: g.regions, badges: 0, own: () => false, best: 30 })[2]
  if (l.kind !== 'trainer') return {}
  const t = { v: 1, n: g.trips.n, place: 'meadow', way: 2, squad: [{ uid: me.uid, form: 'mewtwo', lv: 90 }], foes: l.foes, edges: [], acts: [] as string[] } as TripRecord
  let b = begin(setupOf(t, true)); while (!b.over) { t.acts.push('m0'); b = step(b, 'm0').next }
  return t
}
