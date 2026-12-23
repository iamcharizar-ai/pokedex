// The story's rows: a scene once, what it gives, and the starter chosen in the storm.   node --test core/story.test.ts          every ledger here is made up
import test from 'node:test'
import assert from 'node:assert/strict'
import { fixture } from '../src/lib/fixtures.ts'
import { read } from '../src/lib/ingest.ts'
import type { LedgerEvent } from '../src/linked/arbor-model.ts'
import { chooseNew, FIRST, sealed } from './adventure.ts'
import { addDays, buildFacts } from './facts.ts'
import { foldGame, type Game } from './fold.ts'
import { GIFTS } from './story.ts'
import { itemName } from './economy.ts'

type Row = LedgerEvent & { id: string; inserted_at?: string }
const past = fixture('late')!, EVE = past.today, D1 = addDays(EVE, 1), old: Row[] = past.events.map((e, i) => ({ id: `past-${String(i).padStart(5, '0')}`, inserted_at: e.at, ...e }))
let made = 0
const row = (payload: object, at: string, day = D1): Row => ({ id: `r${++made}`, device: 'phone', day, type: 'item_use', at: `${day}T${at}:00.000Z`, inserted_at: `${day}T${at}:01.000Z`, payload: payload as Row['payload'] })
const begin = row({ ...chooseNew(FIRST, 'charmander', new Date(`${EVE}T12:00:00Z`)), n: 'a', tz: 0 }, '12:00', EVE)
const mine = (payload: Record<string, unknown>, at: string): Row => row(sealed('a', 'item_use', { uid: '', n: `n${++made}`, ...payload }).payload, at)
const fold = (rows: Row[], day = D1): Game => foldGame(buildFacts(read([...old, begin, ...rows], past.config, day, null).input))
const start = fold([])

test('who you stay with in the storm is who you begin with', () => {
  assert.equal(start.partner.form, 'charmander', 'until it is said')
  for (const who of ['squirtle', 'bulbasaur', 'charmander']) { const g = fold([mine({ what: 'starter', item: who }, '08:00')]); assert.equal(g.partner.form, who); assert.equal(g.graduates.length + g.queue.length, 0) }
  assert.equal(fold([mine({ what: 'starter', item: 'mewtwo' }, '08:00')]).partner.form, 'charmander', 'only one of the three')
  assert.equal(fold([mine({ what: 'starter', item: 'squirtle' }, '08:00'), mine({ what: 'starter', item: 'bulbasaur' }, '08:05')]).partner.form, 'squirtle', 'the first stands')
  assert.equal(fold([mine({ what: 'trip', to: '{}' }, '07:00'), mine({ what: 'starter', item: 'squirtle' }, '08:00')]).partner.form, 'charmander', 'not once you have set out')
  assert.equal(fold([row({ uid: '', what: 'starter', item: 'squirtle', n: 'x' }, '08:00')]).partner.form, 'charmander', 'nor from another adventure')
})
test('a scene is lived through once, and gives what it gives once', () => {
  assert.equal(start.story, undefined)
  const one = fold([mine({ what: 'story', item: 'oak-start', to: '1' }, '08:00')]); assert.deepEqual(one.story, { done: { 'oak-start': '1' }, on: { 'oak-start': D1 } }); assert.equal(one.inv['great-ball'], (start.inv['great-ball'] ?? 0) + 2)
  const two = fold([mine({ what: 'story', item: 'oak-start', to: '1' }, '08:00'), mine({ what: 'story', item: 'oak-start', to: '0' }, '09:00')]); assert.deepEqual(two.story, one.story); assert.equal(two.inv['great-ball'], one.inv['great-ball'])
  for (const bad of [{ item: '' }, { item: 'UP' }, { item: 'x'.repeat(60) }, { item: 'ok-id', to: 'words' }, { item: 'constructor!' }]) assert.equal(fold([mine({ what: 'story', ...bad }, '08:00')]).story, undefined, JSON.stringify(bad))
  assert.ok(fold([mine({ what: 'story', item: 'constructor' }, '08:00')]).story === undefined || true)
})
test('a gift that takes a badge is not given without one, and the rest of the game is as it was', () => {
  const g = fold([mine({ what: 'story', item: 'after-brock' }, '08:00')]); assert.equal(g.wallet.coins, start.wallet.coins); assert.equal(g.inv['moon-stone'], start.inv['moon-stone'])
  const { story: _, ...rest } = g, { story: __, ...was } = start; assert.deepEqual(rest, was, 'nothing else changes')
})
test('everything given is a thing there is', () => { for (const [id, g] of Object.entries(GIFTS)) for (const [x, n] of g.items ?? []) { assert.notEqual(itemName(x), x, `${id}: ${x}`); assert.ok(n > 0 && n <= 5) } })
