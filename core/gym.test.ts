// Gyms won in battle.   node --test core/gym.test.ts
import test from 'node:test'
import assert from 'node:assert/strict'
import { foldGame, type Game } from './fold.ts'
import { underway } from './journey.ts'
import { addDays, type DayFacts, type HabitFact, type ItemUse } from './facts.ts'
import { begin, expected, step, type Battle } from './battle.ts'
import { LEAGUES, lineup } from './gyms.ts'
import { CARRY, GUARD_LV, gymFoes, gymNumber, isGymTrip, leaderTeam, lessonOf, LOSS_WEARS, readGymNumber } from './gymfight.ts'
import { SPECIES } from './species.ts'
import { levelOf } from './rules.ts'
import { setupOf, type TripRecord } from './trips.ts'

/** the journey's first day */
const V24_START = '2026-12-22'
const START = '2026-10-03', PILLARS: [string, HabitFact['tag']][] = [['leetcode', 'code'], ['gym', 'fitness'], ['guitar', 'guitar'], ['arbor', 'arbor']]
const full = (day: string, uses: ItemUse[] = []): DayFacts => ({ day, uses, marks: { workouts: 1 }, habits: [...PILLARS.map(([id, tag]) => ({ id, tag, worth: 100, pillar: true, frac: 1, done: true })), ...Array.from({ length: 6 }, (_, i) => ({ id: `c${i}`, tag: 'routine' as const, worth: 10, pillar: false, frac: 1, done: true }))] })
const N = 81, BEFORE = Array.from({ length: N - 1 }, (_, i) => full(addDays(START, i)))
const fold = (...days: ItemUse[][]): Game => foldGame(underway([...BEFORE, ...days.map((u, i) => full(addDays(V24_START, i), u))], V24_START), { instant: true })
const all = (g: Game) => [g.partner, ...g.queue, ...g.graduates]
/** A challenge played to its end, by someone who only hits hardest (or by someone who stands there doing nothing much). */
const challenge = (g: Game, how: 'fight' | 'lose' = 'fight', lv?: number): TripRecord => {
  const key = readGymNumber(g.league.n)!, squad = all(g).sort((a, b) => b.xp - a.xp).slice(0, 3).map((m) => ({ uid: m.uid, form: m.form, lv: lv ?? levelOf(m.xp) }))
  const t: TripRecord = { v: 1, n: g.league.n, place: 'meadow', way: 0, squad, foes: gymFoes(key, g.trips.best, g.league.hp / g.league.max), edges: [], acts: [] }
  let b: Battle = begin(setupOf(t, true))
  for (let i = 0; i < 150 && !b.over; i++) {
    const kit = b.team[b.ti].kit, best = kit.map((id, k) => [k, expected(b, 0, id).dmg]).sort((x, y) => (how === 'lose' ? x[1] - y[1] : y[1] - x[1]))
    const tries = b.mustSwitch ? [`s${b.team.findIndex((f) => f.hp > 0)}`] : best.map(([k]) => `m${k}`)
    const a = tries.find((x) => step(b, x).ok) ?? 'run'
    t.acts.push(a)
    b = step(b, a).next
  }
  return t
}
const use = (t: TripRecord, day = V24_START): ItemUse => ({ day, item: '', uid: '', what: 'trip', to: JSON.stringify(t) })
const g0 = fold([])
/** Strong enough to win whatever the draw: the tests are about what follows. */
const win = (g: Game) => challenge(g, 'fight', 90), lose = (g: Game) => challenge(g, 'lose', 2)

test('a challenge number says who, where and which try', () => {
  for (const k of [{ league: 0, slot: 0, lap: 0, tries: 0 }, { league: 9, slot: 12, lap: 3, tries: 999 }]) { assert.deepEqual(readGymNumber(gymNumber(k)), k); assert.ok(isGymTrip(gymNumber(k))) }
  assert.equal(readGymNumber(59), null)
})
test('every leader of every league has a whole team of real Pokemon, and a lesson', () => {
  for (const [i, l] of LEAGUES.entries()) for (const [s, who] of lineup(l).entries()) {
    const team = leaderTeam(i, s)
    assert.equal(team.length, i === 0 && s < 2 ? 2 : 3, `${l.name} ${who.name}: ${team}`)
    assert.equal(new Set(team).size, team.length)
    for (const f of team) { assert.ok(SPECIES[f], f); assert.notEqual((SPECIES[SPECIES[f].b ?? f] ?? SPECIES[f]).r, 'L', f) }
    assert.ok(lessonOf(i, s))
  }
})
test('the guard is levels, and nothing left of it is their mark', () => {
  const k = { league: 0, slot: 5, lap: 0 }, top = (share: number) => gymFoes(k, 40, share).at(-1)!.lv
  assert.equal(top(1) - top(0), GUARD_LV)
  assert.ok(top(0) <= 40)
})
test('work wears the guard and never wins the badge by itself; what is over goes on to the next leader', () => {
  const later = fold([], [], [], [], [], [], [], [], [], [], [], [], [], [])
  assert.deepEqual([later.league.index, later.league.slot], [g0.league.index, g0.league.slot])
  assert.equal(later.league.hp, 0)
  assert.equal(later.trips.badges, g0.trips.badges)
  const days: ItemUse[][] = Array.from({ length: 14 }, () => []), D = addDays(V24_START, 13)
  days[13] = [use(win(later), D)]
  const g = fold(...days)
  assert.notEqual(g.league.slot, g0.league.slot)
  assert.equal(g.league.hp, Math.ceil(g.league.max * (1 - CARRY)), 'half of it at most')
})
test('a win hands over the badge at once, once, and the next leader is up', () => {
  const t = win(g0), g = fold([use(t)])
  assert.equal(g.league.slot, g0.league.slot + 1)
  assert.equal(g.trips.badges, g0.trips.badges + 1)
  assert.equal(g.trips.bank, g0.trips.bank - 1)
  assert.equal(g.trips.n, g0.trips.n, 'the trips on the map keep their own count')
  const log = g.trips.log.at(-1)!
  assert.equal(log.how, 'won'); assert.equal(log.gym!.down, log.gym!.of)
  // sent twice; made on two devices; made again with a new number for a leader already beaten
  for (const more of [use(t), use({ ...t, acts: [...t.acts, 'm0'] }), use({ ...t, n: t.n + 1 })]) { const twice = fold([use(t), more]); assert.deepEqual([twice.league, twice.trips.badges, twice.trips.bank], [g.league, g.trips.badges, g.trips.bank]) }
})
test('a loss costs no badge and no waiting: it wears the guard, and says how near it was', () => {
  const t = lose(g0), g = fold([use(t)]), log = g.trips.log.at(-1)!
  assert.equal(log.how, 'lost')
  assert.equal(g.league.slot, g0.league.slot)
  assert.equal(g.league.hp, g0.league.hp - Math.round(g0.league.max * LOSS_WEARS))
  assert.equal(g.league.tries, 1)
  assert.ok(log.gym!.left > 0 && log.gym!.left <= 1 && log.form)
  const g2 = fold([use(t), use(win(g))])
  assert.equal(g2.trips.badges, g0.trips.badges + 1, 'and the next try is the same day')
})
test('a team that is not theirs, a way that is not theirs, or a second wind is not a challenge', () => {
  const t = win(g0)
  for (const bad of [{ ...t, foes: t.foes.slice(1) }, { ...t, foes: t.foes.map((f) => ({ ...f, form: 'magikarp' })) }, { ...t, way: 1 as const }, { ...t, pace: 'far' as const }]) assert.equal(fold([use(bad)]).trips.badges, g0.trips.badges)
})
test('gym rules change the fight they are about', () => {
  const at = (slot: number, squad = 'charizard') => { const n = gymNumber({ league: 0, slot, lap: 0, tries: 0 }); return begin(setupOf({ v: 1, n, place: 'meadow', way: 0, squad: [{ uid: 'a', form: squad, lv: 40 }], foes: gymFoes({ league: 0, slot, lap: 0 }, 40, 0), edges: [], acts: [] }, true)) }
  assert.equal(at(2).foes[0].steps[2], 1)
  assert.deepEqual(at(3).foes[0].steps, [0, 0, 0])
  const b = at(4), poison = b.foes[0].kit.find((id) => id === 'acid' || id === 'poison-sting' || id === 'sludge')
  if (poison) assert.ok(expected(b, 1, poison).dmg > expected({ ...b, setup: { ...b.setup, rule: undefined } }, 1, poison).dmg)
  assert.ok(at(6).foes.at(-1)!.max > begin({ ...at(6).setup, rule: undefined }).foes.at(-1)!.max)
})
test('every league won in battle: the Rematch begins the next day, and every badge is kept', () => {
  const uid = g0.partner.uid, uses: ItemUse[] = []
  for (const [league, l] of LEAGUES.entries()) for (const slot of lineup(l).keys()) {
    if (league < g0.league.index || (league === g0.league.index && slot < g0.league.slot)) continue
    const n = gymNumber({ league, slot, lap: 0, tries: 0 }), t: TripRecord = { v: 1, n, place: 'meadow', way: 0, squad: [{ uid, form: 'charizard', lv: 100 }], foes: gymFoes({ league, slot, lap: 0 }, 6, 0), edges: [], acts: [] }
    let b = begin(setupOf(t, true))
    for (let i = 0; i < 150 && !b.over; i++) {
      const a = b.team[0].kit.map((id, k) => [k, expected(b, 0, id).dmg]).sort((x, y) => y[1] - x[1]).map(([k]) => `m${k}`).find((x) => step(b, x).ok) ?? 'run'
      t.acts.push(a)
      b = step(b, a).next
    }
    assert.equal(b.over, 'won', `${league}:${slot}`)
    uses.push(use(t))
  }
  const g = fold(uses, [])
  assert.equal(g.league.lap, 1); assert.equal(g.league.index, 0); assert.equal(g.league.slot, 0)
  assert.equal(g.hall.length, LEAGUES.length)
  assert.equal(g.trips.badges, LEAGUES.reduce((k, l) => k + l.gyms.length, 0))
  assert.deepEqual(readGymNumber(g.league.n), { league: 0, slot: 0, lap: 1, tries: 0 })
})
