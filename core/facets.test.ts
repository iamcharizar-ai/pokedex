// A Mega Stone built one facet at a time.   node --test core/facets.test.ts
import test from 'node:test'
import assert from 'node:assert/strict'
import { foldGame, type Game } from './fold.ts'
import { addDays, type DayFacts, type HabitFact, type ItemUse } from './facts.ts'
import { BERRY_OF, COMET_SHARD, FORGE_COINS, SHARDS } from './economy.ts'
import { recipeOf } from './v23.ts'
import { SPECIES } from './species.ts'
import { HEART_CAP } from './rules.ts'
import { V24_START, setV24Start } from './trips.ts'
import { FACETS, facetKey, facetsFull, facetTakes, placeFor, readFacet } from './facets.ts'

const WAS = V24_START
/** Seven months of full days: the Key Stone, trained Best Friends with a Mega, coins and shards of every colour, as the rules pay them. */
const START = '2026-10-03', N = 240
const PILLARS: [string, HabitFact['tag']][] = [['leetcode', 'code'], ['gym', 'fitness'], ['guitar', 'guitar'], ['arbor', 'arbor']]
const full = (day: string): DayFacts => ({ day, uses: [], marks: { workouts: 1 }, habits: [...PILLARS.map(([id, tag]) => ({ id, tag, worth: 100, pillar: true, frac: 1, done: true })), ...Array.from({ length: 6 }, (_, i) => ({ id: `c${i}`, tag: 'routine' as const, worth: 10, pillar: false, frac: 1, done: true }))] })
// every berry the work drops goes to the starter, so it is a Best Friend by the end, as it would be for someone who feeds one
const starter = foldGame([full(START)], { instant: true }).partner.uid
const BASE = Array.from({ length: N }, (_, i) => { const d = full(addDays(START, i)); if (i < N - 1) d.uses = Object.values(BERRY_OF).map((item) => ({ day: d.day, what: 'feed', item, uid: starter })); return d })
const LAST = BASE[N - 1].day
let games = 0
const fold = (uses: ItemUse[], days = BASE): Game => { games++; return foldGame([...days.slice(0, -1), { ...days[days.length - 1], uses }], { instant: true }) }
const use = (what: string, uid: string, to: string, item = ''): ItemUse => ({ day: LAST, what, uid, to, item })
const held = (g: Game) => Object.fromEntries([...SHARDS, COMET_SHARD].map((k) => [k, g.inv[k] ?? 0]))
const total = (g: Game) => Object.values(held(g)).reduce((a, b) => a + b, 0)
const all = (g: Game) => [g.partner, ...g.queue, ...g.graduates]

const g0 = fold([])
const ready = all(g0).flatMap((m) => (SPECIES[m.form].m ?? []).filter((f) => !m.megas?.includes(f)).map((mega) => ({ m, mega })))
  .find(({ m, mega }) => m.graduated && (m.together ?? 0) + (m.fed ?? 0) >= HEART_CAP && recipeOf(mega).every((k, i, r) => (g0.inv[k] ?? 0) >= r.filter((x) => x === k).length))!
test('the made-up game has what these tests need', () => {
  assert.ok(ready, 'a trained Best Friend whose stone can be made')
  assert.ok(g0.keyStone && g0.wallet.coins >= FORGE_COINS)
})
const { uid } = ready.m, mega = ready.mega, recipe = recipeOf(mega)
const set = (i: number, item = recipe[i]) => use('facet', uid, facetKey(mega, i), item)
const mine = (g: Game) => all(g).find((m) => m.uid === uid)!

test('a facet key names one place of one stone', () => {
  assert.deepEqual(readFacet('charizard-megax#2'), { mega: 'charizard-megax', place: 2 })
  for (const bad of ['', 'charizard-megax', 'charizard-megax#3', 'x#-1', '#1', undefined]) assert.equal(readFacet(bad), null)
  assert.equal(facetTakes(mega, 0, COMET_SHARD), true)
  assert.equal(facetTakes(mega, 0, recipe[0]), true)
  assert.equal(facetTakes(mega, 0, SHARDS.find((k) => !recipe.includes(k)) ?? 'x'), false)
})

test('a shard set in a stone leaves the Bag at once, and stays set', () => {
  const g = fold([set(0)])
  assert.equal(g.inv[recipe[0]], g0.inv[recipe[0]] - 1)
  assert.deepEqual(mine(g).facets![mega].map((f) => f?.kind ?? null), [recipe[0], null, null])
  // tomorrow it is still there
  const later = foldGame([...BASE.slice(0, -1), { ...BASE[N - 1], uses: [set(0)] }, full(addDays(LAST, 1))], { instant: true })
  assert.equal(mine(later).facets![mega][0]!.day, LAST)
})

test('the same place twice (a double tap, two devices) takes one shard', () => {
  const once = fold([set(0)])
  assert.deepEqual(held(fold([set(0), set(0)])), held(once))
  assert.deepEqual(held(fold([set(0), set(0, COMET_SHARD)])), held(once), 'whatever the second one was')
})

test('one shard cannot be in two stones: the second finds the Bag empty', () => {
  const k = recipe[0], n = g0.inv[k], others = all(g0).flatMap((m) => (SPECIES[m.form].m ?? []).filter((f) => !m.megas?.includes(f)).flatMap((f) => recipeOf(f).flatMap((c, i) => (c === k ? [use('facet', m.uid, facetKey(f, i), k)] : []))))
  const g = fold(others)
  const inStones = all(g).flatMap((m) => Object.values(m.facets ?? {}).flat()).filter((f) => f?.kind === k).length
  assert.equal(inStones + g.inv[k], n, 'every one of them is in one place')
  assert.ok(g.inv[k] >= 0)
})

test('taken back, it is the same shard in the Bag, and the place is open again', () => {
  const g = fold([set(0), use('unfacet', uid, facetKey(mega, 0))])
  assert.deepEqual(held(g), held(g0))
  assert.equal(mine(g).facets, undefined)
  assert.deepEqual(held(fold([use('unfacet', uid, facetKey(mega, 0))])), held(g0), 'an empty place gives nothing')
  assert.equal(facetsFull(mine(fold([set(0), use('unfacet', uid, facetKey(mega, 0)), set(0), set(1), set(2)])).facets![mega]), true)
})

test('forging takes the fee and nothing more from the Bag; the stone is theirs for good, with its record', () => {
  const built = fold([set(0), set(1), set(2)]), g = fold([set(0), set(1), set(2), use('forge', uid, mega)])
  assert.ok(mine(g).megas!.includes(mega))
  assert.equal(mine(g).facets, undefined)
  assert.deepEqual(held(g), held(built))
  assert.equal(total(g), total(g0) - FACETS)
  assert.equal(g.wallet.coins, built.wallet.coins - FORGE_COINS)
  assert.deepEqual(mine(g).forged![mega], { day: LAST, parts: recipe.map((kind) => ({ kind, day: LAST })) })
  // sent twice, or a facet or a take-back that arrives late from another device: nothing changes hands again
  const late = fold([set(0), set(1), set(2), use('forge', uid, mega), use('forge', uid, mega), set(0), use('unfacet', uid, facetKey(mega, 1))])
  assert.deepEqual([held(late), late.wallet.coins, mine(late).megas], [held(g), g.wallet.coins, mine(g).megas])
})

test('an unfinished stone is not forged, and nothing is taken for trying', () => {
  const g = fold([set(0), set(1), use('forge', uid, mega)])
  assert.ok(!mine(g).megas?.includes(mega))
  assert.equal(g.wallet.coins, g0.wallet.coins)
  assert.equal(mine(g).facets![mega].filter(Boolean).length, 2)
})

test('the old altar’s way still forges, and gives back what had been set', () => {
  const g = fold([set(0), use('forge', uid, mega, recipe.join(','))])
  if ((g0.inv[recipe[0]] ?? 0) > recipe.filter((k) => k === recipe[0]).length) {
    assert.ok(mine(g).megas!.includes(mega))
    assert.equal(total(g), total(g0) - FACETS, 'three shards for one stone, whichever way')
    assert.equal(mine(g).facets, undefined)
  } else assert.equal(total(g), total(g0) - 1)
})

test('stones and Pokemon from before version 24 are untouched, and before it a facet is nothing', () => {
  assert.deepEqual(all(fold([set(0)])).map((m) => [m.uid, m.megas]), all(g0).map((m) => [m.uid, m.megas]))
  setV24Start('2099-01-01')
  try { assert.deepEqual(held(fold([set(0), set(1)])), held(fold([]))) } finally { setV24Start(WAS) }
})

test('nonsense is passed over: a stranger, someone else’s Mega, a colour that does not fit', () => {
  const wrong = SHARDS.find((k) => k !== recipe[0])!
  for (const u of [use('facet', 'nobody', facetKey(mega, 0), recipe[0]), use('facet', uid, facetKey('mewtwo-megax', 0), recipe[0]), use('facet', uid, mega, recipe[0]), set(0, 'master-ball'), ...(recipe[0] === wrong ? [] : [set(0, wrong)])])
    assert.deepEqual(held(fold([u])), held(g0), JSON.stringify(u))
  assert.equal(placeFor(mega, undefined, recipe[0]), recipe.indexOf(recipe[0]))
  assert.ok(games < 60)
})
