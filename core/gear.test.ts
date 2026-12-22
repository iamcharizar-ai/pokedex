// Held items in battle, and teams with a name.   node --test core/gear.test.ts
import test from 'node:test'
import assert from 'node:assert/strict'
import { foldGame, type Game } from './fold.ts'
import { addDays, type DayFacts, type HabitFact, type ItemUse } from './facts.ts'
import { begin, expected, step, type Battle, type Entrant, type Setup } from './battle.ts'
import { GEAR_IDS, readPreset } from './gear.ts'
import { HELD_V22 } from './economy.ts'
import { underway } from './journey.ts'
import { leadsOf, setupOf, type TripRecord } from './trips.ts'
import { levelOf } from './rules.ts'

const FROM = '2026-12-22', START = '2026-10-03'
const P: [string, HabitFact['tag']][] = [['leetcode', 'code'], ['gym', 'fitness'], ['guitar', 'guitar'], ['arbor', 'arbor']]
const full = (day: string, uses: ItemUse[] = []): DayFacts => ({ day, uses, marks: {}, habits: P.map(([id, tag]) => ({ id, tag, worth: 100, pillar: true, frac: 1, done: true })) })
const BEFORE = Array.from({ length: 80 }, (_, i) => full(addDays(START, i)))
const fold = (uses: ItemUse[], from: string | null = FROM): Game => foldGame(underway([...BEFORE, full(FROM, uses)], from), { instant: true })
const u = (what: string, uid = '', to = '', item = ''): ItemUse => ({ day: FROM, what, uid, to, item })
const all = (g: Game) => [g.partner, ...g.queue, ...g.graduates], at = (g: Game, uid: string) => all(g).find((m) => m.uid === uid)!
const BELT = u('buy', '', 'rare', 'expert-belt'), g0 = fold([BELT]), [a, b] = [...g0.queue, ...g0.graduates].map((m) => m.uid)
test('the test game can buy a belt, and everything sold to hold does something in battle', () => {
  assert.equal(g0.inv['expert-belt'], 1)
  assert.deepEqual([...GEAR_IDS].sort(), Object.keys(HELD_V22).sort())
})
test('anyone holds it, one at a time, and it is never two things', () => {
  const g = fold([BELT, u('equip', a, 'expert-belt')])
  assert.equal(at(g, a).held, 'expert-belt'); assert.equal(g.inv['expert-belt'] ?? 0, 0)
  const moved = fold([BELT, u('equip', a, 'expert-belt'), u('equip', b, 'expert-belt')])
  assert.equal(at(moved, a).held, undefined); assert.equal(at(moved, b).held, 'expert-belt'); assert.equal(moved.inv['expert-belt'] ?? 0, 0)
  const back = fold([BELT, u('equip', a, 'expert-belt'), u('equip', a), u('equip', a)])
  assert.equal(at(back, a).held, undefined); assert.equal(back.inv['expert-belt'], 1)
  // bought again while it is held: it is theirs already
  assert.equal(fold([BELT, u('equip', a, 'expert-belt'), BELT]).wallet.gems, g.wallet.gems)
  // twice from two devices, something nobody has, something that is not to hold, a stranger
  for (const more of [u('equip', a, 'expert-belt'), u('equip', b, 'lucky-egg'), u('equip', b, 'great-ball'), u('equip', 'nobody', 'expert-belt')]) assert.deepEqual(all(fold([BELT, u('equip', a, 'expert-belt'), more])).map((m) => m.held), all(g).map((m) => m.held))
  assert.deepEqual(all(fold([BELT, u('equip', a, 'expert-belt')], null)).map((m) => m.held), all(fold([BELT], null)).map((m) => m.held), 'before the journey only the partner holds')
})

// ── what each does ──
const E = (form: string, lv: number, gear?: string): Entrant => ({ uid: form + (gear ?? ''), form, lv, ...(gear ? { gear } : {}) })
const S = (me: Entrant, foe: Entrant, o: Partial<Setup> = {}): Setup => ({ kind: 'trainer', seed: 's', foes: [foe], squad: [me], edges: [], ...o })
const run = (s: Setup, act: string, n = 12): { b: Battle; beats: ReturnType<typeof step>['beats'] } => { let x = begin(s); const beats = []; for (let i = 0; i < n && !x.over; i++) { const r = step(x, act); x = r.next; beats.push(...r.beats) } return { b: x, beats } }
test('Expert Belt: only what is super effective, a fifth harder', () => {
  const hit = (g: string | undefined, foe: string) => expected(begin(S(E('charizard', 50, g), E(foe, 50))), 0, 'ember').dmg
  assert.ok(Math.abs(hit('expert-belt', 'venusaur') / hit(undefined, 'venusaur') - 1.2) < 0.03)
  assert.equal(hit('expert-belt', 'raticate'), hit(undefined, 'raticate'))
})
test('Lucky Punch: more criticals, over many fights', () => {
  const crits = (g?: string) => { let n = 0; for (let i = 0; i < 160; i++) n += step(begin(S(E('snorlax', 50, g), E('snorlax', 50), { seed: `c${i}` })), 'm0').beats.filter((x) => x.b === 'hit' && x.who === 1 && x.crit).length; return n }
  assert.ok(crits('lucky-punch') > crits() * 1.8, `${crits('lucky-punch')} against ${crits()}`)
})
test('Everstone: tougher while it can still grow, and nothing once it cannot', () => {
  const def = (form: string, g?: string) => begin(S(E(form, 40, g), E('snorlax', 40))).team[0].def
  assert.ok(def('pikachu', 'everstone') > def('pikachu') * 1.25)
  assert.equal(def('raichu', 'everstone'), def('raichu'))
})
test('Rocky Helmet: whoever strikes it pays, and it can end a fight', () => {
  const guard = begin(S(E('snorlax', 60, 'rocky-helmet'), E('raticate', 30))), id = guard.team[0].kit.indexOf('protect'), r = run(S(E('snorlax', 60, 'rocky-helmet'), E('raticate', 30)), 'm2', 30)
  assert.ok(id >= 0)
  assert.ok(r.beats.some((x, i) => x.b === 'hit' && x.who === 1 && r.beats[i - 1]?.b === 'hit'))
  const wild = run(S(E('snorlax', 60, 'rocky-helmet'), E('raticate', 5), { kind: 'wild', rarity: 'C' }), 'm2', 30)
  assert.ok(wild.b.foes[0].hp >= 1, 'a wild one is worn out, never knocked out')
})
test('Old Charm: the first condition slides off, the second does not', () => {
  let seen = 0
  for (let i = 0; i < 80 && !seen; i++) {
    const r = run(S(E('snorlax', 60, 'old-charm'), E('vileplume', 40), { seed: `h${i}` }), 'm2', 24), off = r.beats.findIndex((x) => x.b === 'say'), on = r.beats.findIndex((x) => x.b === 'status' && x.who === 0)
    if (off >= 0 && on >= 0) { assert.ok(off < on); seen++ } else assert.ok(on < 0, 'never the first')
    assert.ok(r.beats.filter((x) => x.b === 'say').length <= 1)
  }
  assert.ok(seen)
})
test('Lucky Egg, Soothe Bell and Amulet Coin pay in the fold, from what was held as it went in', () => {
  let n = 0; while (leadsOf('meadow', n, { regions: 1, badges: 0, own: () => false, best: 9 })[2].kind !== 'trainer') n++
  const m = [...g0.queue].sort((x, y) => x.xp - y.xp)[0]
  const go = (gear?: string): TripRecord => {
    const lead = leadsOf('meadow', n, { regions: 1, badges: 0, own: () => false, best: 9 })[2], t: TripRecord = { v: 1, n, place: 'meadow', way: 2, squad: [{ uid: m.uid, form: 'mewtwo', lv: 90, ...(gear ? { gear } : {}) }], foes: lead.foes, edges: [], acts: [] }
    let x = begin(setupOf(t, true)); while (!x.over) { t.acts.push('m0'); x = step(x, 'm0').next } return t
  }
  const pay = (gear?: string) => { const g = fold([u('trip', '', JSON.stringify(go(gear)))]), w = at(g, m.uid), was = at(fold([]), m.uid); return { xp: w.xp - was.xp, hearts: (w.fed ?? 0) - (was.fed ?? 0), coins: g.trips.log.at(-1)!.coins!, lv: levelOf(w.xp) } }
  const plain = pay()
  assert.ok(Math.abs(pay('lucky-egg').xp / plain.xp - 1.5) < 0.02)
  assert.equal(pay('soothe-bell').hearts, plain.hearts + 2)
  assert.equal(pay('amulet-coin').coins, Math.round(plain.coins * 1.5))
})

test('teams with a name are kept, changed and cleared, and only of Pokemon there are', () => {
  const save = (i: number, name: string, uids: string[]) => u('preset', '', JSON.stringify({ i, name, uids }))
  const g = fold([save(2, ' Rain  ', [a, b]), save(0, '', [b, 'ghost']), save(2, 'Storm', [b, a, b])])
  assert.deepEqual(g.presets, [{ i: 0, name: 'Team 1', uids: [b] }, { i: 2, name: 'Storm', uids: [b, a] }])
  assert.deepEqual(fold([save(1, 'x', [a]), save(1, 'x', [])]).presets, [])
  assert.deepEqual(fold([save(1, 'x', [a])], null).presets, [])
  for (const bad of ['', '{}', '{"i":9,"name":"x","uids":[]}', '{"i":0,"name":"x","uids":[1]}', undefined]) assert.equal(readPreset(bad), null)
})
