// The players the plan asks for (section 90), as whole histories: nobody is left out, nobody is punished, and nothing is ever paid or lost twice.
//   node --test core/scenarios.test.ts
import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { fixture } from '../src/lib/fixtures.ts'
import { ingest } from '../src/lib/ingest.ts'
import type { LedgerEvent } from '../src/linked/arbor-model.ts'
import { ARENA_IDS, arenaFoes, arenaNumber, ARENAS, rentals, roomOf } from './arena.ts'
import { BERRY_OF, rng } from './economy.ts'
import { addDays, buildFacts, type DayFacts, type HabitFact, type ItemUse } from './facts.ts'
import { foldGame, type Game } from './fold.ts'
import { gymFoes, gymPlace, gymLeader, readGymNumber } from './gymfight.ts'
import { underway } from './journey.ts'
import { kitOf } from './moves.ts'
import { levelOf } from './rules.ts'
import { giantOf, raidFoe, raidNumber, denPlace } from './raid.ts'
import { leadsOf, PLACE_IDS } from './trips.ts'
import { TOWN_IDS, favourId } from './towns.ts'

const START = '2026-10-03', D0 = '2026-12-22'
const TAGS: [string, HabitFact['tag'], boolean][] = [['leetcode', 'code', true], ['gym', 'fitness', true], ['guitar', 'guitar', true], ['arbor', 'arbor', true], ...Array.from({ length: 8 }, (_, i) => [`chore${i}`, 'routine', false] as [string, HabitFact['tag'], boolean])]
const day = (d: string, does: (id: string) => boolean, body?: object, uses: ItemUse[] = []): DayFacts => ({ day: d, uses, marks: {}, habits: TAGS.map(([id, tag, pillar]) => ({ id, tag, worth: pillar ? 100 : 20, pillar, frac: does(id) ? 1 : 0, done: does(id) })), ...(body ? { body: body as DayFacts['body'] } : {}) })
const life = (n: number, does: (id: string, i: number) => boolean, body?: (i: number) => object | undefined, from = 0): DayFacts[] => Array.from({ length: n }, (_, i) => day(addDays(START, from + i), (id) => does(id, i), body?.(i)))
const play = (days: DayFacts[]): Game => foldGame(underway(days, D0), { instant: true })
const all = (g: Game) => [g.partner, ...g.queue, ...g.graduates]
const N = 80 // the days before the journey; more are after it

test('somebody brand new: a partner, three trips, a place to go, and nothing owed', () => {
  const g = foldGame(underway([day(D0, () => false)], D0), { instant: true })
  assert.equal(g.trips.on, true); assert.ok(g.trips.bank >= 3); assert.ok(g.trips.open.includes('meadow')); assert.equal(all(g).length, 1); assert.ok(g.wallet.coins >= 0); assert.ok(TOWN_IDS.every((t) => g.trips.towns[t].now))
})
const KINDS: [string, (id: string, i: number) => boolean, ((i: number) => object | undefined)?][] = [
  ['only strength', (id, i) => id === 'gym' && i % 2 === 0], ['only cardio', () => false, (i) => (i % 2 ? { cardioMin: 30, steps: 6500 } : { steps: 3000 })], ['only guitar', (id, i) => id === 'guitar' && i % 7 < 5], ['only the small habits', (id, i) => id.startsWith('chore') && i % 5 < 4],
]
for (const [name, does, body] of KINDS) test(`${name}: trips, levels and company all the same`, () => {
  const g = play(life(N + 40, does, body)), quiet = play(life(N + 40, () => false))
  assert.ok(g.trips.bank > 0, 'there is a trip to make'); assert.ok(g.partner.xp > quiet.partner.xp || g.graduates.length > quiet.graduates.length || g.trips.bank > quiet.trips.bank, 'and it is worth something')
  assert.ok(g.trips.night, 'the night leaves something too'); if (name === 'only cardio') assert.ok(g.trips.wind.bank > 0, 'cardio has its own use')
})
test('no watch, no sleep, no steps: nothing is taken for it', () => {
  const does = (id: string, i: number) => i % 3 !== 2 && (id === 'leetcode' || id.startsWith('chore')), none = play(life(N + 30, does)), poor = play(life(N + 30, does, () => ({ sleepScore: 38, steps: 900 })))
  assert.ok(none.partner.xp >= poor.partner.xp); assert.ok(none.trips.bank >= poor.trips.bank); assert.ok(none.wallet.coins >= poor.wallet.coins * 0.98)
})
test('back after thirty days: everything earned is there, and the bag is not empty', () => {
  const worked = life(N + 20, (id, i) => id !== 'arbor' || i % 2 === 0), g0 = play(worked), g = play([...worked, ...life(30, () => false, undefined, N + 20)])
  const was = new Map(all(g0).map((m) => [m.uid, m.xp]))
  for (const [uid, xp] of was) { const m = all(g).find((x) => x.uid === uid); assert.ok(m, `${uid} is still here`); assert.ok(levelOf(m!.xp) >= levelOf(xp), 'no level lost') }
  assert.ok(g.trips.badges >= g0.trips.badges); assert.ok(g.wallet.coins >= g0.wallet.coins); assert.ok(g.wallet.gems >= g0.wallet.gems); assert.ok(g.trips.bank >= g0.trips.bank || g.trips.bank >= 3)
  for (const [id, n] of Object.entries(g0.inv)) assert.ok((g.inv[id] ?? 0) >= n, `${id} is still in the Bag`)
})
test('a rest day in a hard week costs nothing', () => {
  const hard = life(N + 14, () => true), rest = hard.map((d, i) => (i === N + 9 ? day(d.day, (id) => id.startsWith('chore')) : d)), a = play(hard), b = play(rest)
  assert.equal(b.trips.badges, a.trips.badges); assert.ok(all(b).length >= all(a).length - 1); assert.ok(b.graduates.length >= a.graduates.length - 1)
})

// ── anything at all, in any order, from two phones ──
const uids = (g: Game) => all(g).map((m) => m.uid)
function sane(g: Game, why: string): void {
  for (const [id, n] of Object.entries(g.inv)) assert.ok(n >= 0 && Number.isInteger(n), `${why}: ${n} ${id}`)
  assert.ok(g.wallet.coins >= 0 && g.wallet.gems >= 0, `${why}: ${g.wallet.coins} coins, ${g.wallet.gems} gems`); assert.equal(new Set(uids(g)).size, uids(g).length, `${why}: two with one name`)
  assert.equal(new Set(g.trips.log.map((l) => l.n)).size, g.trips.log.length, `${why}: one trip counted twice`); assert.equal(new Set(g.held.map((h) => h.key)).size, g.held.length, `${why}: one reward held twice`)
  for (const m of all(g)) assert.ok(Number.isFinite(m.xp) && m.xp >= 0, `${why}: ${m.form} has ${m.xp} XP`)
}
/** Something a hurried or confused player (or an old phone) could send, some of it nonsense. */
function chaos(g: Game, r: () => number): ItemUse {
  const pick = <T,>(a: readonly T[]): T => a[Math.floor(r() * a.length)], m = pick(all(g)), k = Math.floor(r() * 12), as = (x: { uid: string; form: string; xp: number }) => ({ uid: x.uid, form: x.form, lv: Math.min(100, levelOf(x.xp)) }), acts = Array.from({ length: Math.floor(r() * 24) }, () => pick(['m0', 'm1', 'm2', 'm3', 's0', 's1', 's2', 'g0', 'g1.1', 'd0', 'o0', 'o1', 'b:poke-ball', 'b:ultra-ball', 'b:master-ball', 'e:oran-berry', 'run', 'x']))
  const trip = (t: object): ItemUse => ({ day: '', item: '', uid: '', what: 'trip', to: JSON.stringify({ v: 1, edges: [], acts, squad: [as(m)], way: pick([0, 1, 2]), ...t }) })
  if (k <= 2) { const place = pick(PLACE_IDS), n = g.trips.n + (r() < 0.2 ? -1 : 0), l = pick(leadsOf(place, n, { regions: g.regions, badges: g.trips.badges, own: () => false, best: g.trips.best })); return trip({ n, place, foes: l.foes, way: Math.floor(r() * 3) }) }
  if (k === 3) { const id = pick(ARENA_IDS), s = g.trips.arena[id], key = { id, run: s.run, round: s.round }, way = Math.floor(r() * 3), foes = id === 'pike' || id === 'pyramid' ? roomOf(key, way)?.foes ?? [] : arenaFoes(key), three = s.squad ?? (id === 'factory' ? rentals(s.run).slice(0, 3) : all(g).slice(0, 3).map((x) => ({ uid: x.uid, form: x.form, lv: 50, kit: kitOf(x.form, 50) }))); return trip({ n: arenaNumber(key), place: ARENAS[id].place, foes, way: id === 'pike' || id === 'pyramid' ? way : 0, squad: three, ...(r() < 0.1 ? { acts: ['out'], foes: [] } : {}) }) }
  if (k === 4 && g.league.n) { const key = readGymNumber(g.league.n), l = key && gymLeader(key); if (key && l) return trip({ n: g.league.n, place: gymPlace(l), way: 0, foes: gymFoes(key, g.trips.best, 0) }) }
  if (k === 5) { const x = g.trips.raid; return trip({ n: raidNumber(g.today.day, x.stars, x.tries), place: denPlace(giantOf(x.week)), way: 0, foes: [raidFoe({ week: x.week, star: Math.min(2, x.stars) }, g.trips.best)] }) }
  if (k === 6) { const f = g.trips.towns[pick(TOWN_IDS)].now; return { day: '', item: '', uid: '', what: 'favour', to: f ? favourId(f) : 'dewfall:99' } }
  if (k === 7) return { day: '', item: pick(Object.values(BERRY_OF)), uid: m.uid, what: 'feed' }
  if (k === 8) return { day: '', item: pick(['great-ball', 'rare-candy', 'chest', 'fire-stone', 'ultra-ball']), uid: '', what: 'buy', to: pick(['mart', 'rare', '']) }
  if (k === 9) return { day: '', item: '', uid: '', what: pick(['harvest', 'picnic', 'quest', 'forge', 'preset']), to: pick(Object.values(BERRY_OF)) }
  if (k === 10) return { day: '', item: 'rare-candy', uid: m.uid, what: 'candy' }
  return { day: '', item: pick(['oran-berry', 'rare-candy', 'nothing']), uid: 'nobody', what: pick(['evolve', 'hold', 'nick', 'gone']), to: 'x' }
}
for (const seed of ['one', 'two', 'three', 'four']) test(`whatever is sent, sent twice or late: nothing below nothing, nobody twice (${seed})`, () => {
  const r = rng(`chaos:${seed}`), base = life(N, (id, i) => (i + id.length) % 5 !== 0)
  const later = Array.from({ length: 6 }, (_, i) => day(addDays(D0, i), (id) => (i + id.length) % 4 !== 0, { steps: 11000, waterMl: 500, foodLogged: 1, sleepScore: 80 })), until = (i: number) => [...base, ...later.slice(0, i + 1)]
  let last: Game | null = null
  for (let i = 0; i < later.length; i++) for (let n = 0; n < 9; n++) { const u = { ...chaos(last ?? play(until(i)), r), day: later[i].day }; later[i].uses = [...(later[i].uses ?? []), u, ...(r() < 0.3 ? [u] : [])]; last = play(until(i)); sane(last, `day ${i + 1}, act ${n + 1}, ${u.what}`) }
  assert.ok(last!.trips.log.length > 3, 'and things did happen'); assert.ok(JSON.stringify(play(until(5))) === JSON.stringify(last), 'the same again')
})
test('a ledger read in any order is one game, even when several rows went up together', () => {
  const f = fixture('lair')!, r = rng('order'), fold = (e: LedgerEvent[]) => createHash('sha256').update(JSON.stringify(foldGame(buildFacts(ingest(e, f.config, f.today))))).digest('hex'), stamped = f.events.map((e, i) => ({ ...e, id: `r${String((i * 7919) % 99991).padStart(5, '0')}`, inserted_at: e.type === 'item_use' ? `${e.at.slice(0, 13)}:01:00.000Z` : e.at })) as LedgerEvent[], mixed = [...stamped]
  for (let i = mixed.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [mixed[i], mixed[j]] = [mixed[j], mixed[i]] }
  // a whole pull (by time, then id), what an open phone had (by the server's stamp, then id), and no order at all
  const by = (key: 'at' | 'inserted_at') => [...stamped].sort((a, b) => ((a[key] ?? '') < (b[key] ?? '') ? -1 : (a[key] ?? '') > (b[key] ?? '') ? 1 : (a.id ?? '') < (b.id ?? '') ? -1 : 1))
  assert.equal(fold(by('at')), fold(by('inserted_at'))); assert.equal(fold(by('at')), fold(mixed))
})
