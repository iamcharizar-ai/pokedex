// Version 24: battles.   node --test core/v24.test.ts
import test from 'node:test'
import assert from 'node:assert/strict'
import { SPECIES } from './species.ts'
import { ALL_TYPES, beats, effect } from './types.ts'
import { MOVE_LIST, defaultKit, kitOf, knows, learnset } from './moves.ts'
import { begin, catchChance, expected, replay, step, usesLeft, type Battle, type Setup } from './battle.ts'
import { rng } from './economy.ts'

const wild = (o: Partial<Setup> = {}): Setup => ({ kind: 'wild', seed: 's', rarity: 'C', foes: [{ uid: 'foe', form: 'koffing', lv: 24 }], squad: [{ uid: 'a', form: 'charizard', lv: 25 }, { uid: 'b', form: 'kabutops', lv: 25 }, { uid: 'c', form: 'meowth', lv: 5 }], edges: [], ...o })
const acts = (b: Battle): string[] => {
  const out: string[] = []
  if (b.mustSwitch) return b.team.flatMap((f, i) => (f.hp > 0 && i !== b.ti ? [`s${i}`] : []))
  if (!b.worn) b.team[b.ti].kit.forEach((id, i) => { if (usesLeft(b, 0, id) > 0 && !(id === 'protect' && b.guardedLast[0])) out.push(`m${i}`) })
  if (!b.worn) b.team.forEach((f, i) => { if (f.hp > 0 && i !== b.ti) out.push(`s${i}`) })
  if (b.setup.kind === 'wild') { out.push('b:poke-ball'); if (b.calm === 1 && !b.worn) out.push('e:pomeg-berry') }
  return out
}
/** a player who picks anything that can be picked */
const play = (setup: Setup, seed: string): { list: string[]; end: Battle } => {
  const r = rng(seed), list: string[] = []
  let b = begin(setup)
  for (let i = 0; i < 80 && !b.over; i++) {
    const a = acts(b), pick = a[Math.floor(r() * a.length)], s = step(b, pick)
    assert.ok(s.ok, `${pick} was offered and refused`)
    list.push(pick)
    b = s.next
    for (const f of [...b.team, ...b.foes]) assert.ok(f.hp >= 0 && f.hp <= f.max, 'HP stays within its bounds')
  }
  return { list, end: b }
}

test('the chart knows resistance, nothing at all, and two types at once', () => {
  assert.equal(effect('Electric', ['Ground']), 0)
  assert.equal(effect('Electric', ['Water', 'Flying']), 4)
  assert.equal(effect('Fire', ['Water', undefined]), 0.5)
  assert.equal(effect('Grass', ['Fire', 'Flying']), 0.25)
  assert.equal(effect('Normal', ['Ghost', 'Steel']), 0)
  // the old question and the new one agree on every pair
  for (const a of ALL_TYPES) for (const d of ALL_TYPES) assert.equal(beats([a], d), effect(a, [d]) === 2, `${a} on ${d}`)
})

test('every Pokemon knows two to four moves that exist, at any level, and one of them hurts', () => {
  for (const form of Object.keys(SPECIES)) for (const lv of [1, 5, 16, 50]) {
    const kit = defaultKit(form, lv)
    assert.ok(kit.length >= 2 && kit.length <= 4 && new Set(kit).size === kit.length, `${form} ${lv}: ${kit}`)
    assert.ok(kit.every((id) => MOVE_LIST[id]) && kit.some((id) => MOVE_LIST[id].p), form)
  }
  assert.ok(learnset('gengar').length > 6)
  assert.deepEqual(kitOf('charizard', 5, ['flamethrower', 'ember']), ['ember'], 'a move it has not learned yet is not taken')
  assert.ok(knows('charizard', 40).includes('air-slash'))
})

test('the same choices give the same battle, however often it is run, and it always ends', () => {
  for (let i = 0; i < 150; i++) {
    const setup = i % 3 ? wild({ seed: `w${i}`, rarity: (['C', 'U', 'R', 'L'] as const)[i % 4] }) : wild({ kind: 'trainer', seed: `t${i}`, foes: [{ uid: 'x', form: 'onix', lv: 22 }, { uid: 'y', form: 'pidgeotto', lv: 23 }] })
    const { list, end } = play(setup, `p${i}`)
    assert.ok(end.over || list.length >= 80)
    assert.deepEqual(replay(setup, list), end.over ? end : { ...end, over: 'left' })
    assert.deepEqual(JSON.parse(JSON.stringify(end)), end, 'it can be stored')
  }
})

test('a wild Pokemon is never knocked out: worn out, any ball holds it', () => {
  let b = begin(wild({ foes: [{ uid: 'f', form: 'caterpie', lv: 3 }] }))
  b = step(b, 'm0').next
  assert.equal(b.foes[0].hp, 1)
  assert.equal(b.worn, true)
  assert.equal(catchChance(b, 'poke-ball'), 1)
  assert.equal(step(b, 'm0').ok, false, 'nothing left to fight')
  assert.equal(step(b, 'b:poke-ball').next.over, 'caught')
})

test('habits already ticked have worn it down before the first turn', () => {
  const b = begin(wild({ hp: 0.4 }))
  assert.equal(b.foes[0].hp, Math.round(b.foes[0].max * 0.4))
  assert.ok(catchChance(b, 'poke-ball') > catchChance(begin(wild()), 'poke-ball') * 2)
})

test('blocking a heavy hit leaves the foe open', () => {
  const b = begin(wild({ foes: [{ uid: 'f', form: 'charizard', lv: 40 }] }))
  b.plan = 'flamethrower'
  const kit = b.team[0].kit.indexOf('protect')
  const s = step(b, `m${kit}`)
  assert.equal(s.next.team[0].hp, s.next.team[0].max)
  assert.equal(s.next.open[1], true)
  assert.equal(step(s.next, `m${kit}`).ok, false, 'not twice in a row')
  const shut = structuredClone(s.next); shut.open = [false, false]
  assert.ok(expected(s.next, 0, 'ember').dmg > expected(shut, 0, 'ember').dmg)
})

test('each edge changes a choice', () => {
  const plain = begin(wild())
  assert.equal(begin(wild({ edges: ['steps'] })).stays, plain.stays + 2)
  assert.equal(usesLeft(begin(wild({ edges: ['gym'] })), 0, 'flamethrower'), usesLeft(plain, 0, 'flamethrower') + 1)
  const free = step(begin(wild({ edges: ['arbor'] })), 's1')
  assert.equal(free.next.turn, 1)
  assert.equal(step(free.next, 's0').next.turn, 2, 'only the first is free')
})

// ── trips, in the ledger ───────────────────────────────────────────────────
import { foldGame, type Game } from './fold.ts'
import { addDays, type DayFacts, type HabitFact } from './facts.ts'
import { underway } from './journey.ts'
import { farLevels, WIND_BANK, WIND_WEEK, WIND_WELCOME, joinLevel, leadsOf, readTrip, setupOf, SCOUT, STEPS_PER_TRIP, TRIP_BANK, TRIP_WELCOME, tripsOf, type TripRecord } from './trips.ts'
import { levelOf } from './rules.ts'

/** the journey's first day */
const V24_START = '2026-12-22'
const H = (id: string, tag: HabitFact['tag'], worth: number, frac: number): HabitFact => ({ id, tag, worth, pillar: worth === 100, frac, done: frac >= 1 })
const dayOf = (n: number, o: { gym?: number; steps?: number; chores?: number; cardio?: number } = {}): DayFacts => ({
  day: addDays(V24_START, n), body: { steps: o.steps ?? 0, ...(o.cardio === undefined ? {} : { cardioMin: o.cardio }) }, uses: [],
  habits: [H('gym', 'fitness', 100, o.gym ?? 0), H('leetcode', 'code', 100, 0), ...Array.from({ length: 10 }, (_, i) => H(`c${i}`, 'routine', 1, i < (o.chores ?? 1) ? 1 : 0))],
})
const fold = (d: DayFacts[]): Game => foldGame(underway(d, V24_START), { instant: true })
/** Go out as the screen does: look at the ways on, play the fight, write what was done. */
function go(days: DayFacts[], o: { place?: TripRecord['place']; way?: TripRecord['way']; lv?: number; seed?: string; acts?: string[]; pace?: TripRecord['pace']; since?: string } = {}): TripRecord {
  const g = fold(days), place = o.place ?? 'meadow', way = o.way ?? 0
  const foes = way === 'here' ? [{ uid: 'wild', form: g.wild!.form, lv: 5 }] : leadsOf(place, g.trips.n, { regions: g.regions, badges: g.trips.badges, own: (id) => Boolean(g.dex[id]?.own), best: g.trips.best }, o.pace === 'far')[way].foes
  const rec: TripRecord = { v: 1, n: g.trips.n, place, way, squad: [{ uid: g.partner.uid, form: g.partner.form, lv: o.lv ?? g.level }], foes, edges: g.trips.edges, acts: o.acts ?? [], ...(o.pace ? { pace: o.pace } : {}), ...(o.since ? { since: o.since } : {}), ...(way === 'here' ? { hp: g.wild!.hp / g.wild!.max } : {}) }
  if (!o.acts && foes.length) rec.acts = play(setupOf(rec, foes.length > 1), o.seed ?? 'x').list
  days[days.length - 1].uses!.push({ day: days[days.length - 1].day, item: '', uid: '', what: 'trip', to: JSON.stringify(rec) })
  return rec
}
/** A catch that cannot fail and needs nothing from the Bag: worn out by one far stronger, then a plain ball. */
const SURE = { lv: 100, acts: ['m0', 'm0', 'm0', 'b:poke-ball'] }
const wayWhere = (kind: string, from = 0): { n: number; place: 'meadow' } => { for (let n = from; ; n++) if (leadsOf('meadow', n, { regions: 1, badges: 0, own: () => false, best: 9 })[2].kind === kind) return { n, place: 'meadow' } }

test('walking and habits earn trips, up to a point', () => {
  assert.deepEqual(tripsOf(dayOf(0, { steps: 4999, chores: 4 })), {})
  assert.deepEqual(tripsOf(dayOf(0, { steps: STEPS_PER_TRIP, gym: 1, chores: 5 })), { steps: 1, fitness: 1, chores: 1 })
  assert.deepEqual(tripsOf(dayOf(0, { steps: 40000 })), { steps: 2 }, 'a huge walk is not twenty trips')
  assert.equal(fold([dayOf(0)]).trips.bank, TRIP_WELCOME)
  assert.equal(fold(Array.from({ length: 30 }, (_, i) => dayOf(i, { steps: 12000 }))).trips.bank, TRIP_BANK + 2, 'a month away: a full bag, and today on top')
})

test('before version 24 nothing here exists', () => {
  const d = dayOf(-3, { steps: 12000 })
  const base = fold([structuredClone(d)])
  d.uses!.push({ day: d.day, item: '', uid: '', what: 'trip', to: JSON.stringify({ v: 1, n: 0, place: 'meadow', way: 0, squad: [{ uid: base.partner.uid, form: base.partner.form, lv: 1 }], foes: [{ uid: 'wild', form: 'caterpie', lv: 2 }], edges: [], acts: [] }) })
  assert.deepEqual(fold([d]), base)
  assert.equal(base.trips.on, false)
})

test('a trip is paid once: sent twice, or by two devices, it is one trip', () => {
  const days = [dayOf(0, { steps: 12000 })]
  go(days)
  const once = fold(days)
  assert.equal(once.trips.n, 1)
  assert.equal(once.trips.bank, TRIP_WELCOME + 1)
  assert.ok(once.partner.xp > fold([dayOf(0, { steps: 12000 })]).partner.xp, 'it trained')
  days[0].uses!.push(structuredClone(days[0].uses![0]))
  assert.deepEqual(fold(days), once)
})

test('a habit ticked later the same day never rewrites a fight', () => {
  const days = [dayOf(0, { steps: 12000 })]
  go(days, SURE)
  const before = fold(days)
  assert.equal(before.trips.log[0].how, 'caught')
  days[0].habits = days[0].habits.map((h) => ({ ...h, frac: h.pillar ? 1 : h.frac, done: h.pillar || h.done }))
  const after = fold(days)
  assert.ok(after.level > before.level)
  assert.deepEqual({ ...after.trips.log[0] }, { ...before.trips.log[0] })
})

test('a tick taken back never takes a trip, or what it caught, away', () => {
  const days = [dayOf(0, { steps: 12000, gym: 1 })]
  for (let i = 0; i < 6; i++) go(days, { seed: `t${i}` })
  const full = fold(days)
  assert.equal(full.trips.n, 6)
  days[0].habits[0] = H('gym', 'fitness', 100, 0)
  days[0].body = { steps: 0 }
  const less = fold(days)
  assert.equal(less.trips.n, 6)
  assert.equal(less.trips.bank, 0, 'never shown below nothing')
  assert.deepEqual(less.queue.map((m) => m.uid), full.queue.map((m) => m.uid))
  assert.equal(fold([...days, dayOf(1, { steps: 12000 })]).trips.bank, 2, 'and the next morning starts from nothing, not from less')
})

test('the wild Pokemon by the camp keeps the damage of a fight that did not end in a catch', () => {
  const days = [dayOf(0, { steps: 12000 })]
  const start = fold(days).wild!
  go(days, { way: 'here', lv: 9, acts: ['m0', 'm0', 'run'] })
  const w = fold(days).wild!
  assert.equal(w.form, start.form)
  assert.ok(w.hp < start.hp && w.hp >= 1, `${start.hp} to ${w.hp}`)
})

test('a caught one is yours, balls and berries are spent and never below nothing', () => {
  const days = [dayOf(0, { steps: 12000 })]
  const g = fold(days), foe = leadsOf('meadow', 0, { regions: 1, badges: 0, own: (id) => Boolean(g.dex[id]?.own), best: g.level })[0].foes[0]
  go(days, SURE)
  const after = fold(days)
  assert.equal(after.trips.log[0].how, 'caught')
  assert.ok(after.queue.some((m) => m.base === foe.form) || after.partner.base === foe.form)
  assert.ok(Object.values(after.inv).every((n) => n >= 0))
  assert.equal(new Set([after.partner, ...after.queue].map((m) => m.uid)).size, after.queue.length + 1)
})

test('trainers pay coins, a find is in the Bag, and neither depends on what the record claims', () => {
  const f = wayWhere('find'), days = [dayOf(0, { steps: 12000, gym: 1 })]
  // skip ahead to the trip whose third way is a find
  while (fold(days).trips.n < f.n) go(days, { acts: ['run'] })
  const before = fold(days)
  go(days, { way: 2 })
  const after = fold(days), l = after.trips.log.at(-1)!
  assert.equal(l.how, 'found')
  if (l.item) assert.equal(after.inv[l.item], (before.inv[l.item] ?? 0) + l.count!)
  else assert.equal(after.wallet.coins, before.wallet.coins + l.coins!)
})

test('going out beside a closed place finds the way in', () => {
  const days = [dayOf(0, { steps: 12000 })]
  assert.deepEqual(fold(days).trips.open, ['meadow'])
  for (let i = 0; i < SCOUT; i++) go(days, { acts: ['run'] })
  assert.deepEqual(fold(days).trips.open.sort(), ['flowers', 'meadow', 'plain', 'shore'])
})

test('a Pokemon trained on trips evolves when told, and never past the partner’s last level', () => {
  const days = [dayOf(0, { steps: 12000 })]
  let i = 0
  while (!fold(days).queue.length && i < 30) go(days, { ...SURE, seed: `q${i++}` })
  const m = fold(days).queue[0]
  for (let k = 0; k < 90; k++) {
    const n = fold(days).trips.n
    const rec: TripRecord = { v: 1, n, place: 'meadow', way: 0, squad: [{ uid: m.uid, form: m.form, lv: 100 }], foes: [{ uid: 'wild', form: 'caterpie', lv: 90 }], edges: [], acts: ['m0', 'm0', 'm0', 'm0', 'b:poke-ball'] }
    days[0].uses!.push({ day: days[0].day, item: '', uid: '', what: 'trip', to: JSON.stringify(rec) })
  }
  const grown = fold(days).queue.find((x) => x.uid === m.uid)!
  assert.ok(levelOf(grown.xp) >= 16 && levelOf(grown.xp) < 50)
  const e = SPECIES[grown.form].e
  if (e?.length) {
    assert.equal(grown.form, m.form, 'not by itself')
    days[0].uses!.push({ day: days[0].day, item: '', uid: m.uid, what: 'grow', to: e[0] })
    assert.equal(fold(days).queue.find((x) => x.uid === m.uid)!.form, e[0])
  }
})

test('a broken record is no trip', () => {
  assert.equal(readTrip('nope'), null)
  assert.equal(readTrip('{"v":1}'), null)
  assert.equal(readTrip(JSON.stringify({ v: 1, n: 0, place: 'moon', way: 0, squad: [], foes: [], acts: [] })), null)
})

test('what you catch joins at a level that badges raise, short of evolving, and the Lab counts only what it learns with you', () => {
  const days = [dayOf(0, { steps: 12000 })]
  const base = fold(days).lab.strength
  go(days, SURE)
  const g = fold(days), m = g.queue[0]
  assert.equal(levelOf(m.xp), 5)
  assert.equal(m.joined, 5)
  assert.ok(joinLevel(99) < 16)
  const inParty = g.team.some((x) => x.uid === m.uid)
  if (!inParty) assert.ok(g.lab.strength <= base + 11, 'one, or eleven for a line with one stage')
})

// ── Endurance: recorded cardio, and what it is for ─────────────────────────
import { CARDIO_WEEK, rhythmOf } from './fitness.ts'
import { bodyOf } from './events.ts'

const rep = (n: number, f: (i: number) => DayFacts): DayFacts[] => Array.from({ length: n }, (_, i) => f(i))

test('only recorded cardio gives a second wind: not steps, not the gym, not a few minutes', () => {
  const w = (o: Parameters<typeof dayOf>[1]) => fold([dayOf(0, {}), dayOf(1, o)]).trips.wind
  assert.equal(fold([dayOf(0)]).trips.wind.bank, WIND_WELCOME)
  assert.deepEqual(w({ steps: 40000, gym: 1, chores: 10 }), { bank: WIND_WELCOME, today: 0, week: 0 })
  assert.equal(w({ cardio: 14 }).today, 0)
  assert.deepEqual(w({ cardio: 15 }), { bank: WIND_WELCOME + 1, today: 1, week: 1 })
  assert.equal(w({ cardio: 600 }).today, 1, 'an enormous session is one session')
})

test('a rest day takes nothing, and training every day gives no more than the week allows', () => {
  const daily = fold(rep(7, (i) => dayOf(i, { cardio: 45 })))
  assert.equal(daily.trips.wind.week, WIND_WEEK)
  assert.equal(daily.trips.wind.today, 0)
  const rested = fold([dayOf(0, { cardio: 30 }), ...rep(20, (i) => dayOf(i + 1))])
  assert.equal(rested.trips.wind.bank, WIND_BANK, 'three weeks later it is still there')
  // the count is any seven days, so there is no day of the week to wait for or cram before
  assert.equal(fold([...rep(3, (i) => dayOf(i, { cardio: 30 })), ...rep(4, (i) => dayOf(i + 3)), dayOf(7, { cardio: 30 })]).trips.wind.today, 1)
})

test('far: the same path and the same trainer, rarer and stronger', () => {
  const w = { regions: 3, badges: 4, own: () => false, best: 30 }
  for (let n = 0; n < 40; n++) for (const place of ['meadow', 'cave', 'shore'] as const) {
    const near = leadsOf(place, n, w), far = leadsOf(place, n, w, true)
    assert.deepEqual(far.map((l) => l.kind === 'trainer' || l.kind === 'find' ? l.kind : 'mon'), near.map((l) => l.kind === 'trainer' || l.kind === 'find' ? l.kind : 'mon'))
    assert.equal(far[2].trainer?.name, near[2].trainer?.name, 'the battle screen may look it up either way')
    assert.equal(far[1].foes[0].lv, near[1].foes[0].lv + farLevels(w.best))
    assert.notEqual(far[0].rarity, 'C')
  }
})

test('a second wind is spent once, and one taken back by a correction never undoes the trip', () => {
  const days = [dayOf(0, { steps: 12000, cardio: 30 })]
  assert.equal(fold(days).trips.wind.bank, 2)
  go(days, { ...SURE, pace: 'far' })
  const once = fold(days)
  assert.equal(once.trips.wind.bank, 1)
  assert.equal(once.trips.log[0].pace, 'far')
  assert.equal(once.trips.log[0].how, 'caught')
  days[0].uses!.push(structuredClone(days[0].uses![0]))
  assert.deepEqual(fold(days), once, 'sent twice is once')
  // the run is deleted in Google Health that evening: what it caught stays, and nothing is owed the next morning
  days[0].body = { steps: 12000, cardioMin: 0 }
  go(days, { ...SURE, pace: 'far' })
  const less = fold(days)
  assert.equal(less.trips.wind.bank, 0)
  assert.equal(less.trips.n, 2)
  assert.equal(fold([...days, dayOf(1, { cardio: 30 })]).trips.wind.bank, 1)
  assert.equal(fold([...days, dayOf(1, { cardio: 30 }), dayOf(2, { cardio: 30 })]).trips.wind.bank, 2)
})

test('roads: one trip learns every road out, and the trip itself is an ordinary one', () => {
  const days = [dayOf(0, { steps: 12000 })]
  go(days, { acts: ['run'], pace: 'roads' })
  const g = fold(days)
  assert.deepEqual(g.trips.open.sort(), ['flowers', 'meadow', 'plain', 'shore'])
  assert.deepEqual(g.trips.log[0].found?.sort(), ['flowers', 'plain', 'shore'])
  assert.equal(g.trips.at.meadow, 1, 'it is still counted as one visit')
  assert.equal(g.trips.bank, fold([dayOf(0, { steps: 12000 })]).trips.bank - 1)
})

test('a second wind means nothing beside the camp, and an unknown one is no trip', () => {
  const base = { v: 1, n: 0, place: 'meadow', squad: [{ uid: 'a', form: 'charmander', lv: 5 }], foes: [{ uid: 'wild', form: 'caterpie', lv: 5 }], edges: [], acts: [] }
  assert.equal(readTrip(JSON.stringify({ ...base, way: 'here', pace: 'far' })), null)
  assert.equal(readTrip(JSON.stringify({ ...base, way: 0, pace: 'faster' })), null)
  assert.ok(readTrip(JSON.stringify({ ...base, way: 0, pace: 'far' })))
})

test('the dials: endurance is cardio alone, unknown days are not missed days, rest is not a fault', () => {
  const r = (d: DayFacts[]) => rhythmOf(d)
  assert.equal(r(rep(14, (i) => dayOf(i, { steps: 15000, gym: 1 }))).endurance.word, 'No reading')
  assert.deepEqual(r(rep(14, (i) => dayOf(i, { cardio: 0, steps: 15000 }))).endurance, { share: 0, word: 'Resting', week: 0, since: null })
  const twice = r(rep(14, (i) => dayOf(i, { cardio: i % 7 === 2 || i % 7 === 5 ? 30 : 0 })))
  assert.equal(twice.endurance.word, 'Steady')
  assert.equal(twice.endurance.share, 1)
  assert.equal(twice.endurance.week, CARDIO_WEEK)
  assert.equal(twice.strength.word, 'Resting')
  // every day of it is no steadier than what was meant, and one long day is one day
  assert.equal(r(rep(14, (i) => dayOf(i, { cardio: 60 }))).endurance.share, 1)
  assert.ok(r(rep(14, (i) => dayOf(i, { cardio: i === 13 ? 600 : 0 }))).endurance.share < 0.5)
  // half the week never synced: judged on the half that did
  const patchy = rep(14, (i) => dayOf(i, i % 7 < 3 ? { cardio: i % 7 === 1 ? 30 : 0 } : {}))
  assert.equal(r(patchy).endurance.share, 1)
  assert.equal(r([...rep(20, (i) => dayOf(i, { cardio: 0 })), dayOf(20, { cardio: 30 })]).endurance.word, 'Building')
  assert.equal(r([dayOf(0, { cardio: 30 }), ...rep(12, (i) => dayOf(i + 1, { cardio: 0 })), dayOf(13, { cardio: 30 })]).endurance.word, 'Returning')
})

test('the reading comes down the ledger: newest wins, null takes it back, and it changes no day before version 24', () => {
  const e = (at: string, cardioMin: number | null) => ({ type: 'vitals', day: '2026-12-22', at, payload: { cardioMin } })
  assert.deepEqual(bodyOf([e('1', 30), e('2', 0)]), { '2026-12-22': { cardioMin: 0 } })
  assert.deepEqual(bodyOf([e('1', 30), e('2', null)]), { '2026-12-22': {} })
  const old = (o: object) => fold(rep(6, (i) => ({ ...dayOf(i - 8, { steps: 9000, gym: 1, chores: 8 }), ...(o as DayFacts) })).map((d, i) => ({ ...d, day: addDays(V24_START, i - 8) })))
  assert.deepEqual(old({ body: { steps: 9000, cardioMin: 45 } }), old({ body: { steps: 9000 } }))
})

// ── what a trip takes from the Bag, and who was standing by the camp ────────
test('a ball that is not in the Bag catches nothing, and is not paid for', () => {
  const days = [dayOf(0, { steps: 12000 })], had = fold(days).inv['master-ball'] ?? 0
  assert.equal(had, 0)
  go(days, { acts: ['b:master-ball', 'e:pomeg-berry'] })
  const g = fold(days)
  assert.equal(g.trips.log[0].how, 'left')
  assert.ok(Object.values(g.inv).every((n) => n >= 0))
  assert.equal(g.queue.length, fold([dayOf(0, { steps: 12000 })]).queue.length)
})

test('a trip packs three plain balls, and the fourth is not there', () => {
  const t: Setup = { kind: 'wild', seed: 'z', rarity: 'L', foes: [{ uid: 'f', form: 'mewtwo', lv: 60 }], squad: [{ uid: 'a', form: 'charizard', lv: 60 }], edges: ['steps'] }
  const end = replay(t, Array(6).fill('b:poke-ball'), (id) => (id === 'poke-ball' ? 3 : 0))
  assert.ok(end.spent.length <= 3)
})

test('a correction to an earlier day cannot strand the trips made after it', () => {
  const days = [dayOf(0, { steps: 12000 }), dayOf(1, { steps: 12000 })]
  days.pop()
  go(days, SURE)
  const got = fold(days).queue[0].uid
  days.push(dayOf(1, { steps: 12000 }))
  go(days, SURE); go(days, { acts: ['run'] })
  const full = fold(days)
  assert.equal(full.trips.n, 3)
  // the first day's trip goes void (its record was never delivered): the later two still stand
  const lost = structuredClone(days); lost[0].uses = []
  const g = fold(lost)
  assert.equal(g.trips.n, 3)
  assert.equal(g.trips.log.length, 2)
  // and one of the three who went having gone does not undo the trip for the rest
  const two = structuredClone(days), rec = JSON.parse(two[1].uses![0].to!) as TripRecord
  rec.squad.push({ uid: 'nobody.2026-01-01', form: 'pidgey', lv: 5 })
  two[1].uses![0].to = JSON.stringify(rec)
  assert.equal(fold(two).trips.n, 3)
  assert.ok(got)
})

test('a fight with the one by the camp never touches the next one to stand there', () => {
  const days = [dayOf(0, { steps: 12000 })], w = fold(days).wild!
  go(days, { way: 'here', ...SURE, since: addDays(w.from, -3) })
  const g = fold(days)
  assert.equal(g.trips.n, 1)
  assert.equal(g.trips.log[0].how, 'fled')
  assert.equal(g.wild!.hp, w.hp)
  assert.equal(g.queue.length, 0)
  const right = [dayOf(0, { steps: 12000 })]
  go(right, { way: 'here', ...SURE, since: w.from })
  assert.equal(fold(right).trips.log[0].how, 'caught')
})

test('caught by the camp on one device and by a perfect day on another: one Pokemon', () => {
  const days = [dayOf(0, { steps: 12000 })], w = fold(days).wild!
  go(days, { way: 'here', ...SURE, since: w.from })
  days[0].habits = days[0].habits.map((h) => ({ ...h, frac: 1, done: true }))
  const g = fold(days)
  assert.equal([g.partner, ...g.queue].filter((m) => m.base === w.form && m.from === days[0].day).length, 1)
})

test('the first catch: worth weakening for with any starter, sure with none, and only for one who is all alone', async () => {
  const { rate } = await import('../tools/first-catch.mjs') as { rate: (who: string, lv: number, how: string, alone?: boolean, n?: number) => number }
  for (const who of ['bulbasaur', 'charmander', 'squirtle']) {
    const weaken = rate(who, 1, 'weaken'), early = rate(who, 1, 'early'), was = rate(who, 1, 'weaken', false)
    assert.ok(weaken >= 45 && weaken <= 90, `${who}: ${weaken}%`); assert.ok(weaken > early, `${who}: ${weaken}% weakened, ${early}% at once`); assert.ok(weaken > was); assert.equal(rate(who, 1, 'hit'), 0, 'nobody is caught without a ball')
  }
  const t = (n: number, lv: number, alone?: true) => setupOf({ v: 1, n: 0, place: 'meadow', way: 0, squad: Array.from({ length: n }, (_, i) => ({ uid: `${i}`, form: 'squirtle', lv })), foes: [{ uid: 'wild', form: 'oddish', lv: 2 }], edges: [], acts: [], ...(alone ? { alone } : {}) }, false)
  assert.equal(t(1, 1, true).alone, true)
  assert.deepEqual(t(1, 1).alone, undefined, 'a record from before is fought as it was'); assert.equal(t(2, 1, true).alone, undefined); assert.equal(t(1, 12, true).alone, undefined)
})
