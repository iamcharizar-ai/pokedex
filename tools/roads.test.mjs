// The way to a new place: told once, by every trip that finds one, and the camp sends you on instead of back to where you always were.
import test from 'node:test'
import assert from 'node:assert/strict'
import { fixture } from '../src/lib/fixtures.ts'
import { read } from '../src/lib/ingest.ts'
import { buildFacts } from '../core/facts.ts'
import { foldGame } from '../core/fold.ts'
import { placeFolk } from '../core/places.ts'
import { SCOUT } from '../core/trips.ts'
import { tripTo, whereNext } from '../src/world/outing.ts'

const store = new Map(); globalThis.localStorage ??= { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) }
const gameOf = (rows) => { const f = fixture('late', null, null, null, null); return { f, g: foldGame(buildFacts(read([...f.events, ...rows], f.config, f.today, null).input)) } }

test('three trips beside closed places find them, told as one, and the camp says to go there', () => {
  const rows = []
  for (let i = 0; i < SCOUT; i++) {
    const { f, g } = gameOf(rows); assert.equal(whereNext(g, 'meadow').place, 'meadow'); assert.equal(g.moments.filter((m) => m.kind === 'road').length, 0)
    const at = `${f.today}T1${i}:00:00.000Z`, t = { ...tripTo(g, [g.partner.uid], 'meadow', 'here', null), way: 0, foes: [{ uid: 'wild', form: 'caterpie', lv: 3 }], acts: ['run'] }
    rows.push({ id: `r${i}`, device: 'test', type: 'item_use', day: f.today, at, inserted_at: at, payload: { uid: '', what: 'trip', to: JSON.stringify(t), n: `r${i}` } })
  }
  const { g } = gameOf(rows.map((r) => ({ ...r, payload: { ...r.payload } }))), told = g.moments.filter((m) => m.kind === 'road')
  assert.equal(g.trips.log.length, SCOUT); assert.equal(told.length, 1); assert.deepEqual([...told[0].all].sort(), ['flowers', 'plain', 'shore']); assert.equal(told[0].from, 'meadow')
  const to = whereNext(g, 'meadow'); assert.equal(to.why, 'new'); assert.ok(told[0].all.includes(to.place))
  // gone there, that is the new land of the day: the camp stays with it, and says the next one tomorrow
  const went = { ...g, trips: { ...g.trips, log: [...g.trips.log, { day: g.today.day, place: to.place }] } }
  assert.deepEqual(whereNext(went, to.place), { place: to.place, why: null }); assert.equal(whereNext({ ...went, today: { ...g.today, day: '2099-01-01' } }, to.place).why, 'new')
})

test('with everybody of a place yours, the camp looks further; with somebody left, it stays', () => {
  const { g } = gameOf([]), own = Object.fromEntries(placeFolk('meadow').map((id) => [id, { own: true }]))
  const all = { ...g, dex: { ...g.dex, ...own }, trips: { ...g.trips, best: 30, open: ['meadow', 'shore'], log: [{ place: 'meadow' }, { place: 'shore' }] } }
  assert.deepEqual(whereNext(all, 'meadow'), { place: 'shore', why: 'more' }); assert.deepEqual(whereNext({ ...all, dex: {} }, 'meadow'), { place: 'meadow', why: null })
})
