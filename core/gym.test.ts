// Gyms won in battle.   node --test core/gym.test.ts
import test from 'node:test'
import assert from 'node:assert/strict'
import { foldGame, type Game } from './fold.ts'
import { underway } from './journey.ts'
import { addDays, type DayFacts, type HabitFact, type ItemUse } from './facts.ts'
import { begin, expected, step, type Battle } from './battle.ts'
import { LEAGUES, lineup } from './gyms.ts'
import { createHash } from 'node:crypto'
import { gymFoes, gymLevel, gymNumber, isGymTrip, leaderTeam, lessonOf, readGymNumber } from './gymfight.ts'
import { SPECIES } from './species.ts'
import { levelOf } from './rules.ts'
import { lossXp, LOSS_PART, setupOf, xpWon, type TripRecord } from './trips.ts'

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
  const t: TripRecord = { v: 1, n: g.league.n, place: 'meadow', way: 0, squad, foes: gymFoes(key), edges: [], acts: [] }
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
  for (const k of [{ league: 0, slot: 0, lap: 0, tries: 0 }, { league: 9, slot: 12, lap: 3, tries: 999 }, { league: 4, slot: 2, lap: 1, tries: 7, old: true as const }, { league: 1, slot: 3, lap: 0, tries: 2, flat: true as const }]) { assert.deepEqual(readGymNumber(gymNumber(k)), k); assert.ok(isGymTrip(gymNumber(k))) }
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
test('teams and levels are written down: a road that climbs, the end of it within reach, and nothing quietly changed', () => {
  let road = 0
  for (const [i, l] of LEAGUES.entries()) {
    const lv = lineup(l).map((_, k) => gymLevel(i, k)); assert.ok(lv.every((x, k) => x >= 2 && x <= 100 && (k === 0 || x >= lv[k - 1])), `${l.name}: ${lv}`); assert.ok(lv.at(-1)! >= road, l.name); road = lv.at(-1)!
    for (const lap of [1, 2, 5]) for (const k of lv.keys()) assert.ok(gymLevel(i, k, lap) >= 90 && gymLevel(i, k, lap) <= 100 && gymLevel(i, k, lap + 1) >= gymLevel(i, k, lap))
  }
  // a won fight is recorded against these very teams: changing one would take back a badge. New leaders may be added, and this hash with them
  assert.equal(createHash('sha256').update(JSON.stringify(LEAGUES.map((l, i) => lineup(l).map((_, k) => leaderTeam(i, k))))).digest('hex').slice(0, 16), '1f2bb033e0610766')
})
test('the same leader at every try: not a loss, not work, not idle days, not how strong you are', () => {
  const D = (n: number) => addDays(V24_START, n), first = gymFoes(readGymNumber(g0.league.n)!), idle = (n: number): DayFacts => ({ day: D(n), uses: [], marks: {}, habits: PILLARS.map(([id, tag]) => ({ id, tag, worth: 100, pillar: true, frac: 0, done: false })) })
  const same = (g: Game, why: string) => { assert.deepEqual(gymFoes(readGymNumber(g.league.n)!), first, why); assert.deepEqual([g.league.index, g.league.slot, g.league.level], [g0.league.index, g0.league.slot, first.at(-1)!.lv], why); assert.equal(g.trips.badges, g0.trips.badges, why) }
  const a = lose(g0), one = fold([use(a)]), b = lose(one), two = fold([use(a), use(b)])
  same(one, 'after a loss'); same(two, 'after two'); assert.notEqual(a.n, b.n); assert.deepEqual(a.foes, b.foes, 'the second try is at the same team')
  same(fold(...Array.from({ length: 14 }, () => [])), 'after a fortnight of full days')
  same(foldGame(underway([...BEFORE, full(D(0)), ...Array.from({ length: 9 }, (_, i) => idle(i + 1))], V24_START), { instant: true }), 'after nine idle days')
  const slipped = foldGame(underway([...BEFORE, full(D(0)), ...Array.from({ length: 9 }, (_, i) => idle(i + 1))], V24_START)); assert.ok(slipped.moments.every((m) => m.kind !== 'slip' || m.day < V24_START || m.leader === 0), 'and a slip gives them nothing')
  assert.equal(two.today.strike, 0); assert.deepEqual(two.league.weak, [])
})
test('a record cannot make them weaker, or stronger', () => {
  const t = lose(g0), soft = { ...t, foes: t.foes.map((f) => ({ ...f, lv: 2 })) }, hard = { ...t, foes: t.foes.map((f) => ({ ...f, lv: 100 })) }
  for (const x of [soft, hard]) assert.deepEqual(fold([use(x)]).trips.log, fold([use(t)]).trips.log)
})
test('a fight made under the older rule is paid as it was fought, at the levels it was fought at', () => {
  const key = { ...readGymNumber(g0.league.n)!, old: true as const }, low = gymFoes(key).map((f, i) => ({ ...f, lv: 5 + i })), squad = [{ uid: g0.partner.uid, form: 'charizard', lv: 30 }]
  const t: TripRecord = { v: 1, n: gymNumber(key), place: 'meadow', way: 0, squad, foes: low, edges: [], acts: [] }
  let b = begin(setupOf(t, true)); while (!b.over) { const a = b.team[0].kit.map((id, k) => [k, expected(b, 0, id).dmg]).sort((x, y) => y[1] - x[1]).map(([k]) => `m${k}`).find((x) => step(b, x).ok) ?? 'run'; t.acts.push(a); b = step(b, a).next }
  assert.equal(b.over, 'won'); const g = fold([use(t)]); assert.equal(g.trips.badges, g0.trips.badges + 1); assert.equal(g.trips.log.at(-1)!.lv, low.at(-1)!.lv)
  assert.equal(readGymNumber(g.league.n)!.old, undefined, 'and the next leader is met under this one'); assert.equal(fold([use(t), use(win(g0))]).trips.badges, g.trips.badges, 'the same leader is not won twice, by one rule and the other')
})
test('training is what wins: the same three do better the more they have grown', () => {
  const rate = (slot: number, forms: string[], gap: number) => { let ok = 0; for (let tries = 0; tries < 14; tries++) { const key = { league: 0, slot, lap: 0, tries }, lv = gymLevel(0, slot) + gap; const t: TripRecord = { v: 1, n: gymNumber(key), place: 'meadow', way: 0, squad: forms.map((form, i) => ({ uid: String(i), form, lv: Math.max(2, lv - i * 3) })), foes: gymFoes(key), edges: [], acts: [] }; let b = begin(setupOf(t, true)); for (let i = 0; i < 150 && !b.over; i++) { const kit = b.team[b.ti].kit, a = b.mustSwitch ? `s${b.team.findIndex((f) => f.hp > 0)}` : kit.map((id, k) => [k, expected(b, 0, id).dmg]).sort((x, y) => y[1] - x[1]).map(([k]) => `m${k}`).find((x) => step(b, x).ok) ?? 'run'; b = step(b, a).next } if (b.over === 'won') ok++ } return ok }
  for (const [slot, forms] of [[2, ['ivysaur', 'pidgeotto', 'jigglypuff']], [5, ['charmeleon', 'pidgeotto', 'clefairy']], [7, ['charizard', 'pidgeotto', 'clefable']], [12, ['charizard', 'pidgeot', 'clefable']]] as [number, string[]][]) {
    const [under, over] = [rate(slot, forms, -6), rate(slot, forms, 12)]; assert.ok(over >= 7 && over - under >= 5, `slot ${slot}: ${under} of 14 six levels under, ${over} twelve over`)
  }
})
test('there is always further to train: the fully trained learn from a fight too, up to the last level', () => {
  const done = g0.graduates[0]; assert.ok(done, 'somebody is fully trained'); const t = win(g0); t.squad = [{ ...t.squad[0], uid: done.uid }, ...t.squad.filter((e) => e.uid !== done.uid && e.uid !== t.squad[0].uid)]
  const g = fold([use(t)]), after = g.graduates.find((m) => m.uid === done.uid)!; assert.ok(after.xp > done.xp, `${done.xp} to ${after.xp}`); assert.equal(after.graduated, done.graduated)
  // the untrained still stop just short of it: that day is the partner's
  for (const m of g.queue) assert.ok(levelOf(m.xp) < 50)
})
test('a loss teaches by how far it got: a good one is worth an ordinary trip, a wipe next to nothing, walking out nothing', () => {
  const at = (hp: number[], lv: number) => lossXp(hp.map((h, i) => ({ lv: 48 + i, hp: h * 100, max: 100 })), lv), win = xpWon([{ lv: 48 }, { lv: 49 }, { lv: 50 }])
  assert.equal(at([1, 1, 1], 50), 0); assert.ok(at([0, 0.5, 1], 50) > at([0.2, 1, 1], 50)); assert.ok(at([0, 0, 0.01], 50) <= win * LOSS_PART, 'and never more than half a win'); assert.ok(at([0, 0, 0.01], 50) < xpWon([{ lv: 50 }, { lv: 50 }]), 'nor as much as beating somebody of your own level on the road')
  assert.ok(at([0, 0, 0.01], 1) <= 80, `one far below learns little even beside somebody strong: ${at([0, 0, 0.01], 1)}`); assert.equal(lossXp([{ lv: 50, hp: 130, max: 100 }], 50), 0)
  // three of the smallest, sent in to be flattened
  const key = readGymNumber(g0.league.n)!, by = (x: Game) => new Map(all(x).map((m) => [m.uid, m.xp])), three = [...g0.queue].slice(0, 3).map((m) => ({ uid: m.uid, form: m.form, lv: 1 })), was = by(g0)
  const small: TripRecord = { v: 1, n: g0.league.n, place: 'meadow', way: 0, squad: three, foes: gymFoes(key), edges: [], acts: [] }; let b = begin(setupOf(small, true)); while (!b.over) { const a = b.mustSwitch ? `s${b.team.findIndex((f) => f.hp > 0)}` : ['m0', 'm1', 'm2', 'm3'].find((x) => step(b, x).ok) ?? 'run'; small.acts.push(a); b = step(b, a).next }
  assert.equal(b.over, 'lost'); const wiped = fold([use(small)]); for (const e of three) assert.ok(by(wiped).get(e.uid)! - was.get(e.uid)! <= 12, `${by(wiped).get(e.uid)! - was.get(e.uid)!} XP`)
  // walking out, however late
  const t = lose(g0), cut = t.acts.findIndex((_, i) => i >= 3 && !t.acts[i].startsWith('s')), run = { ...t, acts: [...t.acts.slice(0, Math.max(2, cut)), 'run'] }, left = fold([use(run)])
  assert.equal(left.trips.log.at(-1)!.how, 'left'); assert.deepEqual([...by(left)], [...was]); assert.equal(left.league.tries, 1); assert.equal(left.trips.bank, g0.trips.bank - 1)
})
test('a loss already in the ledger goes on paying what it paid', () => {
  const key = readGymNumber(g0.league.n)!, t = lose(g0), flat = (acts: string[]) => fold([use({ ...t, n: gymNumber({ ...key, flat: true }), acts })])
  const played = (() => { const r: TripRecord = { ...t, n: gymNumber({ ...key, flat: true }), acts: [] }; let b = begin(setupOf(r, true)); while (!b.over) { const a = b.mustSwitch ? `s${b.team.findIndex((f) => f.hp > 0)}` : ['m0', 'm1', 'm2', 'm3'].find((x) => step(b, x).ok) ?? 'run'; r.acts.push(a); b = step(b, a).next } return r.acts })()
  const g = flat(played), half = Math.round(xpWon(gymFoes(key)) / 2); assert.equal(g.trips.log.at(-1)!.xp, half); assert.equal(g.league.tries, 1); assert.equal(readGymNumber(g.league.n)!.flat, undefined, 'and the next try is under this rule')
  assert.equal(flat([...played.slice(0, 2), 'run']).trips.log.at(-1)!.xp, half, 'as walking out did')
})
test('Rush trains the three behind the partner, and no one else', () => {
  const rush: ItemUse = { day: V24_START, item: '', uid: '', what: 'technique', to: 'rush' }, plain = fold([]), g = fold([rush]), by = (x: Game) => new Map(all(x).map((m) => [m.uid, m.xp])), was = by(plain), grown = all(g).filter((m) => m.xp > was.get(m.uid)!)
  assert.ok(grown.length > 0 && grown.length <= 3 && !grown.some((m) => m.uid === g.partner.uid)); assert.equal(g.today.technique!.amount, grown.reduce((n, m) => n + m.xp - was.get(m.uid)!, 0)); assert.equal(g.league.level, plain.league.level)
  assert.equal(new Set(grown.map((m) => m.xp - was.get(m.uid)!)).size, 1, 'the same for each, fully trained or not: it pays what the screen says')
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
test('a loss costs a trip, teaches your team, says how near it was, and leaves the leader as they were', () => {
  const t = lose(g0), g = fold([use(t)]), log = g.trips.log.at(-1)!
  assert.equal(log.how, 'lost')
  assert.equal(g.league.slot, g0.league.slot); assert.equal(g.league.level, g0.league.level); assert.equal(g.trips.bank, g0.trips.bank - 1)
  assert.equal(g.league.tries, 1); assert.ok(log.xp > 0); assert.equal(log.gym!.best, 2)
  assert.ok(log.gym!.left > 0 && log.gym!.left <= 1 && log.form)
  const g2 = fold([use(t), use(win(g))])
  assert.equal(g2.trips.badges, g0.trips.badges + 1, 'and the next try is the same day')
})
test('a team that is not theirs, a way that is not theirs, or a second wind is not a challenge', () => {
  const t = win(g0)
  for (const bad of [{ ...t, foes: t.foes.slice(1) }, { ...t, foes: t.foes.map((f) => ({ ...f, form: 'magikarp' })) }, { ...t, way: 1 as const }, { ...t, pace: 'far' as const }]) assert.equal(fold([use(bad)]).trips.badges, g0.trips.badges)
})
test('gym rules change the fight they are about', () => {
  const at = (slot: number, squad = 'charizard') => { const n = gymNumber({ league: 0, slot, lap: 0, tries: 0 }); return begin(setupOf({ v: 1, n, place: 'meadow', way: 0, squad: [{ uid: 'a', form: squad, lv: 40 }], foes: gymFoes({ league: 0, slot, lap: 0 }).map((f) => ({ ...f, lv: 40 })), edges: [], acts: [] }, true)) }
  assert.equal(at(2).foes[0].steps[2], 1)
  assert.deepEqual(at(3).foes[0].steps, [0, 0, 0])
  const b = at(4), poison = b.foes[0].kit.find((id) => id === 'acid' || id === 'poison-sting' || id === 'sludge')
  if (poison) assert.ok(expected(b, 1, poison).dmg > expected({ ...b, setup: { ...b.setup, rule: undefined } }, 1, poison).dmg)
  assert.ok(at(6).foes.at(-1)!.max > begin({ ...at(6).setup, rule: undefined }).foes.at(-1)!.max)
})
test('every league won in battle: the Rematch begins the next day, and every badge is kept', () => {
  const uids = all(g0).map((m) => m.uid), uses: ItemUse[] = []
  for (const [league, l] of LEAGUES.entries()) for (const slot of lineup(l).keys()) {
    if (league < g0.league.index || (league === g0.league.index && slot < g0.league.slot)) continue
    // the strongest there is, at the last level; the dice of a fight are its number, so one that goes badly is tried again
    const played = (tries: number): [TripRecord, Battle] => {
    const n = gymNumber({ league, slot, lap: 0, tries }), t: TripRecord = { v: 1, n, place: 'meadow', way: 0, squad: ['mewtwo', 'garchomp', 'metagross'].map((form, i) => ({ uid: uids[i], form, lv: 100 })), foes: gymFoes({ league, slot, lap: 0 }), edges: [], acts: [] }
    let b = begin(setupOf(t, true))
    for (let i = 0; i < 150 && !b.over; i++) {
      const a = b.mustSwitch ? `s${b.team.findIndex((f) => f.hp > 0)}` : b.team[b.ti].kit.map((id, k) => [k, expected(b, 0, id).dmg]).sort((x, y) => y[1] - x[1]).map(([k]) => `m${k}`).find((x) => step(b, x).ok) ?? 'run'
      t.acts.push(a)
      b = step(b, a).next
    }
    return [t, b]
    }
    let tries = 0, [t, b] = played(0)
    while (b.over !== 'won' && tries < 30) [t, b] = played(++tries)
    assert.equal(b.over, 'won', `${league}:${slot}`)
    uses.push(use(t))
  }
  const g = fold(uses, [])
  assert.equal(g.league.lap, 1); assert.equal(g.league.index, 0); assert.equal(g.league.slot, 0)
  assert.equal(g.hall.length, LEAGUES.length)
  assert.equal(g.trips.badges, LEAGUES.reduce((k, l) => k + l.gyms.length, 0))
  assert.deepEqual(readGymNumber(g.league.n), { league: 0, slot: 0, lap: 1, tries: 0 })
})
test('a champion beaten in a fight opens the next region by itself; an older fight keeps the older rule; nothing open ever shuts', () => {
  // a fortnight of the old game and nobody fully trained, then every leader of the first two leagues
  const early = BEFORE.slice(-14), run = (flat: boolean) => {
    const uses: ItemUse[] = [], f = () => foldGame(underway([...early, full(V24_START, uses), full(addDays(V24_START, 1))], V24_START), { instant: true }), start = f(), uids = all(start).slice(1).map((m) => m.uid)
    for (const league of [0, 1]) for (const slot of lineup(LEAGUES[league]).keys()) {
      if (league === start.league.index && slot < start.league.slot) continue
      for (let tries = 0; tries < 30; tries++) {
        const t: TripRecord = { v: 1, n: gymNumber({ league, slot, lap: 0, tries, ...(flat ? { flat: true } : {}) }), place: 'meadow', way: 0, squad: ['mewtwo', 'garchomp', 'metagross'].map((form, i) => ({ uid: uids[i], form, lv: 100 })), foes: gymFoes({ league, slot, lap: 0 }), edges: [], acts: [] }
        let b = begin(setupOf(t, true))
        for (let i = 0; i < 150 && !b.over; i++) { const a = b.mustSwitch ? `s${b.team.findIndex((x) => x.hp > 0)}` : b.team[b.ti].kit.map((id, k) => [k, expected(b, 0, id).dmg]).sort((x, y) => y[1] - x[1]).map(([k]) => `m${k}`).find((x) => step(b, x).ok) ?? 'run'; t.acts.push(a); b = step(b, a).next }
        if (b.over === 'won') { uses.push(use(t)); break }
      }
    }
    return { start, g: f() }
  }
  const { start, g } = run(false); assert.ok(start.graduates.length < 2 && start.regions === 1, `${start.graduates.length} trained`)
  const trained = (x: Game) => x.graduates.length + (x.partner.graduated ? 1 : 0); assert.ok(trained(g) < 2)
  assert.equal(g.league.index, 2, 'past the Orange Islands'); assert.ok(g.regions >= 2, 'and Johto is open'); assert.equal(g.league.waiting, false)
  const then = run(true).g; assert.deepEqual([then.league.index, trained(then) < 2, then.league.waiting, then.regions], [2, true, true, 1], 'a history from before this rule waits as it did')
})
