// Where the next shard comes from (src/world/forge/sources.ts): what is said is true, open, and nearest first.   node --test tools/forge-sources.test.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import { fixture, freshFixture } from '../src/lib/fixtures.ts'
import { ingest } from '../src/lib/ingest.ts'
import { buildFacts } from '../core/facts.ts'
import { foldGame } from '../core/fold.ts'
import { raidPrize } from '../core/raid.ts'
import { COMET_SHARD, FORGE_COINS, SHARDS } from '../core/economy.ts'
import { HEART_CAP } from '../core/rules.ts'
import { recipeOf } from '../core/v23.ts'
import { weeklyMoves } from '../core/techniques.ts'
import { goalOf, growStep, keyOf, made, needsOf, slotsOf, waysTo } from '../src/world/forge/sources.ts'

const fold = (f) => foldGame(buildFacts(ingest(f.events, f.config, f.today)))
const late = fold(fixture('late')), forge = fold(fixture('forge')), mega = fold(fixture('mega')), young = fold(freshFixture(14, 'charmander', [])), first = fold(freshFixture(1, 'charmander', []))
const ids = (k, g) => waysTo(k, g).map((w) => w.id), way = (k, g, id) => waysTo(k, g).find((w) => w.id === id)
/** the same game with something else true of it */
const but = (g, trips, more = {}) => ({ ...g, ...more, trips: { ...g.trips, ...trips } })
const doors = (shut) => Object.fromEntries(['dewfall', 'gym', 'nursery', 'lab', 'boss', 'frontier', 'forge', 'quests'].map((d) => [d, { open: !shut.includes(d), have: 0, need: 1 }]))

test('nearest first, each way once, each with somewhere to go and something left to do', () => {
  for (const g of [late, forge, mega, young, first]) for (const k of SHARDS) {
    const l = waysTo(k, g)
    assert.ok(l.length > 0, k)
    l.slice(1).forEach((w, i) => assert.ok(w.near >= l[i].near))
    assert.equal(new Set(l.map((w) => w.id)).size, l.length)
    for (const w of l) { assert.ok([k, COMET_SHARD].includes(w.gives), w.id); assert.ok(w.have < w.of && w.go.k && w.what && w.how); assert.ok(!/undefined|NaN|null/.test(w.what + w.how), w.how) }
  }
})
test('a track says how many days it has, and only its own colour', () => {
  const t = way('yellow-shard', late, 'track:guitar')
  assert.equal(t.how, `${late.tracks.guitar.pips} of 7 days`)
  assert.ok(!ids('red-shard', late).includes('track:guitar'))
  assert.ok(!ids('yellow-shard', { ...late, shelved: ['guitar'] }).includes('track:guitar'), 'work taken off the list is not asked for')
  const six = { ...late, tracks: { ...late.tracks, guitar: { ...late.tracks.guitar, pips: 6 } } }
  assert.ok(way('yellow-shard', six, 'track:guitar').near < t.near, 'nearer the fuller it is')
})
test('the den is named only in the week of that colour, until its second star, and once it is open', () => {
  for (const k of SHARDS) assert.equal(ids(k, late).includes('den'), raidPrize({ week: late.trips.raid.week, star: 1 }).items.some(([id]) => id === k), k)
  const k = SHARDS.find((x) => ids(x, late).includes('den')), raid = (stars) => but(late, { raid: { ...late.trips.raid, stars } })
  assert.equal(way(k, raid(1), 'den').have, 1)
  assert.ok(way(k, raid(1), 'den').near < way(k, raid(0), 'den').near)
  assert.ok(!ids(k, raid(2)).includes('den'))
  assert.ok(!ids(k, but(late, { doors: doors(['boss']) })).includes('den'))
})
test('a place still shut is never said', () => {
  const g = but(late, { doors: doors(['boss', 'frontier', 'lab']), badges: 0 }), l = SHARDS.flatMap((k) => ids(k, g))
  assert.ok(!l.some((id) => /^(den|hall|gold|trials|lab)/.test(id)), l.join())
  assert.ok(!ids('red-shard', but(late, { badges: 7 })).includes('trials'), 'the leaders speak to eight badges')
})
test('the week’s three moves: its own colour, and only while there are days enough', () => {
  const at = (day, moves) => ({ ...late, today: { ...late.today, day, technique: undefined }, days: moves.map(([d, move]) => ({ ...late.days.at(-1), day: d, technique: { move, charge: 1, chain: 1, amount: 1 } })) })
  const two = at('2027-03-07', [['2027-03-01', 'focus'], ['2027-03-02', 'rush']]), none = at('2027-03-07', []), k = weeklyMoves([], '2027-03-07').shard // a Sunday
  assert.equal(way(k, two, 'moves').how, '2 of 3 this week')
  assert.ok(!ids(k, none).includes('moves'), 'three moves do not fit in a Sunday')
  assert.ok(!ids(SHARDS.find((x) => x !== k), two).includes('moves'))
})
test('what is already earned comes before anything there is to do', () => {
  const g = { ...late, held: [{ key: 'track:arbor:9', day: late.today.day, title: 'Arbor track 9', coins: 0, gems: 0, items: [], choice: [{ name: 'A Green Shard', coins: 0, gems: 0, items: [['green-shard', 1]] }, { name: 'An egg', coins: 0, gems: 0, items: [['rare-egg', 1]] }] }] }
  assert.deepEqual([waysTo('green-shard', g)[0].how, waysTo('green-shard', g)[0].go], ['Choose the Green Shard', { k: 'tab', id: 'home' }])
  assert.ok(!ids('red-shard', g).some((id) => id.startsWith('held')))
})
test('Comets: the trials at five and ten, and a hall won once has its gold to win', () => {
  const won = (n) => but(late, { badges: 8, trials: { ...late.trips.trials, won: Object.fromEntries(Array.from({ length: n }, (_, i) => [i, {}])) } })
  assert.equal(way('red-shard', won(3), 'trials').how, '3 of 5 won'); assert.equal(way('red-shard', won(5), 'trials').how, '5 of 10 won'); assert.equal(way('red-shard', won(10), 'trials'), undefined)
  const dome = but(late, { badges: 16, arena: { ...late.trips.arena, dome: { ...late.trips.arena.dome, clears: 1, best: 7 } } })
  assert.ok(ids('red-shard', dome).includes('gold:dome')); assert.ok(!ids('red-shard', dome).includes('hall:dome'), 'a first win there pays something else')
})
test('every requirement not met says how to meet it, and where', () => {
  for (const g of [late, young, first]) for (const n of needsOf(g, g.partner)) if (!n.ok) { assert.ok(n.how.length > 8 && n.go.k, n.id); assert.ok(n.have < n.of || n.id === 'trained', n.id) }
  assert.ok(needsOf(forge, forge.partner.uid === slotsOf(forge)[0].m.uid ? forge.partner : slotsOf(forge)[0].m).every((n) => n.ok))
  assert.equal(needsOf({ ...late, wallet: { ...late.wallet, coins: FORGE_COINS - 200 } }, late.partner).find((n) => n.id === 'coins').how, '200 more, from trips')
  assert.ok(HEART_CAP > 0)
})
test('somebody who has yet to grow has a stone waiting, and is told how far off it is', () => {
  const s = slotsOf(young)
  assert.ok(s.length && s.every((x) => x.later)); assert.deepEqual(s.map((x) => x.later), ['charizard', 'charizard'])
  assert.match(growStep(s[0]).how, /^Lv \d+ of (16|36)/)
  assert.ok(slotsOf(late).every((x) => !x.later), 'and once anybody can, only those who can are on the shelf')
})
test('the stone worked towards: have, need and the one next thing', () => {
  const s = slotsOf(late)[0], g = goalOf(late, keyOf(s))
  assert.deepEqual([g.form, g.have, g.need, g.next.id, g.next.go], [s.mega, 0, 3, 'set', { k: 'room', id: 'forge' }])
  const bare = { ...late, inv: {} }, n = goalOf(bare, keyOf(s))
  assert.ok([...new Set(recipeOf(s.mega))].flatMap((k) => waysTo(k, bare)).some((w) => w.what === n.next.what)); assert.ok(!('near' in n.next))
  const full = { ...s.m, facets: { [s.mega]: recipeOf(s.mega).map((kind) => ({ kind, day: late.today.day })) } }, whole = { ...late, partner: late.partner.uid === s.m.uid ? full : late.partner, graduates: late.graduates.map((m) => (m.uid === s.m.uid ? full : m)) }
  assert.deepEqual([goalOf(whole, keyOf(s)).have, goalOf(whole, keyOf(s)).next.id], [3, 'hearts'])
  assert.equal(goalOf(young, keyOf(slotsOf(young)[0])).next.id, 'grow')
  assert.equal(goalOf(late, null), null); assert.equal(goalOf(late, 'nobody:at-all'), null)
  const done = slotsOf(mega).find(made)
  assert.equal(goalOf(mega, keyOf(done)), null, 'finished: nothing to work towards')
  assert.equal(goalOf(but(late, { doors: doors(['forge']) }), keyOf(s)), null)
})
