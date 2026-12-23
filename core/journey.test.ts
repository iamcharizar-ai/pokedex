// The journey begins by a row in the ledger, and nothing earned before it is lost.   node --test core/journey.test.ts
import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import { asBefore, gist, HISTORIES } from '../tools/before-histories.mjs'
import { fixture, type Fixture } from '../src/lib/fixtures.ts'
import { ingest } from '../src/lib/ingest.ts'
import type { LedgerEvent } from '../src/linked/arbor-model.ts'
import { begin, expected, step } from './battle.ts'
import { USE_EVENT } from './events.ts'
import { addDays, buildFacts } from './facts.ts'
import { foldGame, type Game } from './fold.ts'
import { gymFoes, gymNumber, isGymTrip, leaderTeam, readGymNumber } from './gymfight.ts'
import { LEAGUES, lineup } from './gyms.ts'
import { JOURNEY, journeyFrom, journeyWaiting, optIn, type JourneyRow } from './journey.ts'
import { levelOf } from './rules.ts'
import { setupOf, type TripRecord } from './trips.ts'

// ── when it begins ──
const row = (day: string, inserted_at?: string, tz: unknown = 330, id = 'a'): JourneyRow => ({ type: USE_EVENT, day, id, ...(inserted_at ? { inserted_at } : {}), payload: { uid: '', what: JOURNEY, tz } })
test('no row, no journey; a row the server has not stamped is only waiting', () => {
  assert.equal(journeyFrom([]), null)
  assert.equal(journeyFrom([row('2027-01-10')]), null)
  assert.equal(journeyWaiting([row('2027-01-10')]), true)
  assert.equal(journeyWaiting([row('2027-01-10', '2027-01-10T06:00:00Z')]), false)
  assert.equal(journeyFrom([{ type: USE_EVENT, day: '2027-01-10', inserted_at: '2027-01-10T06:00:00Z', payload: { uid: '', what: 'claim' } }]), null)
})
test('it opens the next morning, by the player’s own date and not Greenwich’s', () => {
  assert.equal(journeyFrom([row('2027-01-10', '2027-01-10T06:00:00Z')]), '2027-01-11')
  // 00:30 on the 11th in India is still the 10th at Greenwich, and the waking day is still the 10th: devices may already count the 11th, so it is the 12th
  assert.equal(journeyFrom([row('2027-01-10', '2027-01-10T19:00:00Z')]), '2027-01-12')
  assert.equal(journeyFrom([row('2027-01-10', '2027-01-10T19:00:00Z', 0)]), '2027-01-11')
  // 23:00 on the 9th in New York
  assert.equal(journeyFrom([row('2027-01-09', '2027-01-10T04:00:00Z', -300)]), '2027-01-10')
})
test('one that waited in an offline phone reaches forward, never back', () => {
  assert.equal(journeyFrom([row('2027-01-10', '2027-01-19T06:00:00Z')]), '2027-01-20')
})
test('the first the server took stands, in whatever order they are read, and nonsense is not believed', () => {
  const a = row('2027-01-10', '2027-01-10T06:00:00Z'), b = row('2027-01-02', '2027-01-15T06:00:00Z', 330, 'b')
  for (const list of [[a, b], [b, a], [a, b, a]]) assert.equal(journeyFrom(list), '2027-01-11')
  assert.equal(journeyFrom([row('2031-01-01', '2027-01-10T06:00:00Z')]), '2027-01-11', 'a clock years ahead')
  assert.equal(journeyFrom([row('2027-01-11', '2027-01-10T06:00:00Z')]), '2027-01-12', 'a device already on the next day')
  for (const tz of ['x', undefined, Infinity]) assert.equal(journeyFrom([row('2027-01-10', '2027-01-10T06:00:00Z', tz)]), '2027-01-11')
  assert.equal(optIn(new Date()).tz, -new Date().getTimezoneOffset())
})

// ── what was earned before it ──
const foldAt = (f: Fixture, events: LedgerEvent[], today = f.today): Game => foldGame(buildFacts(ingest(events, f.config, today)))
test('before the journey every history is, to the letter, what the live game makes of it', () => {
  const live = JSON.parse(fs.readFileSync(new URL('../tests/before/live.json', import.meta.url), 'utf8')).games
  // looking after yourself (contest.ts) counts from the journey on: before it, that game is `kit` to the letter
  live.care = live.kit
  for (const { id, f } of HISTORIES) {
    const g = asBefore(foldAt(f!, f!.events))
    assert.equal(createHash('sha256').update(JSON.stringify(g)).digest('hex'), live[id].sha, `${id}: ${JSON.stringify(gist(g))} was ${JSON.stringify(live[id])}`)
  }
})
const f = fixture('late', null, null, null, 'off')!, CUT = addDays(f.today, -20)
const opt = (day: string): LedgerEvent => ({ device: 'phone', at: `${day}T09:00:00.000Z`, day, type: USE_EVENT, payload: { uid: '', what: JOURNEY, tz: 0, n: 'j' }, inserted_at: `${day}T09:00:01.000Z` })
const upTo = (day: string, events = f.events) => events.filter((e) => e.day <= day)
const earned = (g: Game) => ({ league: g.league.index, slot: g.league.slot, ...(g.league.fight ? {} : { hp: g.league.hp }), wallet: g.wallet, inv: g.inv, partner: [g.partner.form, g.partner.xp], all: [g.partner, ...g.queue, ...g.graduates].map((m) => [m.uid, m.form, m.xp, m.megas]), held: g.held, hall: g.hall, feats: g.feats, moments: g.moments })
test('choosing it changes nothing that day, and keeps every badge, coin, reward and Pokemon the old game gave', () => {
  const old = foldAt(f, upTo(CUT), CUT), chosen = foldAt(f, [...upTo(CUT), opt(CUT)], CUT)
  assert.deepEqual(earned(chosen), earned(old))
  assert.equal(chosen.trips.on, false)
  // the first morning: badges, leader and purse as they were left the night before (only that day's own work is new)
  const next = addDays(CUT, 1), quiet = upTo(CUT), g = foldAt(f, [...quiet, opt(CUT)], next), was = foldAt(f, quiet, next)
  assert.equal(g.trips.on, true)
  const { hp, ...kept } = earned(was); assert.deepEqual(earned(g), kept); assert.ok(hp! < was.league.max && g.league.level, 'only the leader is another kind of thing: a team that never changes, not HP worn by work')
  assert.ok(g.trips.bank > 0)
})
test('leaders beaten by work up to the last old day stay beaten, however late the journey is chosen', () => {
  for (const back of [90, 45, 20, 3]) {
    const day = addDays(f.today, -back), was = foldAt(f, upTo(day), day), now = foldAt(f, [...f.events, opt(day)])
    assert.deepEqual([now.league.index, now.league.slot], [was.league.index, was.league.slot], `chosen ${back} days ago`)
    assert.deepEqual(now.moments.filter((m) => m.kind === 'gym'), was.moments.filter((m) => m.kind === 'gym'))
    assert.deepEqual(now.hall, was.hall)
  }
})

// ── two versions of the app on one ledger ──
const START = addDays(CUT, 1)
/** A gym won by someone strong, wherever they stand. */
function win(g: Game, tries = g.league.tries): TripRecord {
  const key = { ...readGymNumber(g.league.n)!, tries }, squad = [{ uid: g.partner.uid, form: 'mewtwo', lv: 100 }], t: TripRecord = { v: 1, n: gymNumber(key), place: 'meadow', way: 0, squad, foes: gymFoes(key), edges: [], acts: [] }
  let b = begin(setupOf(t, true))
  while (!b.over) { const a = b.team[0].kit.map((id, i) => [i, expected(b, 0, id).dmg]).sort((x, y) => y[1] - x[1]).map(([i]) => `m${i}`).find((x) => step(b, x).ok) ?? 'run'; t.acts.push(a); b = step(b, a).next }
  assert.equal(b.over, 'won')
  return t
}
const act = (day: string, payload: Record<string, unknown>, h = 12): LedgerEvent => ({ device: 'phone', at: `${day}T${h}:00:00.000Z`, day, type: USE_EVENT, payload: { uid: '', n: `${day}${h}${payload.what}`, ...payload } as LedgerEvent['payload'] })
const trip = (day: string, t: TripRecord, h = 12) => act(day, { what: 'trip', to: JSON.stringify(t) }, h)
test('a trip from before the journey opened is nothing; from its first day it counts', () => {
  const base = [...upTo(CUT), opt(CUT)], g0 = foldAt(f, base, START), t = win(g0)
  assert.deepEqual(earned(foldAt(f, [...base, trip(CUT, t)], CUT)), earned(foldAt(f, base, CUT)))
  const g = foldAt(f, [...base, trip(START, t)], START)
  assert.equal(g.trips.badges + g.league.index * 100 + g.league.slot, g0.trips.badges + g0.league.index * 100 + g0.league.slot + (g.trips.badges - g0.trips.badges) + 1)
})
test('a phone still on the old version cannot spend, claim or beat anything into being', () => {
  const base = [...f.events, opt(CUT)], g = foldAt(f, base)
  // it thinks a leader fell to work, so it collects and spends what it believes that paid, and picks a badge moment as told
  const stale = [act(f.today, { what: 'claim', to: 'rematch:0:0' }), act(f.today, { what: 'claim', to: 'elite:0:9' }, 13), act(f.today, { what: 'told', to: `gym|${f.today}` }, 14), ...Array.from({ length: 60 }, (_, i) => act(f.today, { what: 'buy', item: 'chest', n: `x${i}` }, 15))]
  const after = foldAt(f, [...base, ...stale])
  assert.deepEqual([after.league.index, after.league.slot, after.trips.badges], [g.league.index, g.league.slot, g.trips.badges])
  for (const v of [after.wallet.coins, after.wallet.gems, ...Object.values(after.inv)]) assert.ok(v >= 0)
  // and a second beginning, from that phone once it is updated, moves nothing
  assert.deepEqual(earned(foldAt(f, [...base, opt(f.today)])), earned(g))
})
test('an old day corrected after the cutover does not strand the badges won since', () => {
  // the last old day's work beat a leader; then two were fought; then that day's work was taken back
  let day = ''
  for (let d = addDays(f.today, -60); d < f.today && !day; d = addDays(d, 1)) { const a = foldAt(f, upTo(addDays(d, -1)), addDays(d, -1)), b = foldAt(f, upTo(d), d); if (b.moments.filter((m) => m.kind === 'gym').length > a.moments.filter((m) => m.kind === 'gym').length) day = d }
  assert.ok(day, 'the history has a leader falling to work')
  const next = addDays(day, 1), base = [...upTo(day), opt(day)], g0 = foldAt(f, base, next)
  const t1 = win(g0), g1 = foldAt(f, [...base, trip(next, t1)], next), t2 = win(g1), won = [trip(next, t1), trip(next, t2, 13)]
  const at = (g: Game) => LEAGUES.slice(0, g.league.index).reduce((n, l) => n + lineup(l).length, 0) + g.league.slot
  const full = foldAt(f, [...base, ...won], next)
  assert.equal(at(full), at(g0) + 2)
  const undone = base.filter((e) => !(e.day === day && e.type === 'tick')), less = foldAt(f, undone, next)
  assert.equal(at(less), at(g0) - 1, 'the correction does take the old win back while nothing was built on it')
  const kept = foldAt(f, [...undone, ...won], next)
  assert.equal(at(kept), at(full), 'but not once later leaders were fought from there')
  assert.equal(kept.trips.badges, full.trips.badges)
})
test('a record far ahead of the count is a mistake, not a road', () => {
  const base = [...upTo(CUT), opt(CUT)], g = foldAt(f, base, START), k = readGymNumber(g.league.n)!, l = lineup(LEAGUES[k.league])
  const far = { ...k, slot: 0, league: k.league + 1, tries: 0 }
  if (l.length - k.slot <= 3) return
  const t: TripRecord = { ...win(g), n: gymNumber(far), foes: gymFoes(far) }
  assert.ok(isGymTrip(t.n) && leaderTeam(far.league, far.slot).length)
  assert.deepEqual([foldAt(f, [...base, trip(START, t)], START).league.index, levelOf(g.partner.xp)], [g.league.index, levelOf(g.partner.xp)])
})
