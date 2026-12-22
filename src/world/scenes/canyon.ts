// Redstep Canyon: red walls in their layers, an arch the path goes under, a plank bridge nobody has mended, and the dry bed of a river, stepped.
import { mix } from '../../screens/stage.ts'
import { fill, hills, land, step, way } from './deep.ts'
import { cloud, painted, pads, sky, type Kit } from './kit.ts'

const RED = ['#4b2145', '#6f2b45', '#963a40', '#b9503c', '#d6703f', '#ec9852', '#fcc67c'] as const
const SHADE = ['#351b41', '#4a234c', '#632d50', '#7e3c50', '#9b5150'] as const
const MIST = ['#a5688a', '#bd7a87', '#d4938a', '#e9b195', '#f8d0a4'] as const
const EARTH = ['#a5483a', '#b95a3d', '#c96c43', '#d9824d', '#e79c5f'] as const
/** The layers the walls are cut through, from the ground up: how much lighter or darker each one is. */
const BEDS = [0, 0.1, 0, -0.16, 0.04, 0.2, 0.2, 0, -0.1, -0.1, 0.06, 0, 0.24, -0.06, 0, -0.18, 0.08, 0.08, 0, 0.18] as const

const high = (k: Kit) => Math.min(k.y * 0.72, 92)
/** The arch: its middle, the hole in it, and how tall it stands. The path runs through. */
const arch = (k: Kit) => { const T = high(k); return { x: k.w * 0.625, a: Math.max(9, T * 0.2), b: T * 0.62, T } }
const bridge = (k: Kit) => { const T = high(k); return { x0: k.w * 0.2, y0: k.y - T * 0.66, x1: k.w * 0.625 - T * 0.44, y1: k.y - T * 0.6, sag: T * 0.1 } }

function cactus(k: Kit, x: number, foot: number, n: number): void {
  const { r, soft, blot } = k, a = Math.max(1, Math.round(n * 0.09))
  soft(0.3, () => blot(x + n * 0.25, foot, n * 0.35, Math.max(1, n * 0.05), '#3a1430'))
  const limb = (p: number, top: number, low: number, m: number) => { r(p - m, top + 1, m * 2 + 1, low - top - 1, '#3f7a52'); r(p - m + 1, top, Math.max(1, m * 2 - 1), 1, '#c6dc7a'); r(p - m, top + 1, 1, low - top - 1, '#a9cc6c'); if (m > 1) { r(p - m + 1, top + 1, 1, low - top - 1, '#6fa75a'); r(p, top + 2, 1, low - top - 2, '#2c5a4c') } r(p + m, top + 1, 1, low - top - 1, '#23494a') }
  limb(x, foot - n, foot, a)
  const m = Math.max(1, a - 1); for (const [d, at, up] of [[-1, 0.42, 0.34], [1, 0.56, 0.28]] as const) { const o = d * (a + m + Math.max(2, n * 0.09)), q = foot - n * at; r(Math.min(x, x + o), q - m, Math.abs(o), m * 2, '#3f7a52'); r(Math.min(x, x + o), q - m, Math.abs(o), 1, '#8fbb62'); limb(x + o, q - n * up, q + m, m) }
  if (n > 24) { r(x - 1, foot - n - 2, 3, 2, '#ff8fa8'); r(x, foot - n - 3, 1, 1, '#ffe08a') }
}

export const canyon = painted(6233, (k) => {
  const { w, h, y, r, raw, blot, rnd, one, soft, dark } = k, n1 = hills(12), n2 = hills(31), { x: ax, a: aa, b: ab, T } = arch(k), s = T / 90
  sky(k, { noon: ['#1f86b4', '#43a5c4', '#77c5cc', '#b2dfca', '#ecebbf', '#ffe0a0'], dusk: ['#3a3f86', '#7a4c94', '#c45f8c', '#f28472', '#ffb869', '#ffe3a0'] }, [0.34, 0.36])
  for (const [a, q, m] of [[0.52, 0.17, 34], [0.86, 0.3, 26], [0.36, 0.62, 20]] as const) cloud(k, w * a, y * q, m, 7, ['#fff9ea', '#f4e3d2', '#dcb8b4'])
  /** a wall of rock from x0 to x1: `edge` moves its sides in and out by height, `at` 0 lets the sky through */
  const wall = (x0: number, x1: number, tall: number, foot: number, of: readonly string[], n: number, o: { light?: number; edge?: (up: number) => number; hole?: (x: number, q: number) => number; bed?: number; cut?: number } = {}) => fill(k, x0 - 30, foot - tall - 4, x1 + 30, foot + 2, (x, q) => {
    const e = foot - q, up = e / tall, out = o.edge?.(up) ?? 0, ledge = Math.round((n1(n, Math.floor(e / (5 * s))) - 0.5) * 5 * s), l = x0 - out + ledge, m = x1 + out + ledge
    if (x < l || x > m || e > tall - n1(x * 0.13, n + 3) * 4 * s) return ''
    const hole = o.hole?.(x, q) ?? 1; if (hole <= 0) return ''
    const u = (x - l) / Math.max(1, m - l), bed = BEDS[((Math.floor(e / ((o.bed ?? 3.4) * s) + n1(x * 0.035, n) * 1.3) % 20) + 20) % 20], face = n1(x * 0.2 / Math.max(0.6, s) + n * 9, e * 0.02) + (n2(x * 0.5, e * 0.07) - 0.5) * 0.3
    // the thickness of an arch: its roof and near leg in shadow, the far leg with the sun on it
    if (hole < 0.3 && x > ax - aa * 0.7) return x > ax + aa * 0.72 && q > y - ab * 0.62 ? of[hole < 0.06 ? 6 : 4 + (bed > 0.1 ? 1 : 0)] : hole < 0.24 ? of[bed > 0.1 ? 1 : 0] : of[2]
    const crack = face < 0.3 ? -0.2 : face > 0.74 ? 0.1 : 0, block = Math.floor((x + n1(0, e * 0.1) * 5) / (13 * s + 2)) - (n1(x * 0.11 + n * 3, 1) > 0.5 ? 1 : 0)
    return step(of, (o.light ?? 0.58) - (u - 0.5) * (o.cut ?? 0.42) + bed * 1.25 + crack + (n1(block * 3.7, n) - 0.5) * 0.22 + (up > 0.95 ? 0.22 : 0) - (up < 0.16 ? 0.1 : 0))
  })
  // far off, in the dust of the day
  wall(w * 0.3, w * 0.45, T * 0.42, y, MIST, 5, { light: 0.62, edge: (u) => (1 - u) ** 2 * 16 * s }); wall(w * 0.56, w * 0.68, T * 0.3, y, MIST, 7, { light: 0.6, edge: (u) => (1 - u) ** 2 * 20 * s }); wall(w * 0.76, w * 0.98, T * 0.56, y, MIST, 2, { light: 0.55, edge: (u) => (1 - u) ** 2 * 12 * s })
  // the arch, whole from one leg to the other, and the bridge that hangs from it
  wall(ax - T * 0.42, ax + T * 0.4, T, y + 2, RED, 15, { light: 0.6, edge: (u) => (1 - u) ** 2.4 * 15 * s - (u > 0.72 ? (u - 0.72) * 34 * s : 0), hole: (x, q) => { const e = Math.max(0, (y - ab * 0.46 - q) / (ab * 0.54)), m = aa * (1 + (n1(q * 0.14, 6) - 0.5) * 0.3 + Math.max(0, 1 - (y - q) / (ab * 0.3)) * 0.12); return Math.hypot((x - ax - s * 2) / m, e) - 1 } })
  const b = bridge(k), hang = (f: number) => [b.x0 + (b.x1 - b.x0) * f, b.y0 + (b.y1 - b.y0) * f + Math.sin(f * Math.PI) * b.sag] as const, N = Math.round(b.x1 - b.x0)
  for (let i = 0; i <= N; i++) { const [x, q] = hang(i / N); if (i !== Math.round(N * 0.62)) r(x, q, 1, 2, i % 2 ? '#e2b070' : '#6a3a38'); r(x, q - 6 * s - 1, 1, 1, '#4b2145'); if (i % 4 === 0) r(x, q - 6 * s, 1, 6 * s, '#6a3a38') }
  // the wall on the left is in its own shade; the one on the right has the sun full on it
  wall(-40, w * 0.15, y * 1.2, y + 5, SHADE, 21, { light: 0.52, cut: 0.1, bed: 5, edge: (u) => (1 - u) ** 3 * 22 * s + (u > 0.52 ? 7 * s : 0) - (u > 0.8 ? 5 * s : 0) })
  wall(w * 0.9, w + 50, T * 1.12, y + 5, RED, 27, { light: 0.72, cut: 0.5, bed: 4.4, edge: (u) => (1 - u) ** 2.6 * 16 * s - (u > 0.7 ? 7 * s : 0) })
  // light, coming over the edge of the left wall in three leaves
  for (const [a, m, o] of [[0.13, 0.1, 0.14], [0.3, 0.05, 0.09]] as const) soft(o * (1 - dark * 0.7), () => { for (let q = 0; q < y + (h - y) * 0.16; q++) { const f = q / y; raw(w * (a - 0.2 + f * 0.3), q, w * m * (0.6 + f * 0.7), 1, dark > 0.5 ? '#9fc0ff' : k.warm > 0.3 ? '#ffb27a' : '#fff0bc') } })
  // the bed of the river, and the ledges it left going down to it
  const level = (x: number, q: number) => { const d = Math.max(0, (q - y) / (h - y)), [m, a] = way(k, d), off = Math.abs(x - m) - a * 1.12, z = 1 / (d + 0.09); if (off <= 0) return 0; return Math.floor(1 + (off / (w * (0.05 + d * 0.27))) * (0.85 + n1(x * 0.022 + (x < m ? 0 : 9), Math.log(z) * 1.9) * 0.75)) }
  const earth = EARTH.map((c) => mix(c, '#ffc79a', dark * 0.4)), sand = ['#cc8450', '#dd9a5f', '#efb274'].map((c) => mix(c, '#ffe0b8', dark * 0.4))
  land(k, (x, q, d, a, z) => {
    const me = level(x, q), rise = 2 + Math.round(d * 11 * Math.min(1, h / 300)); let up = 0
    if (me < 4) for (let i = 1; i <= rise; i++) if (level(x, q - i) > me) { up = i; break }
    if (up) return up === rise && rise > 3 ? RED[0] : x < w * 0.55 ? step(SHADE, 0.78 - up * 0.11 + BEDS[(up + me * 3) % 20]) : step(RED, 0.42 + (up % 3 === 1 ? 0.14 : 0) + BEDS[(up + me * 3) % 20])
    if (me > 0 && me < 5 && x > w * 0.5) { if (level(x - 1, q) < me) return '#8f363f'; if (level(x - 2, q) < me || (d > 0.4 && level(x - 3, q) < me)) return '#ffd08a' }
    if (me > 0 && (level(x, q + 1) < me || level(x, q + 2) < me)) return x < w * 0.55 ? '#f3b070' : '#ffd08a'
    const v = n1(a * 0.24, z * 0.9) * 0.62 + n2(a * 0.7, z * 2.4) * 0.38
    if (me === 0) return sand[v > 0.66 ? 2 : v > 0.34 ? 1 : 0]
    return step(earth, v * 0.9 + 0.1 - d * 0.12 + (me % 2) * 0.1)
  })
  for (let i = 0; i < w * 1.1; i++) { const d = rnd(1000) / 1000, x = rnd(w), q = y + 4 + d * (h - y); r(x, q, 1 + d * 3, 1, i % 3 ? '#8a3838' : '#f5bd80'); if (i % 13 === 0) { const a = 1 + d * 3; r(x, q - a, a * 2, a + 1, '#a5483a'); r(x, q - a, a * 1.2, 1, '#f3b070'); r(x + a * 1.4, q - a + 1, a * 0.7, a, '#6f2b45') } }
  // what grows here: straight cactus, and scrub that has dried to wire
  const scrub = (x: number, q: number, n: number) => { soft(0.25, () => blot(x + 2, q, n * 0.9, Math.max(1, n * 0.16), '#3a1430')); for (let i = 0; i < n * 2.6; i++) { const u = (rnd(200) - 100) / 100, m = n * (0.5 + rnd(50) / 100) * (1 - Math.abs(u) * 0.35), c = one(['#8a6a3a', '#c0924a', '#ddb765', '#5f4634']); for (let j = 0; j < m; j++) r(x + u * n * 0.9 * (j / m) ** 1.3 + (j % 5 === 4 ? 1 : 0), q - j, 1, 1, c) } }
  for (const [a, d, n] of [[0.3, 0.02, 11], [0.86, 0.05, 17], [0.4, 0.045, 8], [0.92, 0.4, 40], [0.04, 0.2, 15]] as const) cactus(k, Math.round(w * a), Math.round(y + 2 + d * (h - y)), Math.round(n * Math.max(0.6, Math.min(1, h / 330))))
  for (const [a, d, n] of [[0.2, 0.05, 5], [0.76, 0.09, 6], [0.07, 0.47, 9], [0.9, 0.62, 11], [0.14, 0.66, 8]] as const) scrub(w * a, y + d * (h - y), n)
  // right in front: a prickly pear in one corner, its fruit ripe, and grass gone to straw in the other
  const S = Math.max(0.62, Math.min(1, h / 330)), pear = (x: number, q: number, a: number, m: number) => { a *= S; m *= S; blot(x, q, a, m, '#24504a'); blot(x - 1, q, a - 1, m - 1, '#478454'); blot(x - a * 0.25, q - m * 0.2, a * 0.62, m * 0.66, '#6da75c'); blot(x - a * 0.4, q - m * 0.42, a * 0.32, m * 0.3, '#a5cb6c'); for (let i = 0; i < 9; i++) r(x + (rnd(200) / 100 - 1) * a * 0.7, q + (rnd(200) / 100 - 1) * m * 0.7, 1, 1, '#f3e6a8') }
  const at = (x: number, up: number): [number, number] => [x * S, h - up * S]
  for (const [x, up, a, m] of [[3, 46, 9, 12], [24, 32, 9, 11], [-2, 22, 12, 13], [14, 14, 12, 14], [35, 10, 10, 11], [48, 1, 9, 8], [5, 2, 12, 9]] as const) pear(...at(x, up), a, m)
  for (const [x, up] of [[0, 59], [7, 57], [29, 43], [22, 44], [42, 19], [36, 21]] as const) { const [p, q] = at(x, up); r(p - 1, q - 2, 4, 4, '#a52c58'); r(p - 1, q - 2, 2, 2, '#ff7d8e'); r(p, q - 3, 2, 1, '#ffd27a') }
  for (let i = 0; i < 95 * S; i++) { const f = rnd(1000) / 1000, x = w - f * f * w * 0.3 + 3, n = (12 + (1 - f) * 30 + rnd(9)) * S, lean = -4 - rnd(12), c = one(['#7a4a3a', '#b98146', '#dca95a', '#f6d488']); for (let j = 0; j < n; j++) r(x + lean * (j / n) ** 2, h - j, 1, 1, c) }
  pads(k, dark > 0.5 ? ['#ffd9a8', '#f3bf8c', '#c07a5c', '#5c2a40'] : ['#dfa066', '#cf8a55', '#a0563e', '#5c2a40'])
  if (dark > 0.4) { const [x, q] = hang(0.5); soft(0.22, () => { blot(x, q - 2, 9 * s, 8 * s, '#ffb552', true) }); raw(x - 1, q - 5, 3, 4, '#ffd98a'); raw(x, q - 4, 1, 2, '#fffbe0') }
}, (k, t) => {
  const { w, h, y, r, raw, soft } = k
  // a hawk going round, and its shadow going over the ground
  const c = t * 0.035, x = w * (0.55 + Math.cos(c) * 0.24), q = y * (0.27 + Math.sin(c) * 0.09), up = t % 28 < 5 ? (t % 2 ? -2 : 1) : -1, d = Math.sin(c) > 0 ? 1 : -1
  for (const e of [-1, 1]) { r(x + e * 2, q + up * 0.5, 3, 1, '#3f2036'); r(x + e * 5 - 0.5, q + up, 3, 1, '#3f2036'); r(x + e * 7, q + up * 1.6 + 1, 1, 1, '#3f2036') } r(x - 1, q, 3, 2, '#5a2c3c'); r(x + d * 2, q, 1, 1, '#f3b070')
  const sx = w * (0.5 + Math.cos(c) * 0.42), sq = y + (h - y) * (0.42 + Math.sin(c) * 0.24); soft(0.24, () => { for (let i = -11; i <= 11; i++) { const m = Math.abs(i); r(sx + i, sq - m * 0.25 + (m > 8 ? 2 : 0), 1, m < 3 ? 5 : m < 8 ? 3 : 1, '#3a1430') } })
  // dust along the bed, and in the light
  for (let i = 0; i < 20; i++) { const f = ((i * 37) % 100) / 100, a = (i * 53 + t * (0.7 + f * 2)) % (w + 50) - 40, b = y + 3 + f * (h - y) * 0.9 + Math.sin(t * 0.08 + i) * 2; soft(0.2, () => { r(a, b, 9 + f * 26, 1, '#ffe2b0'); r(a + 5, b + 1, 5 + f * 14, 1, '#ffe2b0') }) }
  for (let i = 0; i < 16; i++) { const b = (i * 29 + t * 0.22) % (y * 1.05), a = w * (b / y) * 0.3 - w * 0.06 + ((i * 41 + t * 0.2) % (w * 0.13)); if (Math.sin(t * 0.13 + i * 2) > 0) raw(a, b, 1, 1, k.dark > 0.5 ? '#c5d8ff' : '#fff6d2') }
})
