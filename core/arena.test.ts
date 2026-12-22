// The Battle Tower and the Battle Factory.   node --test core/arena.test.ts
import test from 'node:test'
import assert from 'node:assert/strict'
import { foldGame, type Game } from './fold.ts'
import { underway } from './journey.ts'
import { addDays, type DayFacts, type HabitFact, type ItemUse } from './facts.ts'
import { begin, expected, step, type Entrant } from './battle.ts'
import { baseOf } from './basestats.ts'
import { ARENA_COINS, ARENA_IDS, ARENA_LV, ARENA_PRIZES, ARENAS, arenaFoes, arenaNumber, isLegend, readArenaNumber, rentals, ROUNDS, type ArenaId } from './arena.ts'
import { HELD_V22 } from './economy.ts'
import { isGymTrip } from './gymfight.ts'
import { kitOf } from './moves.ts'
import { setupOf, type TripRecord } from './trips.ts'
import { levelOf } from './rules.ts'

/** the journey's first day */
const V24_START = '2026-12-22'
const START = '2026-10-03', PILLARS: [string, HabitFact['tag']][] = [['leetcode', 'code'], ['gym', 'fitness'], ['guitar', 'guitar'], ['arbor', 'arbor']]
const full = (day: string, uses: ItemUse[] = []): DayFacts => ({ day, uses, marks: {}, habits: PILLARS.map(([id, tag]) => ({ id, tag, worth: 100, pillar: true, frac: 1, done: true })) })
const BEFORE = Array.from({ length: 80 }, (_, i) => full(addDays(START, i)))
const fold = (uses: ItemUse[]): Game => foldGame(underway([...BEFORE, full(V24_START, uses)], V24_START), { instant: true })
const g0 = fold([]), all = (g: Game) => [g.partner, ...g.queue, ...g.graduates]
const bulk = (f: string) => baseOf(f).reduce((a, b) => a + b, 0)
const strong = all(g0).sort((a, b) => bulk(b.form) - bulk(a.form)), legends = strong.filter((m) => isLegend(m.form))
const as50 = (m: { uid: string; form: string }): Entrant => ({ uid: m.uid, form: m.form, lv: ARENA_LV, kit: kitOf(m.form, ARENA_LV) })
const mine: Entrant[] = strong.filter((m) => !isLegend(m.form) || m === legends[0]).slice(0, 3).map(as50)
const spare = all(g0).find((m) => !mine.some((e) => e.uid === m.uid))!
/** A fight's record, played to the end asked for. The luck of a fight is fixed by its number, so a win is looked for among ways to play it. */
function fight(id: ArenaId, run: number, round: number, squad: Entrant[], want: 'won' | 'lost'): TripRecord | null {
  const k = { id, run, round }, base: TripRecord = { v: 1, n: arenaNumber(k), place: ARENAS[id].place, way: 0, squad, foes: arenaFoes(k), edges: [], acts: [] }
  for (let way = 0; way < 60; way++) {
    const t = { ...base, acts: [] as string[] }
    let b = begin(setupOf(t, true))
    for (let i = 0; i < 90 && !b.over; i++) {
      const rank = b.team[b.ti].kit.map((x, j) => [j, expected(b, 0, x).dmg * (way ? 0.6 + (((way * 7 + i * 3 + j * 5) % 11) / 11) * 0.8 : 1)]).sort((x, y) => (want === 'won' ? y[1] - x[1] : x[1] - y[1])).map(([j]) => `m${j}`)
      const a = b.mustSwitch ? `s${b.team.findIndex((f) => f.hp > 0)}` : rank.find((x) => step(b, x).ok) ?? 'run'
      t.acts.push(a)
      b = step(b, a).next
    }
    if (b.over === want) return t
  }
  return null
}
const use = (t: TripRecord): ItemUse => ({ day: V24_START, item: '', uid: '', what: 'trip', to: JSON.stringify(t) })

test('a number says which run and which round, and is nobody else’s number', () => {
  for (const k of [{ id: 'tower' as const, run: 0, round: 0 }, { id: 'factory' as const, run: 4321, round: 6 }]) { assert.deepEqual(readArenaNumber(arenaNumber(k)), k); assert.equal(isGymTrip(arenaNumber(k)), false) }
  assert.equal(readArenaNumber(5), null)
  assert.equal(readArenaNumber(arenaNumber({ id: 'tower', run: 0, round: 0 }) + 9), null)
})
test('every floor has three, all at one level, stronger as you climb; the shelf has six', () => {
  for (const id of ARENA_IDS) for (let run = 0; run < 30; run++) for (let round = 0; round < ROUNDS; round++) { const f = arenaFoes({ id, run, round }); assert.equal(f.length, 3); assert.ok(f.every((x) => x.lv === ARENA_LV && x.kit!.length)) }
  assert.equal(new Set(rentals(3).map((x) => x.form)).size, 6)
})
// the first run on which the first floor can be won with these three (the test game is always the same one, so run 0 or nothing)
const w0 = fight('tower', 0, 0, mine, 'won')
test('the Tower: a trip buys the run, not each fight; the three are kept; nobody gains a level', () => {
  assert.ok(w0, 'the first floor can be won')
  const g = fold([use(w0)]), s = g.trips.arena.tower
  assert.deepEqual([s.run, s.round, s.best], [0, 1, 1])
  assert.equal(g.trips.bank, g0.trips.bank - 1)
  assert.equal(g.wallet.coins, g0.wallet.coins + ARENA_COINS)
  assert.equal(g.trips.n, g0.trips.n)
  assert.deepEqual(all(g).map((m) => levelOf(m.xp)), all(g0).map((m) => levelOf(m.xp)))
  // the same fight again, from anywhere: nothing
  assert.deepEqual(fold([use(w0), use(w0)]).trips.arena, g.trips.arena)
  assert.equal(fold([use(w0), use(w0)]).wallet.coins, g.wallet.coins)
  // other three for the second floor: not in this Tower
  const other = [...mine.slice(0, 2), { ...mine[2], uid: spare.uid, form: spare.form, kit: undefined }] as Entrant[]
  const swap = fight('tower', 0, 1, other, 'lost') ?? fight('tower', 0, 1, other, 'won')!
  assert.deepEqual(fold([use(w0), use(swap)]).trips.arena, g.trips.arena)
  // the next floor costs nothing more, and a loss (or walking out) ends the run and keeps the best
  const l: TripRecord = { ...w0, n: arenaNumber({ id: 'tower', run: 0, round: 1 }), foes: arenaFoes({ id: 'tower', run: 0, round: 1 }), acts: ['run'] }, after = fold([use(w0), use(l)])
  assert.deepEqual([after.trips.arena.tower.run, after.trips.arena.tower.round, after.trips.arena.tower.best, after.trips.arena.tower.squad], [1, 0, 1, null])
  assert.equal(after.trips.bank, g.trips.bank)
})
test('a made-up squad, a wrong level or a skipped floor is no fight', () => {
  const t = w0!
  for (const bad of [{ ...t, squad: t.squad.map((e) => ({ ...e, lv: 90 })) }, { ...t, squad: t.squad.map((e, i) => (i ? e : { ...e, form: 'dragonite' })) }, { ...t, squad: t.squad.slice(1) }, { ...t, n: t.n + 1 }, { ...t, n: t.n + 10 }, { ...t, foes: t.foes.map((f) => ({ ...f, lv: 2 })) }])
    assert.deepEqual(fold([use(bad)]).trips.arena, g0.trips.arena)
  // one legend may come, not two
  assert.ok(legends.length >= 2, 'the test game has two')
  const two = [as50(legends[0]), as50(legends[1]), mine.find((e) => !isLegend(e.form))!]
  assert.deepEqual(fold([use({ ...t, squad: two })]).trips.arena, g0.trips.arena)
  assert.ok(isLegend('mewtwo-megax') && !isLegend('charizard-megax'))
})
test('the Factory: three from the shelf, one trade after a win, and they are never yours', () => {
  const shelf = rentals(0)
  let first: TripRecord | null = null
  for (let a = 0; a < 4 && !first; a++) first = fight('factory', 0, 0, shelf.slice(a, a + 3), 'won')
  assert.ok(first)
  const g = fold([use(first)]), s = g.trips.arena.factory
  assert.equal(s.round, 1); assert.equal(s.offer.length, 3)
  assert.equal(all(g).length, all(g0).length)
  const [x, y] = first.squad, play = (squad: Entrant[]) => use(fight('factory', 0, 1, squad, 'won') ?? fight('factory', 0, 1, squad, 'lost')!)
  const moved = (u: ItemUse) => JSON.stringify(fold([use(first), u]).trips.arena.factory) !== JSON.stringify(s)
  assert.ok(moved(play([x, y, s.offer[1]])), 'one of theirs')
  assert.ok(!moved(play([x, s.offer[0], s.offer[1]])), 'not two')
  assert.ok(!moved(play([x, y, shelf.find((r) => !first.squad.some((q) => q.uid === r.uid))!])), 'the shelf is closed once the run has begun')
  assert.ok(!moved(play(mine)), 'nor your own')
})
test('seven in a row: a prize at three, five and seven, each once ever', () => {
  // whichever three off the shelf get furthest without a trade
  const shelf = rentals(0)
  let best: ItemUse[] = []
  for (let a = 0; a < 6 && best.length < ROUNDS; a++) for (let b = a + 1; b < 6; b++) for (let c = b + 1; c < 6; c++) {
    const list: ItemUse[] = []
    for (let round = 0; round < ROUNDS; round++) { const t = fight('factory', 0, round, [shelf[a], shelf[b], shelf[c]], 'won'); if (!t) break; list.push(use(t)) }
    if (list.length > best.length) best = list
  }
  assert.ok(best.length >= 5, `${best.length} floors`)
  const g = fold(best), n = best.length, s = g.trips.arena.factory, cost = HELD_V22['amulet-coin']
  // there is one of each thing to hold: whoever has the Amulet Coin already is paid what it costs, and never has two
  const had = (x: Game) => (x.inv['amulet-coin'] ?? 0) + all(x).filter((m) => m.held === 'amulet-coin').length, spare = n === ROUNDS && had(g0) ? cost : 0
  assert.equal(g.wallet.gems, g0.wallet.gems + spare + ARENA_PRIZES.filter((p) => n >= p.at).reduce((x, p) => x + p.gems, 0)); assert.ok(had(g) <= 1 && had(g) >= had(g0))
  assert.deepEqual([s.best, s.clears, s.run], [n, n === ROUNDS ? 1 : 0, n === ROUNDS ? 1 : 0])
  // sent again, all of it: the prizes are not
  assert.equal(fold([...best, ...best]).wallet.gems, g.wallet.gems)
})
test('the Dome: any three to each round, nobody more than four times, and a new run begins fresh', () => {
  const [a, b, c] = mine, list: ItemUse[] = []
  let t = fight('dome', 0, 0, [a, b, c], 'won')
  for (let r = 0; t && r < 4; r++) { list.push(use(t)); if (r < 3) t = fight('dome', 0, r + 1, [a, b, c], 'won') }
  if (list.length < 4) { // these three do not win four running: what they have fought is still counted
    const s = fold(list).trips.arena.dome; assert.deepEqual(s.used ?? {}, list.length ? Object.fromEntries([a, b, c].map((e) => [e.uid, list.length])) : {}); return
  }
  const s = fold(list).trips.arena.dome; assert.deepEqual([s.round, s.used![a.uid]], [4, 4])
  const tired = fight('dome', 0, 4, [a, b, c], 'won') ?? fight('dome', 0, 4, [a, b, c], 'lost')!
  assert.deepEqual(fold([...list, use(tired)]).trips.arena.dome, s, 'four is all')
})
test('the Dome takes a different three each round, and only yours', () => {
  const others = all(g0).filter((m) => !mine.some((e) => e.uid === m.uid) && !isLegend(m.form)).slice(0, 3).map(as50)
  const first = fight('dome', 0, 0, mine, 'won'); if (!first || others.length < 3) return
  // walking out is enough to see that they were let in: it ends the run
  const out = (round: number, squad: Entrant[]): TripRecord => ({ v: 1, n: arenaNumber({ id: 'dome', run: 0, round }), place: ARENAS.dome.place, way: 0, squad, foes: arenaFoes({ id: 'dome', run: 0, round }), edges: [], acts: ['run'] })
  assert.equal(fold([use(first), use(out(1, others))]).trips.arena.dome.run, 1)
  assert.deepEqual(fold([use(out(0, rentals(0).slice(0, 3)))]).trips.arena.dome, g0.trips.arena.dome)
})
