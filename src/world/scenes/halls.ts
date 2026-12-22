// The seven halls of the Battle Frontier from the inside, each a room you would know from its floor alone. One painting serves its lobby (three
// plinths, for the three who are waiting) and its fights (two places to stand). `round` is how far the run has come: the Tower climbs, the Dome's
// board fills, the lamps of the Pyramid go out one by one.
import type { ArenaId } from '../../../core/arena.ts'
import { mix } from '../../screens/stage.ts'
import { painted, pads, type Kit, type Painter } from './kit.ts'
import { glow, limb, line, poly, type Pt } from './high.ts'

type Four = readonly [string, string, string, string]
/** Where the three stand in a lobby, as shares of its size: their middles, and the height of their feet. */
export const STANDS = [0.18, 0.5, 0.82] as const
export const STAND_Y = 0.79
/** A room's own hour: a window shows the sky's, the room keeps its lamps lit. */
const DIM = 0.22
const outside = (k: Kit) => Math.min(1, k.dark / DIM)

/** Three plinths, when nobody is fighting. `c` is top, lit side, body, dark side; `trim` the band round them. */
function plinths(k: Kit, c: Four, trim: string): void {
  if (k.v.pads) return
  const a = Math.min(27, k.w * 0.138), y = Math.round(k.h * STAND_Y), b = Math.max(2, a * 0.26)
  for (const f of STANDS) {
    const x = Math.round(k.w * f), end = k.h + 4
    k.soft(0.35, () => k.blot(x + 4, y + 7, a + 6, b + 4, '#080614'))
    for (let i = -Math.round(a); i <= a; i++) { const e = i / a, low = Math.sqrt(Math.max(0, 1 - e * e)) * b; k.r(x + i, y + low, 1, end - y, e < -0.72 ? c[2] : e < -0.2 ? c[1] : e < 0.45 ? c[2] : c[3]); k.r(x + i, y + low + 2, 1, 2, e < 0 ? trim : mix(trim, '#1a1020', 0.35)); if (Math.abs(i) % 7 === 3) k.r(x + i, y + low + 6, 1, end, c[3]) }
    // a wider foot under each, if there is room to see it
    if (k.h - y > 26) for (let i = -Math.round(a + 3); i <= a + 3; i++) { const e = i / (a + 3), q = k.h - 9 + Math.sqrt(Math.max(0, 1 - e * e)) * b; k.r(x + i, q, 1, 14, e < -0.6 ? c[2] : e < -0.1 ? c[1] : e < 0.5 ? c[2] : c[3]); k.r(x + i, q, 1, 2, e < 0.3 ? c[0] : c[1]) }
    k.blot(x, y + 1, a, b, c[3]); k.blot(x, y, a, b, trim); k.blot(x, y, a - 2, b - 1, c[0]); k.blot(x - a * 0.2, y - b * 0.2, a * 0.6, b * 0.45, mix(c[0], '#ffffff', 0.22))
  }
}
/** Slabs or boards running away to (at, the wall's foot): `pick` gives each one's colour, `seam` the line round it. */
function paving(k: Kit, at: number, wide: number, deep: number, pick: (i: number, row: number) => string, seam: string, lit: string, shift = 0): void {
  const n = k.h - k.y
  for (let j = 0, row = 0; j < n; row++) {
    const end = Math.min(n, Math.ceil(j + 2 + (j + 2) * deep))
    for (let u = j; u < end; u++) {
      const W = wide * (0.22 + (u / 150) * 0.95), off = (row % 2) * shift
      for (let i = Math.floor(-at / W) - 1; i <= (k.w - at) / W; i++) { const x = at + (i + off) * W; k.r(x, k.y + u, W + 1, 1, u === end - 1 && u > 3 ? seam : u === j && u > 3 ? mix(pick(i, row), lit, 0.5) : pick(i, row)); k.r(x, k.y + u, 1, 1, seam) }
    }
    j = end
  }
}
const inArch = (x: number, y: number, cx: number, top: number, a: number, foot: number): boolean => Math.abs(x - cx) <= a && y < foot && (y >= top + a || Math.hypot(x - cx, y - top - a) <= a)
/** Cloth hanging from a rod: swallow-tailed, with folds. */
function banner(k: Kit, x: number, top: number, a: number, long: number, c: Four): void {
  k.r(x - a - 2, top - 2, a * 2 + 5, 2, '#8a5a34'); k.r(x - a - 2, top - 2, a * 2 + 5, 1, '#ffd98a')
  for (let i = -a; i <= a; i++) { const f = Math.sin(i * 1.1) , T = long - (a - Math.abs(i)) * 0.9; k.r(x + i, top, 1, T, f > 0.5 ? c[0] : f > -0.5 ? c[1] : c[2]); k.r(x + i, top + T - 2, 1, 2, c[3]) }
  k.r(x - a, top, 1, long, c[3]); k.r(x + a, top, 1, long, c[2]); k.r(x - a, top + 3, a * 2 + 1, 1, c[3])
}
/** A fire in a bowl, on a wall or a stand: its light first, the flame itself in `flame`. */
const FIRE = ['#ff6a1f', '#ffa52e', '#ffe07a'] as const, GREEN = ['#1f9a5a', '#4fe08a', '#d6ffb8'] as const
function flame(k: Kit, x: number, y: number, s: number, t: number, c: readonly [string, string, string] = FIRE): void {
  const f = [0, 1, -1, 0][(t + Math.round(x)) & 3], H = (7 + ((t + Math.round(x * 3)) % 3)) * s
  for (let i = 0; i < H; i++) { const e = i / H, a = (1 - e) * 2.6 * s * (e < 0.2 ? 0.8 : 1), z = x + f * e * 1.6; k.raw(z - a, y - i, a * 2 + 1, 1, c[0]); if (e < 0.72) k.raw(z - a * 0.62, y - i, a * 1.24 + 1, 1, c[1]); if (e < 0.42) k.raw(z - a * 0.3, y - i, a * 0.6 + 1, 1, c[2]) }
}
/** A ball, the size it would be on a shelf: `top` is the colour of its upper half. */
export function ball(k: Kit, x: number, y: number, s: number, top: string, band = ''): void {
  for (let j = -s; j <= s; j++) { const a = Math.round(Math.sqrt(s * s + s * 0.6 - j * j)); k.r(x - a, y + j, a * 2 + 1, 1, j < 0 ? top : j === 0 ? '#1d2233' : '#f3f1ea'); if (j > 0) k.r(x + a * 0.3, y + j, a * 0.7 + 1, 1, '#c3c4d2'); if (j < 0) k.r(x + a * 0.45, y + j, a * 0.55 + 1, 1, mix(top, '#1a1030', 0.35)) }
  if (band) k.r(x - s + 2, y - s + 1, 1, s - 1, band); if (band) k.r(x + s - 2, y - s + 1, 1, s - 1, band)
  k.raw(x - s * 0.5, y - s * 0.6, 1, 1, '#ffffff'); k.r(x - 1, y - 1, 3, 3, '#1d2233'); k.raw(x, y, 1, 1, '#ffffff')
}
const TOPS = [['#e04438', ''], ['#3f7fd8', '#e04438'], ['#2c3244', '#ffd23f'], ['#e04438', ''], ['#3fa86a', '#e8f0c8'], ['#8a55c8', '#ff9ad0']] as const

// ── the Tower: a high round room, and how high is out of the window ─────────
const WINS = [0.2, 0.5, 0.8]
const towerWin = (k: Kit, i: number) => { const a = Math.min(15, k.w * 0.085), e = WINS[i] * 2 - 1; return { x: Math.round(k.w * WINS[i]), a, top: k.y * 0.2 - e * e * 5, foot: k.y * 0.8 + e * e * 6 } }
const tower = (round: number): Painter => painted(301, (k) => {
  const { w, h, y, r, raw, blot, rnd } = k, m = w / 2, up = round / 6, night = outside(k)
  // out there: deeper blue the higher you are, and the clouds going down past the sill
  const hue = (d: string, n: string) => mix(d, n, night)
  const sk = [hue(mix('#4f9fdc', '#1c3f94', up), '#0a1034'), hue(mix('#86c4ea', '#3f74c4', up), '#17225a'), hue(mix('#c5e6f2', '#86b6e6', up), '#2d3c7c'), hue('#ffe9c4', '#5a679f')]
  for (let j = 0; j < y + 16; j++) raw(0, j, w, 1, sk[Math.min(3, Math.floor((j / y) * 3.4))])
  if (night > 0.4 || up > 0.7) for (let i = 0; i < 60; i++) raw(rnd(w), rnd(y * 0.7), 1, 1, i % 3 ? '#cfdcff' : '#ffffff')
  const base = y * (0.3 + up * 0.4)
  if (up < 0.55) { const land = y * (0.62 + up * 0.7); for (let x = 0; x < w; x++) { const q = land + Math.sin(x * 0.08) * 4 + Math.sin(x * 0.21) * 1.5; raw(x, q, 1, 60, hue('#7fae9c', '#22315e')); raw(x, q + 6 + (x % 3), 1, 60, hue('#5e9478', '#1a2850')); raw(x, q, 1, 1, hue('#b5d8b0', '#3a4b80')) } }
  for (let i = 0; i < 11; i++) { const x = (i * 53) % w, q = base + ((i * 17) % 13) - 4, a = 12 + ((i * 7) % 9); blot(x, q + 4, a, 5, hue('#a9c8e6', '#2b3a72'), true); blot(x, q + 1, a, 5, hue('#e4f1fa', '#4a5c98'), true); blot(x - 3, q - 1, a * 0.7, 3, hue('#ffffff', '#7488c0'), true) }
  if (up > 0.3) for (let x = 0; x < w; x++) { const q = base + 12 + Math.abs(Math.sin(x * 0.12)) * -5; raw(x, q, 1, 60, hue('#dcebf8', '#3f5190')); raw(x, q, 1, 2, hue('#ffffff', '#7488c0')) }
  // the wall round it all: the courses rise to either side of you
  const bow = (x: number, q: number) => { const e = (x - m) / m; return q + e * e * ((q / y) * 26 - 12) }, W = [0, 1, 2].map((i) => towerWin(k, i))
  for (let x = 0; x < w; x++) {
    const f = x / w, foot = bow(x, y) + 1, c = f < 0.1 ? '#6b79b4' : f < 0.36 ? '#a9b4dc' : f < 0.62 ? '#c9cfea' : f < 0.84 ? '#8c98cb' : '#5e6aa6', o = W.find((q) => Math.abs(x - q.x) <= q.a)
    const cut = o ? o.top + o.a - Math.sqrt(Math.max(0, o.a * o.a - (x - o.x) ** 2)) : foot, sill = o ? o.foot : foot
    r(x, 0, 1, cut, c); if (o) r(x, sill, 1, foot - sill, c)
    for (let n = 0; n < 11; n++) { const q = bow(x, (n / 11) * y); if (q >= 0 && !(o && q > cut - 1 && q < sill)) { r(x, q, 1, 1, '#7280ba'); if ((x + (n % 2) * 9) % 18 === 0) for (let j = 1; j < y / 11; j++) if (!(o && q + j > cut - 1 && q + j < sill)) r(x, q + j, 1, 1, '#7280ba'); if ((x + n * 5) % 18 < 7) r(x, q + 1, 1, 1, '#e6e9f8') } }
    r(x, foot - 7, 1, 7, x % 2 ? '#39488c' : '#34427f'); r(x, foot - 8, 1, 1, '#ffd98a'); r(x, foot - 1, 1, 1, '#ffe9b0'); r(x, bow(x, y * 0.075), 1, 3, '#39488c'); r(x, bow(x, y * 0.075) - 1, 1, 1, '#ffd98a'); r(x, bow(x, y * 0.075) + 3, 1, 1, '#ffd98a')
  }
  for (const q of W) {
    for (let i = -q.a - 2; i <= q.a + 2; i++) { const T = q.top + q.a - Math.sqrt(Math.max(0, (q.a + 2) ** 2 - i * i)); r(q.x + i, T - 1, 1, 3, '#f3f1fb'); r(q.x + i, T - 2, 1, 1, '#7280ba') }
    r(q.x - q.a - 2, q.top + q.a, 3, q.foot - q.top - q.a, '#f3f1fb'); r(q.x + q.a, q.top + q.a, 3, q.foot - q.top - q.a, '#8390c6'); r(q.x, q.top, 1, q.foot - q.top, '#4a5896'); r(q.x - q.a, q.top + q.a, q.a * 2, 1, '#4a5896'); r(q.x - q.a, q.foot - (q.foot - q.top) * 0.32, q.a * 2, 1, '#4a5896')
    r(q.x - q.a - 5, q.foot, q.a * 2 + 11, 3, '#f3f1fb'); r(q.x - q.a - 5, q.foot + 3, q.a * 2 + 11, 2, '#6d7ab4')
  }
  for (const f of [0.35, 0.65]) { const x = Math.round(w * f), a = Math.min(8, Math.round(w * 0.043)), top = y * 0.17, L = y * 0.52; banner(k, x, top, a, L, ['#5b8cf0', '#3c66d0', '#2c4aa6', '#ffd23f']); r(x - 2, top + L * 0.3, 5, L * 0.3, '#ffe9a8'); r(x - 3, top + L * 0.28, 2, 3, '#ffe9a8'); r(x + 2, top + L * 0.28, 2, 3, '#ffe9a8'); r(x, top + L * 0.28, 1, 2, '#ffe9a8'); r(x, top + L * 0.44, 1, 4, '#2c4aa6') }
  // the floor: a round of marble, with a gold star in it
  for (let x = 0; x < w; x++) { const q = bow(x, y) + 1; for (let j = Math.round(q); j < h; j += 6) r(x, j, 1, 6, mix('#8d97cc', '#5d669f', (j - y) / (h - y))) }
  const cy = y + (h - y) * 0.5, A = w * 0.62, B = (h - y) * 0.47
  for (const [s, c] of [[1.06, '#4a5494'], [1.03, '#ffd98a'], [1, '#c4a25a'], [0.98, '#e8e9f6'], [0.8, '#aab3dc'], [0.78, '#eef0fa'], [0.52, '#ffd98a'], [0.5, '#4a63b8'], [0.47, '#5b78d0']] as const) blot(m, cy, A * s, B * s, c)
  for (let i = 0; i < 24; i++) { const e = (i / 24) * Math.PI * 2; line(k, m + Math.cos(e) * A * 0.53, cy + Math.sin(e) * B * 0.53, m + Math.cos(e) * A * 0.78, cy + Math.sin(e) * B * 0.78, '#aab3dc') }
  for (let i = 0; i < 8; i++) { const e = (i / 8) * Math.PI * 2, z = i % 2 ? 0.28 : 0.45, P = (d: number, n: number): Pt => [m + Math.cos(e + d) * A * n, cy + Math.sin(e + d) * B * n]; poly(k, [P(0, z), P(0.26, 0.12), P(0, 0.02)], '#ffe9a8'); poly(k, [P(0, z), P(-0.26, 0.12), P(0, 0.02)], '#d9a93c') }
  // daylight through the windows, lying across it
  if (night < 0.7) for (const q of W) poly(k, [[q.x - q.a + 8, y + 10], [q.x + q.a + 8, y + 10], [q.x + q.a + 34, h], [q.x - q.a + 12, h]], '#fff6d822')
  plinths(k, ['#e8e9f6', '#c9cfea', '#8c98cb', '#5e6aa6'], '#ffd98a')
  pads(k, ['#f1f1fb', '#c9cfea', '#ffd98a', '#39488c'])
}, (k, t) => {
  const { w, y } = k, night = outside(k), up = round / 6
  // cloud going by, only where there is glass
  for (const i of [0, 1, 2]) { const q = towerWin(k, i); for (let n = 0; n < 3; n++) { const cx = ((n * 71 + i * 40 - t * (0.4 + n * 0.2)) % (w + 60) + w + 60) % (w + 60) - 30, cy = y * (0.36 + n * 0.13); for (const [dx, dy, L] of [[-8, 0, 20], [-5, -1, 13], [-1, -2, 6]] as const) for (let j = 0; j < L; j += 2) { const a = cx + dx + j, b = cy + dy; if (inArch(a, b, q.x, q.top, q.a - 1, q.foot) && Math.abs(a - q.x) > 1) k.raw(a, b, 2, 1, mix('#ffffff', '#6d80ba', night)) } } }
  if (up > 0.6) { const x = w * 0.8 - 12 + ((t * 0.5) % 26), q = towerWin(k, 2); if (inArch(x, y * 0.4, q.x, q.top, q.a - 2, q.foot)) { k.raw(x, y * 0.4, 2, 1, '#26306a'); k.raw(x + ((t >> 1) % 2 ? -1 : 2), y * 0.4 - 1, 1, 1, '#26306a') } }
  for (let i = 0; i < 16; i++) { const x = (i * 47 + t * 0.3) % w, q = (i * 31 + t * 0.2) % k.h; k.soft(0.35 + 0.3 * Math.sin(t * 0.1 + i), () => k.raw(x, q, 1, 1, '#fff6d8')) }
})

// ── the Factory: a shelf of somebody else's Pokemon, and the belt that brings them ──
const belt = (k: Kit) => Math.round(k.y * 0.84)
const factory = (round: number): Painter => painted(302, (k) => {
  const { w, h, y, r, raw, blot, rnd } = k, B = belt(k)
  for (let x = 0; x < w; x++) r(x, 0, 1, y + 1, x % 34 === 0 ? '#1c3340' : x % 34 === 1 ? '#5b8490' : '#33535f')
  for (let q = 0; q < y; q += 19) { r(0, q, w, 1, '#1c3340'); r(0, q + 1, w, 1, '#4a707c'); for (let x = 4; x < w; x += 34) for (const d of [0, 26]) { r(x + d, q + 4, 2, 2, '#1c3340'); r(x + d, q + 4, 1, 1, '#8fb4b8') } }
  // pipes overhead
  for (const [q, a, c] of [[y * 0.05, 4, ['#e08a3a', '#ffc27a', '#8a4a24']], [y * 0.13, 3, ['#6f96a0', '#b5d2d0', '#3d5f6c']]] as const) { r(0, q - a, w, a * 2, c[0]); r(0, q - a + 1, w, 1, c[1]); r(0, q + a - 1, w, 1, c[2]); for (let x = 20; x < w; x += 47) { r(x, q - a - 1, 5, a * 2 + 2, c[2]); r(x, q - a - 1, 2, a * 2 + 2, c[1]) } }
  // racks: every one of them a Pokemon for rent, and a few empty rings where the last three were
  const S = y > 80 ? 4 : 3, step = S * 2 + 5, rows = Math.max(1, Math.min(3, Math.floor((B - y * 0.24 - 8) / (S * 2 + 9))))
  for (let n = 0; n < rows; n++) {
    const q = y * 0.22 + S * 2 + 3 + n * (S * 2 + 9)
    r(5, q - S * 2 - 3, w - 10, S * 2 + 4, '#172a38'); r(5, q - S * 2 - 3, w - 10, 1, '#0d1a26')
    for (let i = 0; 13 + i * step < w - 10; i++) { const x = 13 + i * step, e = (i * 7 + n * 13 + round) % 17; if (e === 3) { r(x - S, q - 1, S * 2 + 1, 1, '#4a707c'); continue } const [c, b] = TOPS[(i * 5 + n * 3) % 6]; ball(k, x, q - S, S, c, b) }
    r(3, q + 1, w - 6, 3, '#7f8fa0'); r(3, q + 1, w - 6, 1, '#d8e6e6'); r(3, q + 4, w - 6, 2, '#1c3340'); for (let x = 9; x < w; x += 24) r(x, q + 2, 9, 2, n % 2 ? '#ffd23f' : '#ff9a3c')
  }
  for (const x of [3, w - 6]) { r(x, y * 0.2, 4, B - y * 0.2, '#7f8fa0'); r(x, y * 0.2, 1, B - y * 0.2, '#d8e6e6') }
  // the belt: rollers, rails, and a housing at each end with a light on it
  r(0, B - 1, w, 3, '#2a2f3c'); r(0, B - 2, w, 1, '#8c97a8'); r(0, B + 2, w, y - B - 2, '#e0953a'); r(0, B + 2, w, 1, '#ffd08a'); for (let x = -8; x < w; x += 12) poly(k, [[x, y - 1], [x + 5, y - 1], [x + 11, B + 4], [x + 6, B + 4]], '#2a2f3c'); r(0, y - 1, w, 2, '#1c2430')
  for (const [x0, a] of [[0, 23], [w - 23, 23]] as const) { const T = Math.min(26, y * 0.27); r(x0, B - T, a, T + y - B, '#e0953a'); r(x0, B - T, a, 2, '#ffd08a'); r(x0, B - T, 2, T, '#ffc070'); r(x0 + a - 4, B - T + 2, 4, T + y - B - 2, '#9a5a26'); r(x0 + 5, B - 11, a - 10, 11, '#1a1420'); r(x0 + 5, B - 12, a - 10, 1, '#5b3420'); for (let i = 0; i < 4; i++) r(x0 + 5 + i * 3.4, B - 11, 2, 5 + (i % 2) * 2, '#3a3040'); r(x0 + 4, B - T + 5, a - 9, 4, '#5b3420'); raw(x0 + 5, B - T + 6, 3, 2, '#7dff9a'); raw(x0 + 10, B - T + 6, 3, 2, '#ffe27a') }
  // plates on the floor, a yellow way round the ring
  paving(k, w * 0.5, 44, 0.24, (i, n) => ((i * 7 + n * 5 + 700) % 5 === 0 ? '#587480' : (i + n) % 2 ? '#4d6975' : '#476370'), '#27404c', '#a5c4c6')
  const cy = y + (h - y) * 0.5; for (const [s, c] of [[1, '#22343f'], [0.98, '#ffc93c'], [0.9, '#22343f'], [0.88, '#5f7f8a'], [0.4, '#ffc93c'], [0.36, '#48656f']] as const) blot(w / 2, cy, w * 0.6 * s, (h - y) * 0.44 * s, c)
  for (let i = 0; i < 44; i++) { const e = (i / 44) * Math.PI * 2, P = (d: number, n: number): Pt => [w / 2 + Math.cos(e + d) * w * 0.6 * n, cy + Math.sin(e + d) * (h - y) * 0.44 * n]; if (i % 2) poly(k, [P(0, 0.9), P(0.09, 0.9), P(0.13, 0.98), P(0.05, 0.98)], '#22343f') }
  k.soft(0.5, () => { r(w / 2 - w * 0.6, cy - 1, w * 1.2, 2, '#ffc93c') }); blot(w / 2, cy, w * 0.13, (h - y) * 0.09, '#ffc93c'); blot(w / 2, cy, w * 0.11, (h - y) * 0.074, '#48656f')
  for (let i = 0; i < 70; i++) { const x = rnd(w), q = y + 8 + rnd(h - y - 8); r(x, q, 2 + rnd(6), 1, i % 2 ? '#6f929a' : '#3a5562') }
  for (const f of [0.26, 0.74]) { const x = w * f, q = y * 0.2; r(x, 0, 1, q - 4, '#1c2430'); poly(k, [[x - 3, q - 5], [x + 3, q - 5], [x + 9, q], [x - 9, q]], '#e0953a'); raw(x - 7, q, 15, 2, '#fff3c0'); for (let j = 0; j < y * 0.85; j += 2) k.soft(0.06, () => raw(x - 8 - j * 0.24, q + 2 + j, 17 + j * 0.48, 2, '#fff0b8')) }
  plinths(k, ['#c9d6d8', '#8fb0b4', '#5d7f8a', '#33535f'], '#ffc93c')
  pads(k, ['#a9c2c6', '#7699a2', '#ffc93c', '#22343f'])
}, (k, t) => {
  const { w, y, r, raw } = k, B = belt(k), S = y > 80 ? 4 : 3, gap = 38
  // what is on the belt today
  for (let x = -((t * 1.5) % 6); x < w; x += 6) r(x, B, 3, 1, '#59637a')
  for (let i = 0; i < w / gap + 1; i++) { const x = ((i * gap + t * 1.5) % (w + gap)) - gap / 2, [c, b] = TOPS[(i * 5 + 1) % 6]; if (x > 21 && x < w - 23) ball(k, Math.round(x), B - S - 2, S, c, b) }
  // cogs behind the wall, where a plate is off
  for (const [f, a, s] of [[0.5, 10, 1], [0.585, 6, -1.7]] as const) { const x = w * f, q = y * 0.08; for (let i = 0; i < 8; i++) { const e = (i / 8) * Math.PI * 2 + t * 0.1 * s; r(x + Math.cos(e) * a - 1, q + Math.sin(e) * a - 1, 3, 3, '#c98a3c') } k.blot(x, q, a - 1, a - 1, '#c98a3c'); k.blot(x - 1, q - 1, a - 3, a - 3, '#f0c06a'); k.blot(x, q, a * 0.34, a * 0.34, '#33535f') }
  if ((t >> 2) % 2) { raw(5, B - Math.min(26, y * 0.27) + 6, 3, 2, '#1f6a3a'); raw(w - 13, B - Math.min(26, y * 0.27) + 6, 3, 2, '#8a6a1f') }
  for (let i = 0; i < 6; i++) { const e = (t + i * 7) % 30; k.soft(Math.max(0, 0.3 - e / 100), () => k.blot(w * 0.93 + Math.sin(e * 0.3 + i) * 3, B - 28 - e * 0.8, 2 + e * 0.1, 2 + e * 0.08, '#e6f0f0', true)) }
})

// ── the Dome: everybody came ────────────────────────────────────────────────
const rail = (k: Kit, x: number) => { const e = (x / k.w - 0.5) * 2; return k.y + 2 - e * e * k.y * 0.12 }
const SHIRTS = ['#e8604a', '#f0b13c', '#4fa8dc', '#e8e2d4', '#5fbf8a', '#c06ad0', '#3f63b8', '#f08ab0']
const board = (k: Kit) => { const a = Math.min(62, k.w * 0.33); return { x: Math.round(k.w / 2), a, top: Math.round(k.y * 0.09), H: Math.round(Math.min(46, k.y * 0.5)) } }
const dome = (round: number): Painter => painted(303, (k) => {
  const { w, h, y, r, raw, blot, rnd } = k, m = w / 2, b = board(k)
  // the roof, ribbed like a shell, and the light coming in at the top of it
  for (let j = 0; j < y + 4; j++) r(0, j, w, 1, mix('#1a4a58', '#143040', j / y))
  for (let i = -7; i <= 7; i++) for (let j = 0; j < y * 0.5; j++) r(m + i * (7 + j * 0.42), j, 2, 1, i % 2 ? '#2f7a80' : '#246470')
  // tiers of them, darker the higher they sit
  const tiers = Math.max(4, Math.round(y / 9)), start = y * 0.2
  for (let n = 0; n < tiers; n++) {
    const f = n / (tiers - 1), at = (x: number) => rail(k, x) - 12 - (1 - f) * (y - start - 12)
    for (let x = 0; x < w; x++) { r(x, at(x) + 3, 1, y, n % 2 ? '#1c4450' : '#183b48'); r(x, at(x) + 3, 1, 1, '#3f8a8c') }
    for (let x = (n % 2) * 3 - 1; x < w; x += 6) { if (rnd(9) === 0 || Math.abs(((x / w) * 6) % 1 - 0.5) < 0.035) continue; const q = Math.round(at(x)) + 1 - rnd(2), dim = 0.52 - f * 0.4, c = mix(SHIRTS[rnd(8)], '#12303c', dim), skin = mix(['#f3c9a0', '#c98a60', '#8a5a40', '#f7ddc0'][rnd(4)], '#12303c', dim); r(x, q + 2, 5, 5, c); r(x, q + 2, 2, 1, mix(c, '#ffffff', 0.3)); r(x + 1, q - 1, 3, 3, skin); r(x + 1, q - 2, 3, 1 + rnd(2), mix(['#3a2430', '#6b4226', '#d8a93c', '#20202c'][rnd(4)], '#12303c', dim)) }
  }
  // the wall round the ring, its lights and its flags
  for (let x = 0; x < w; x++) { const q = rail(k, x); r(x, q - 11, 1, 14, '#e8f0e4'); r(x, q - 11, 1, 2, '#ffffff'); r(x, q - 6, 1, 5, Math.floor((x + 6) / 13) % 2 ? '#2fa8a0' : '#f0b13c'); r(x, q - 6, 1, 1, '#ffffff'); r(x, q + 1, 1, 3, '#7ea8a4') }
  // the board: who is left. It fills in from both sides to the middle
  const bw = b.a, T = b.top, H = b.H
  for (const s of [-1, 1]) line(k, b.x + s * bw * 0.7, 0, b.x + s * bw * 0.7, T, '#8fb4b0', 2)
  r(b.x - bw - 3, T - 3, bw * 2 + 7, H + 6, '#8a5a24'); r(b.x - bw - 3, T - 3, bw * 2 + 7, 2, '#ffe09a'); r(b.x - bw - 3, T - 3, 2, H + 6, '#f0b13c'); r(b.x - bw - 1, T - 1, bw * 2 + 3, H + 2, '#0c2430')
  const off = '#3f7a80', on = '#ffd23f', leg = (H - 8) / 4
  for (const s of [-1, 1]) for (let n = 0; n < 3; n++) { const c = 4 >> n; for (let i = 0; i < c; i++) { const x0 = b.x + s * (bw - 3 - n * bw * 0.28), x1 = b.x + s * (bw - 3 - (n + 1) * bw * 0.28), q = T + 5 + (i + 0.5) * (leg * (1 << n)) * 1, mine = s < 0 && i === c - 1 && round > n * 2, col = mine ? on : off; raw(Math.min(x0, x1), q, Math.abs(x1 - x0), 1, col); if (n === 0) { raw(x0 - (s > 0 ? 3 : 0), q - 2, 4, 5, mine ? '#fff3b0' : i % 2 ? '#7fd0c8' : '#5aa8a8') } if (c > 1) { const q2 = T + 5 + (Math.floor(i / 2) + 0.5) * (leg * (2 << n)); raw(x1, Math.min(q, q2), 1, Math.abs(q2 - q) + 1, col) } } }
  raw(b.x - 5, T + H / 2 - 6, 11, 11, round > 5 ? on : '#1d4a54'); raw(b.x - 4, T + H / 2 - 5, 9, 9, '#0c2430'); raw(b.x - 3, T + H / 2 - 4, 7, 4, on); raw(b.x - 1, T + H / 2, 3, 2, on); raw(b.x - 2, T + H / 2 + 2, 5, 1, on)
  // the ring: pale boards, a great turquoise disc
  for (let x = 0; x < w; x++) for (let j = Math.round(rail(k, x)) + 4; j < h; j += 5) r(x, j, 1, 5, mix('#e2cfa4', '#b48f64', (j - y) / (h - y)))
  for (let j = y + 6; j < h; j += 5 + (j - y) * 0.06) r(0, j, w, 1, '#a9875c')
  const cy = y + (h - y) * 0.5, A = w * 0.6, B = (h - y) * 0.45
  for (const [s, c] of [[1.02, '#7a5a3c'], [1, '#ffffff'], [0.96, '#1f8f8c'], [0.9, '#37b8ae'], [0.62, '#ffffff'], [0.59, '#2aa39c'], [0.24, '#ffffff'], [0.2, '#f0b13c']] as const) blot(m, cy, A * s, B * s, c)
  for (let i = 0; i < 12; i++) { const e = (i / 12) * Math.PI * 2 + 0.26, P = (d: number, n: number): Pt => [m + Math.cos(e + d) * A * n, cy + Math.sin(e + d) * B * n]; poly(k, [P(0, 0.88), P(0.12, 0.68), P(-0.12, 0.68)], '#f0b13c') }
  r(m - A * 0.96, cy - 1, A * 0.73, 2, '#ffffff'); r(m + A * 0.22, cy - 1, A * 0.73, 2, '#ffffff'); for (let i = 0; i < 40; i++) { const e = rnd(628) / 100, d = 0.3 + rnd(58) / 100; k.soft(0.4, () => r(m + Math.cos(e) * A * d, cy + Math.sin(e) * B * d, 4 + rnd(10), 1, i % 2 ? '#7fe0d4' : '#1f8f8c')) }
  for (const s of [-1, 1]) for (let j = 0; j < h * 0.75; j += 2) k.soft(0.075, () => raw(m + s * w * 0.46 - s * j * 0.34 - 5 - j * 0.16, j, 10 + j * 0.32, 2, '#f4ffe8'))
  for (const s of [-1, 1]) { const x = m + s * w * 0.46; r(x - 8, 0, 16, 5, '#0c2430'); for (let i = 0; i < 4; i++) raw(x - 7 + i * 4, 1, 3, 3, '#ffffff') }
  plinths(k, ['#ffffff', '#d5ebe2', '#8fc4bc', '#4a8f8c'], '#f0b13c')
  pads(k, ['#f6fff6', '#c5ebe0', '#f0b13c', '#12606a'])
}, (k, t) => {
  const { w, y, h, r, raw } = k
  // arms up here and there, cameras, paper coming down
  for (let i = 0; i < 26; i++) { const x = (i * 41) % w, f = ((i * 29) % 100) / 100, q = rail(k, x) - 14 - f * y * 0.55, b = board(k); if (Math.abs(x - b.x) < b.a + 5 && q < b.top + b.H + 6) continue; if ((t + i * 5) % 14 < 4) { const c = SHIRTS[i % 8]; r(x, q - 4, 1, 4, c); r(x + 4, q - 4, 1, 4, c); if (i % 3 === 0) r(x - 1, q - 7, 7, 3, SHIRTS[(i + 3) % 8]) } if ((t * 3 + i * 17) % 90 === 0) { raw(x - 2, q, 5, 1, '#ffffff'); raw(x, q - 2, 1, 5, '#ffffff'); k.soft(0.3, () => k.blot(x, q, 5, 4, '#ffffff', true)) } }
  for (let i = 0; i < 34; i++) { const q = (i * 37 + t * (0.9 + (i % 3) * 0.3)) % h, x = (i * 53 + Math.sin(t * 0.15 + i) * 6 + w) % w; r(x, q, (t + i) % 6 < 3 ? 2 : 1, (t + i) % 6 < 3 ? 1 : 2, SHIRTS[i % 8]) }
  const b = board(k), e = (t >> 2) % 4; for (let i = 0; i < 12; i++) raw(b.x - b.a + (i / 11) * b.a * 2 - 1, b.top - 3, 2, 1, (i + e) % 4 ? '#c98a2c' : '#ffffff')
})

// ── the Arena: boards, paper doors, two drums, three people who will decide ──
const JUDGES = ['#e8604a', '#4f9fd8', '#5fbf8a']
const arena = (round: number): Painter => painted(304, (k) => {
  const { w, h, y, r, raw, blot, rnd } = k, m = Math.round(w / 2), night = outside(k), paper = mix('#fff0cc', '#ffd79a', night)
  r(0, 0, w, y + 1, '#5a3324')
  // paper doors with the evening behind them
  const lintel = Math.round(y * 0.2), bay = w / 5
  for (let i = 0; i < 5; i++) { const x = i * bay; raw(x + 2, lintel + 4, bay - 3, y - lintel - 4, paper); k.soft(0.5, () => raw(x + 2, lintel + 4, bay - 3, (y - lintel) * 0.4, '#ffffff')); for (let c = 1; c < 4; c++) r(x + 2 + (c * (bay - 3)) / 4, lintel + 4, 1, y - lintel, '#a8714a'); for (let n = 1; n < 6; n++) r(x + 2, lintel + 4 + (n * (y - lintel)) / 6, bay - 3, 1, '#a8714a') }
  // a pine's shadow on the paper: it is a garden out there
  k.soft(0.3, () => { limb(k, [[w * 0.98, y], [w * 0.9, y * 0.62], [w * 0.76, y * 0.5], [w * 0.68, y * 0.36]], 3, 1, ['#7a5a40', '#7a5a40', '#7a5a40'], true); for (const [f, g, a] of [[0.7, 0.36, 12], [0.8, 0.44, 13], [0.92, 0.4, 14], [0.86, 0.58, 10]] as const) blot(w * f, y * g, a, 4, '#7a5a40', true) })
  for (let i = 0; i <= 5; i++) { const x = Math.round(i * bay); r(x - 3, lintel, 6, y - lintel, '#6b3a26'); r(x - 3, lintel, 2, y - lintel, '#a8623c'); r(x + 2, lintel, 1, y - lintel, '#3d1f1c') }
  // beams, and what hangs from them
  r(0, 0, w, lintel, '#3d2220'); for (let q = 3; q < lintel; q += 7) { r(0, q, w, 3, '#5a3324'); r(0, q, w, 1, '#8a5236') } r(0, lintel - 2, w, 6, '#7d4429'); r(0, lintel - 2, w, 1, '#d08a54'); r(0, lintel + 3, w, 1, '#3d1f1c')
  for (let x = 10; x < w; x += 32) { r(x, 0, 7, lintel, '#6b3a26'); r(x, 0, 2, lintel, '#a8623c'); r(x + 6, 0, 1, lintel, '#2c1618') }
  // the scroll: one stroke, nearly closed
  const sa = Math.min(17, w * 0.1), sH = y * 0.44, sy = lintel + 1; r(m - sa - 2, sy, sa * 2 + 5, 3, '#2c1618'); r(m - sa, sy + 3, sa * 2 + 1, sH, '#b8402c'); r(m - sa + 2, sy + 5, sa * 2 - 3, sH - 4, '#fbf4e2'); r(m - sa - 2, sy + sH + 2, sa * 2 + 5, 3, '#2c1618')
  for (let i = 0; i < 90; i++) { const e = -1.2 + (i / 90) * 5.6, a = sa * 0.62, z = 2.4 - (i / 90) * 1.7; blot(m + Math.cos(e) * a, sy + 4 + sH * 0.46 + Math.sin(e) * a, z, z, '#241a24') } r(m + sa - 6, sy + sH - 6, 3, 3, '#d8402c')
  // the drums
  const D = Math.min(15, w * 0.085, y * 0.17), dy = y - D - 5
  for (const s of [-1, 1]) { const x = m + s * w * 0.36; r(x - D - 2, y - 6, D * 2 + 5, 3, '#3d1f1c'); line(k, x - D * 0.8, y + 2, x + D * 0.5, y - D * 1.3, '#3d1f1c', 3); line(k, x + D * 0.8, y + 2, x - D * 0.5, y - D * 1.3, '#5a3324', 3); blot(x + 2, dy + 1, D + 2, D + 2, '#5a1d18'); blot(x, dy, D + 1, D + 1, '#b8402c'); blot(x - 1, dy - 1, D, D, '#d8604a'); for (let i = 0; i < 16; i++) { const e = (i / 16) * Math.PI * 2; r(x + Math.cos(e) * D * 0.92, dy + Math.sin(e) * D * 0.92, 2, 2, i % 2 ? '#ffd98a' : '#c98a3c') } blot(x, dy, D * 0.78, D * 0.78, '#e6cfa6'); blot(x - 1, dy - 1, D * 0.7, D * 0.7, '#fbeed0'); for (let i = 0; i < 3; i++) { const e = i * 2.1 - 0.5; blot(x + Math.cos(e) * D * 0.3, dy + Math.sin(e) * D * 0.3, D * 0.22, D * 0.22, '#3d1f1c') } }
  // boards underfoot, and the mat
  paving(k, w * 0.5, 30, 3.2, (i, n) => ['#b8743f', '#c4804a', '#ad6b3a', '#bd7a45'][(i * 7 + n * 5 + 700) % 4], '#7d4429', '#e8ac70', 0.5)
  for (let i = 0; i < 120; i++) { const x = rnd(w), q = y + 4 + rnd(h - y - 4); r(x, q, 1, 3 + rnd(8), i % 2 ? '#a5632f' : '#d8965a') }
  const a0 = y + (h - y) * 0.13, a1 = y + (h - y) * 0.93, wa = w * 0.3, wb = w * 0.56, mat = (e: number, c: string) => poly(k, [[m - wa + e * 0.7, a0 + e * 0.4], [m + wa - e * 0.7, a0 + e * 0.4], [m + wb - e * 1.4, a1 - e], [m - wb + e * 1.4, a1 - e]], c)
  mat(-2, '#5a3324'); mat(0, '#a83428'); mat(1, '#c8482f'); mat(6, '#ffd98a'); mat(7, '#d3c17c')
  for (let j = Math.round(a0) + 4; j < a1 - 8; j++) { const f = (j - a0) / (a1 - a0), z = wa + (wb - wa) * f - 8 - f * 3; r(m - z, j, z * 2, 1, j % 2 ? '#cdb873' : '#dccb8a'); r(m - z * 0.33, j, 1, 1, '#a89450'); r(m + z * 0.33, j, 1, 1, '#a89450') } for (const f of [0.36, 0.64]) { const j = a0 + (a1 - a0) * f, z = wa + (wb - wa) * f - 9; r(m - z, j, z * 2, 1, '#a89450') }
  // the table: three of them behind it, a lamp for each thing they look at
  const tw = Math.min(40, w * 0.22), ty = y + 3, tall = Math.min(11, y * 0.12)
  JUDGES.forEach((c, i) => { const x = m + (i - 1) * tw * 0.66, s = tall / 11; r(x - 6 * s, ty - tall - 5 * s, 12 * s, 12 * s, '#2f2a3c'); r(x - 6 * s, ty - tall - 5 * s, 4 * s, 12 * s, '#4a4460'); r(x - 1 * s, ty - tall - 5 * s, 2 * s, 8 * s, c); r(x - 3 * s, ty - tall - 12 * s, 6 * s, 7 * s, ['#f0c69c', '#c98f66', '#f7dcc0'][i]); r(x - 4 * s, ty - tall - 14 * s, 8 * s, 4 * s, ['#e6e6ee', '#2a2028', '#8a8a96'][i]); if (i !== 1) r(x - 3 * s, ty - tall - 7 * s, 6 * s, 3 * s, ['#e6e6ee', '', '#8a8a96'][i]); r(x - 2 * s, ty - tall - 9 * s, 1, 1, '#241a24'); r(x + 1 * s, ty - tall - 9 * s, 1, 1, '#241a24') })
  r(m - tw, ty - tall, tw * 2 + 1, 3, '#8a2a24'); r(m - tw, ty - tall, tw * 2 + 1, 1, '#f08a6a'); r(m - tw, ty - tall + 3, tw * 2 + 1, tall, '#b8382c'); for (let x = -tw; x < tw; x += 5) r(m + x, ty - tall + 3, 1, tall, '#8a2a24'); r(m - tw, ty - 2, tw * 2 + 1, 2, '#ffd98a')
  JUDGES.forEach((c, i) => { const x = m + (i - 1) * tw * 0.66 + tw * 0.28; r(x - 1, ty - tall - 5, 4, 5, '#2c1618'); raw(x, ty - tall - 4, 2, 3, mix(c, '#fff3c0', 0.5)) })
  // paper lanterns, one more lit for every bout won
  for (let i = 0; i < 6; i++) { const x = w * [0.06, 0.17, 0.28, 0.72, 0.83, 0.94][i], q = lintel + 8 + (i % 2) * 3, on = i < round; r(x, lintel, 1, 6, '#2c1618'); if (on) { glow(k, x, q + 3, 9, 9, '#ffb45a', 0.08, 3); blot(x, q + 3, 4, 5, '#ff9a4a', true); blot(x - 1, q + 2, 2, 3, '#ffe9a8', true) } else blot(x, q + 3, 4, 5, '#c9a27a'); r(x - 2, q - 2, 5, 1, '#2c1618'); r(x - 2, q + 8, 5, 1, '#2c1618'); for (let n = 0; n < 3; n++) r(x - 4, q + n * 3, 9, 1, on ? '#e8702f' : '#a07a58') }
  plinths(k, ['#e8b478', '#d08a54', '#a8623c', '#6b3a26'], '#c8482f')
  pads(k, ['#ecdca0', '#d3c17c', '#c8482f', '#4a2420'])
}, (k, t) => {
  const { w, y, r, raw } = k, m = Math.round(w / 2), D = Math.min(15, w * 0.085, y * 0.17), dy = y - D - 5, beat = t % 16
  if (beat < 5) for (const s of [-1, 1]) { const a = D + 2 + beat * 2; for (let i = 0; i < 14; i++) { const e = (i / 14) * Math.PI * 2; k.soft(0.6 - beat * 0.11, () => raw(m + s * w * 0.36 + Math.cos(e) * a, dy + Math.sin(e) * a, 2, 1, '#fff0cc')) } }
  for (let i = 0; i < 22; i++) { const x = (i * 43 + t * 0.35) % w, q = y * 0.3 + ((i * 61 + t * 0.25) % (k.h - y * 0.3)); k.soft(0.5, () => raw(x, q, 1, 1, '#ffe9b8')) }
  const tw = Math.min(40, w * 0.22), tall = Math.min(11, y * 0.12), z = (t >> 4) % 3, s = tall / 11; if (t % 16 < 2) { const x = m + (z - 1) * tw * 0.66; r(x - 2 * s, y + 3 - tall - 9 * s, 4 * s, 1, ['#f0c69c', '#c98f66', '#f7dcc0'][z]) }
})

// ── the Palace: open to the moon on one side ────────────────────────────────
const bays = (k: Kit) => [0.13, 0.5, 0.87].map((f, i) => ({ x: Math.round(k.w * f), a: Math.min(i === 1 ? 27 : 17, k.w * (i === 1 ? 0.145 : 0.092)), top: k.y * (i === 1 ? 0.1 : 0.22), foot: k.y + 1 }))
const palace = (round: number): Painter => painted(305, (k) => {
  const { w, h, y, r, raw, blot, rnd } = k, m = Math.round(w / 2), B = bays(k)
  for (let x = 0; x < w; x++) { const f = x / w; r(x, 0, 1, y + 1, f < 0.3 ? '#b8a0cc' : f < 0.7 ? '#a58cc0' : '#8a72aa') }
  for (let q = 6; q < y; q += 13) { r(0, q, w, 1, '#8a72aa'); for (let x = ((q * 5) % 26); x < w; x += 26) r(x, q - 12, 1, 12, '#9880b4') }
  // the garden, and a moon that crosses the middle arch as the run goes on
  B.forEach((b, i) => {
    for (let j = Math.round(b.top); j < b.foot; j++) { const f = (j - b.top) / (b.foot - b.top), z = j < b.top + b.a ? Math.sqrt(Math.max(0, b.a * b.a - (b.top + b.a - j) ** 2)) : b.a; raw(b.x - z, j, z * 2 + 1, 1, ['#141a4e', '#1f2868', '#2f3a86', '#4a54a4', '#7472bc', '#a890cc'][Math.max(0, Math.min(5, Math.floor(f * 6)))]) }
    for (let n = 0; n < 16; n++) { const x = b.x - b.a + rnd(b.a * 2), q = b.top + 4 + rnd((b.foot - b.top) * 0.55); if (inArch(x, q, b.x, b.top, b.a - 1, b.foot)) raw(x, q, 1, 1, n % 3 ? '#c5d0ff' : '#ffffff') }
    if (i === 1) { const mx = b.x + (round / 6 - 0.5) * b.a * 0.9, my = b.top + b.a * 0.95 - Math.sin((round / 6) * Math.PI) * b.a * 0.25, a = b.a * 0.4; for (const s of [1.8, 1.45]) k.soft(0.13, () => blot(mx, my, a * s, a * s, '#c9d6ff', true)); blot(mx, my, a, a, '#dfe6ff', true); blot(mx - 1, my - 1, a * 0.82, a * 0.82, '#ffffff', true); blot(mx + a * 0.3, my + a * 0.2, a * 0.2, a * 0.18, '#c5cff0', true); blot(mx - a * 0.35, my + a * 0.4, a * 0.14, a * 0.12, '#d3dbf6', true) }
    for (let x = -b.a; x <= b.a; x++) { const q = 7 + Math.sin((b.x + x) * 0.16) * 3 + ((x * 7 + 700) % 4); raw(b.x + x, y - q, 1, q + 1, '#1f2a5c'); if (x % 3 === 0) raw(b.x + x, y - q - 1, 2, 2, '#34457e'); if ((x + 90) % 7 === 0) raw(b.x + x, y - q + 2, 2, 2, '#e892c4') }
    // stone round it
    for (let x = -b.a - 4; x <= b.a + 4; x++) { const T = b.top + b.a - Math.sqrt(Math.max(0, (b.a + 4) ** 2 - x * x)), inner = Math.abs(x) <= b.a ? b.top + b.a - Math.sqrt(b.a * b.a - x * x) : b.foot; r(b.x + x, T, 1, Math.min(4, inner - T + 0.5), '#f6ecff'); r(b.x + x, T - 1, 1, 1, '#ffd98a') }
    r(b.x - b.a - 4, b.top + b.a, 4, b.foot - b.top - b.a, '#f6ecff'); r(b.x + b.a + 1, b.top + b.a, 4, b.foot - b.top - b.a, '#c9b2dc'); r(b.x + b.a + 1, b.top + b.a, 1, b.foot - b.top - b.a, '#8a72aa')
  })
  // columns between, fluted, with gold at the top and foot
  for (const f of [0.292, 0.708]) { const x = Math.round(w * f), a = Math.min(8, w * 0.045); for (let i = -Math.round(a); i <= a; i++) { const e = (i + a) / (a * 2); r(x + i, y * 0.06, 1, y * 0.96, e < 0.1 ? '#d8c6e8' : e < 0.4 ? '#ffffff' : e < 0.62 ? '#e6d8f2' : e < 0.84 ? '#bfa8d6' : '#9880b4'); if ((i + 20) % 4 === 0) r(x + i, y * 0.12, 1, y * 0.8, '#c9b6de') } for (const [q, n, H] of [[y * 0.04, 1.6, 5], [y * 0.1, 1.25, 2], [y * 0.9, 1.25, 3], [y * 0.95, 1.6, y * 0.08]] as const) { r(x - a * n, q, a * 2 * n, H, '#e8b85a'); r(x - a * n, q, a * 2 * n, 1, '#fff0b8'); r(x + a * n * 0.5, q + 1, a * n * 0.5, H - 1, '#a8782c') } }
  r(0, 0, w, 4, '#e8b85a'); r(0, 0, w, 1, '#fff0b8'); r(0, 4, w, 2, '#6b4f8c')
  // a floor so polished that the night is in it too
  paving(k, w * 0.5, 40, 0.26, (i, n) => ((i + n) % 2 ? '#7f6cae' : '#c4b4e0'), '#6a5898', '#f0e6ff')
  for (const b of B) { const q = y + (h - y) * 0.4; for (let j = 0; j < (h - y) * 0.52; j += 1) k.soft(0.26 * (1 - j / ((h - y) * 0.56)), () => raw(b.x - b.a * (1 + j * 0.005), y + 2 + j, b.a * 2 * (1 + j * 0.005), 1, j < 8 ? '#2f3a86' : '#8f9cf0')); if (b.x === m) { k.soft(0.3, () => blot(m + (round / 6 - 0.5) * b.a, q, b.a * 0.44, 7, '#ffffff', true)); k.soft(0.22, () => { for (let i = 0; i < 7; i++) raw(m + (round / 6 - 0.5) * b.a - 9 + ((i * 7) % 9), q + 9 + i * 4, 9 + ((i * 5) % 8), 1, '#ffffff') }) } }
  const cy = y + (h - y) * 0.5; for (const [s, c] of [[1, '#e8b85a'], [0.97, '#00000000'], [0.9, '#e8b85a']] as const) if (c.length < 8) for (let i = 0; i < 260; i++) { const e = (i / 260) * Math.PI * 2; r(w / 2 + Math.cos(e) * w * 0.52 * s, cy + Math.sin(e) * (h - y) * 0.4 * s, 2, 1, c) }
  // silk, gathered at each side
  for (const s of [-1, 1]) for (let i = 0; i < Math.min(30, w * 0.16); i++) { const e = i / Math.min(30, w * 0.16), x = s < 0 ? i : w - 1 - i, T = y * (1.12 - e * e * 0.72) + Math.sin(i * 0.9) * 2, f = Math.sin(i * 0.95 + e); r(x, 0, 1, T, f > 0.55 ? '#ffb0cc' : f > -0.1 ? '#e8789f' : f > -0.7 ? '#c0507f' : '#8f3465'); r(x, T - 2, 1, 2, '#ffd98a'); if (i % 3 === 0) r(x, T, 1, 3, '#e8b85a') }
  for (let i = 0; i < w; i++) { const e = (i / w) * 4 % 1, d = 5 + Math.sin(e * Math.PI) * y * 0.085, f = Math.sin(i * 0.8); r(i, 5, 1, d, f > 0.4 ? '#ffb0cc' : f > -0.4 ? '#e8789f' : '#c0507f'); r(i, 5 + d, 1, 1, '#ffd98a') }
  plinths(k, ['#ffffff', '#e6d8f2', '#b8a0cc', '#8a72aa'], '#e8b85a')
  pads(k, ['#fbf4ff', '#dccdf0', '#e8b85a', '#4f3f7c'])
}, (k, t) => {
  const { w, h, y, raw } = k, b = bays(k)[1]
  for (let j = 0; j < h * 0.8 - b.top; j += 3) k.soft(0.07 + 0.015 * Math.sin(t * 0.08), () => raw(b.x - b.a * 0.5 - j * 0.16, b.top + b.a + j, b.a + j * 0.42, 3, '#cfdcff'))
  for (let i = 0; i < 22; i++) { const q = (i * 47 + t * (0.5 + (i % 3) * 0.2)) % (h + 8) - 4, x = (i * 59 + Math.sin(t * 0.06 + i) * 10 + t * 0.2 + w) % w, f = (t + i * 3) % 12 < 6; k.r(x, q, f ? 3 : 2, f ? 1 : 2, i % 3 ? '#ffb0cc' : '#ffe3ef') }
  for (let i = 0; i < 7; i++) if ((t + i * 9) % 30 < 3) { const x = (i * 67 + 13) % w, q = y + 8 + ((i * 41) % (h - y - 12)); raw(x - 1, q, 3, 1, '#ffffff'); raw(x, q - 1, 1, 3, '#ffffff') }
})

// ── the Pike: you are inside it ─────────────────────────────────────────────
export const PIKE = { wall: ['#c08af0', '#8f5cc8', '#6d4ea6', '#4a3378', '#2c1c4c'], gold: ['#fff0b0', '#f0c860', '#c9953a', '#7d5626'] } as const
/** Scales over a wall, row on row, each lit on its upper lip. `dim` takes it toward the dark. */
export function scales(k: Kit, foot: number, s: number, dim: number, bow = 0): void {
  const c = PIKE.wall.map((q) => mix(q, '#160c28', dim)); k.r(0, 0, k.w, foot, c[4])
  // from the foot up, so each row lies over the one under it
  for (let n = Math.ceil((foot + Math.abs(bow)) / (s * 0.72)); n >= -2; n--) for (let x = (Math.abs(n) % 2) * s * 0.9 - s; x < k.w + s; x += s * 1.8) {
    const e = (x / k.w - 0.5) * 2, z = n * s * 0.72 + e * e * bow, lit = 0.62 - Math.abs(e) * 0.45
    for (let j = 0; j < s; j++) { const a = s * 0.88 * Math.sqrt(Math.max(0, 1 - (j / s) ** 2.4)), y = z + j; if (y < 0 || y >= foot) continue; k.r(x - a, y, a * 2, 1, c[4]); if (j < s - 1) { k.r(x - a + 1, y, a * 2 - 2, 1, lit > 0.35 ? c[2] : c[3]); k.r(x - a + 1, y, a * 0.8, 1, lit > 0.35 ? c[1] : c[2]); k.r(x + a * 0.45, y, a * 0.55 - 1, 1, c[3]) } }
    if (lit > 0.3 && z + s * 0.62 < foot && z > 0) k.r(x - s * 0.5, z + s * 0.62, s * 0.3, 1, c[0])
  }
}
/** One rib of the corridor, gold and jointed, standing at x. */
export function goldRib(k: Kit, x: number, top: number, foot: number, a: number): void { const g = PIKE.gold; k.r(x - a, top, a * 2, foot - top, g[2]); k.r(x - a, top, a, foot - top, g[1]); k.r(x - a, top, Math.max(1, a * 0.4), foot - top, g[0]); k.r(x + a - 1, top, 1, foot - top, g[3]); for (let q = top + 6; q < foot; q += 9) { k.r(x - a, q, a * 2, 1, g[3]); k.r(x - a, q + 1, a * 2, 1, g[0]) } }
/** A pair of doors under an arch, a snake's face where they meet. `eye` is what looks out of it. */
export function pikeDoor(k: Kit, x: number, top: number, foot: number, a: number, eye: string): void {
  const g = PIKE.gold, s = a / 26, low = 0.62, half = (q: number, z: number) => (q >= top + a * low ? z : Math.sqrt(Math.max(0, 1 - ((top + a * low - q) / (a * low)) ** 2)) * z)
  for (let q = Math.round(top) - 3; q < foot; q++) { const z = q < top ? half(top + 2, a) * 0.6 : half(q, a); k.r(x - z - 4 * s - 1, q, z * 2 + 8 * s + 2, 1, g[2]); k.r(x - z - 4 * s - 1, q, z + 2, 1, q < top + 2 ? g[0] : g[1]); k.r(x + z + 3 * s, q, 2, 1, g[3]) }
  for (let q = Math.round(top) + 1; q < foot; q++) {
    const z = half(q, a) - 1; if (z < 1) continue
    k.r(x - z, q, z * 2, 1, '#1a0f30')
    for (let n = 0, w0 = Math.max(4, a / 4.2); n * w0 < z; n++) for (const d of [-1, 1]) { const L = Math.min(w0 - 1, z - n * w0), x0 = d < 0 ? x - 1 - n * w0 - L : x + 1 + n * w0; k.r(x0, q, L, 1, (q - Math.round(top) + n * 3) % 8 === 0 ? '#2f1d50' : (q - Math.round(top) + n * 3) % 8 === 1 ? '#a77ae0' : d < 0 ? (n % 2 ? '#6a48a8' : '#7c58bc') : n % 2 ? '#523688' : '#604298') }
  }
  for (const f of [0.36, 0.86]) { const q = top + (foot - top) * f, z = half(q, a) - 1; k.r(x - z, q, z * 2, 3 * s + 1, g[2]); k.r(x - z, q, z * 2, 1, g[0]); for (let i = -2; i <= 2; i++) if (i) { k.r(x + i * z * 0.36, q + 1, 2, 2, g[3]) } }
  const q = top + (foot - top) * 0.58; poly(k, [[x - 9 * s, q - 6 * s], [x, q - 11 * s], [x + 9 * s, q - 6 * s], [x + 7 * s, q + 4 * s], [x, q + 11 * s], [x - 7 * s, q + 4 * s]], g[1]); poly(k, [[x, q - 11 * s], [x + 9 * s, q - 6 * s], [x + 7 * s, q + 4 * s], [x, q + 11 * s]], g[2]); poly(k, [[x - 9 * s, q - 6 * s], [x, q - 11 * s], [x + 9 * s, q - 6 * s], [x, q - 7 * s]], g[0])
  for (const d of [-1, 1]) { k.r(x + d * 5 * s - 1.5 * s, q - 3 * s, 3.4 * s, 2.6 * s, '#1a0f30'); k.raw(x + d * 5 * s - 0.8 * s, q - 2.6 * s, 1.6 * s, 1.8 * s, eye) } k.r(x - 0.5, q + 10 * s, 1, 5 * s, '#e0485a')
}
const bowls = (k: Kit): [number, number, number][] => [[k.w * 0.055, k.y + (k.h - k.y) * 0.24, 1.5], [k.w * 0.945, k.y + (k.h - k.y) * 0.24, 1.5]]
const pike = (round: number): Painter => painted(306, (k) => {
  const { w, h, y, r, blot, rnd } = k, dim = 0.05 + round * 0.05
  scales(k, y + 1, Math.max(7, w * 0.052), dim, -y * 0.1)
  // ribs going back, and the three doors at the end of it
  for (const [f, a] of [[0.012, 5], [0.327, 3], [0.673, 3], [0.988, 5]] as const) goldRib(k, w * f, 0, y + 2, a)
  r(0, 0, w, 5, PIKE.gold[2]); r(0, 0, w, 1, PIKE.gold[0]); r(0, 5, w, 3, '#160c28')
  for (const f of [0.17, 0.5, 0.83]) pikeDoor(k, w * f, y * 0.24, y + 1, Math.min(21, w * 0.108), '#ff6a4a')
  // the floor is its belly: wide plates, one after another, coming toward you
  for (let j = 0, n = 0; y + j < h; n++) { const tall = 3 + j * 0.2; for (let u = 0; u < tall && y + j + u < h; u++) { const f = u / tall, q = y + j + u; for (let x = 0; x < w; x += 4) { const e = (x / w - 0.5) * 2, d = f + e * e * 0.55; r(x, q, 4, 1, d < 0.16 ? '#e6d2a8' : d < 0.5 ? (Math.abs(e) > 0.72 ? '#7a5c9a' : '#c4a78c') : d < 0.86 ? (Math.abs(e) > 0.72 ? '#5f4584' : '#a58878') : '#4a3462') } } j += Math.max(1, Math.round(tall)) }
  for (const s of [-1, 1]) for (let j = 0; y + j < h; j++) { const x = w / 2 + s * (w * 0.36 + j * 0.1); r(x, y + j, 2, 1, s < 0 ? PIKE.gold[1] : PIKE.gold[2]) }
  for (let i = 0; i < 50; i++) r(rnd(w), y + 6 + rnd(h - y - 6), 3 + rnd(8), 1, i % 2 ? '#dcc4a0' : '#8a6c74')
  // bowls of green fire, each held up in a coil
  for (const [x, q, s] of bowls(k)) { glow(k, x, q + 1, 30 * s, 9 * s, '#6affa0', 0.09); glow(k, x, q - 26 * s, 22 * s, 20 * s, '#6affa0', 0.07); k.soft(0.4, () => blot(x, q, 11 * s, 3 * s, '#0c0618')); for (let i = 0; i < 60; i++) { const f = i / 60, z = x + Math.sin(f * 17) * (5 - f * 2.4) * s; blot(z, q - f * 19 * s, 2 * s, 1.6 * s, Math.cos(f * 17) > 0 ? '#8f5cc8' : '#4a3378'); if (i % 4 === 0 && Math.cos(f * 17) > 0) r(z - s, q - f * 19 * s - s, 2, 1, '#d8b0ff') } poly(k, [[x - 9 * s, q - 24 * s], [x + 9 * s, q - 24 * s], [x + 5 * s, q - 18 * s], [x - 5 * s, q - 18 * s]], PIKE.gold[2]); r(x - 9 * s, q - 25 * s, 18 * s, 2, PIKE.gold[0]) }
  // fangs overhead: you came in by the mouth
  for (const f of [0.327, 0.673]) { const x = w * f, L = 40 * (y / 90); for (let j = 0; j < L; j++) { const a = (1 - (j / L) ** 1.4) * 5.5; r(x - a + j * 0.08, 8 + j, a * 2, 1, '#e6dcc8'); r(x - a + j * 0.08, 8 + j, a, 1, '#ffffff'); r(x + a * 0.5 + j * 0.08, 8 + j, a * 0.5, 1, '#a893b0') } }
  plinths(k, ['#e6d2a8', '#c4a78c', '#8a6c94', '#4a3378'], PIKE.gold[1])
  pads(k, ['#e6d2a8', '#c4a78c', '#f0c860', '#2c1c4c'])
}, (k, t) => {
  for (const [x, q, s] of bowls(k)) flame(k, x, q - 24 * s, s * 1.3, t, GREEN)
  // now and then all of it breathes: a light runs down the scales, and something looks out of a door
  const f = t % 60; if (f < 24) for (let i = 0; i < 26; i++) { const x = (i * 31) % k.w, q = (f / 24) * k.y + ((i * 13) % 9) - 4; if (q > 8 && q < k.y * 0.2) k.soft(0.4, () => k.raw(x, q, 5, 1, '#e0c0ff')) }
  if (t % 40 < 2) for (const e of [0.17, 0.5, 0.83]) { const a = Math.min(21, k.w * 0.108), s = a / 26, x = k.w * e, q = k.y * 0.24 + (k.y * 0.76 + 1) * 0.58; for (const d of [-1, 1]) k.r(x + d * 5 * s - 1.5 * s, q - 3 * s, 3.4 * s, 2.6 * s, '#c9953a') }
  for (let i = 0; i < 14; i++) { const e = (t * 0.6 + i * 9) % 60, x = k.w * (i % 2 ? 0.945 : 0.055) + Math.sin(e * 0.2 + i) * 6; k.soft(Math.max(0, 0.8 - e / 60), () => k.raw(x, k.y + (k.h - k.y) * 0.24 - 44 - e, 1, 1, '#a8ffb8')) }
})

// ── the Pyramid: down, and the light does not come with you ─────────────────
export const SAND = ['#ffe2a0', '#dcae66', '#b5813f', '#855728', '#4f3120', '#271710'] as const
/** Blocks of stone up to `foot`, a few cut with signs. `dim` takes it toward the dark, more so away from (lx). */
export function blocks(k: Kit, foot: number, W: number, H: number, dim: number, lights: readonly (readonly [number, number, number?])[], signs = true): void {
  const c = SAND
  for (let q = foot - H, n = 0; q > -H; q -= H, n++) for (let x = (n % 2) * -W * 0.5; x < k.w; x += W) {
    const e = k.rnd(97), near = Math.min(...lights.map(([a, b]) => Math.hypot(x + W / 2 - a, (q + H / 2 - b) * 1.1))), f = Math.max(0, Math.min(1, dim + (near - 26) / 95)), T = (z: string) => mix(z, '#1a0f1c', f)
    k.r(x, q, W, H, T(c[4])); k.r(x, q, W - 1, H - 1, T(e % 3 ? c[2] : c[3])); k.r(x, q, W - 1, 1, T(c[1])); k.r(x, q, 1, H - 1, T(c[1])); if (e % 5 === 0) k.r(x + W * 0.3, q + 1, 1, H * 0.6, T(c[4]))
    if (signs && e % 4 === 1) sign(k, x + W / 2 - 3, q + H / 2 - 3, e, T(c[4]), T(c[0]))
  }
}
/** Seven signs of nobody's writing: an eye, a bird, a wave, a sun, a reed, a pot, a step. */
export function sign(k: Kit, x: number, y: number, n: number, c: string, lit: string): void { const S = ['0111010101101011111000100', '0110001110111100110001010', '1010101010000001010101010', '0010001110111110111000100', '0010001100001100010000100', '1111101010011100111000100', '1000011000111001111011111'][n % 7]; for (let i = 0; i < 25; i++) if (S[i] === '1') { k.r(x + (i % 5) + 1, y + Math.floor(i / 5) + 1, 1, 1, lit); k.r(x + (i % 5), y + Math.floor(i / 5), 1, 1, c) } }
const torches = (k: Kit, round: number): [number, number, number][] => { const all: [number, number, number][] = [[k.w * 0.09, k.y * 0.5, 1.5], [k.w * 0.91, k.y * 0.5, 1.5], [k.w * 0.335, k.y * 0.42, 1], [k.w * 0.665, k.y * 0.42, 1]]; return round > 4 ? all.slice(0, 2) : all }
const pyramid = (round: number): Painter => painted(307, (k) => {
  const { w, h, y, r, blot, rnd } = k, m = Math.round(w / 2), dim = 0.02 + round * 0.055, L = torches(k, round), T = (c: string, f = 0) => mix(c, '#1a0f1c', Math.min(1, dim * 1.3 + f))
  blocks(k, y + 1, 26, 11, dim, L)
  // a band of signs right across, picked out in blue and gold; one more is lit on every floor
  const by = Math.round(y * 0.16); r(0, by - 3, w, 14, T('#1f4a6a')); r(0, by - 4, w, 1, T(SAND[0])); r(0, by + 11, w, 1, T(SAND[0])); for (let i = 0, n = Math.floor(w / 13); i < n; i++) { const x = (w - n * 13) / 2 + i * 13 + 3, on = Math.abs(i - (n - 1) / 2) <= round / 2 + 0.5; sign(k, x, by, i * 3 + 1, on ? '#ffd86a' : T('#5f8fa0'), on ? '#8a5a1c' : T('#143448')) }
  // the way down: a black door under a winged disc, and steps going into it
  const a = Math.min(24, w * 0.13), top = y * 0.42; poly(k, [[m - a - 7, y + 1], [m - a - 3, top - 7], [m + a + 3, top - 7], [m + a + 7, y + 1]], T(SAND[1])); poly(k, [[m, top - 7], [m + a + 3, top - 7], [m + a + 7, y + 1], [m, y + 1]], T(SAND[2])); r(m - a - 6, top - 11, a * 2 + 13, 5, T(SAND[1])); r(m - a - 6, top - 11, a * 2 + 13, 1, T(SAND[0])); r(m - a - 6, top - 7, a * 2 + 13, 1, T(SAND[4]))
  for (let j = 0; j < y - top + 1; j++) r(m - a - j * 0.05, top + j, a * 2 + j * 0.1, 1, '#0c0710'); for (let i = 0; i < 6; i++) { const z = y - 1 - i * 5, s = 1 - i * 0.11; if (z > top + 2) { r(m - a * s, z - 3, a * 2 * s, 4, mix(SAND[3], '#0c0710', 0.15 + i * 0.16 + dim)); r(m - a * s, z - 3, a * 2 * s, 1, mix(SAND[0], '#0c0710', 0.12 + i * 0.17 + dim)) } }
  blot(m, top - 9, 4, 4, '#e8553a'); blot(m - 1, top - 10, 2, 2, '#ffb07a'); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) poly(k, [[m + s * 5, top - 11 + i * 2], [m + s * (a - i * 5), top - 13 + i * 3], [m + s * (a - 3 - i * 5), top - 11 + i * 3], [m + s * 5, top - 9 + i * 2]], T(i % 2 ? '#2f7a8c' : '#ffd86a'))
  // two who guard it: long-eared, sat upright, eyes shut
  for (const s of [-1, 1]) { const x = m + s * w * 0.255, z = Math.min(1, y / 95) * 1.05, b = y + 3, P = (p: readonly Pt[], c: string) => poly(k, p.map(([u, v]) => [x + u * z * -s, b + v * z]), c), hi = T(s > 0 ? SAND[2] : SAND[1]), lo = T(s > 0 ? SAND[3] : SAND[2]), dk = T(SAND[4])
    r(x - 14 * z, b - 6 * z, 28 * z, 7 * z, lo); r(x - 14 * z, b - 6 * z, 28 * z, 1, T(SAND[0])); r(x - 14 * z, b, 28 * z, 1, dk)
    P([[-11, -6], [-10, -16], [-4, -28], [4, -30], [8, -20], [9, -6]], lo); P([[2, -30], [8, -20], [9, -6], [4, -6], [3, -18]], hi); P([[-11, -6], [-9, -14], [-3, -14], [0, -6]], hi); P([[-4, -28], [-5, -38], [-3, -50], [0, -40], [3, -52], [5, -39], [13, -33], [13, -30], [5, -28]], hi); P([[-4, -28], [-5, -38], [-3, -50], [-1, -40], [0, -28]], lo); P([[-6, -29], [6, -29], [7, -25], [-6, -24]], '#2f7a8c'); r(x + 5 * z * -s, b - 36 * z, 3 * z, 1, dk) }
  // slabs, worn, with sand blown over them
  paving(k, w * 0.5, 46, 0.25, (i, n) => { const e = (i * 7 + n * 11 + 770) % 6; return mix([SAND[2], SAND[1], SAND[2], '#a8763a', SAND[2], '#c4934e'][e], '#1a0f1c', dim * 1.3 + (n < 4 ? 0.1 : 0.16)) }, T(SAND[4], 0.1), SAND[0])
  for (const [f, q, a1] of [[0.02, 0.3, 40], [0.98, 0.52, 44], [0.1, 0.96, 60], [0.86, 0.98, 54]] as const) { const x = w * f, z = y + (h - y) * q; blot(x, z + 2, a1, a1 * 0.17, T(SAND[2], 0.05)); blot(x, z, a1 - 3, a1 * 0.14, T(SAND[1], 0.04)); blot(x - a1 * 0.1, z - 2, a1 * 0.66, a1 * 0.07, T(SAND[0], 0.06)); for (let i = 0; i < 9; i++) r(x - a1 + rnd(a1 * 2), z - 2 + rnd(6), 5 + rnd(9), 1, T(SAND[i % 2 ? 0 : 2], 0.05)) }
  for (const [x, q, s] of L) { glow(k, x, q - 4, 34 * s, 30 * s, '#ff9a3c', 0.06, 5); r(x - 2 * s, q, 4 * s, 11 * s, SAND[4]); r(x - 2 * s, q, 1.4 * s, 11 * s, SAND[3]); poly(k, [[x - 5 * s, q], [x + 5 * s, q], [x + 2 * s, q + 5 * s], [x - 2 * s, q + 5 * s]], '#8a5a24'); r(x - 5 * s, q - 1, 10 * s, 2, '#ffd86a'); glow(k, x, y + 8 + (h - y) * 0.06, 30 * s, 8 * s, '#ff9a3c', 0.06) }
  // the dark comes in from the corners, further on every floor
  for (let i = 0; i < 4 + round; i++) k.soft(0.09, () => { const z = 1 - i * 0.055; for (let j = 0; j < h; j += 3) { const e = Math.abs(j / h - 0.5) * 2, W = (w / 2) * (1 - z * Math.sqrt(Math.max(0, 1.7 - e * e)) * 0.86); if (W > 0) { r(0, j, W, 3, '#0c0714'); r(w - W, j, W, 3, '#0c0714') } } })
  plinths(k, [SAND[0], SAND[1], SAND[2], SAND[3]], '#2f7a8c')
  pads(k, [SAND[0], SAND[1], '#2f7a8c', SAND[4]])
}, (k, t) => {
  for (const [x, q, s] of torches(k, round)) { flame(k, x, q - 1, s * 1.1, t); if ((t + Math.round(x)) % 5 < 2) k.soft(0.05, () => k.blot(x, q - 4, 22 * s, 20 * s, '#ffb45a', true)) }
  // sand, sifting out of a crack above; and eyes in the door that were not there before
  for (let i = 0; i < 16; i++) { const q = (i * 11 + t * 3) % (k.h * 0.62), x = k.w * 0.8 + ((i * 7) % 3); k.soft(0.7, () => k.raw(x, q, 1, 3, '#dcae66')) }
  const f = t % 80; if (f > 50 && f < 76 && f !== 63) { const x = k.w / 2 + (t % 160 < 80 ? -9 : 7), q = k.y * 0.42 + 8; k.raw(x, q, 2, 2, '#ffcf4a'); k.raw(x + 5, q, 2, 2, '#ffcf4a') }
  for (let i = 0; i < 18; i++) { const x = (i * 43 + t * 0.4) % k.w, q = (i * 61 - t * 0.3 + 9999) % k.h; k.soft(0.4, () => k.raw(x, q, 1, 1, '#ffd89a')) }
})

const ROOMS: Record<ArenaId, (round: number) => Painter> = { tower, factory, dome, arena, palace, pike, pyramid }
const kept = new Map<string, Painter>()
/** A hall from the inside at a round of its run (0 to 6): behind its lobby, and behind its fights. The same painter every time it is asked for. */
export function hallScenery(id: ArenaId, round = 0): Painter {
  const n = Math.max(0, Math.min(6, round)), key = id + n
  let p = kept.get(key)
  if (!p) { const room = ROOMS[id](n); kept.set(key, (p = (g, v, t) => room(g, { ...v, dark: v.dark * DIM, warm: 0 }, t))) }
  return p
}
export { FIRE, flame, GREEN }
