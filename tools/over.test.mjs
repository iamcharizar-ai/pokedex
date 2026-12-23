// The ground you walk (src/world/over): every place and town can be reached on foot once it is found, nothing is left blank, and what is not found keeps you out.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { firm, H, Kind, kindAt, land, placeAt, W, wayTo } from '../src/world/over/land.ts'
import { flat, scene, signs, standing } from '../src/world/over/scene.ts'
import { walker, lookOf, PLAIN } from '../src/world/over/walker.ts'
import { PLACE_IDS, ROUTES } from '../core/trips.ts'
const all = new Set(PLACE_IDS), L = land(), near = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1])

test('from any place every road leads where it says, on foot', () => {
  for (const a of PLACE_IDS) for (const b of ROUTES[a].to) { const only = new Set([a, b]), w = wayTo(L.places[a], L.places[b], all, 99999); assert.deepEqual(w.at(-1), L.places[b], `${a} to ${b}`); for (let i = 1; i < w.length; i++) assert.equal(near(w[i - 1], w[i]), 1); assert.ok(only.size) }
})
test('every door and signpost has ground before it that can be reached', () => {
  for (const h of L.houses) { const w = wayTo(L.places.meadow, [h.x, h.y + 1], all, 99999); assert.ok(near(w.at(-1) ?? L.places.meadow, [h.x, h.y + 1]) < 3, `${h.town} ${h.roof}`) }
  for (const s of signs()) assert.equal(placeAt(s.x, s.y), s.place)
})
test('what is under the mist keeps you out, and a tap into it stops at its edge', () => {
  const open = new Set(['meadow']), w = wayTo(L.places.meadow, L.places.shore, open); assert.ok(w.length > 0); for (const [x, y] of w) assert.equal(placeAt(x, y), 'meadow'); assert.equal(firm(...L.places.shore, open), false)
})
test('no tile is bare: what you cannot walk on is water, a house, rock, or has something growing on it', () => {
  const stood = new Set(); for (const t of standing(0, 0, W, H)) { const x0 = Math.floor((t.x + 2) / 16), x1 = Math.floor((t.x + t.p.w - 3) / 16), y1 = Math.floor(t.foot / 16); for (let y = Math.floor(t.y / 16); y <= y1; y++) for (let x = x0; x <= x1; x++) stood.add(y * W + x) }
  let bare = 0; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (kindAt(x, y) === Kind.wall && !flat(x, y).length && !stood.has(y * W + x)) bare++
  assert.equal(bare, 0)
})
test('the same ground every time, and every pixel of it painted', () => { const a = scene(40, 215, 20, 20), b = scene(40, 215, 20, 20); assert.deepEqual(a.d, b.d); assert.ok(a.d.every((c) => c >>> 24 === 255)) })
test('you, four ways, and a picture that says nothing still makes somebody', () => { const m = walker(PLAIN); for (const w of Object.values(m)) for (const p of w) assert.ok(p.d.some(Boolean)); assert.deepEqual(lookOf(new Uint8ClampedArray(80 * 80 * 4), 80, [40, 20]), PLAIN) })
