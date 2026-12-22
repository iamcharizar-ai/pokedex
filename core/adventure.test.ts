// A new adventure beside the old game: nothing of either is ever in the other, what is real is in both, and it begins with nothing owed and nothing given.
//   node --test core/adventure.test.ts          every ledger here is made up
import test from 'node:test'
import assert from 'node:assert/strict'
import { fixture } from '../src/lib/fixtures.ts'
import { ingest, read } from '../src/lib/ingest.ts'
import type { LedgerEvent } from '../src/linked/arbor-model.ts'
// @ts-expect-error a tool, in plain JavaScript
import { lived, LIVES, newcomer, playDay } from '../tools/newcomer.mjs'
import { adventuresOf, chooseNew, chooseOld, FIRST, isStarter, ownerOf, playing, sealed, STARTERS } from './adventure.ts'
import { DOOR_IDS, DOORS } from './doors.ts'
import { usesOf } from './events.ts'
import { addDays, buildFacts } from './facts.ts'
import { foldGame, type Game } from './fold.ts'
import { inOrder } from './order.ts'
import { levelOf } from './rules.ts'
import { mine as keyOf, setMine } from '../src/lib/mine.ts'
import { keepSquad, keepTrip, keptTrip, squadOf, tripTo } from '../src/world/outing.ts'
import { leadsOf } from './trips.ts'

type Row = LedgerEvent & { id: string; inserted_at?: string }
const past = fixture('late')!, EVE = past.today, D1 = addDays(EVE, 1), NOW = new Date(`${EVE}T12:00:00Z`)
const old: Row[] = past.events.map((e, i) => ({ id: `past-${String(i).padStart(5, '0')}`, inserted_at: e.at, ...e }))
let made = 0
const row = (type: string, day: string, payload: object, at = `${day}T12:00:00.000Z`, stamp: string | undefined = at): Row => ({ id: `r${++made}`, device: 'phone', day, type, at, ...(stamp ? { inserted_at: stamp } : {}), payload: payload as Row['payload'] })
const choice = (day: string, c: object, at?: string, stamp?: string | null): Row => { const r = row('item_use', day, { ...c, tz: 0 }, at, stamp ?? undefined); if (stamp === null) delete r.inserted_at; return r }
const NEW = { ...chooseNew(FIRST, 'squirtle', NOW), n: 'a' }
const fold = (rows: Row[], day: string, look?: string): Game => foldGame(buildFacts(read(rows, past.config, day, look ?? null).input))
const all = (g: Game) => [g.partner, ...g.queue, ...g.graduates]
const life = (n: number, how = 'steady', from = D1): Row[] => Array.from({ length: n }, (_, i) => lived(addDays(from, i), LIVES[how](i))).flat()

test('with nothing chosen a ledger is read exactly as it always was', () => {
  const p = playing(old, EVE)
  assert.equal(p.id, FIRST); assert.equal(p.save, undefined); assert.equal(p.resting, false); assert.deepEqual(p.rows, old); assert.ok(p.rows.every((r, i) => r === old[i]), 'the very same rows')
  assert.equal(ingest(old, past.config, EVE).save, undefined); assert.equal(fold(old, EVE).trips.doors, null, 'everything is open')
})
test('it opens the morning after the server has the choice, and only then', () => {
  const rows = [...old, choice(EVE, NEW)]
  assert.equal(playing(rows, EVE).id, FIRST); assert.deepEqual(playing(rows, EVE).all.opens, { id: 'a', day: D1 }); assert.equal(playing(rows, D1).id, 'a')
  assert.deepEqual(fold(rows, EVE), fold(old, EVE), 'the day it was chosen on is finished by the old game')
  // a phone that was offline: nothing until the server stamps it, however old the row says it is
  const waits = [...old, choice(EVE, NEW, undefined, null)]
  assert.equal(playing(waits, addDays(EVE, 5)).id, FIRST); assert.equal(adventuresOf(waits, addDays(EVE, 5)).waiting, true)
  const late = [...old, choice(EVE, NEW, undefined, `${addDays(EVE, 5)}T09:00:00.000Z`)]
  assert.equal(ownerOf(adventuresOf(late, addDays(EVE, 9)), addDays(EVE, 5)).id, FIRST); assert.equal(ownerOf(adventuresOf(late, addDays(EVE, 9)), addDays(EVE, 6)).id, 'a')
})
test('day one after five months: one Pokemon, the one chosen, and nothing in its bag, purse, Dex or Collect that it did not find today', () => {
  const g = fold([...old, choice(EVE, NEW)], D1), was = fold(old, EVE)
  assert.ok(all(was).length > 20 && was.wallet.coins > 1000, 'there was plenty to leak')
  assert.equal(all(g).length, 1); assert.equal(g.partner.form, 'squirtle'); assert.equal(levelOf(g.partner.xp), 1); assert.deepEqual(g.inv, {}); assert.deepEqual([g.wallet.coins, g.wallet.gems], [0, 0]); assert.deepEqual(g.held, [])
  assert.equal(g.trips.badges, 0); assert.equal(g.regions, 1); assert.equal(g.days.length, 1); assert.equal(g.trips.bank, 3, 'three trips to begin with, and none for the day before'); assert.deepEqual(g.feats, []); assert.equal(g.research.rank, 0)
  assert.ok(Object.values(g.dex).filter((x) => x.own).length === 1); assert.ok(DOOR_IDS.every((id) => !g.trips.doors![id].open)); assert.ok(Object.values(g.trips.towns).every((t) => t.now === null))
})
test('a mature past changes nothing: the same weeks played after five months of it, and after none, are the same game', () => {
  const a = newcomer({ life: 'steady', n: 10, past: 'late' }), b = newcomer({ life: 'steady', n: 10, past: 'late' })
  const bare = b.rows.filter((r: Row) => !r.id.startsWith('past-')), day = a.days[9].day
  assert.deepEqual(a.days[9].game, foldGame(buildFacts(ingest(bare, b.config, day))))
})
test('the old game is as it was left, to the last number, after two weeks of the new one; and what is real is the same in both', () => {
  const { rows, days } = newcomer({ life: 'full', n: 14 }), last = days[13].day, mine: Row[] = [...rows]
  assert.deepEqual(fold(mine, last, FIRST), fold(old, EVE)); assert.equal(read(mine, past.config, last, FIRST).play.resting, true)
  const a = read(mine, past.config, last).input, b = read(mine, past.config, last, FIRST).input
  const done = (t: object) => Object.fromEntries(Object.entries(t).filter(([, x]) => Object.keys(x as object).length)); assert.deepEqual(done(a.ticks), done(b.ticks))
  for (const k of ['habits', 'body', 'lists', 'arbor', 'shed'] as const) assert.deepEqual(a[k], b[k], k)
  assert.ok(Object.keys(a.ticks).some((d) => d < EVE) && Object.keys(a.ticks).some((d) => d > EVE), 'every tick there ever was')
  const kept = new Set(mine.map((r) => r.id)); assert.ok(old.every((r) => kept.has(r.id)), 'and no row was taken out')
})
test('an app from before adventures reads none of it: its game with those rows is its game without them', () => {
  const { rows } = newcomer({ life: 'steady', n: 6 }), day = addDays(EVE, 6), real = (rows as Row[]).filter((r) => r.type !== 'item_use' || r.id.startsWith('past-')), base = ingest(real, past.config, day)
  const plain = (rs: Row[]) => foldGame(buildFacts({ ...base, uses: usesOf(inOrder(rs)) }))
  assert.ok(rows.length > real.length); assert.deepEqual(plain(rows as Row[]), plain(real))
})
test('an action counts in the adventure it was done in, whichever is being played when it arrives', () => {
  const buy = { item: 'great-ball', uid: '', what: 'buy', to: 'mart', n: 'x' }, env = sealed('a', 'item_use', buy)
  assert.deepEqual(sealed(FIRST, 'item_use', buy), { type: 'item_use', payload: buy })
  const rows = [...old, choice(EVE, NEW), row('item_use', D1, buy), row(env.type, D1, env.payload), row(env.type, EVE, env.payload)]
  assert.deepEqual(ingest(rows, past.config, D1).uses!.filter((u) => u.day === D1).length, 1); assert.equal(fold(rows, D1, FIRST).wallet.coins, fold(old, EVE).wallet.coins, 'a phone that had not heard of the change spent nothing')
  const other = sealed('b', 'item_use', buy); assert.equal(ingest([...old, choice(EVE, NEW), row(other.type, D1, other.payload)], past.config, D1).uses!.length, 0)
  for (const bad of ['', '{', 'null', '3']) assert.doesNotThrow(() => ingest([...old, choice(EVE, NEW), row('item_use', D1, { uid: '', what: 'save', save: 'a', type: 'item_use', row: bad })], past.config, D1))
  // only what a game writes can come out of an envelope: never a tick or a workout
  const fake = ingest([...old, choice(EVE, NEW), row('item_use', D1, { uid: '', what: 'save', save: 'a', type: 'tick', row: '{"habitId":"gym"}' })], past.config, D1); assert.equal(fake.ticks[D1]?.gym, undefined)
  const card = sealed('a', 'boss_card', { card: JSON.stringify({ week: D1, tasks: [] }) }), withCard = [...old, choice(EVE, NEW), row(card.type, D1, card.payload)]
  assert.deepEqual(read(withCard, past.config, D1, FIRST).input.boss, ingest(old, past.config, EVE).boss)
})
test('two phones: the first choice stands, and one made against an adventure that has moved on is dropped', () => {
  const d = (n: number) => addDays(EVE, n), a = choice(EVE, NEW), b = choice(EVE, { ...chooseNew(FIRST, 'bulbasaur', NOW), n: 'b' }, `${EVE}T12:00:05.000Z`)
  for (const rows of [[...old, a, b], [...old, b, a]]) { const x = adventuresOf(rows, d(3)); assert.equal(x.head, 'a'); assert.equal(x.all.length, 2) }
  // the second was offline all week: it must not begin another on top of the one being played
  const week = adventuresOf([...old, a, choice(EVE, { ...chooseNew(FIRST, 'bulbasaur', NOW), n: 'b' }, undefined, `${d(6)}T09:00:00.000Z`)], d(9)); assert.equal(week.head, 'a'); assert.equal(ownerOf(week, d(9)).id, 'a')
  // sent twice is chosen once
  assert.equal(adventuresOf([...old, a, { ...a, id: 'again' }], d(2)).all.length, 2)
  // thought better of it the same evening: it never had a day
  const back = adventuresOf([...old, a, choice(EVE, chooseOld('a', FIRST, NOW), `${EVE}T20:00:00.000Z`)], d(2)); assert.equal(back.head, FIRST); assert.equal(back.all.length, 1); assert.equal(back.opens, null)
  assert.deepEqual(fold([...old, a, choice(EVE, chooseOld('a', FIRST, NOW), `${EVE}T20:00:00.000Z`)], d(1)), fold(old, d(1)))
  // somebody who is not there cannot be gone back to
  assert.equal(adventuresOf([...old, choice(EVE, chooseOld(FIRST, 'nobody', NOW))], d(1)).head, FIRST)
  assert.ok(STARTERS.every(isStarter)); assert.equal(fold([...old, choice(EVE, { ...NEW, item: 'mewtwo' })], D1).partner.form, 'charmander', 'nobody begins with a legend')
})
test('going back: the old game goes on from the next morning as it was left, and no day is paid twice', () => {
  const d = (n: number) => addDays(EVE, n), rows = [...old, choice(EVE, NEW), ...life(40), choice(d(30), chooseOld('a', FIRST, NOW))], was = fold(old, EVE)
  assert.equal(playing(rows, d(30)).id, 'a'); const p = playing(rows, d(31)); assert.equal(p.id, FIRST); assert.equal(p.resting, false)
  const g = fold(rows, d(31)), mine = new Set(g.days.map((x) => x.day)), theirs = fold(rows, d(40), 'a').days.map((x) => x.day)
  assert.ok(theirs.length === 30 && theirs.every((x) => !mine.has(x)), 'a day belongs to one of them')
  assert.equal(g.days.length, was.days.length + 1); assert.ok(g.wallet.coins >= was.wallet.coins); for (const m of all(was)) assert.ok(all(g).some((x) => x.uid === m.uid && x.xp >= m.xp), m.uid)
  assert.ok(!g.moments.some((m) => m.day === d(31) && (m.kind === 'slip' || m.kind === 'flee' || m.kind === 'endure')), 'nothing left or was lost while it rested')
  assert.equal(g.runs.code?.best ?? 0, Math.max(was.runs.code?.best ?? 0, g.runs.code?.best ?? 0)); assert.ok((g.runs.code?.cur ?? 0) >= (was.runs.code?.cur ?? 0), 'a run is not broken by it')
  const again = [...rows, choice(d(35), chooseOld(FIRST, 'a', NOW))], back = fold(again, d(38)); assert.equal(back.days.length, 33); assert.equal(back.partner.base, 'squirtle')
})
test('rest is safe: ten days of nothing take nothing, and the one by the camp waits', () => {
  const { rows } = newcomer({ life: 'steady', n: 5 }), d5 = addDays(EVE, 5), a = fold(rows as Row[], d5), quiet = rows as Row[]
  for (let i = 1; i <= 10; i++) {
    const g = fold(quiet, addDays(d5, i))
    assert.ok(!g.moments.some((m) => m.kind === 'slip' || m.kind === 'endure')); assert.equal(g.wild?.form ?? a.wild?.form, g.wild?.form); for (const m of all(a)) assert.ok(all(g).find((x) => x.uid === m.uid)!.xp >= m.xp)
    assert.ok(g.wallet.coins >= a.wallet.coins && g.wallet.gems >= a.wallet.gems); assert.ok(g.league.slot > a.league.slot || g.league.hp <= a.league.hp, 'the leader wins nothing back'); for (const id of DOOR_IDS) assert.ok(!a.trips.doors![id].open || g.trips.doors![id].open)
  }
  const w = fold(quiet, addDays(d5, 2)), x = fold(quiet, addDays(d5, 10)); assert.ok(w.wild && x.wild && w.wild.from === x.wild.from, 'it did not leave')
})
for (const [how, starter] of [['light', 'squirtle'], ['steady', 'charmander'], ['full', 'bulbasaur']] as const) test(`the first two weeks, ${how}: something new most mornings, one at a time, and a badge`, () => {
  const { days } = newcomer({ life: how, starter, n: 14 }) as { days: { day: string; game: Game }[] }, end = days[13].game, opened = end.moments.filter((m) => m.kind === 'door')
  assert.ok(all(end).some((m) => m.base === starter)); assert.equal(opened[0].id, 'dewfall'); assert.ok(opened.length >= 4, `${opened.length} doors`); assert.equal(new Set(opened.map((m) => m.day)).size, opened.length - (opened[1].day === opened[0].day ? 1 : 0), 'never two in one morning')
  assert.ok(end.trips.badges >= 1, 'the first badge'); assert.ok(days[2].game.trips.doors!.gym.open, 'the gym by the third day')
  days.forEach(({ game: g }, i) => {
    for (const id of DOOR_IDS) if (g.trips.doors![id].open && i) assert.ok(days.slice(i).every((x) => x.game.trips.doors![id].open), `${id} stays open`)
    if (!g.trips.doors!.frontier.open) assert.ok(g.frontier.every((x) => x.wins === 0), 'no Symbol before the Frontier'); if (!g.trips.doors!.lab.open) assert.equal(g.research.points, 0)
    if (!g.trips.doors!.gym.open) assert.equal(g.league.hp, g.league.max); assert.ok(g.trips.bank >= 0)
  })
  assert.ok(end.moments.filter((m) => m.kind === 'door').every((m) => m.day >= D1)); if (end.trips.doors!.nursery.open) assert.ok(end.egg || end.moments.some((m) => m.kind === 'hatch'), 'the egg is in the Nursery, or hatched')
})
test('what is shut cannot be got at by a row either', () => {
  const rows = [...old, choice(EVE, NEW), row('vitals', D1, { waterMl: 900, foodLogged: 1 })], put = (p: object) => { const s = sealed('a', 'item_use', { uid: '', n: `${++made}`, ...p }); return row(s.type, D1, s.payload) }
  const g = fold([...rows, put({ what: 'harvest', to: 'hondew-berry' }), put({ item: 'great-ball', what: 'buy', to: 'mart' }), put({ item: 'red-orb', what: 'quest', to: 'groudon' })], D1)
  assert.deepEqual(g.inv, {}); assert.equal(g.today.garden, undefined); assert.equal(g.trips.quests.now, null); assert.ok(DOOR_IDS.every((id) => DOORS[id].when && DOORS[id].news))
})
test('playing on two phones at once: any order of arrival is the same game', () => {
  const { rows, config, days, id } = newcomer({ life: 'steady', n: 4 }), day = days[3].day, extra: Row[] = playDay(rows, config, day, id).map((r: Row, i: number) => ({ ...r, id: `two-${i}`, device: 'second' }))
  const both = [...rows, ...extra], g = fold(both, day), mixed = [...both].sort((a, b) => (a.id.length * 7 + a.id.charCodeAt(a.id.length - 1)) % 13 - (b.id.length * 7 + b.id.charCodeAt(b.id.length - 1)) % 13 || (a.id < b.id ? 1 : -1))
  assert.deepEqual(fold(mixed, day), g); assert.ok(g.trips.bank >= 0); assert.equal(new Set(all(g).map((m) => m.uid)).size, all(g).length)
})
test('what a phone remembers is one adventure’s: a fight half way and who went out last are not found in another', () => {
  const kept = new Map<string, string>(), was = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v), removeItem: (k: string) => void kept.delete(k) } })
  try {
    const g = fold(old, EVE), fresh = fold([...old, choice(EVE, NEW)], D1), three = all(g).slice(3, 6).map((m) => m.uid), lead = leadsOf('meadow', g.trips.n, { regions: g.regions, badges: g.trips.badges, own: () => false, best: g.trips.best }).find((l) => l.foes.length)!
    setMine(FIRST); assert.equal(keyOf('x'), 'x', 'the old game keeps the keys it had'); keepSquad(three); keepTrip({ ...tripTo(g, three, 'meadow', 0, lead), acts: ['m0'] }); assert.ok(keptTrip(g)); const before = new Map(kept)
    setMine('a'); assert.equal(keptTrip(fresh), null); assert.deepEqual(squadOf(fresh), [fresh.partner.uid]); keepSquad([fresh.partner.uid]); keepTrip(null)
    setMine(FIRST); assert.deepEqual(squadOf(g).slice(0, 3), three); assert.ok(keptTrip(g), 'and it is still there to come back to'); for (const [k, v] of before) assert.equal(kept.get(k), v)
  } finally { setMine(FIRST); if (was) Object.defineProperty(globalThis, 'localStorage', was); else delete (globalThis as { localStorage?: unknown }).localStorage }
})
