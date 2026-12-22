// Gearholt Works: a hall with its roof in teeth, wheels as tall as a house sunk where they fell, a crane over the way in, and one gear that never stopped.
import { mix } from '../../screens/stage.ts'
import { fill, hills, land, step } from './deep.ts'
import { cloud, painted, pads, sky, type Kit } from './kit.ts'

const RUST = ['#3b2331', '#5c3038', '#84433a', '#ac5f3f', '#cf8449', '#ecb068'] as const
const IRON = ['#28303f', '#3a4654', '#50616b', '#6f8483', '#97a99c', '#c8d0b4'] as const
const WALL = ['#33303f', '#46414e', '#5c5259', '#746463', '#927f72'] as const
const PLATE = ['#4c5c60', '#5b6d6e', '#6b7e7a', '#7f9087', '#98a596'] as const
const OCHRE = ['#6a4430', '#a86c2c', '#d99b36', '#f4c95c', '#ffe9a0'] as const

/** How far up the works may go, and the one wheel that turns: its middle and its size. */
const size = (k: Kit) => { const T = Math.min(k.y, 122), s = T / 122; return { T, s, gx: k.w * 0.27, gy: k.y - 41 * s, gr: Math.max(8, 17 * s) } }

/** A gear seen face on, `turn` round, cut off at `floor`. Its rim, its spokes and its hub, lit from the upper left. */
function gear(k: Kit, x: number, y: number, a: number, teeth: number, turn: number, floor: number, of: readonly string[], o: { spokes?: number; rough?: (x: number, y: number) => number; raw?: boolean; squash?: number } = {}): void {
  const n = o.spokes ?? 6, tooth = Math.max(1.5, a * 0.13), rim = a * 0.7, sq = o.squash ?? 1
  fill(k, x - a - tooth, y - (a + tooth) * sq, x + a + tooth + 1, Math.min(floor, y + (a + tooth) * sq + 1), (p, q) => {
    const u = p - x, v = (q - y) / sq, d = Math.hypot(u, v), t = Math.atan2(v, u) + turn, bite = (((t / (Math.PI * 2)) * teeth) % 1 + 1) % 1
    if (d > a + (bite > 0.22 && bite < 0.78 ? tooth * (bite > 0.32 && bite < 0.68 ? 1 : 0.6) : 0)) return ''
    const lit = (-u - v) / (d + 1) * 0.7, g = o.rough ? (o.rough(p, q) - 0.5) * 0.8 : 0
    if (d > a) return step(of, 0.55 + lit * 0.35 + g * 0.5)
    if (d > rim) return d > a - 1.2 ? step(of, 0.66 + lit * 0.42) : d < rim + Math.max(1, a * 0.05) ? step(of, 0.38 - lit * 0.34) : step(of, 0.5 + lit * 0.22 + g)
    if (d < a * 0.24) return d < a * 0.09 ? of[0] : d > a * 0.19 ? step(of, 0.6 + lit * 0.45) : step(of, 0.52 + lit * 0.12)
    const s = (((t / (Math.PI * 2)) * n) % 1 + 1) % 1, off = Math.min(s, 1 - s) * (Math.PI * 2 / n) * d
    return off < a * 0.075 ? (Math.sin(t) * u < 0 && off > a * 0.04 ? of[1] : step(of, 0.56 + g * 0.6)) : ''
  }, o.raw)
}
/** A run of pipe, lit along its top, with a collar every so often. */
function pipe(k: Kit, x0: number, x1: number, q: number, n: number, of: readonly string[], each = 22): void {
  const { r } = k; for (let j = 0; j < n; j++) r(x0, q + j, x1 - x0, 1, step(of, j === 0 ? 0.7 : j / n < 0.4 ? 0.84 : j / n < 0.7 ? 0.45 : 0.15))
  for (let x = x0 + 6; x < x1 - 2; x += each) { r(x, q - 1, Math.max(2, n * 0.5), n + 2, of[1]); r(x, q - 1, Math.max(2, n * 0.5), 1, of[4]); r(x, q, 1, n, of[3]) }
}

export const steel = painted(8461, (k) => {
  const { w, h, y, r, raw, blot, rnd, one, soft, dark } = k, n1 = hills(23), n2 = hills(41), { s, gx, gy, gr } = size(k), X = (n: number) => Math.round(w * n), glow = 0.5 + dark * 0.5
  sky(k, { noon: ['#5b8796', '#7fa6a5', '#a5c0ac', '#cdd3ae', '#eedda6', '#fbd592'], dusk: ['#38375c', '#64456c', '#a0556a', '#db7455', '#f8a750', '#ffd684'], night: ['#0b1426', '#101f36', '#182d45', '#233e50', '#345054', '#4f6156'] }, [0.31, 0.3])
  for (const [a, q, m] of [[0.2, 0.2, 46], [0.74, 0.12, 54], [0.96, 0.42, 34]] as const) cloud(k, w * a, y * q, m, 5, ['#f2ead0', '#c9ccb8', '#96a6a2'])
  // the far yards: round towers, a gasholder's ribs, stacks, all one grey in the haze
  const haze = '#8ba19a', hazy = '#b0bda8'
  for (const [a, m, n] of [[0.7, 13, 36], [0.86, 15, 44]] as const) for (let j = 0; j < n * s; j++) { const f = j / (n * s), W = m * s * (0.62 + (f - 0.32) ** 2 * 0.95); r(w * a - W, y - n * s + j, W * 2, 1, haze); r(w * a - W, y - n * s + j, W * 0.7, 1, hazy); r(w * a + W * 0.5, y - n * s + j, W * 0.5, 1, '#77908f') }
  for (const [a, n] of [[0.58, 50], [0.64, 33], [0.785, 58], [0.97, 40]] as const) { r(w * a, y - n * s, 3 * s + 1, n * s, haze); r(w * a, y - n * s, 1, n * s, hazy); r(w * a - 1, y - n * s, 3 * s + 3, 1, '#6f8788') }
  for (let x = 0; x < w; x++) r(x, y - (6 + n1(x * 0.09, 2) * 9) * s, 1, 16 * s, '#7c9488')
  // three chimneys, banded, none of them quite straight
  for (const [a, n, m, lean] of [[0.045, 84, 5, 0], [0.165, 101, 6, 2], [0.44, 74, 4.6, -2]] as const) {
    const H = n * s; for (let j = 0; j < H; j++) { const f = j / H, W = Math.max(1, m * s * (0.72 + f * 0.4)), x = w * a + lean * (1 - f), q = y - H + j, band = f > 0.05 && f < 0.12 ? 1 : f > 0.19 && f < 0.26 ? 1 : 0, of = band ? ['#8f7a6e', '#d9cdb4', '#f5ecd0'] : ['#5c3038', '#9a5242', '#c97a52']; r(x - W, q, W * 2, 1, of[1]); r(x - W, q, Math.max(1, W * 0.55), 1, of[2]); r(x + W * 0.35, q, W * 0.65, 1, of[0]); if (!band && j % 4 === 3) r(x - W * 0.5, q, W, 1, '#84433a') }
    r(w * a + lean - m * s * 0.95, y - H - 2, m * s * 1.9, 3, '#5c3038'); r(w * a + lean - m * s * 0.95, y - H - 2, m * s, 1, '#ecb068')
  }
  // the hall: a saw's edge of glass and slate, tall windows, brick gone soft at the bottom
  const right = X(0.52), top = y - 47 * s, bay = Math.max(12, Math.round(24 * s)), run = 15 * s
  for (let x = -4; x < right; x++) { const f = (((x + 4) % bay) / bay), up = run * (1 - f); r(x, top - up, 1, up + 2, f < 0.1 ? '#e6efd8' : f < 0.16 ? '#8fb9b4' : '#544a58'); if (f >= 0.16) { r(x, top - up, 1, 1, '#a8948a'); if ((x + 4) % 4 === 0) r(x, top - up + 1, 1, up, '#46414e') } }
  fill(k, 0, top, right, y + 2, (x, q) => { const e = (y - q) / (47 * s), row = Math.floor((q - top) / 3), v = 0.66 - (x / right) * 0.3 + (n1(x * 0.08, q * 0.05) - 0.5) * 0.6 - (1 - e) * 0.18; if (q < top + 2) return RUST[4]; if (q === Math.round(top + 2)) return WALL[0]; const damp = n2(x * 0.24, q * 0.03) > 0.63 && n1(x * 0.4, 3) > e * 0.9; return damp ? step(RUST, 0.36 + v * 0.3) : (q - Math.round(top)) % 3 === 2 && (x + (row % 2) * 3) % 6 < 5 ? step(WALL, v - 0.14) : step(WALL, v) })
  r(right - 2, top, 3, 47 * s, RUST[1]); r(right - 2, top, 1, 47 * s, RUST[4])
  const pane = (x: number, q: number, a: number, n: number, hot: boolean) => { for (let j = -2; j < n; j++) { const m = j < a * 0.6 ? Math.sqrt(Math.max(0, 1 - (1 - (j + 2) / (a * 0.6 + 2)) ** 2)) * a : a; r(x - m - 1, q + j, m * 2 + 2, 1, '#2e2a38'); if (j >= 0) { if (hot) raw(x - m, q + j, m * 2, 1, j < n * 0.3 ? '#e8582a' : j < n * 0.62 ? '#ff8f34' : '#ffc95a'); else r(x - m, q + j, m * 2, 1, j < n * 0.4 ? '#a6cbc0' : '#6f9a9c') } } for (let i = -a + 2; i < a; i += 3) r(x + i, q, 1, n, '#2e2a38'); for (let j = 3; j < n; j += 4) r(x - a, q + j, a * 2, 1, '#2e2a38'); r(x - a - 1, q + n, a * 2 + 2, 1, '#b8a48c'); if (!hot) for (let i = 0; i < 4; i++) r(x - a + rnd(a * 2), q + 2 + rnd(n - 3), 2, 2, i % 2 ? '#2e2a38' : '#e2f0d4') }
  const W = Math.max(2, 5 * s)
  for (const [a, hot] of [[0.05, 0], [0.13, 1], [0.41, 0], [0.475, 0]] as const) pane(X(a), Math.round(y - 33 * s), W, Math.round(20 * s), !!hot)
  soft(0.14 * glow, () => { blot(X(0.13), y - 22 * s, 15 * s, 18 * s, '#ff8a34', true); blot(X(0.13), y - 22 * s, 10 * s, 13 * s, '#ffb04a', true) })
  // the round housing where the last gear still goes, open to the yard
  blot(gx, gy, gr * 1.42, gr * 1.42, RUST[0]); blot(gx - 1, gy - 1, gr * 1.36, gr * 1.36, RUST[3]); blot(gx, gy, gr * 1.24, gr * 1.24, '#1d1c2b'); blot(gx + 2 * s, gy + 3 * s, gr, gr * 0.92, '#2b2836')
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; r(gx + Math.cos(a) * gr * 1.3, gy + Math.sin(a) * gr * 1.3, 1, 1, RUST[5]) }
  soft(0.4, () => blot(gx, gy + gr * 0.5, gr * 0.9, gr * 0.6, '#8a3a2a', true))
  // pipes along the yard on their trestles
  for (let x = right + 4; x < w; x += Math.round(26 * s + 4)) { r(x, y - 15 * s, 2, 17 * s, IRON[1]); r(x, y - 15 * s, 1, 17 * s, IRON[3]) }
  pipe(k, right - 6, w, Math.round(y - 19 * s), Math.max(3, Math.round(6 * s)), RUST); pipe(k, right - 2, w, Math.round(y - 11 * s), Math.max(2, Math.round(4 * s)), IRON, 17)
  // the floor: plates, bolted, some lifted, some gone to rust, and the grass that has found the seams
  const P = 5.4, Q = 2.6
  const plate = PLATE.map((c) => mix(c, '#dfe2c4', dark * 0.3))
  land(k, (x, _, d, a, z) => {
    const b = z * 0.62, i = Math.floor(a / P + 40.5), row = Math.floor(b / Q + 20), u = (a / P + 40.5 - i) * P, v = (b / Q + 20 - row) * Q, id = n1(i * 5.3, row * 7.1), pu = 1 / (z > 0 ? Math.exp(z / 10) * 0.1 : 0.1 * Math.exp(z / 10)), pv = ((d + 0.09) * (h - y)) / 6.2, L = u * pu, R = (P - u) * pu, B = v * pv, F = (Q - v) * pv
    const rust = n1(a * 0.34 + 9, b * 0.9) * 0.65 + n2(a * 1.1, b * 2.4) * 0.35 - Math.max(0, 0.05 - Math.abs(x / w - 0.5) * 0.14)
    if (d > 0.025 && ((L < 1 && d > 0.05) || B < 1)) return d < 0.1 ? '#465359' : '#2a333c'
    if (d > 0.1 && (L < 2 || F < 1.6)) return rust > 0.6 ? '#dc9a5c' : '#b4bfa8'
    if (d > 0.18 && ((L > 3 && L < 5 + d * 2) || (R > 3 && R < 5 + d * 2)) && ((B > 3 && B < 5 + d * 1.6) || (F > 3 && F < 5 + d * 1.6))) return (L > 3 && L < 4.2) || (R > 4 + d * 2) ? '#cfd6bc' : '#37444c'
    if (rust > 0.64) return rust > 0.74 ? '#a35c40' : rust > 0.69 ? '#b97149' : '#8f5f4c'
    return step(plate, id * 0.72 + 0.08 + (rust - 0.4) * 0.5 - d * 0.08)
  })
  if (dark > 0.3) for (const [a, b, o] of [[34, 15, 0.07], [22, 10, 0.1], [12, 5, 0.12]] as const) soft(o, () => blot(X(0.14), y + 7 * s, a * s, b * s, '#ff9a3c', true))
  // a yellow line somebody painted to walk behind, worn away
  for (let x = 0; x < w; x += 3) if (n1(x * 0.2, 9) > 0.32) { r(x, y + 3 * s + 1, 3, Math.max(1, 2 * s), x % 9 < 4 ? '#e2ad40' : '#3a3a42') }
  const tuft = (x: number, q: number, n: number) => { soft(0.3, () => blot(x, q, n * 0.8, Math.max(1, n * 0.16), '#1c2a2c')); for (let i = 0; i < 5 + n * 0.9; i++) { const u = (rnd(200) - 100) / 100, m = n * (0.55 + rnd(50) / 100), c = one(['#3f6b45', '#5d8f4a', '#86b254', '#bcd070']); for (let j = 0; j < m; j++) r(x + u * n * (0.35 + 0.5 * (j / m) ** 2), q - j, 1, 1, c) } }
  const seam = (n: number, j: number): [number, number] => { const z = (j * Q) / 0.62, d = 1 / Math.exp(z / 10) - 0.09; return [w * 0.5 + (((n - 0.5) * P) / 0.1) * (d + 0.09), y + d * (h - y)] }
  for (let i = 0; i < 46; i++) {
    // half of it along the seams that go away from you, half along those that cross
    const [x, q] = i % 2 ? seam(rnd(9) - 4, rnd(90) / 10 - 1) : seam(rnd(80) / 10 - 4, rnd(9) - 1), d = (q - y) / (h - y), side = Math.abs(x / w - 0.5) * 2
    if (d < 0.05 || d > 1 || rnd(100) > 12 + side * 95) continue
    for (let m = 0; m < 1 + rnd(4); m++) tuft(x + (rnd(20) - 10) * (0.3 + d), q + rnd(2), (2 + d * 8) * (0.5 + rnd(70) / 100))
  }
  // the great wheels, half under the ground, the grass up round them
  const fall = (x: number, q: number, a: number, turn: number, of: readonly string[], cut: number) => { soft(0.32, () => blot(x + a * 0.25, q + 1, a * 1.25, Math.max(2, a * 0.13), '#161c28')); gear(k, x + Math.max(1, a * 0.07), q - a * cut + 1, a, Math.round(a / 2.2) + 5, turn, q + 1, [of[0], of[0], of[0], of[1], of[1]], { spokes: 6 }); gear(k, x, q - a * cut, a, Math.round(a / 2.2) + 5, turn, q + 1, of, { spokes: 6, rough: (p, e) => n2(p * 0.3, e * 0.3) }); for (let i = 0; i < a * 0.7; i++) tuft(x - a + rnd(a * 2), q + 1 + rnd(3), 2 + rnd(4) + a * 0.05) }
  fall(X(0.475), y + 5 * s + 1, 27 * s, 0.2, RUST, 0.32); fall(X(0.95), y + (h - y) * 0.44, 30 * Math.min(1, h / 330), 0.5, IRON, 0.18)
  // the crane that stands over the way in: legs, girder, cab, and its hook where it was left
  const c0 = X(0.7), c1 = X(1.02), cy = Math.round(y - 72 * s), foot = y + 6 * s, th = Math.max(3, Math.round(7 * s)), arm = X(0.5)
  for (const [x, d] of [[c0, 1], [c1, 0]] as const) for (const e of [-1, 1]) { const m = 6 * s; for (let q = cy; q < foot; q++) { const f = (q - cy) / (foot - cy), p = x + e * (1.5 * s + f * m); r(p, q, Math.max(1, 2 * s), 1, OCHRE[2]); r(p, q, 1, 1, e < 0 ? OCHRE[4] : OCHRE[1]); if (d && e < 0) { const z = Math.abs((((q - cy) / (13 * s)) % 1) * 2 - 1); r(p + z * (3 * s + f * m * 2), q, 1, 1, OCHRE[1]) } } r(x + e * (1.5 * s + m) - 2, foot - 1, 5 * s + 1, 3, OCHRE[0]) }
  r(arm, cy - th, w - arm, th, OCHRE[0]); r(arm, cy - th, w - arm, 1, OCHRE[4]); r(arm, cy - th + 1, w - arm, 1, OCHRE[2]); r(arm, cy - 1, w - arm, 1, OCHRE[2])
  if (th > 4) for (let x = arm; x < w; x++) { const z = Math.abs((((x - arm) / (th * 1.7)) % 1) * 2 - 1); r(x, cy - th + 1 + z * (th - 3), 1, 1, OCHRE[3]) }
  for (let i = 0; i < 4; i++) { r(arm + i * 3 * s, cy - th, Math.max(1, 1.5 * s), th, i % 2 ? '#2b2836' : OCHRE[3]) }
  r(c0 - 5 * s, cy, 13 * s, 9 * s, OCHRE[1]); r(c0 - 5 * s, cy, 13 * s, 1, OCHRE[3]); r(c0 - 4 * s, cy + 2 * s, 7 * s, 4 * s, '#a6cbc0'); r(c0 - 4 * s, cy + 2 * s, 3 * s, 2 * s, '#e2f0d4')
  const hx = X(0.565), hy = cy + 25 * s; r(hx - 4 * s, cy - 1, 8 * s, 3 * s + 1, '#3a4654'); r(hx - 4 * s, cy - 1, 8 * s, 1, '#97a99c'); r(hx - 2 * s, cy + 2, 1, hy - cy, '#3a3a46'); r(hx + 2 * s, cy + 2, 1, hy - cy, '#3a3a46'); r(hx - 3 * s, hy, 6 * s + 1, 4 * s, OCHRE[2]); r(hx - 3 * s, hy, 6 * s + 1, 1, OCHRE[4]); for (let i = 0; i < 9; i++) { const a = -1.3 + i * 0.52; r(hx + Math.cos(a) * 3.4 * s, hy + 8 * s + Math.sin(a) * 3.6 * s, Math.max(1, 1.8 * s), Math.max(1, 1.8 * s), i < 4 ? '#28303f' : '#6f8483') }
  // what fell off: plates on edge, bolts, a chain
  for (let i = 0; i < w * 0.5; i++) { const d = rnd(1000) / 1000, x = rnd(w), q = y + 6 + d * (h - y); r(x, q, 1 + d * 2, 1, i % 2 ? '#2f3a42' : '#c98652'); if (i % 11 === 0 && Math.abs(x / w - 0.5) > 0.22) { r(x, q - 1 - d, 2 + d * 3, 2 + d, RUST[2]); r(x, q - 1 - d, 1 + d * 2, 1, RUST[5]) } }
  // right in front: a pipe with its wheel valve in one corner, a gear lying against the other
  const S = Math.max(0.6, Math.min(1, h / 330)), px = 15 * S, pw = 19 * S, pt = h - 47 * S
  for (let q = pt; q < h; q++) for (let i = 0; i < pw; i++) { const f = i / pw; if (i === 0 || Math.floor(f * 6) !== Math.floor(((i - 1) / pw) * 6)) r(px - pw / 2 + i, q, pw / 6 + 1, 1, [RUST[3], RUST[5], RUST[4], RUST[3], RUST[2], RUST[1]][Math.floor(f * 6)]) }
  for (const q of [pt - 3 * S, h - 17 * S]) { r(px - pw / 2 - 3, q, pw + 6, 6 * S, RUST[2]); r(px - pw / 2 - 3, q, pw + 6, 1, RUST[5]); r(px - pw / 2 - 3, q + 6 * S, pw + 6, 1, RUST[0]); for (let i = 0; i < 4; i++) r(px - pw / 2 - 1 + i * (pw / 3.4), q + 2 * S, 2, 2, i < 3 ? '#f4cc8c' : RUST[1]) }
  blot(px, pt - 2 * S, pw * 0.42, 2 * S, '#241824'); const vy = h - 30 * S; r(px, vy - 1, 15 * S, 3 * S, IRON[2]); r(px, vy - 1, 15 * S, 1, IRON[4])
  gear(k, px + 17 * S, vy, 9 * S, 1, 0, h, ['#4a1826', '#7c2430', '#b83a34', '#e0583c', '#ff9068'], { spokes: 5, squash: 1 })
  gear(k, w - 8 * S + 3, h - 6 * S, 34 * S, 17, 0.12, h, [RUST[0], RUST[0], RUST[1], RUST[1]], { spokes: 6 }); gear(k, w - 8 * S, h - 8 * S, 34 * S, 17, 0.12, h, RUST, { spokes: 6, rough: (p, q) => n2(p * 0.2, q * 0.2) })
  for (let i = 0; i < 40; i++) { const side = i % 2; tuft(side ? w - rnd(46 * S) : rnd(40 * S), h + 1, (6 + rnd(9)) * S) }
  pads(k, dark > 0.5 ? ['#d8dac0', '#c0c6ae', '#87938c', '#2a3440'] : ['#a3ab9c', '#8b968b', '#5c696a', '#262f3a'])
  // lamps, lit when it is dark enough to need them, though nobody lights them
  if (dark > 0.3) for (const [a, q] of [[0.045, y - 9 * s], [0.41, y - 40 * s], [0.86, y - 25 * s]] as const) { soft(0.16, () => { blot(w * a, q, 10 * s, 9 * s, '#ffd070', true); blot(w * a, q, 6 * s, 5 * s, '#ffd070', true) }); raw(w * a - 1, q - 1, 3, 2, '#fff0b8') }
}, (k, t) => {
  const { w, h, y, r, raw, soft, blot } = k, { s, gx, gy, gr } = size(k), X = (n: number) => Math.round(w * n)
  // the one that never stopped, and the small one it drives
  gear(k, gx, gy, gr * 0.86, 12, t * 0.045, 9999, k.dark > 0.4 ? ['#33203a', '#6a3432', '#a05a34', '#d89244', '#ffd98a'] : ['#5c3038', '#9a5a38', '#c98a3e', '#ecbc5a', '#fff0b0'], { spokes: 5, raw: k.dark > 0.4 })
  // the furnace breathes, and drops a spark
  soft(0.12 + 0.1 * Math.sin(t * 0.4) ** 2, () => { blot(X(0.13), y - 20 * s, 13 * s, 15 * s, '#ffb04a', true) })
  for (let i = 0; i < 5; i++) { const a = (t * 1.6 + i * 11) % 40; if (a < 26) soft(1 - a / 28, () => raw(X(0.13) + Math.sin(i * 3 + a * 0.2) * 5 * s, y - 24 * s - a * s, 1, 1, i % 2 ? '#ffd75e' : '#ff7a34')) }
  // steam from where the pipes have split; the tall chimney still has a little to say
  for (const [x, q, n, d] of [[X(0.66), y - 19 * s, 7, 1], [X(0.9), y - 19 * s, 6, 1], [15 * Math.max(0.6, Math.min(1, h / 330)), h - 48 * Math.max(0.6, Math.min(1, h / 330)), 7, 1.7], [X(0.165) + 2, y - 104 * s, 8, 1.3]] as const) for (let i = 0; i < n; i++) { const f = ((t * 0.022 + i / n) % 1); soft((1 - f) * 0.42, () => { blot(x + f * f * 20 * s * d + Math.sin(t * 0.1 + i * 2) * 1.5, q - f * 30 * s * d, (1.5 + f * 6) * s * d, (1.2 + f * 4) * s * d, k.dark > 0.5 ? '#8fa6c0' : k.warm > 0.4 ? '#ffd9b4' : '#fbf6e2', true) }) }
  // warnings, about nothing now
  const on = t % 16 < 8; for (const [x, q] of [[X(0.045), y - 88 * s], [X(0.44) - 2, y - 78 * s], [X(0.7), y - 82 * s], [X(0.5) + 1, y - 81 * s]] as const) { r(x - 1, q, 2, 2, '#5a1c28'); if (on) { raw(x - 1, q, 2, 2, '#ff5040'); raw(x - 1, q, 1, 1, '#ffd0b0'); soft(0.25, () => blot(x, q + 1, 4, 4, '#ff4a3a', true)) } }
  // the hook, still swinging a little: a glint off it; and rust and seed going by on the air
  if (t % 24 < 4) raw(X(0.565) - 2, y - 47 * s, 1, 2, '#ffffff')
  for (let i = 0; i < 18; i++) { const x = (i * 43 + t * (0.5 + (i % 3) * 0.3)) % (w + 10) - 5, q = y * 0.7 + ((i * 31) % Math.max(1, Math.round(h - y * 0.8))) + Math.sin(t * 0.09 + i) * 4; raw(x, q, 1, 1, k.dark > 0.5 ? '#ffcf8a' : i % 3 ? '#fff6d8' : '#d98a4e') }
})
