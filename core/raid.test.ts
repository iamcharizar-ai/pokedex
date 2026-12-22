// Raids and Dynamax.   node --test core/raid.test.ts
import test from 'node:test'
import assert from 'node:assert/strict'
import { foldGame, type Game } from './fold.ts'
import { addDays, type DayFacts, type HabitFact, type ItemUse } from './facts.ts'
import { begin, moveNow, step, type Battle, type Beat } from './battle.ts'
import { GIANT_HP_UP, GIANT_TURNS, WALLS } from './dynamax.ts'
import { giantOf, isRaidTrip, raidFoe, raidNumber, readRaidNumber, weekOfRaid } from './raid.ts'
import { isLairTrip } from './quests.ts'
import { SPECIES } from './species.ts'
import { MOVE_LIST } from './moves.ts'
import { underway } from './journey.ts'
import { setupOf, type TripRecord } from './trips.ts'

const FROM = '2026-12-22', START = '2026-10-03'
const P: [string, HabitFact['tag']][] = [['leetcode', 'code'], ['gym', 'fitness'], ['guitar', 'guitar'], ['arbor', 'arbor']]
const full = (day: string, uses: ItemUse[] = []): DayFacts => ({ day, uses, marks: {}, habits: P.map(([id, tag]) => ({ id, tag, worth: 100, pillar: true, frac: 1, done: true })) })
const BEFORE = Array.from({ length: 80 }, (_, i) => full(addDays(START, i)))
const fold = (days: ItemUse[][], from: string | null = FROM): Game => foldGame(underway([...BEFORE, ...days.map((u, i) => full(addDays(FROM, i), u.map((x) => ({ ...x, day: addDays(FROM, i) }))))], from), { instant: true })
const trip = (t: TripRecord): ItemUse => ({ day: FROM, what: 'trip', uid: '', to: JSON.stringify(t), item: '' })
const g0 = fold([[]]), me = g0.graduates[0] ?? g0.partner
const rec = (star: number, tries: number, o: Partial<TripRecord> = {}, day = FROM, lv = 50): TripRecord => ({ v: 1, n: raidNumber(day, star, tries), place: 'cave', way: 0, squad: [{ uid: me.uid, form: me.form, lv }], foes: [raidFoe({ week: weekOfRaid(day), star }, 50)], edges: [], acts: [], ...o })
/** A team far too strong for it: what a win pays is what is asked, not whether it can be won. */
const won = (star: number, tries = 0, day = FROM): TripRecord => { const t = rec(star, tries, { squad: [{ uid: me.uid, form: 'mewtwo', lv: 100 }] }, day); let b = begin(setupOf(t, true)); for (let i = 0; i < 60 && !b.over; i++) { const a = step(b, 'm0').ok ? 'm0' : 'm1'; t.acts.push(a); b = step(b, a).next } assert.equal(b.over, 'won'); return t }
const run = (t: TripRecord, acts: string[]): { b: Battle; beats: Beat[] } => { let b = begin(setupOf(t, true)); const beats: Beat[] = []; for (const a of acts) { const r = step(b, a); b = r.next; beats.push(...r.beats) } return { b, beats } }

test('a number says its week, its star and its try, and is no other kind of fight', () => {
  for (const [d, s, k] of [[FROM, 0, 0], ['2027-06-01', 2, 7], ['2026-12-28', 1, 99]] as const) { const n = raidNumber(d, s, k); assert.deepEqual(readRaidNumber(n), { week: weekOfRaid(d), star: s, tries: k }); assert.ok(isRaidTrip(n) && !isLairTrip(n)) }
  assert.equal(weekOfRaid('2026-12-27') + 1, weekOfRaid('2026-12-28'), 'a new one on Monday')
})
test('every giant has its turn before any comes back', () => {
  const all = Object.keys(SPECIES).filter((id) => SPECIES[id].gm).length, seen = new Set(Array.from({ length: all }, (_, i) => giantOf(i - 100)))
  assert.equal(seen.size, all)
  for (let w = 0; w < 80; w++) assert.ok(SPECIES[raidFoe({ week: w, star: 0 }, 40).form], String(w))
})
test('it stops at each third and raises a wall; the wall takes pieces and then it reels, open', () => {
  let b = begin(setupOf(rec(0, 0, { squad: [{ uid: 'a', form: 'mewtwo', lv: 100 }] }), true)); const beats: Beat[] = []
  while (!b.over) { const r = step(b, step(b, 'm0').ok ? 'm0' : 'm1'); if (b.raid!.raised < WALLS.length) assert.ok(r.next.foes[0].hp >= Math.ceil(b.foes[0].max * WALLS[b.raid!.raised].at), 'never past a wall in one hit'); b = r.next; beats.push(...r.beats) }
  const walls = beats.filter((x) => x.b === 'wall')
  assert.deepEqual(walls.filter((x) => x.up).map((x) => x.n), WALLS.map((w) => w.n)); assert.equal(walls.filter((x) => x.n === 0).length, 2)
  assert.equal(b.over, 'won')
  const at = beats.findIndex((x) => x.b === 'wall' && x.n === 0), next = beats.slice(at).find((x) => x.b === 'hit' && x.who === 1); assert.ok(next && next.b === 'hit' && next.open)
})
test('Dynamax: once, three turns, Max Moves, and its health goes back in proportion', () => {
  const t = rec(2, 0, { squad: [{ uid: 'a', form: 'snorlax', lv: 60 }, { uid: 'b', form: 'golem', lv: 60 }] }), b0 = begin(setupOf(t, true)), max = b0.team[0].max
  const one = step(b0, 'd0'); assert.ok(one.ok); assert.ok(one.next.raid!.used)
  assert.equal(one.beats[0].b, 'giant')
  if (one.next.team[0].giant) { assert.equal(one.next.team[0].max, Math.round(max * GIANT_HP_UP)); assert.match(moveNow(one.next, 0, one.next.team[0].kit[0]).n, /^Max /); assert.equal(one.next.raid!.giant, GIANT_TURNS - 1) }
  assert.ok(!step(one.next, 'd0').ok, 'not twice')
  const away = step(one.next, 's1'); assert.equal(away.next.team[0].giant, undefined); assert.equal(away.next.team[0].max, max); assert.equal(away.next.team[0].form, 'snorlax')
  let b = one.next; for (let i = 0; i < 3 && !b.over && b.raid!.giant; i++) b = step(b, step(b, 'm0').ok ? 'm0' : 'm1').next
  assert.equal(b.team[0].max, max)
  // nowhere but in a raid
  const plain = begin({ kind: 'trainer', seed: 'x', foes: [{ uid: 'f', form: 'golem', lv: 40 }], squad: [{ uid: 'a', form: 'snorlax', lv: 40 }], edges: [] }); assert.ok(!step(plain, 'd0').ok); assert.equal(plain.raid, undefined)
})
test('a Max Move that is not damage is a guard, and does not work twice running', () => {
  const t = rec(0, 0, { squad: [{ uid: 'a', form: 'snorlax', lv: 80 }] }), b0 = begin(setupOf(t, true)), i = b0.team[0].kit.indexOf('protect')
  const { b } = run(t, [`d${i}`]); assert.equal(moveNow(b, 0, 'protect').n, 'Max Guard'); assert.ok(!step(b, `m${i}`).ok)
})
test('a blocked heavy hit does not shake the others; one that lands does, and never knocks them out', () => {
  let shook = 0, blocked = 0
  for (let k = 0; k < 40; k++) {
    let b = begin(setupOf(rec(2, k % 90, { squad: [{ uid: 'a', form: 'snorlax', lv: 70 }, { uid: 'b', form: 'pichu', lv: 5 }] }), true))
    for (let i = 0; i < 12 && !b.over && b.ti === 0 && !b.mustSwitch; i++) {
      const heavy = MOVE_LIST[b.plan].kind === 'heavy', guard = b.team[0].kit.indexOf('protect'), block = heavy && k % 2 === 0 && !b.guardedLast[0], was = b.team[1].hp, r = step(b, block ? `m${guard}` : 'm0'), s = r.beats.some((x) => x.b === 'splash')
      if (block) { blocked++; assert.ok(!s); assert.equal(r.next.team[1].hp, was) } else if (s) { shook++; assert.ok(r.next.team[1].hp >= 1) }
      b = r.next
    }
  }
  assert.ok(shook > 3 && blocked > 3, `${shook} ${blocked}`)
})
test('stars one after another, each paid once a week, and a new week begins again', () => {
  const a = fold([[trip(won(0))]]); assert.equal(a.trips.raid.stars, 1); assert.deepEqual(a.trips.raid.known, [giantOf(weekOfRaid(FROM))])
  assert.equal(a.wallet.coins - fold([[]]).wallet.coins, 200)
  assert.deepEqual(fold([[trip(won(0)), trip(won(0)), trip(won(0, 1))]]).wallet, a.wallet, 'the same star again pays nothing')
  assert.equal(fold([[trip(won(1))]]).trips.raid.stars, 0, 'no star is skipped')
  const later = addDays(FROM, 7), days: ItemUse[][] = [[trip(won(0)), trip(won(1))], [], [], [], [], [], [], [trip(won(0, 0, later))]]
  const b = fold(days); assert.equal(b.trips.raid.stars, 1); assert.equal(b.trips.raid.known.length, 2)
  assert.equal(fold([[trip(won(0))], [], [], [], [], [], [], []]).trips.raid.stars, 0)
  assert.equal(fold([[trip(won(0, 0, later))]]).trips.log.length, 0, 'not before its week')
  assert.equal(fold([[trip(won(0))]], null).trips.log.length, 0, 'not before the journey')
})
test('a loss costs its trip and nothing else', () => {
  const l = fold([[trip(rec(0, 0, { acts: ['run'] }))]]); assert.equal(l.trips.raid.stars, 0); assert.equal(l.trips.raid.tries, 1); assert.equal(l.trips.bank, g0.trips.bank - 1); assert.deepEqual(l.wallet, g0.wallet)
})
test('its own giant form only after that kind has been beaten here, and fully trained', () => {
  const kind = Object.keys(SPECIES).find((id) => SPECIES[id].gm === undefined && id === me.form) ?? me.form
  const cheat = rec(0, 0, { squad: [{ uid: me.uid, form: kind, lv: 50, giga: 'charizard-gmax' }], acts: ['run'] })
  assert.equal(fold([[trip(cheat)]]).trips.log.length, 0)
})
