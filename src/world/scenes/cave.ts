// Hollowdeep Cave: one great room under the hills, a hole in its roof that lets a little day in, and a lake with a whole reef of crystal on the far side.
import { mix } from '../../screens/stage.ts'
import { fill, hills, land, slabs, step } from './deep.ts'
import { painted, pads, type Kit } from './kit.ts'

type Gem = readonly [deep: string, body: string, lit: string, edge: string]
const VIOLET: Gem = ['#4a2a9c', '#8148e0', '#b98aff', '#f3e2ff'], AQUA: Gem = ['#0f5f94', '#1ea6cc', '#6be8ea', '#e6fffb'], ROSE: Gem = ['#8a2470', '#d8489c', '#ff94c4', '#ffe6f0']
/** the hour never reaches in here, so the stone is mixed bright and comes out dim */
const FAR = ['#3c5c98', '#4a78ae', '#5e98c0', '#7cbcd0', '#a6e0de'] as const
const MID = ['#3a3a80', '#4c4f9c', '#6470b8', '#86a0d2', '#b0dcea'] as const
const NEAR = ['#241f52', '#332c6c', '#4a4090', '#7468b8', '#a8b4e8'] as const
const SLAB = ['#574580', '#68548e', '#7a659c', '#8d79ac', '#a895c0'] as const

/** The lake: its far edge, its near edge, and where the big crystals stand. */
const lake = (k: Kit) => { const s = Math.min(k.y, 122) / 122; return { far: Math.round(k.y - 33 * s), near: (x: number) => k.y + 4 * s + Math.sin(x * 0.05 + 1) * 2.4 * s + Math.sin(x * 0.17) * s, s, x: k.w * 0.6 } }
/** One crystal, from its foot: three faces and a cut tip. Turned over (`up` -1) it is its own picture in the water. */
function gem(k: Kit, x: number, foot: number, n: number, a: number, lean: number, c: Gem, up = 1, wet = 0): void {
  const tip = Math.min(n * 0.4, a * 1.9), of = wet ? c.map((e) => mix(e, '#123a7c', wet)) as unknown as Gem : c
  for (let j = 0; j < n; j++) {
    if (wet && j % 5 === 4) continue
    const f = j / n, end = n - j, m = end < tip ? a * (end / tip) : a * (0.8 + f * 0.2), p = x + lean * f + (wet && j % 3 === 0 ? 1 : 0), q = foot - up * j - (up > 0 ? 1 : 0), L = Math.round(p - m), W = Math.max(1, Math.round(m * 2)), one = Math.max(1, Math.round(W * 0.34)), two = Math.round(W * 0.38)
    k.raw(L, q, W, 1, of[1]); k.raw(L, q, one, 1, end < tip ? of[3] : of[2]); if (W > 2) k.raw(L + one + two, q, W - one - two, 1, of[0])
    if (W > 4 && end >= tip) k.raw(L + one, q, 1, 1, j % 7 < 5 ? of[3] : of[2]); if (W > 5 && j % 11 === 3) k.raw(L + one + 2, q, 2, 1, of[2])
  }
}
const REEF: readonly [number, number, number, number, Gem][] = [[-31, 15, 3, -6, AQUA], [27, 22, 3.6, 9, ROSE], [-20, 29, 4, -9, VIOLET], [36, 11, 2.6, 6, VIOLET], [15, 40, 5, 9, AQUA], [-10, 46, 5.6, -7, AQUA], [3, 62, 7.4, 2, VIOLET], [-25, 12, 3, -2, ROSE], [21, 15, 3.2, 3, VIOLET], [-5, 21, 4, -4, ROSE], [10, 18, 3.6, 5, AQUA]]
const SIDES: readonly [number, readonly [number, number, number, number, Gem][]][] = [[0.09, [[-6, 16, 2.6, -4, AQUA], [0, 25, 3.4, 1, AQUA], [6, 13, 2.4, 4, VIOLET]]], [0.94, [[-7, 13, 2.4, -4, ROSE], [0, 23, 3.2, -1, ROSE], [6, 15, 2.6, 4, VIOLET]]]]

export const cave = painted(7348, (k) => {
  const { w, h, y, r, raw, blot, rnd, one, soft } = k, n1 = hills(5), n2 = hills(14), L = lake(k), s = L.s, hx = w * 0.4
  // the far wall, lightest where the day comes in
  fill(k, 0, 0, w, L.far + 2, (x, q) => {
    const near = Math.hypot((x - hx - q * 0.32) / (w * 0.62), (q - y * 0.3) / (y * 0.95)), folds = n1(x * 0.11 + n1(3, q * 0.03) * 2, q * 0.022) * 0.6 + n2(x * 0.3, q * 0.09) * 0.4
    return step(FAR, 0.86 - near * 0.8 + (folds - 0.5) * 0.7)
  })
  // the hole in the roof: a scrap of sky, its broken edge, roots let down through it
  const A = 17 * s, B = 7 * s; blot(hx, B * 0.7, A + 3, B + 2, '#d6f4ee'); blot(hx, B * 0.5, A, B, '#bfeaff', true); blot(hx - 3 * s, B * 0.4, A * 0.7, B * 0.6, '#f4fff6', true)
  for (let i = 0; i < 9; i++) { const x = hx - A + (i / 8) * A * 2, n = (6 + rnd(16)) * s; for (let j = 0; j < n; j++) r(x + Math.sin(j * 0.5 + i) * 0.8, j + (Math.abs(i - 4) < 3 ? 0 : 2), 1, 1, j % 5 === 2 ? '#a8d86a' : '#4f8a58') }
  // teeth of stone, hung and standing, three rows of them, each nearer one darker and larger
  const tooth = (x: number, from: number, n: number, a: number, dir: 1 | -1, of: readonly string[]) => { for (let j = 0; j < n; j++) { const f = 1 - j / n, m = a * (f ** 1.7 * 0.8 + f * 0.2) + (((j * 5 + Math.round(x)) % 9) < 2 ? 0.8 : 0), q = from + dir * j, W = Math.max(1, Math.round(m * 2)), l = Math.round(x - m), side = x > hx ? 1 : 0; r(l, q, W, 1, of[1]); if (W > 2) { r(side ? l : l + W - Math.max(1, Math.round(W * 0.28)), q, Math.max(1, Math.round(W * 0.28)), 1, j % 6 === 5 ? of[2] : of[3]); r(side ? l + Math.round(W * 0.66) : l, q, Math.max(1, Math.round(W * 0.34)), 1, of[0]) } if (W > 5) { r(side ? l : l + W - 1, q, 1, 1, of[4]); if (j % 6 === 5) r(l + 1, q, W - 2, 1, of[0]) } } }
  for (let i = 0; i < 30; i++) { const x = (i / 30) * w + rnd(5), d = Math.abs(x - hx) / w; if (d < 0.1) continue; tooth(x, -2, (10 + d * 52 + rnd(16)) * s, (2 + rnd(3)) * s + 0.6, 1, MID) }
  for (let i = 0; i < 22; i++) { const x = (i / 22) * w + rnd(6); if (Math.abs(x - L.x) < 34 * s) continue; tooth(x, L.far + 1, (7 + rnd(20)) * s, (2.4 + rnd(3)) * s + 0.6, -1, MID) }
  for (const [a, m] of [[0.2, 6], [0.83, 7]] as const) { const x = w * a; for (let q = -2; q < L.far + 3; q++) { const f = (q / L.far) * 2 - 1, W = Math.round((m * (0.42 + f * f * 0.7 + (q % 9 < 2 ? 0.1 : 0))) * s * 2), l = Math.round(x - W / 2), side = a > 0.4; r(l, q, W, 1, MID[1]); r(side ? l : l + Math.round(W * 0.7), q, Math.max(1, W * 0.3), 1, q % 9 < 2 ? MID[4] : MID[3]); r(side ? l + W * 0.68 : l, q, Math.max(1, W * 0.32), 1, MID[0]) } }
  // threads of light let down by something small that lives on the roof
  for (let i = 0; i < 34; i++) { const x = rnd(w), n = (8 + rnd(30)) * s; if (Math.abs(x - hx) < 24 * s) continue; for (let j = 0; j < n; j += 3) raw(x, 6 * s + j, 1, 1, j + 3 >= n ? '#c6fff0' : '#2f9fae') }
  // the water, holding all of it upside down
  const deepest = (x: number) => L.near(x)
  fill(k, 0, L.far, w, y + 14, (x, q) => {
    if (q > deepest(x)) return ''; const f = (q - L.far) / (y - L.far), v = n1(x * 0.045, q * 0.55) * 0.7 + n2(x * 0.16, q * 0.9) * 0.3, m = 1 - Math.abs(x - L.x) / (w * 0.5)
    return f < 0.05 ? '#1b3a78' : v > 0.74 ? '#46b4cc' : v > 0.6 ? '#2a86b4' : step(['#16356e', '#1a4480', '#1d5592', '#2068a2'], v * 0.8 + m * 0.42 - f * 0.12)
  }, true)
  for (const [dx, n, a, lean, c] of REEF) gem(k, L.x + dx * s, L.far + 1, Math.min(n * s * 0.8, y - L.far), a * s, lean * s * 0.7, c, -1, n > 24 ? 0.18 : 0.3)
  for (const [at, of] of SIDES) for (const [dx, n, a, lean, c] of of) gem(k, w * at + dx * s, L.far + 1, n * s * 0.6, a * s, lean * s * 0.6, c, -1, 0.3)
  for (let i = 0; i < 40; i++) { const q = L.far + 2 + rnd(y - L.far - 3), f = (q - L.far) / (y - L.far); raw(rnd(w), q, 3 + f * 9 + rnd(4), 1, one(['#5fd0dc', '#2f8fc0', '#143066', '#143066'])) }
  // the day, coming down in a leaf of light onto the reef
  for (const [a, m, o] of [[-1, 2.6, 0.12], [-0.6, 1.7, 0.14], [-0.2, 0.8, 0.16]] as const) soft(o, () => { for (let q = 2; q < L.far + 2; q++) { const f = q / L.far; raw(hx + A * a * 0.7 + (L.x - hx) * f - f * 12 * s, q, A * m * (0.62 + f * 0.75), 1, '#d2f6ff') } })
  // the reef, on its shelf
  blot(L.x, L.far + 1, 46 * s, 4 * s, NEAR[0]); blot(L.x - 2, L.far, 43 * s, 3 * s, NEAR[2]); for (const [o, a] of [[0.1, 1], [0.13, 0.7], [0.16, 0.42]] as const) soft(o, () => blot(L.x, L.far - 20 * s, 58 * s * a, 44 * s * a, '#a07aff', true))
  for (const [dx, n, a, lean, c] of REEF) gem(k, L.x + dx * s, L.far + 1 + (n < 25 ? 1 : 0), n * s, a * s, lean * s, c)
  for (const [at, of] of SIDES) { soft(0.16, () => blot(w * at, L.far - 9 * s, 17 * s, 16 * s, of[0][4][1], true)); for (const [dx, n, a, lean, c] of of) gem(k, w * at + dx * s, L.far + 2, n * s, a * s, lean * s, c) }
  // the floor: flat stone, broken, its near edges catching what light there is
  const piece = slabs(4)
  land(k, (x, q, d, a, z) => {
    const e = q - deepest(x); if (e < 0) return ''; if (e < 1.5) return '#a6e6e6'; if (e < 3 + s * 2) return '#3c4c8e'
    const [id, edge, , dy] = piece(a * 0.2, z * 0.74), crack = 0.03 + d * 0.02; if (edge < crack) return d < 0.1 ? SLAB[0] : '#38295e'
    const v = n1(a * 0.4 + id * 40, z * 0.8) * 0.5 + id * 0.42; if (d > 0.07 && edge < crack * 2.4 && dy > 0 && id > 0.3) return id > 0.65 ? '#a9c4d8' : '#93a0c4'
    return step(SLAB, 0.06 + v * 0.8 - d * 0.08 + Math.max(0, 0.16 - d) * 1.6)
  })
  for (const [a, b, o] of [[70, 13, 0.07], [48, 8, 0.1], [26, 4, 0.12]] as const) soft(o, () => blot(L.x, y + 9 * s, a * s, b * s, '#a58cff', true))
  for (let i = 0; i < w * 0.8; i++) { const d = rnd(1000) / 1000, q = y + 8 + d * (h - y); r(rnd(w), q, 1 + d * 3, 1, i % 3 ? '#43326c' : '#b9b4dc') }
  // still pools, off to the sides, each with a bit of the light in it
  for (const [a, d, m] of [[0.93, 0.34, 15], [0.05, 0.71, 17], [0.88, 0.72, 20]] as const) { const x = w * a, q = y + d * (h - y), z = m * Math.min(1, h / 300), b = Math.max(2, z * 0.26); blot(x, q + 1, z + 1, b + 1, '#b4c4ea'); blot(x, q, z + 1, b + 1, '#322c66'); blot(x, q, z, b, '#1a4e90', true); blot(x + 1, q + 1, z * 0.72, b * 0.6, '#2784b4', true); raw(x - z * 0.4, q, z * 0.6, 1, '#9af0ee'); raw(x - z * 0.1, q + 2, z * 0.4, 1, '#c79cff') }
  // things that shine by themselves: small caps in rings, moss in the cracks
  const cap = (x: number, q: number, n: number, c: Gem) => { const a = Math.max(2, n * 0.5), b = Math.max(1, n * 0.32); soft(0.13, () => { blot(x, q - n * 0.6, n * 1.3, n * 1.1, c[2], true); blot(x, q, n * 1.1, n * 0.28, c[2], true) }); r(x - n * 0.09, q - n * 0.7, Math.max(1, n * 0.2), n * 0.7, '#e8e4f4'); if (n > 9) r(x + n * 0.06, q - n * 0.7, 1, n * 0.7, '#8d86c0'); for (let j = -Math.round(b); j <= Math.round(b * 0.35); j++) { const m = a * Math.sqrt(Math.max(0, 1 - (j / (b + 0.5)) ** 2)); raw(x - m, q - n * 0.72 + j, m * 2, 1, j < -b * 0.45 ? c[2] : j < b * 0.1 ? c[1] : c[0]) } if (n > 6) { raw(x - a * 0.55, q - n * 0.72 - b * 0.5, Math.max(1, a * 0.3), Math.max(1, b * 0.3), c[3]); raw(x + a * 0.2, q - n * 0.72 - b * 0.3, Math.max(1, a * 0.22), 1, c[3]) } if (n > 12) for (let i = -2; i <= 2; i++) r(x + i * a * 0.3, q - n * 0.72 + b * 0.4, 1, 2, '#c9f4ea') }
  const LAMP: Gem = ['#0d7a78', '#1fc4a4', '#7af7c8', '#f0fff0']
  for (const [a, d, n, c] of [[0.02, 0.1, 7, LAMP], [0.06, 0.11, 5, LAMP], [0.97, 0.16, 8, AQUA], [0.92, 0.175, 5, AQUA], [0.03, 0.33, 9, LAMP], [0.09, 0.345, 6, LAMP], [0.98, 0.49, 11, ROSE], [0.92, 0.51, 7, ROSE], [0.04, 0.6, 10, LAMP], [0.11, 0.615, 6, LAMP]] as const) cap(w * a, y + d * (h - y), n * Math.max(0.7, Math.min(1, h / 330)), c)
  for (let i = 0; i < 80; i++) { const d = 0.05 + rnd(95) / 100, side = rnd(2), x = side ? w - rnd(w * 0.22) : rnd(w * 0.22), q = y + d * (h - y); raw(x, q, 1 + rnd(2), 1, one(['#36d8b0', '#1c8f92', '#a8ffd8'])) }
  // right in front: the roof's own teeth at the top corners, tall lamps of fungus at one foot and broken crystal at the other
  for (const [a, n, m] of [[0.02, 56, 10], [0.12, 33, 7], [0.2, 17, 4], [0.985, 68, 11], [0.87, 38, 7], [0.78, 20, 4], [0.7, 10, 3]] as const) tooth(w * a, -2, n * s, m * s + 0.5, 1, NEAR)
  const S = Math.max(0.6, Math.min(1, h / 330)), foot = (x: number, up: number): [number, number] => [x, h - up * S]
  blot(4, h + 4, 46 * S, 17 * S, NEAR[0]); blot(2, h + 6, 42 * S, 17 * S, NEAR[2]); blot(w - 2, h + 5, 44 * S, 16 * S, NEAR[0]); blot(w - 4, h + 7, 40 * S, 16 * S, NEAR[2])
  for (const [x, up, n, c] of [[29, 9, 24, AQUA], [6, 12, 46, LAMP], [20, 4, 33, LAMP], [40, 2, 14, LAMP]] as const) { const [p, q] = foot(x * S, up); cap(p, q, n * S, c) }
  for (const [x, up, n, a, lean, c] of [[30, 6, 20, 4, -8, AQUA], [2, 10, 50, 7, 5, VIOLET], [15, 6, 36, 6, -5, VIOLET], [23, 2, 17, 4, -3, ROSE], [7, 1, 19, 5, 3, ROSE]] as const) { const [p, q] = foot(w - x * S, up); gem(k, p, q, n * S, a * S, lean * S, c) }
  pads(k, ['#a99cc8', '#9688ba', '#5f4f92', '#2c2256'])
}, (k, t) => {
  const { w, h, y, raw, soft, blot } = k, L = lake(k), s = L.s, hx = w * 0.4
  // a drop lets go of the roof, falls, and the lake answers in rings
  for (let i = 0; i < 4; i++) { const life = 34 + i * 9, a = (t + i * 13 + 20) % life, x = w * [0.3, 0.74, 0.46, 0.12][i], q = L.far + (y - L.far) * [0.6, 0.72, 0.84, 0.45][i], from = y * 0.24; if (a < 8) { const p = from + (q - from) * (a / 8) ** 2; raw(x, p, 1, 3, '#dffcff') } else if (a < 24) { const e = (a - 8) * 0.95 * (0.5 + s * 0.5), b = Math.max(1, e * 0.24); soft(1 - (a - 8) / 17, () => { for (let j = -Math.round(b); j <= Math.round(b); j++) { const m = e * Math.sqrt(Math.max(0, 1 - (j / (b + 0.4)) ** 2)), n = j === Math.round(b) || j === -Math.round(b) ? m : 1; if (q + j < y) { raw(x - m, q + j, n, 1, '#c4fbf4'); raw(x + m - n, q + j, n + 1, 1, '#c4fbf4') } } }) } }
  // light walking on the water
  for (let i = 0; i < 22; i++) { const f = ((i * 37) % 100) / 100, q = L.far + 2 + f * (y - L.far - 4), x = L.x + (((i * 53) % 100) / 100 - 0.5) * w * 0.62 + Math.sin(t * 0.14 + i) * 3; if (Math.sin(t * 0.22 + i * 1.7) > 0.1) raw(x, q, 2 + f * 5, 1, i % 3 ? '#a4f4f0' : '#d9b8ff') }
  // the crystals, one after another, catch it
  for (let i = 0; i < 5; i++) { const [dx, n, , lean] = REEF[(i * 3 + Math.floor(t / 14)) % REEF.length], a = t % 14, x = L.x + (dx + lean * 0.72) * s, q = L.far - n * 0.72 * s; if (a < 6 && i < 2) { const m = a < 3 ? a : 5 - a; raw(x - m, q, m * 2 + 1, 1, '#ffffff'); raw(x, q - m, 1, m * 2 + 1, '#ffffff') } }
  soft(0.07 + 0.05 * Math.sin(t * 0.16), () => blot(L.x, L.far - 18 * s, 44 * s, 34 * s, '#b48aff', true))
  // dust in the shaft, and spores going up from the caps
  for (let i = 0; i < 20; i++) { const f = ((i * 0.171 + t * 0.0035) % 1), x = hx + (L.x - hx) * f + (((i * 31) % 20) - 10) * s + Math.sin(t * 0.07 + i) * 2; if (Math.sin(t * 0.1 + i * 2.3) > -0.3) raw(x, f * L.far, 1, 1, '#f2ffff') }
  for (let i = 0; i < 26; i++) { const a = (t * 0.45 + i * 19) % 60, side = i % 2, x = (side ? w - ((i * 13) % (w * 0.26)) : (i * 11) % (w * 0.26)) + Math.sin(t * 0.09 + i) * 3, q = y + ((i * 47) % 100) / 100 * (h - y) + 10 - a; if (q > y) soft(1 - a / 62, () => raw(x, q, 1, 1, i % 3 ? '#8affd4' : '#e3b8ff')) }
})
