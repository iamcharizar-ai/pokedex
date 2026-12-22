// The leaders' challenges: judged by the Pokemon in the game, won once, and nothing to anybody else.   node --test core/trials.test.ts
import test from 'node:test'
import assert from 'node:assert/strict'
import { fixture } from '../src/lib/fixtures.ts'
import { read } from '../src/lib/ingest.ts'
import type { LedgerEvent } from '../src/linked/arbor-model.ts'
import { levelled } from '../src/world/outing.ts'
import { replay } from './battle.ts'
import { buildFacts } from './facts.ts'
import { foldGame, type Game } from './fold.ts'
import { SPECIES } from './species.ts'
import { isTrialTrip, noTrials, readTrialNumber, threeFor, TRIAL_IDS, TRIAL_N, trialFoes, trialNumber, trialPrize, TRIALS, type TrialId, type TrialMon } from './trials.ts'
import { setupOf, type TripRecord } from './trips.ts'
// @ts-expect-error a tool, in plain JavaScript
import { play } from '../tools/player.mjs'

const F = fixture('kit')!, all = (g: Game) => [g.partner, ...g.queue, ...g.graduates], mon = (m: ReturnType<typeof all>[number]): TrialMon => ({ uid: m.uid, form: m.form, base: m.base, origin: m.origin, hearts: (m.together ?? 0) + (m.fed ?? 0) })
let n = 0
const row = (t: object): LedgerEvent => ({ device: 'x', at: `${F.today}T${String(21 + Math.floor(n / 60)).padStart(2, '0')}:${String(n++ % 60).padStart(2, '0')}:00.000Z`, day: F.today, type: 'item_use', payload: { uid: '', what: 'trip', to: JSON.stringify(t), n: `t${n}` } })
const fold = (rows: LedgerEvent[]): Game => foldGame(buildFacts(read([...F.events, ...rows], F.config, F.today).input))
const g0 = fold([]), trip = (g: Game, id: TrialId, uids: string[], more: Partial<TripRecord> = {}): TripRecord => { const t: TripRecord = { v: 1, n: trialNumber(id, g.trips.trials.tries), place: TRIALS[id].place, way: 0, squad: uids.map((u) => levelled(all(g).find((m) => m.uid === u)!)), foes: trialFoes(id), edges: [], acts: [], ...more }; return more.acts ? t : { ...t, acts: play(setupOf(t, true), false, true) } }
const none = { winners: new Set<string>() }
test('Odd company can reach past the first sixty partners', () => {
  const team = [...Array(60).fill('pikachu'), 'squirtle', 'charmander'].map((form, i) => ({ ...mon(g0.partner), uid: String(i), form }))
  assert.deepEqual(threeFor('motley', team, none), ['0', '60', '61'])
})

test('the numbers are their own, and every leader and foe is there', () => {
  for (const id of TRIAL_IDS) { assert.deepEqual(readTrialNumber(trialNumber(id, 7)), { id, tries: 7 }); assert.ok(TRIALS[id].foes.every((f) => SPECIES[f])); assert.ok(TRIALS[id].up > 0) }
  assert.ok(isTrialTrip(TRIAL_N) && !isTrialTrip(TRIAL_N - 1) && !isTrialTrip(5e10)); assert.deepEqual(noTrials().won, {})
})
test('each rule tells a team that fits from one that does not', () => {
  const m = (form: string, more: Partial<TrialMon> = {}): TrialMon => ({ uid: form, form, base: SPECIES[form].b ?? form, origin: 'catch', hearts: 0, ...more })
  const yes: Record<TrialId, TrialMon[]> = {
    kin: [m('blastoise'), m('starmie'), m('lapras')], small: [m('pikachu'), m('ivysaur'), m('abra')], motley: [m('pikachu'), m('blastoise'), m('machop')], friends: ['pidgeot', 'raichu', 'golem'].map((f) => m(f, { hearts: 60 })),
    neighbours: [m('geodude'), m('onix'), m('diglett')], plain: [m('raichu'), m('blastoise'), m('pidgeot')], wind: [m('raichu'), m('venusaur'), m('pidgeot')], fresh: [m('raichu'), m('venusaur'), m('pidgeot')], raised: ['pichu', 'omastar', 'togepi'].map((f) => m(f, { origin: f === 'omastar' ? 'fossil' : 'egg' })), council: ['raichu', 'venusaur', 'pidgeot'].map((f) => m(f)),
  }
  const no: Record<TrialId, TrialMon[]> = { kin: [m('blastoise'), m('raichu'), m('lapras')], small: [m('raichu'), m('ivysaur'), m('abra')], motley: [m('bulbasaur'), m('oddish'), m('machop')], friends: [m('pidgeot', { hearts: 59 }), m('raichu', { hearts: 90 }), m('golem', { hearts: 90 })], neighbours: [m('geodude'), m('onix'), m('blastoise')], plain: [m('gengar'), m('raichu'), m('umbreon')], wind: [m('blastoise'), m('raichu'), m('pidgeot')], fresh: yes.fresh, raised: yes.fresh, council: yes.council }
  const w = { winners: new Set(['raichu', 'venusaur', 'pidgeot']) }
  for (const id of TRIAL_IDS) { assert.equal(TRIALS[id].ok(yes[id], id === 'council' ? w : none), true, id); assert.equal(TRIALS[id].ok(no[id], id === 'fresh' ? w : none), false, id) }
})
test('one is won: a trip spent, thanks in Collect once, who won it kept, and nobody any stronger for it', () => {
  assert.ok(g0.trips.badges >= 8 && g0.trips.bank >= 3)
  const xs = all(g0).map(mon), can = TRIAL_IDS.filter((id) => threeFor(id, xs, none)); assert.ok(can.length >= 5, `${can.length} can be tried by a player seven months in`)
  let done: { id: TrialId; t: TripRecord } | null = null
  for (const id of can) { for (let a = 0; a < xs.length && !done; a += 2) { const uids = threeFor(id, [...xs.slice(a), ...xs.slice(0, a)], none); if (!uids) continue; const t = trip(g0, id, uids); if (replay(setupOf(t, true), t.acts, () => 0).over === 'won') done = { id, t } } if (done) break }
  assert.ok(done, 'somebody can be beaten'); const { id, t } = done!, once = row(t), g = fold([once]), prize = trialPrize(1)
  assert.deepEqual(g.trips.trials.won[id], { day: F.today, by: t.squad.map((e) => e.uid) }); assert.equal(g.trips.bank, g0.trips.bank - 1); assert.deepEqual(g.held.filter((h) => h.key === `trial:${id}`).map((h) => [h.coins, h.gems]), [[prize.coins, prize.gems]])
  assert.deepEqual(all(g).map((m) => m.xp), all(g0).map((m) => m.xp)); assert.equal(g.trips.badges, g0.trips.badges)
  assert.deepEqual(fold([once, row(t), row({ ...t, n: trialNumber(id, 1) })]).trips, g.trips, 'sent twice, or made again on another phone, it is one win')
})
test('a record cannot bend the rule: a team that does not fit, somebody else’s Pokemon, another level, another foe or too few badges are nothing', () => {
  const xs = all(g0).map(mon), id = TRIAL_IDS.find((x) => threeFor(x, xs, none) && xs.some((_, i) => i + 2 < xs.length && !TRIALS[x].ok(xs.slice(i, i + 3), none)))!, good = threeFor(id, xs, none)!, i = xs.findIndex((_, k) => k + 2 < xs.length && !TRIALS[id].ok(xs.slice(k, k + 3), none))
  const t = trip(g0, id, good, { acts: ['run'] }), bad: TripRecord[] = [trip(g0, id, xs.slice(i, i + 3).map((m) => m.uid), { acts: ['run'] }), { ...t, squad: t.squad.map((e, k) => (k ? e : { ...e, uid: 'nobody' })) }, { ...t, squad: t.squad.map((e) => ({ ...e, lv: 99 })) }, { ...t, foes: [t.foes[0], t.foes[1], { ...t.foes[2], lv: 5 }] }, { ...t, squad: t.squad.slice(0, 2) }, { ...t, n: t.n + 1 }, { ...t, place: t.place === 'plain' ? 'shore' : 'plain' }]
  for (const b of bad) assert.deepEqual(fold([row(b)]).trips.trials, g0.trips.trials)
  assert.equal(fold([row(t)]).trips.trials.tries, 1, 'the same one, as it should be, is a try')
  const W = fixture('week')!; assert.ok(foldGame(buildFacts(read([...W.events, { ...row(t), day: W.today }], W.config, W.today).input)).trips.trials.tries === 0)
})
