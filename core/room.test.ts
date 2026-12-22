// Who you are and your room: one kind of row, for show only.   node --test core/room.test.ts          every ledger here is made up
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fixture } from '../src/lib/fixtures.ts'
import { read } from '../src/lib/ingest.ts'
import type { LedgerEvent } from '../src/linked/arbor-model.ts'
import { chooseNew, chooseOld, FIRST, sealed } from './adventure.ts'
import { addDays, buildFacts } from './facts.ts'
import { foldGame, type Game } from './fold.ts'
import { badgeId, isOpen, lifeOf, LOOK_KINDS, LOOKS, OUTFITS, owns, readBadge, readRoom, ROOM_MAX, roomRow, SPOTS, STARTS, wears, type RoomRow } from './room.ts'

import { arranged, EMPTY, ownedOf, pinned, planOf, put, seat } from '../src/world/room.ts'

type Row = LedgerEvent & { id: string; inserted_at?: string }
const past = fixture('late')!, EVE = past.today, D = (n: number) => addDays(EVE, n), NOW = new Date(`${EVE}T12:00:00Z`)
const old: Row[] = past.events.map((e, i) => ({ id: `past-${String(i).padStart(5, '0')}`, inserted_at: e.at, ...e }))
let made = 0
const row = (type: string, day: string, payload: object, at = `${day}T12:00:00.000Z`): Row => ({ id: `r${++made}`, device: 'phone', day, type, at, inserted_at: at, payload: payload as Row['payload'] })
const room = (to: string, at?: string, day = EVE): Row => row('item_use', day, { uid: '', what: 'room', to, n: `n${made}` }, at)
const fold = (rows: Row[], day = EVE, look?: string): Game => foldGame(buildFacts(read(rows, past.config, day, look ?? null).input))
const was = fold(old), all = (g: Game) => [g.partner, ...g.queue, ...g.graduates], [a, b, c] = all(was).map((m) => m.uid)
const R = (r: Partial<RoomRow>): string => roomRow({ at: {}, look: {}, ...r })
const without = (g: Game) => { const { room: _, ...rest } = g; return rest }

test('a row is read or it is not, and what it says of things nobody knows is left out', () => {
  for (const bad of [undefined, '', '{', 'null', '3', '[]', '{}', '{"v":2,"you":"leaf"}', JSON.stringify({ v: 1, you: 'x'.repeat(ROOM_MAX) })]) assert.equal(readRoom(bad), null, String(bad).slice(0, 30))
  assert.deepEqual(readRoom('{"v":1}'), { at: {}, look: {} }, 'nothing said: all of it is arranged by itself')
  assert.deepEqual(readRoom(JSON.stringify({ v: 1, you: 'red-masters', at: { s1: 'cup', s2: 'cup', s3: 'throne', t1: 'b0-3', t2: 'b0-8', t3: 'b99-0', w1: '', roof: 'cup', d1: 7, constructor: 'cup' }, mons: ['x', 'x', 4, 'y'], look: { view: 'sea', rug: 'toString', lamp: null, door: 'red' } })), { at: { s1: 'cup', t1: 'b0-3', w1: '' }, mons: ['x', '', ''], look: { view: 'sea' } })
  for (const odd of ['{"v":1,"at":[],"look":3,"mons":"me","you":4}', '{"v":1,"at":null,"look":null,"mons":null,"you":null}']) assert.deepEqual(readRoom(odd), { at: {}, look: {} })
})
test('a room written and read is the same room, in the same letters, and a full one is small', () => {
  const full: RoomRow = { you: 'heroine-conquest', at: Object.fromEntries(SPOTS.map((s, i) => [s, ['hall-tower', 'hall-factory', 'hall-palace', 'hall-pyramid', 'town-dewfall', 'town-halt', 'town-gate', 'cup', 'laces', 'feather', 'ribbon', 'b1-1'][i]])), mons: ['2026-10-03:catch:12', '2026-11-03:catch:12', '2026-12-03:catch:12'], look: { view: 'blossom', rug: 'ember', lamp: 'firefly' } }
  const said = roomRow(full); assert.deepEqual(readRoom(said), full); assert.equal(roomRow(readRoom(said)!), said); assert.ok(said.length < 600, `${said.length}`)
  assert.equal(readBadge(badgeId(0, 3))!.slot, 3); assert.equal(readBadge('b0-99'), null)
})
test('it changes who you are and nothing else in the game', () => {
  assert.equal(was.room, undefined)
  const g = fold([...old, room(R({ you: 'leaf', at: { s1: 'cup', w1: 'b0-0', d1: '' }, mons: [b, '', a] }))])
  assert.deepEqual(g.room, { you: 'leaf', at: { s1: 'cup', w1: 'b0-0', d1: '' }, mons: [b, '', a], look: {} }); assert.deepEqual(without(g), without(was))
})
test('what is not yours or not open yet is passed over, and the rest stands', () => {
  const g = fold([...old, room(R({ you: 'chase', at: { s1: 'photo', s2: 'hall-tower', s3: 'b8-7', t1: 'town-gate', t2: 'start' }, mons: ['nobody', c, ''], look: { rug: 'ball', view: 'sea' } }))])
  assert.deepEqual(g.room, { at: { t2: 'start' }, mons: ['', c, ''], look: { view: 'sea' } })
  const l = lifeOf(was); assert.ok(!wears('chase', l) && wears('hilda', l) && STARTS.every((id) => wears(id, l)) && !wears('nobody', l)); assert.ok(owns('cup', l, []) && !owns('glass', l, []))
})
test('before the journey there is no room', () => {
  const before = fixture('late', null, null, null, 'off')!, rows = [...before.events, room(R({ you: 'leaf' }), undefined, before.today)]
  assert.equal(foldGame(buildFacts(read(rows, before.config, before.today, null).input)).room, undefined)
})
test('two devices: the last one stands in whatever order they arrive, and one that cannot be read moves nothing', () => {
  const one = room(R({ you: 'may', at: { s1: 'cup' } }), `${EVE}T10:00:00.000Z`), two = room(R({ you: 'dawn', mons: [c, '', ''] }), `${EVE}T10:05:00.000Z`), bad = room('{"v":9}', `${EVE}T11:00:00.000Z`)
  for (const rows of [[one, two, bad], [bad, two, one], [two, bad, one]]) assert.deepEqual(fold([...old, ...rows]).room, { you: 'dawn', at: {}, mons: [c, '', ''], look: {} })
  // sent twice, and left alone overnight
  assert.deepEqual(fold([...old, one, two, { ...two, id: 'again' }], D(2)).room, fold([...old, one, two]).room)
})
test('each adventure has a room of its own, and an app from before this reads nothing', () => {
  const start = row('item_use', EVE, { ...chooseNew(FIRST, 'squirtle', NOW), n: 'a', tz: 0 }), mine = room(R({ you: 'may', at: { s1: 'cup' } })), env = sealed('a', 'item_use', { uid: '', what: 'room', to: R({ you: 'lucas', at: { s1: 'cup', s2: 'start' } }), n: 'x' })
  const rows = [...old, mine, start, row(env.type, D(1), env.payload)], g = fold(rows, D(1))
  assert.deepEqual(g.room, { you: 'lucas', at: { s2: 'start' }, look: {} }, 'a cup is not carried over'); assert.equal(g.partner.form, 'squirtle')
  assert.equal(fold(rows, D(1), FIRST).room?.you, 'may')
  const back = [...rows, row('item_use', D(2), { ...chooseOld('a', FIRST, NOW), tz: 0 }, `${D(2)}T12:00:00.000Z`)]; assert.equal(fold(back, D(4)).room?.you, 'may'); assert.equal(fold(back, D(4), 'a').room?.you, 'lucas')
  assert.ok(!fold([...old, start, mine], D(1)).room, 'a row of the first adventure is not read in the new one')
})
test('every one there is has a picture, no two are the same, and everything can be opened', () => {
  const ids = [...STARTS, ...OUTFITS.flatMap((o) => o.ids)], dir = path.resolve(import.meta.dirname, '../public/trainers/you')
  assert.equal(new Set(ids).size, ids.length); assert.deepEqual(fs.readdirSync(dir).sort(), ids.map((id) => `${id}.png`).sort())
  const l = lifeOf(was)
  for (const o of OUTFITS) { assert.ok(o.key.need > 0 && o.key.words.length > 8); assert.ok(o.key.have(l) >= 0) }
  for (const k of LOOK_KINDS) { const [first, ...more] = Object.values(LOOKS[k]); assert.equal(first, null); assert.ok(more.length && more.every((x) => x !== null)); assert.ok(isOpen(first, l)) }
})
test('it arranges itself, and what is moved by hand moves alone', () => {
  const facts = buildFacts(read(old, past.config, EVE, null).input), owned = ownedOf(was, facts, []), ids = owned.map((o) => o.id)
  assert.equal(new Set(ids).size, ids.length); assert.ok(owned.every((o) => o.day <= EVE && o.text.length > 5 && !/undefined|null/.test(o.name + o.text)), 'each says when and what for')
  assert.ok(owned.every((o) => owns(o.id, lifeOf(was), facts)), 'the rules agree that all of it is yours')
  const s = arranged(EMPTY, owned, was); assert.ok(Object.keys(s.at).length >= 5); assert.equal(s.mons[0]!.uid, was.partner.uid)
  const spots = SPOTS.filter((k) => s.at[k]), [x, y] = spots, bare = SPOTS.find((k) => !s.at[k])!
  // swapped with what stands there; taken down; and into an empty place
  const swap = arranged(put(EMPTY, s, x, s.at[y]!.id), owned, was); assert.equal(swap.at[x]!.id, s.at[y]!.id); assert.equal(swap.at[y]!.id, s.at[x]!.id)
  const down = arranged(put(EMPTY, s, x, null), owned, was); assert.equal(down.at[x], undefined)
  const moved = arranged(put(EMPTY, s, bare, s.at[x]!.id), owned, was); assert.equal(moved.at[bare]!.id, s.at[x]!.id); assert.equal(moved.at[x], undefined)
  for (const g of [swap, down, moved]) { const all = SPOTS.flatMap((k) => (g.at[k] ? [g.at[k]!.id] : [])); assert.equal(new Set(all).size, all.length); for (const k of spots) if (k !== x && k !== y) assert.equal(g.at[k]!.id, s.at[k]!.id) }
  assert.deepEqual(arranged(pinned(EMPTY, s), owned, was).at, s.at)
  const two = seat(EMPTY, s, 2, b), again = seat(two, arranged(two, owned, was), 0, b); assert.equal(again.mons![0], b); assert.equal(again.mons!.filter((u) => u === b).length, 1)
  // what the screen writes is what the game reads back
  const row = put({ ...two, you: 'leaf', look: { rug: 'moss' } }, arranged(two, owned, was), bare, badgeId(0, 1)); assert.deepEqual(fold([...old, room(roomRow(row))]).room, readRoom(roomRow(row)))
})
test('on every phone each place is in the room, and none is on top of another of its kind', () => {
  for (let w = 160; w <= 310; w += 5) for (let h = 200; h <= 420; h += 10) {
    const p = planOf(w, h, 33), at = `${w}x${h}`
    for (const s of SPOTS) { const [x, y] = p.at[s]; assert.ok(x >= 12 && x <= w - 12 && y >= 26 && y <= h - 33, `${s} at ${at}`) }
    for (const s of SPOTS) for (const t of SPOTS) if (s < t && s[0] === t[0]) assert.ok(Math.abs(p.at[s][0] - p.at[t][0]) >= 18 || Math.abs(p.at[s][1] - p.at[t][1]) >= 27, `${s} and ${t} at ${at}`)
    assert.ok(p.you[1] < h - 33 && p.you[1] - 80 > 0 && p.mons.every(([x, y]) => x > 20 && x < w - 20 && y <= h - 33), at)
  }
})
