// What a fight that was not won teaches, for trainers and legends, by the rule each was begun under; and what a closed region says it waits for.
// All made up.   node --test tools/fair-loss.test.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { begin, expected, step } from '../core/battle.ts'
import { buildFacts } from '../core/facts.ts'
import { foldGame } from '../core/fold.ts'
import { gymNumber, readGymNumber } from '../core/gymfight.ts'
import { lairLevel, lairNumber, readLairNumber } from '../core/quests.ts'
import { denPlace, raidFoe, raidNumber } from '../core/raid.ts'
import { levelOf } from '../core/rules.ts'
import { leadsOf, LOSS_PART, PLACE_IDS, readTrip, setupOf, xpWon } from '../core/trips.ts'
import { fixture } from '../src/lib/fixtures.ts'
import { read } from '../src/lib/ingest.ts'
import { opensWhen } from '../src/lib/unlock.ts'
import { gymTrip, keepTrip, keptTrip, tripTo } from '../src/world/outing.ts'

const store = new Map(); globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => void store.set(k, String(v)), removeItem: (k) => void store.delete(k) }
let made = 0
/** A made-up game, and what it comes to after some more trips today. */
const game = (name) => {
  const f = fixture(name, null, null, null, null), facts = (trips) => buildFacts(read([...f.events, ...trips.map((t, i) => ({ id: `t${++made}`, device: 'test', at: `${f.today}T${String(16 + i).padStart(2, '0')}:00:00.000Z`, day: f.today, type: 'item_use', payload: { item: '', uid: '', what: 'trip', to: JSON.stringify(t), n: `t${made}` } }))], f.config, f.today).input)
  return { facts, fold: (...trips) => foldGame(facts(trips)) }
}
const all = (g) => [g.partner, ...g.queue, ...g.graduates], xpOf = (g, uid) => all(g).find((m) => m.uid === uid).xp
/** Played to its end by hitting hardest, or by the weakest there is; `leave`: walks out after that many turns. */
const played = (t, trainer, { weak = false, leave = 99 } = {}) => {
  let b = begin(setupOf(t, trainer)); const acts = []
  for (let i = 0; i < 180 && !b.over; i++) {
    const order = b.team[b.ti].kit.map((id, k) => [k, expected(b, 0, id).dmg]).sort((x, y) => (weak ? x[1] - y[1] : y[1] - x[1])).map(([k]) => `m${k}`)
    const a = i >= leave ? 'run' : b.mustSwitch ? `s${b.team.findIndex((f) => f.hp > 0)}` : order.find((x) => step(b, x).ok) ?? 'run'
    acts.push(a); b = step(b, a).next
  }
  return { t: { ...t, acts }, b }
}
const late = game('late'), L0 = late.fold(), three = all(L0).slice(0, 3).map((m) => m.uid)
/** The next trainer on a road somewhere, with two at 50, and the squad at the level asked for. */
const duel = (lv) => {
  for (const place of PLACE_IDS) {
    const leads = leadsOf(place, L0.trips.n, { regions: L0.regions, badges: L0.trips.badges, own: () => false, best: L0.trips.best }), way = leads.findIndex((l) => l.kind === 'trainer')
    if (way >= 0) { const made = tripTo(L0, three, place, way, leads[way]), t = { ...made, foes: ['machamp', 'arcanine'].map((form, i) => ({ uid: `foe-${i}`, form, lv: 50 })) }; return lv ? { ...t, squad: t.squad.map((e) => ({ ...e, lv })) } : t }
  }
  throw new Error('no trainer anywhere')
}
const before = ({ fair, ...t }) => t, paid = (g, was, uid = three[0]) => xpOf(g, uid) - xpOf(was, uid)

/** The next wild one on the meadow, at a level of our choosing. */
const road = (lv, foe = 24) => { const leads = leadsOf('meadow', L0.trips.n, { regions: L0.regions, badges: L0.trips.badges, own: () => false, best: L0.trips.best }), way = leads.findIndex((l) => l.kind !== 'trainer' && l.foes.length), t = tripTo(L0, three, 'meadow', way, leads[way]); return { ...t, foes: [{ uid: 'wild', form: 'tauros', lv: foe }], squad: t.squad.map((e) => ({ ...e, lv })) } }
test('a trainer’s record says which rule it was made under, and reads back so', () => {
  const t = duel(); assert.equal(t.fair, true); assert.equal(readTrip(JSON.stringify(t)).fair, true); assert.equal('fair' in readTrip(JSON.stringify(before(t))), false)
  assert.equal(readTrip(JSON.stringify({ ...t, fair: 'yes' })), null)
  assert.equal(road(24).fair, true, 'and so does a wild one’s')
})
test('a trainer: a win pays as ever, a rout next to nothing, a close loss by the damage, walking out nothing', () => {
  const w = played({ ...duel(), squad: duel().squad.map((e) => ({ ...e, lv: 100 })) }, true), full = xpWon(w.b.foes); assert.equal(w.b.over, 'won')
  assert.equal(late.fold(w.t).trips.log.at(-1).xp, full); assert.deepEqual(late.fold(w.t), late.fold(before(w.t)), 'a win is the same by both rules')
  const rout = played(duel(1), true); assert.equal(rout.b.over, 'lost')
  const now = late.fold(rout.t).trips.log.at(-1), was = late.fold(before(rout.t)).trips.log.at(-1); assert.equal(now.how, 'lost'); assert.equal(was.xp, Math.round(full * 0.5), 'one from before pays what it paid'); assert.ok(now.xp <= 5, `${now.xp}`)
  // the nearer to winning, the more, and never as much as half a win
  const foe = 50, xs = [5, 20, 30, 35, 40, 44].map((lv) => { const p = played(duel(lv), true); return p.b.over === 'lost' ? late.fold(p.t).trips.log.at(-1).xp : null }).filter((x) => x !== null)
  assert.ok(xs.length >= 2, `${xs}`); assert.ok(xs.at(-1) > xs[0], `${xs}`); for (const x of xs) assert.ok(x <= Math.round(full * LOSS_PART))
  for (const leave of [0, 1, 3]) {
    const p = played(duel(Math.max(2, foe - 4)), true, { leave }); assert.equal(p.b.over, 'left'); const g = late.fold(p.t)
    assert.equal(g.trips.log.at(-1).xp, 0); for (const u of three) assert.equal(paid(g, L0, u), 0, 'nobody learns by leaving'); assert.equal(g.trips.bank, L0.trips.bank - 1)
    assert.equal(late.fold(before(p.t)).trips.log.at(-1).xp, leave < 1 ? 0 : Math.round(full * 0.5), 'one from before pays what it paid')
  }
})

test('a wild one: leaving teaches nothing, being beaten what was worn off it, and one that goes off by itself half, as ever', () => {
  const half = Math.round(xpWon([{ lv: 24 }]) * 0.5)
  const gone = played(road(24), false, { weak: true }); if (gone.b.over === 'fled') assert.equal(late.fold(gone.t).trips.log.at(-1).xp, half, 'the usual pay when it was seen through')
  const p = played(road(24), false, { leave: 2 }); assert.equal(p.b.over, 'left'); assert.equal(late.fold(p.t).trips.log.at(-1).xp, 0); assert.equal(late.fold(before(p.t)).trips.log.at(-1).xp, half, 'one from before pays what it paid')
  const far = played(road(1, 60), false, { weak: true }), now = late.fold(far.t).trips.log.at(-1).xp, was = late.fold(before(far.t)).trips.log.at(-1).xp
  assert.equal(was, Math.round(xpWon([{ lv: 60 }]) * 0.5)); assert.ok(now <= Math.round(xpWon([{ lv: 11 }]) * 0.5), `nobody learns from one far over its head: ${now}`)
})
test('a raid: by the damage, nothing for leaving, and a win and an old record as before', () => {
  const r = L0.trips.raid, foe = raidFoe({ week: r.week, star: r.stars }, L0.trips.best), t = (lv, more = {}) => ({ v: 1, n: raidNumber(late.facts([]).at(-1).day, r.stars, r.tries), place: denPlace(foe.form), way: 0, squad: three.map((u) => { const m = all(L0).find((x) => x.uid === u); return { uid: u, form: m.form, lv } }), foes: [foe], edges: [], acts: [], fair: true, ...more })
  const full = xpWon([foe]), xp = (x) => { const l = late.fold(x).trips.log.at(-1); assert.ok(l.raid, 'it was the raid'); return l.xp }
  const rout = played(t(1), true); assert.notEqual(rout.b.over, 'won'); assert.ok(xp(rout.t) <= 6, `${xp(rout.t)}`); assert.equal(xp(before(rout.t)), Math.round(full * 0.5))
  const out = played(t(50), true, { leave: 3 }); assert.equal(out.b.over, 'left'); assert.equal(xp(out.t), 0)
  const won = played(t(100), true); assert.equal(won.b.over, 'won'); assert.equal(xp(won.t), full); assert.equal(xp(before(won.t)), full)
})

const den = game('lair'), D0 = den.fold(), q0 = D0.trips.quests.now, went = all(D0).sort((a, b) => b.xp - a.xp).slice(0, 3)
const lair = (g, lv, old = false) => { const q = g.trips.quests.now; return { v: 1, n: lairNumber(q.id, q.tries, old), place: q.place, way: 0, hp: q.hp, squad: went.map((m) => ({ uid: m.uid, form: m.form, lv: lv ?? Math.min(100, levelOf(m.xp)) })), foes: [{ uid: 'wild', form: q.form, lv: lairLevel(g.trips.best) }], edges: [], acts: [] } }
test('a legend’s number says which rule, and either is the same try', () => {
  for (const old of [false, true]) assert.deepEqual(readLairNumber(lairNumber(7, 3, old)), { quest: 7, tries: 3, ...(old ? { old: true } : {}) })
  assert.equal(readLairNumber(20_000_000_000 + 7003).old, true, 'every number written until now is of the older rule')
  const a = played(lair(D0, null, true), false, { leave: 2 }).t, b = played(lair(D0), false, { leave: 3 }).t
  const g = den.fold(a, b); assert.equal(g.trips.quests.now.tries, q0.tries + 1, 'one try made on an old and a new device is one'); assert.equal(g.trips.bank, D0.trips.bank - 1)
})
test('a legend: damage done this time is what teaches; leaving teaches nothing and keeps the wound; before, half', () => {
  assert.ok(q0.hp < 1, 'worn already'); const foe = lairLevel(D0.trips.best), half = Math.round(xpWon([{ lv: foe }]) * 0.5)
  const rout = played(lair(D0, 1), false, { weak: true }), g = den.fold(rout.t), l = g.trips.log.at(-1); assert.ok(['lost', 'fled'].includes(l.how)); assert.ok(l.xp <= 3, `the earlier wound is not paid again: ${l.xp}`)
  assert.equal(den.fold(played(lair(D0, 1, true), false, { weak: true }).t).trips.log.at(-1).xp, half)
  const near = played(lair(D0), false), n = den.fold(near.t), m = n.trips.log.at(-1)
  assert.ok(['lost', 'fled'].includes(m.how), m.how); const share = q0.hp - Math.max(0, near.b.foes[0].hp / near.b.foes[0].max); assert.ok(share > 0.1); assert.ok(Math.abs(m.xp - xpWon([{ lv: foe }]) * LOSS_PART * share) < 2, `${m.xp} for ${share}`); assert.ok(m.xp > l.xp && m.xp <= half)
  for (const leave of [1, 4]) {
    const p = played(lair(D0), false, { leave }); assert.equal(p.b.over, 'left'); const h = den.fold(p.t); assert.equal(h.trips.log.at(-1).xp, 0); for (const w of went) assert.equal(paid(h, D0, w.uid), 0)
    if (leave > 1) { assert.ok(h.trips.quests.now.hp < q0.hp); assert.equal(den.fold({ ...p.t, n: lairNumber(q0.id, q0.tries, true) }).trips.log.at(-1).xp, half) }
  }
})
test('a fight left half way is taken up again and paid as it was begun, a leader’s and a legend’s too', () => {
  const t = before(duel()); keepTrip({ ...t, acts: ['m0'] }); assert.deepEqual(keptTrip(L0), { ...t, acts: ['m0'] }, 'nothing is added to it')
  keepTrip(duel()); assert.equal(keptTrip(L0).fair, true)
  for (const old of [false, true]) { keepTrip(lair(D0, null, old)); assert.equal(keptTrip(D0)?.n, lairNumber(q0.id, q0.tries, old)) }
  keepTrip({ ...lair(D0), n: lairNumber(q0.id, q0.tries + 1) }); assert.equal(keptTrip(D0), null, 'not somebody else’s try')
  const k = readGymNumber(L0.league.n), gym = gymTrip(L0, three)
  for (const more of [{}, { flat: true }]) { const n = gymNumber({ ...k, ...more }); keepTrip({ ...gym, n, acts: ['m0'] }); assert.equal(keptTrip(L0)?.n, n) }
  keepTrip({ ...gym, n: gymNumber({ ...k, tries: k.tries + 1 }) }); assert.equal(keptTrip(L0), null)
  const flat = played({ ...gym, n: gymNumber({ ...k, flat: true }), squad: gym.squad.map((e) => ({ ...e, lv: 1 })) }, true, { weak: true }); assert.equal(late.fold(flat.t).trips.log.at(-1).xp, Math.round(xpWon(gym.foes) * 0.5))
})
test('Life OS folds the same game from the same rows, by either rule', { skip: !existsSync(new URL('../../lifeos/src/game-core/fold.ts', import.meta.url)) }, async () => {
  const os = await import('../../lifeos/src/game-core/fold.ts'), p = played(duel(1), true).t, w = played(lair(D0, 1), false, { weak: true }).t
  for (const [g, t] of [[late, p], [late, before(p)], [den, w], [den, { ...w, n: lairNumber(q0.id, q0.tries, true) }]]) assert.deepEqual(os.foldGame(g.facts([t])), foldGame(g.facts([t])))
})
test('a closed region says what it waits for, in the journey, before it, and for somebody already waiting', () => {
  const g = (league, graduates = 1, more = {}) => ({ league: { fight: true, waiting: false, index: 0, beaten: 0, ...league }, graduates: Array(graduates).fill({}), partner: {}, ...more })
  assert.equal(opensWhen(g({}), 2), 'Opens when you beat the Kanto Champion.')
  assert.equal(opensWhen(g({ index: 2, beaten: 1, waiting: true }), 2, 'Johto'), 'Johto opens with 2 fully trained Pokémon. You have 1.')
  assert.equal(opensWhen(g({ index: 2, beaten: 1, waiting: true }), 3), 'Opens when you beat the Johto Champion.', 'the one after is the new way')
  assert.equal(opensWhen(g({ index: 1, beaten: 1 }), 2), 'Opens with 2 fully trained Pokémon, or when you beat Drake. You have 1.')
  assert.equal(opensWhen(g({ fight: false }), 2), 'Opens when the Kanto league is beaten and 2 Pokémon are fully trained. You have 1.')
  assert.equal(opensWhen(g({ index: 2, beaten: 1, waiting: true }, 1, { partner: { graduated: '2027-01-01' } }), 2, 'Johto'), 'Johto opens with 2 fully trained Pokémon. You have 2.', 'a trained partner leading again counts, as it does in the game')
})
