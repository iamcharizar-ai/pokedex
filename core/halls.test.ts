// The Arena, the Palace, the Pike and the Pyramid.   node --test core/halls.test.ts
import test from 'node:test'
import assert from 'node:assert/strict'
import { foldGame, type Game } from './fold.ts'
import { underway } from './journey.ts'
import { addDays, type DayFacts, type HabitFact, type ItemUse } from './facts.ts'
import { askOdds, begin, expected, step, type Entrant } from './battle.ts'
import { ARENA_COINS, ARENA_IDS, ARENA_LV, arenaFoes, arenaNumber, ARENAS, HALL_GOLD, hallTier, isLegend, prepared, readArenaNumber, roams, roomOf, ROUNDS, trophyOf, type ArenaId } from './arena.ts'
import { answers, applyFind, ASKS, doorsOf, FINDS, findsOn, HINTS, JUDGE_TURNS, MOOD_IDS, moodOf, PIKE_COINS, POT_KEPT, WAY_IDS, WAYS } from './halls.ts'
import { kitOf } from './moves.ts'
import { readTrip, setupOf, type TripRecord } from './trips.ts'

const V24_START = '2026-12-22', START = '2026-10-03', PILLARS: [string, HabitFact['tag']][] = [['leetcode', 'code'], ['gym', 'fitness'], ['guitar', 'guitar'], ['arbor', 'arbor']]
const full = (day: string, uses: ItemUse[] = []): DayFacts => ({ day, uses, marks: {}, habits: PILLARS.map(([id, tag]) => ({ id, tag, worth: 100, pillar: true, frac: 1, done: true })) })
const BEFORE = Array.from({ length: 80 }, (_, i) => full(addDays(START, i)))
const fold = (uses: ItemUse[]): Game => foldGame(underway([...BEFORE, full(V24_START, uses)], V24_START), { instant: true })
const g0 = fold([]), all = [g0.partner, ...g0.queue, ...g0.graduates]
const as50 = (m: { uid: string; form: string; nature?: { up?: string } }, mood = false): Entrant => ({ uid: m.uid, form: m.form, lv: ARENA_LV, kit: kitOf(m.form, ARENA_LV), ...(mood ? { mood: moodOf(m.uid, m.nature?.up) } : {}) })
const mine = all.filter((m) => !isLegend(m.form)).slice(0, 3)
const use = (t: TripRecord): ItemUse => ({ day: V24_START, item: '', uid: '', what: 'trip', to: JSON.stringify(t) })
const rec = (id: ArenaId, round: number, squad: Entrant[], foes: Entrant[], way: 0 | 1 | 2 = 0, acts: string[] = []): TripRecord => ({ v: 1, n: arenaNumber({ id, run: 0, round }), place: ARENAS[id].place, way, squad, foes, edges: [], acts })
/** Play a record to its end: many ways are tried for the ending asked for. */
function play(t: TripRecord, want: 'won' | 'lost'): TripRecord | null {
  for (let k = 0; k < 80; k++) {
    let b = begin(setupOf(t, true)); const acts: string[] = []
    for (let i = 0; i < 90 && !b.over; i++) {
      const kit = b.team[b.ti].kit.map((id, j) => [j, expected(b, 0, id).dmg * (0.5 + ((k * 7 + i * 3 + j * 5) % 11) / 11)]).sort((x, y) => (want === 'won' ? y[1] - x[1] : x[1] - y[1])).map(([j]) => `m${j}`)
      const a = [...(b.mustSwitch ? [0, 1, 2].map((x) => `s${x}`) : b.setup.rule?.id === 'mood' ? (want === 'won' ? ['o0', 'o2', 'o1'] : ['o1', 'o2', 'o0']) : kit), 'run'].find((x) => step(b, x).ok)!
      acts.push(a); b = step(b, a).next
    }
    if (b.over === want) return { ...t, acts }
  }
  return null
}

test('seven halls, each number its own, and the first three keep theirs', () => {
  assert.equal(ARENA_IDS.length, 7); assert.deepEqual(ARENA_IDS.slice(0, 3), ['tower', 'factory', 'dome'])
  assert.equal(new Set(ARENA_IDS.map((id) => arenaNumber({ id, run: 0, round: 0 }))).size, 7)
  for (const id of ARENA_IDS) assert.deepEqual(readArenaNumber(arenaNumber({ id, run: 12, round: 6 })), { id, run: 12, round: 6 })
})
test('the Arena: after three turns the judges send one away, and nobody is called back', () => {
  const t = rec('arena', 0, mine.map((m) => as50(m)), [{ uid: 'f', form: 'blissey', lv: 90 }, { uid: 'g', form: 'blissey', lv: 90 }])
  let b = begin(setupOf(t, true)); assert.ok(b.judge); assert.equal(step(b, 's1').ok, false)
  let said = 0
  for (let i = 0; i < JUDGE_TURNS; i++) { const s = step(b, ['m0', 'm1', 'm2'].find((a) => step(b, a).ok)!); said += s.beats.filter((x) => x.b === 'judge').length; if (b.team[b.ti].hp <= 0) break; b = s.next }
  assert.equal(said, 1); assert.ok(b.foes[0].hp === 0 || b.team[0].hp === 0); assert.equal(b.judge!.t, 0, 'the next pair starts level')
  assert.equal(b.mustSwitch, false, 'the next one walks out by itself')
})
test('the Arena: hiding loses', () => {
  const b0 = begin(setupOf(rec('arena', 0, [{ uid: 'a', form: 'blissey', lv: 90, kit: ['protect', 'recover'] }, as50(mine[1])], [{ uid: 'f', form: 'blissey', lv: 90 }]), true))
  let b = b0; const seen = []
  for (const a of ['m0', 'm1', 'm0']) { const s = step(b, a); seen.push(...s.beats); b = s.next }
  const v = seen.find((x) => x.b === 'judge'); assert.ok(v && v.b === 'judge'); assert.deepEqual(v.mind, [0, 2])
})
test('the Palace: you ask, and the odds shown are the odds there are', () => {
  for (const m of MOOD_IDS) for (const hurt of [false, true]) for (const a of ASKS) { const p = answers(m, hurt, a, [true, true, true]); assert.ok(Math.abs(p.reduce((x, y) => x + y, 0) - 1) < 1e-9); assert.ok(p[ASKS.indexOf(a)] >= 0.5, 'asking always counts for something') }
  assert.deepEqual(answers('fierce', false, 'guard', [true, false, true])[2] > 0, true)
  const squad = [{ ...as50(mine[0]), mood: 'fierce' as const }], did = { strike: 0, all: 0 }
  let odds = 0
  for (let k = 0; k < 600; k++) { const b = begin({ ...setupOf(rec('palace', 0, squad, [{ uid: 'f', form: 'blissey', lv: 50 }]), true), seed: `p${k}` }); odds = askOdds(b, 'guard')[1]; const s = step(b, 'o1'); if (!s.ok) return; did.all++; if (!s.beats.some((x) => x.b === 'own')) did.strike++ }
  assert.ok(Math.abs(did.strike / did.all - odds) < 0.07, `${did.strike / did.all} against ${odds}`)
  const b = begin(setupOf(rec('palace', 0, squad, [{ uid: 'f', form: 'blissey', lv: 50 }]), true)); assert.equal(step(b, 'm0').ok, false, 'no choosing a move')
})
test('the Palace takes tempers, no other hall does', () => {
  const foes = arenaFoes({ id: 'palace', run: 0, round: 0 }), plain = rec('palace', 0, mine.map((m) => as50(m, true)), foes, 0, ['o0', 'run'])
  assert.equal(fold([use(plain)]).trips.arena.palace.run, 1)
  assert.equal(fold([use({ ...plain, squad: mine.map((m) => as50(m)) })]).trips.arena.palace.run, 0)
})
test('the Pike: every hint is true, there is always someone and maybe nobody, and no draught before the last', () => {
  const kinds = new Map<string, number>()
  for (let run = 0; run < 200; run++) for (let r = 0; r < ROUNDS - 1; r++) {
    const d = doorsOf(run, r); assert.equal(d.length, 3)
    for (const x of d) { assert.ok(HINTS[x.hint].could.includes(x.kind)); kinds.set(x.kind, (kinds.get(x.kind) ?? 0) + 1) }
    assert.ok(d.some((x) => x.hint === 'steps')); assert.ok(d.some((x) => x.hint !== 'steps')); if (r === 5) assert.ok(d.every((x) => x.hint !== 'draught'))
  }
  assert.equal(kinds.size, 6)
})
test('the Pike: a room with nobody in it changes the three, and only as it says', () => {
  const squad = mine.map((m) => as50(m))
  // a first hall with each kind of quiet room is looked for by run; the fold only ever asks about run 0
  const d = doorsOf(0, 0), w = d.findIndex((x) => ['rest', 'ail', 'gift', 'skip'].includes(x.kind)) as 0 | 1 | 2
  assert.ok(w >= 0, 'the first hall of the first run has a quiet door')
  const g = fold([use(rec('pike', 0, squad, [], w))]), s = g.trips.arena.pike, k = d[w].kind
  assert.equal(s.round, k === 'skip' ? 2 : 1); assert.equal(g.trips.bank, g0.trips.bank - 1); assert.equal(g.wallet.coins - g0.wallet.coins, k === 'gift' ? PIKE_COINS : 0)
  if (k === 'ail') { assert.ok(s.squad!.every((e) => e.hp! < 1)); assert.ok(s.squad![0].st) }
  // the same room twice (two phones, or sent again) is one room
  assert.deepEqual(fold([use(rec('pike', 0, squad, [], w)), use(rec('pike', 0, squad, [], w))]).trips.arena.pike, s)
  // and nobody walks on better than they are
  if (k === 'ail') { const r = roomOf({ id: 'pike', run: 0, round: 1 }, 0)!; assert.equal(fold([use(rec('pike', 0, squad, [], w)), use(rec('pike', 1, squad, r.foes, 0))]).trips.arena.pike.round, 1) }
})
test('the Pyramid: health, finds and the pot go down with you; climbing out keeps it, falling halves it', () => {
  const squad = mine.map((m) => as50(m)), k = { id: 'pyramid' as const, run: 0, round: 0 }
  let t: TripRecord | null = null, way = 1 as 0 | 1 | 2
  for (const w of [1, 2, 0] as const) { t = play(rec('pyramid', 0, squad, roomOf(k, w)!.foes, w), 'won'); if (t) { way = w; break } }
  assert.ok(t); const g = fold([use(t)]), s = g.trips.arena.pyramid, w = WAY_IDS[way]
  assert.equal(s.round, 1); assert.equal(s.pot, WAYS[w].pay); assert.deepEqual(s.pack, findsOn(0, 0, w)); assert.equal(g.wallet.coins, g0.wallet.coins, 'nothing is paid down there')
  const out: TripRecord = { ...rec('pyramid', 1, s.squad!, [], 0, ['out']) }
  const o = fold([use(t), use(out), use(out)]); assert.equal(o.wallet.coins - g0.wallet.coins, WAYS[w].pay); assert.deepEqual([o.trips.arena.pyramid.run, o.trips.arena.pyramid.round, o.trips.arena.pyramid.pot], [1, 0, undefined])
  const fell = play(rec('pyramid', 1, s.squad!, roomOf({ ...k, round: 1 }, 2)!.foes, 2), 'lost')
  if (fell) { const f = fold([use(t), use(fell)]); assert.equal(f.wallet.coins - g0.wallet.coins, Math.floor(WAYS[w].pay * POT_KEPT)); assert.equal(f.trips.arena.pyramid.best, 1) }
  // climbing out before the first floor is nothing
  assert.equal(fold([use(rec('pyramid', 0, squad, [], 0, ['out']))]).trips.arena.pyramid.run, 0)
})
test('what is found works once, on whom it can', () => {
  const e = { uid: 'a', hp: 0.4, st: 'burn' as const }
  assert.deepEqual(applyFind(e, 'salve'), { uid: 'a', hp: 0.9, st: 'burn' }); assert.deepEqual(applyFind(e, 'balm'), { uid: 'a', hp: 0.65 }); assert.equal(applyFind(e, 'tonic'), null); assert.deepEqual(applyFind({ uid: 'a', hp: 0 }, 'tonic'), { uid: 'a', hp: 0.5 }); assert.equal(applyFind({ uid: 'a' }, 'salve'), null)
  const s = { ...g0.trips.arena.pyramid, squad: mine.map((m) => ({ ...as50(m), hp: 0.2 })), pack: ['salve' as const] }
  assert.equal(prepared(s, [['salve', mine[0].uid]])!.pack.length, 0); assert.equal(prepared(s, [['salve', mine[0].uid], ['salve', mine[1].uid]]), null); assert.equal(Object.keys(FINDS).length, 3)
})
test('silver, then a harder hall, then gold', () => {
  assert.deepEqual([0, 1, 2, 5].map((clears) => trophyOf({ clears })), [null, 'silver', 'gold', 'gold']); assert.deepEqual([0, 1, 4].map((clears) => hallTier({ clears })), [0, 1, 1]); assert.ok(HALL_GOLD > 0 && ARENA_COINS > 0)
  for (const id of ARENA_IDS.filter((x) => !roams(x))) assert.notDeepEqual(arenaFoes({ id, run: 0, round: 6 }), arenaFoes({ id, run: 0, round: 6 }, 1))
})
test('a record that is not one is turned away', () => {
  const ok = rec('pike', 0, mine.map((m) => as50(m)), [])
  const bad = (over: object, squad: object = {}) => readTrip(JSON.stringify({ ...ok, ...over, squad: ok.squad.map((e) => ({ ...e, ...squad })) }))
  assert.ok(bad({})); assert.equal(bad({}, { hp: 2 }), null); assert.equal(bad({}, { st: 'gone' }), null); assert.equal(bad({}, { mood: 'cross' }), null); assert.equal(bad({ use: 'salve' }), null)
})
