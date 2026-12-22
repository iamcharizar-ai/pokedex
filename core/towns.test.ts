// Favours and the night's find.   node --test core/towns.test.ts
import test from 'node:test'
import assert from 'node:assert/strict'
import { foldGame, type Game } from './fold.ts'
import { underway } from './journey.ts'
import { addDays, type DayFacts, type HabitFact, type ItemUse } from './facts.ts'
import { SPECIES } from './species.ts'
import { askFor, favourId, favourStep, FRIEND_AT, nightFind, TOWN_IDS, TOWNS, WELL_SLEPT } from './towns.ts'
import { placeFolk, type Biome } from './places.ts'
import { leadsOf, PLACE_IDS, type TripRecord } from './trips.ts'

const D0 = '2026-12-22', START = '2026-10-03', PILLARS: [string, HabitFact['tag']][] = [['leetcode', 'code'], ['gym', 'fitness'], ['guitar', 'guitar'], ['arbor', 'arbor']]
const full = (day: string, uses: ItemUse[] = [], score?: number): DayFacts => ({ day, uses, marks: {}, habits: PILLARS.map(([id, tag]) => ({ id, tag, worth: 100, pillar: true, frac: 1, done: true })), ...(score === undefined ? {} : { body: { sleepScore: score } as DayFacts['body'] }) })
const BEFORE = Array.from({ length: 80 }, (_, i) => full(addDays(START, i)))
const fold = (...days: DayFacts[]): Game => foldGame(underway([...BEFORE, ...days], D0))
const g0 = fold(full(D0)), one = g0.partner
/** A trip to the meadow that leaves at once: it is a trip all the same. */
const walk = (n: number, day = D0): ItemUse => { const l = leadsOf('meadow', n, { regions: 1, badges: 0, own: () => false, best: 5 })[0]; const t: TripRecord = { v: 1, n, place: 'meadow', way: 0, squad: [{ uid: one.uid, form: one.form, lv: 10 }], foes: l.foes, edges: [], acts: ['run'] }; return { day, item: '', uid: '', what: 'trip', to: JSON.stringify(t) } }

test('each town asks one thing, the same on every device, from places in reach', () => {
  for (const id of TOWN_IDS) { const f = g0.trips.towns[id].now!; assert.deepEqual(f, askFor(id, 0, g0.trips.open, D0)); if (f.place) assert.ok(g0.trips.open.includes(f.place)) }
  const kinds = new Set(TOWN_IDS.flatMap((id) => Array.from({ length: 10 }, (_, i) => askFor(id, i, ['meadow', 'shore'], D0).kind))); assert.equal(kinds.size, 5)
  for (const id of TOWN_IDS) for (let i = 0; i < 40; i++) { const f = askFor(id, i, ['meadow'], D0); assert.ok(f.need > 0 && f.coins > 0 && f.items.length === 1); if (f.kind === 'bring') assert.ok(Object.values(SPECIES).some((s) => s.t === f.type)) }
})
test('trips do it by themselves, it is thanked once, and the next is asked in the morning', () => {
  assert.equal(g0.trips.towns.dewfall.now!.kind, 'visit'); assert.equal(g0.trips.towns.dewfall.now!.place, 'meadow')
  const a = fold(full(D0, [walk(0)])), b = fold(full(D0, [walk(0), walk(1)])), again = fold(full(D0, [walk(0), walk(1), walk(1)]))
  assert.equal(a.trips.towns.dewfall.now!.have, 1); assert.equal(b.trips.towns.dewfall.now, null); assert.equal(b.trips.towns.dewfall.done, 1)
  assert.equal(b.held.filter((h) => h.key === 'favour:dewfall:0').length, 1); assert.deepEqual(again.trips.towns, b.trips.towns)
  const next = fold(full(D0, [walk(0), walk(1)]), full(addDays(D0, 1))).trips.towns.dewfall.now!; assert.equal(next.i, 1); assert.equal(next.have, 0); assert.equal(next.from, addDays(D0, 1))
})
test('handing over takes what was asked, once, and only when there is enough', () => {
  // the village's second favour is berries
  const days = (uses: ItemUse[]) => fold(full(D0, [walk(0), walk(1)]), full(addDays(D0, 1), uses)), d1 = addDays(D0, 1), f = days([]).trips.towns.dewfall.now!
  assert.equal(f.kind, 'give'); const give: ItemUse = { day: d1, item: '', uid: '', what: 'favour', to: favourId(f) }, was = days([]).inv[f.item!] ?? 0
  const g = days([give, give]); if (was >= f.need) { assert.equal(g.inv[f.item!], was - f.need); assert.equal(g.trips.towns.dewfall.done, 2) } else { assert.equal(g.inv[f.item!] ?? 0, was); assert.equal(g.trips.towns.dewfall.done, 1) }
  assert.deepEqual(days([{ ...give, to: 'dewfall:7' }]).trips.towns, days([]).trips.towns)
})
test('what counts for each kind', () => {
  const t = { place: 'shore' as const, kind: 'trainer', won: true, types: ['Fire'] }, f = (kind: 'visit' | 'win' | 'bring' | 'meet' | 'give', more = {}) => ({ town: 'halt' as const, i: 0, kind, need: 1, have: 0, from: D0, coins: 1, items: [], ...more })
  assert.equal(favourStep(f('visit', { place: 'shore' }), t), 1); assert.equal(favourStep(f('visit', { place: 'cave' }), t), 0); assert.equal(favourStep(f('win'), t), 1); assert.equal(favourStep(f('win'), { ...t, won: false }), 0)
  assert.equal(favourStep(f('bring', { type: 'Fire' }), t), 1); assert.equal(favourStep(f('bring', { type: 'Water' }), t), 0); assert.equal(favourStep(f('meet', { place: 'shore' }), t), 0); assert.equal(favourStep(f('give', { item: 'x' }), t), 0); assert.ok(FRIEND_AT > 1 && Object.keys(TOWNS).length === 3)
})
test('the night leaves something every night but the first, whatever the band says', () => {
  assert.equal(g0.trips.night, null)
  const d1 = addDays(D0, 1), none = fold(full(D0), full(d1)), poor = fold(full(D0), full(d1, [], 40)), good = fold(full(D0), full(d1, [], WELL_SLEPT + 5))
  for (const g of [none, poor, good]) assert.equal(g.trips.night!.day, d1)
  assert.deepEqual(none.trips.night, poor.trips.night, 'a poor night costs nothing'); const { well, ...same } = good.trips.night!; assert.ok(well); assert.deepEqual(same, none.trips.night)
})
test('it stays small, and strangers are ones you have not met', () => {
  const who = [{ form: 'krabby', place: 'shore' as const }], seen = new Map<string, number>(); let coins = 0
  for (let i = 0; i < 400; i++) { const n = nightFind(addDays(D0, i), who, null); seen.set(n.kind, (seen.get(n.kind) ?? 0) + 1); coins += n.kind === 'coins' ? n.n! : 0; assert.deepEqual(n, nightFind(addDays(D0, i), who, null)); if (n.kind === 'visitor') assert.equal(n.form, 'krabby') }
  assert.equal(seen.size, 4); assert.ok(coins / 400 < 25, 'under 25 coins a night'); assert.ok(!Array.from({ length: 400 }, (_, i) => nightFind(addDays(D0, i), [], null)).some((n) => n.kind === 'visitor'))
})

test('a town only asks for a type that lives where you can already go', () => {
  const lives = (open: Biome[]) => new Set(open.flatMap((b) => placeFolk(b)).filter((id) => SPECIES[id].g === 1).flatMap((id) => [SPECIES[id].t, SPECIES[id].t2]))
  for (const open of [['meadow'], ['meadow', 'shore'], ['meadow', 'shore', 'canyon'], ['meadow', 'volcano'], PLACE_IDS] as Biome[][]) for (const town of TOWN_IDS) for (let i = 0; i < 40; i++) {
    const f = askFor(town, i, open, '2027-01-01'); if (f.kind === 'bring') assert.ok(lives(open).has(f.type!), `${town} ${i} asks for ${f.type} with ${open.join(', ')} open`)
  }
  const asked = (open: Biome[]) => new Set(TOWN_IDS.flatMap((t) => Array.from({ length: 80 }, (_, i) => askFor(t, i, open, '2027-01-01'))).filter((f) => f.kind === 'bring').map((f) => f.type))
  assert.ok(!asked(['meadow']).has('Fire')); assert.ok(asked(PLACE_IDS).has('Fire') && asked(PLACE_IDS).size >= 8, 'and for all sorts once the map is open'); assert.equal(askFor('gate', 0, [], '2027-01-01').type, 'Normal')
})
