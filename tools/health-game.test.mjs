// What a reading does once it is in the game, however it got there: late, corrected, taken back, twice, or never. All made up.   node --test tools/health-game.test.mjs
// (How it gets there, from Google Health to both apps, is lifeos/server/healthpath.test.ts.)
import test from 'node:test'
import assert from 'node:assert/strict'
import { sealed } from '../core/adventure.ts'
import { addDays } from '../core/facts.ts'
import { TRIP_BANK, WIND_BANK, WIND_WEEK } from '../core/trips.ts'
import { foldAt } from './long-player.mjs'
import { lived, newcomer, row } from './newcomer.mjs'

const { rows: base, config, days, id } = newcomer({ life: 'steady', n: 4, past: 'empty', plays: false }), d0 = days.at(-1).day, d = (n) => addDays(d0, n)
const vit = (n, payload, min = 900, id = '') => ({ ...row('vitals', d(n), payload, min), id: `v${n}-${min}-${id}${JSON.stringify(payload)}`, device: 'health-sync' })
/** Quiet days with no reading of any kind, so that only what a test adds can count. */
const quiet = (n) => lived(d(n), { p: [], c: 0, steps: 0, band: false }), week = [...base, ...[1, 2, 3, 4, 5, 6, 7].flatMap(quiet)]
const at = (rows, n) => foldAt(rows, config, d(n)), zero = at(week, 3)

test('steps, cardio and sleep that come days late count on the day they belong to, once, and never past what a morning can hold', () => {
  const late = [...week, vit(1, { steps: 11000, cardioMin: 30, sleepScore: 88 }, 900)]
  const a = at(late, 3), b = at([...late, ...late.slice(-1), vit(1, { steps: 11000, cardioMin: 30, sleepScore: 88 }, 940, 'again')], 3)
  assert.ok(a.trips.bank > zero.trips.bank || zero.trips.bank === TRIP_BANK); assert.ok(a.trips.bank <= TRIP_BANK + 6); assert.ok(a.trips.wind.bank <= WIND_BANK); assert.deepEqual([b.trips.bank, b.trips.wind.bank, b.partner.xp, b.wallet.coins], [a.trips.bank, a.trips.wind.bank, a.partner.xp, a.wallet.coins], 'the same reading again is nothing')
  const seven = [...week, ...[1, 2, 3, 4, 5, 6].map((n) => vit(n, { cardioMin: 60 }))], w = at(seven, 6); assert.ok(w.trips.wind.week <= WIND_WEEK && w.trips.wind.bank <= WIND_BANK + 1, 'more cardio than a week can give is for you, not for the game')
})
test('a correction moves what it corrects and nothing else; taking it back takes it back', () => {
  const some = [...week, vit(2, { steps: 5200, cardioMin: 30 })], fixed = [...some, vit(2, { steps: 4900 }, 930)], gone = [...some, vit(2, { cardioMin: 0 }, 930)]
  assert.equal(at(fixed, 2).trips.bank, at(some, 2).trips.bank - 1); assert.equal(at(fixed, 2).trips.wind.bank, at(some, 2).trips.wind.bank)
  assert.equal(at(gone, 2).trips.bank, at(some, 2).trips.bank); assert.ok(at(gone, 2).trips.wind.bank < at(some, 2).trips.wind.bank)
  const none = [...some, vit(2, { cardioMin: null, steps: null }, 930)], plain = at(week, 2); assert.deepEqual([at(none, 2).trips.bank, at(none, 2).trips.wind.bank], [plain.trips.bank, plain.trips.wind.bank])
})
test('no reading costs nothing, and is not a day of nothing', () => {
  const g = at(week, 7); assert.equal(g.today.garden, undefined); assert.ok(g.moments.every((m) => m.kind !== 'slip' || m.day < d0)); assert.ok(g.partner.xp >= at(week, 1).partner.xp)
})
test('steps never make cardio, water has one berry a day however much is drunk, and a meal is only a yes', () => {
  const walk = at([...week, vit(1, { steps: 30000 })], 1); assert.equal(walk.trips.wind.today, 0)
  // the garden opens with the first village, so this one has been played for a week
  const n = newcomer({ life: 'steady', n: 7, past: 'empty' }), e = n.days.at(-1).day, d = addDays(e, 1), get = (rows) => foldAt([...n.rows, ...lived(d, { p: [], c: 0, steps: 0, band: false }), ...rows], n.config, d)
  const act = (what, to, min, uid = '') => { const s = sealed(n.id, 'item_use', { uid, what, to, n: `${min}` }); return { ...row(s.type, d, s.payload, min), id: `a${min}` } }
  const log = (payload) => ({ ...row('vitals', d, payload, 900), id: 'log', device: 'health-sync' }), pick = [act('harvest', 'hondew-berry', 1000), act('harvest', 'grepa-berry', 1001)]
  const berries = (g) => Object.entries(g.inv).filter(([k]) => /-berry$/.test(k)).reduce((x, [, v]) => x + v, 0)
  const none = get(pick); assert.equal(none.trips.doors.dewfall.open, true); assert.equal(none.today.garden, undefined, 'no reading: no bed to pick, and nothing said against the day')
  const dry = berries(none); assert.equal(berries(get([log({ waterMl: 0 }), ...pick])), dry)
  assert.equal(berries(get([log({ waterMl: 200 }), ...pick])), dry + 1, 'a glass, one berry'); assert.equal(berries(get([log({ waterMl: 9000 }), ...pick])), dry + 1, 'and nine litres earn no more')
  const guest = none.partner.uid, share = act('picnic', '', 1002, guest), a = get([log({ foodLogged: 1 }), share]), b = get([log({ foodLogged: 1, kcal: 9000 }), share]); assert.deepEqual(a.today.garden, b.today.garden, 'how much was eaten is not read'); assert.ok(a.today.garden.meal)
  assert.equal(get([log({ waterMl: 200, foodLogged: 0 }), share]).today.garden.picnic, undefined)
})
