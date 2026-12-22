// What news is told with, painted: the round podium and its cup, the draped room with its cushion, the cork board, the hanging sign, and the three ways a
// place comes into view (mist drawing off, a gate going up, lights finding it in the dark).
import type { Ctx } from '../screens/stage.ts'
import { mix } from '../screens/stage.ts'
import { kitFor, painted, scatter, type Kit, type Painter } from './scenes/kit.ts'

/** Five steps of one material: where the light falls, lit, body, shade, ink. */
type Metal = readonly [string, string, string, string, string]
export const GOLD: Metal = ['#fff6c2', '#ffd95a', '#eda22a', '#b0621c', '#4a2114'], SILVER: Metal = ['#ffffff', '#dbe6f2', '#a5b5cb', '#66738f', '#262d47']
const MARBLE: Metal = ['#ffffff', '#e8e6f2', '#c3bfd8', '#8c86ad', '#2f2a4c'], WALNUT: Metal = ['#d59a62', '#a86a3e', '#7c4630', '#532b28', '#25121f']

/** A thing turned on a lathe, lit from the upper left. `shape`: rows down from the top, and how far it reaches each way at each. */
function lathe(k: Kit, x: number, top: number, shape: readonly (readonly [number, number])[], c: Metal): void {
  for (let i = 0; i + 1 < shape.length; i++) {
    const [y0, a0] = shape[i], [y1, a1] = shape[i + 1]
    for (let y = y0; y < y1; y++) {
      const a = Math.max(1, Math.round(a0 + ((a1 - a0) * (y - y0)) / Math.max(1, y1 - y0))), q = top + y, W = a * 2
      k.raw(x - a - 1, q, W + 2, 1, c[4]); k.raw(x - a, q, W, 1, c[2])
      k.raw(x - a, q, W * 0.14, 1, c[3]); k.raw(x - a + W * 0.14, q, W * 0.3, 1, c[1]); k.raw(x - a + W * 0.22, q, W * 0.12, 1, c[0]); k.raw(x + a - W * 0.3, q, W * 0.3, 1, c[3]); if (a > 7) k.raw(x + a - W * 0.09, q, W * 0.06, 1, c[2])
    }
  }
}
const lid = (k: Kit, x: number, y: number, a: number, b: number, c: Metal, light = 0): void => { k.blot(x, y, a + 1, b + 1, c[4], true); k.blot(x, y, a, b, c[3], true); k.blot(x, y - 1, a, b - 0.6, c[2], true); k.blot(x - a * 0.05, y - 1, a * 0.86, b * 0.74, c[1], true); if (light) k.blot(x, y - 1, a * light, b * light * 0.8, c[0], true) }

/** The cup itself, about 58 high, its foot at (x, foot). */
export function cup(k: Kit, x: number, foot: number, c: Metal = GOLD, stars = 0): void {
  const y = foot - 58
  for (const s of [-1, 1]) for (const [j, a, w] of [[5, 21, 7], [6, 25, 5], [7, 27, 4], [8, 28, 3], [9, 29, 3], [10, 29, 3], [11, 29, 3], [12, 29, 3], [13, 28, 3], [14, 28, 3], [15, 27, 3], [16, 26, 3], [17, 24, 4], [18, 22, 4], [19, 20, 4], [20, 18, 4], [21, 16, 4]]) {
    const p = s < 0 ? x - a - 1 : x + a - w; k.raw(p, y + j, w + 1, 1, c[4]); k.raw(p + 1, y + j, w - 1, 1, s < 0 ? c[1] : c[3])
  }
  lathe(k, x, y, [[2, 21], [5, 21], [6, 19], [14, 18], [21, 15], [27, 9], [30, 4], [32, 3], [34, 6], [36, 6], [38, 3], [42, 3], [45, 9], [47, 9]], c)
  k.blot(x, y + 2, 21, 3, c[4], true); k.blot(x, y + 2, 20, 2, c[3], true); k.blot(x + 3, y + 3, 14, 1, c[4], true); k.raw(x - 15, y + 1, 9, 1, c[0])
  // a star cut in its side
  const s = ['....#....', '...###...', '#########', '.#######.', '..#####..', '.###.###.', '.#.....#.']
  s.forEach((r, j) => [...r].forEach((q, i) => { if (q === '#') { k.raw(x - 4 + i, y + 11 + j, 1, 1, i < 5 ? c[0] : c[1]); if (s[j + 1]?.[i] !== '#') k.raw(x - 4 + i, y + 12 + j, 1, 1, c[3]) } }))
  lathe(k, x, y, [[47, 13], [50, 13], [51, 15], [58, 15]], WALNUT); k.raw(x - 8, y + 52, 16, 4, c[3]); k.raw(x - 7, y + 52, 14, 3, c[1])
  for (let i = 0; i < Math.min(5, stars); i++) k.raw(x - Math.min(5, stars) * 1.5 + i * 3 + 1, y + 53, 1, 1, c[4])
}
/** An enamelled medal on a ribbon, for whoever gives no badge. About 44 high. */
export function medal(k: Kit, x: number, foot: number, hue: string): void {
  const y = foot - 15, deep = mix(hue, '#1c1030', 0.55)
  for (const s of [-1, 1]) for (let j = 0; j < 22; j++) { const q = x + s * (12 - j * 0.42); k.raw(q - 5, y - 30 + j, 10, 1, '#1c1030'); k.raw(q - 4, y - 30 + j, 8, 1, s < 0 ? hue : deep); k.raw(q - 1, y - 30 + j, 2, 1, '#fff3d0') }
  k.blot(x, y, 15, 15, GOLD[4], true); k.blot(x, y, 14, 14, GOLD[3], true); k.blot(x - 1, y - 1, 13, 13, GOLD[1], true); k.blot(x, y, 10, 10, GOLD[3], true); k.blot(x, y, 9, 9, deep, true); k.blot(x - 1, y - 1, 7, 7, hue, true); k.blot(x - 3, y - 3, 2, 2, '#ffffff', true)
}

/** Light standing behind what is on show: a slow wheel of it, in steps. */
function wheel(k: Kit, x: number, y: number, t: number, far: number, c: string): void {
  for (const [r, a] of [[far, 0.1], [far * 0.72, 0.13], [far * 0.46, 0.17]] as const) k.soft(a, () => {
    for (let q = -Math.round(r); q <= r; q += 3) { const w = Math.sqrt(r * r - q * q); let from: number | null = null; for (let i = -w; i <= w + 3; i += 3) { const on = i <= w && Math.sin(Math.atan2(q, i) * 9 + t * 0.045) > 0.12; if (on && from === null) from = i; if (!on && from !== null) { k.raw(x + from, y + q, i - from, 3, c); from = null } } }
  })
}
const PAPER = ['#ffd95a', '#ff7a5c', '#6fd3ff', '#fff6e0', '#9be36a']
/** Paper coming down, some already in the air when it is first looked at. */
function confetti(k: Kit, t: number, n: number, keep: number): void { for (let i = 0; i < n; i++) { const y = ((i * 53) % 97) / 97 * k.h + ((t * (1.4 + (i % 4) * 0.4)) % k.h), q = y % k.h, x = (i * 71) % k.w + Math.sin(t * 0.2 + i) * 3; if (Math.abs(x - k.w / 2) < keep && q > k.h * 0.3 && q < k.h * 0.74) continue; k.raw(x, q, (t + i) % 6 < 3 ? 2 : 3, (t + i) % 6 < 3 ? 2 : 1, PAPER[i % 5]) } }

/** The podium, in the middle of a stadium floor. `at`: how far down its top is; `on`: what is painted on it. */
export function podium(at: number, on: (k: Kit, x: number, y: number) => void, light: string, party: boolean): Painter {
  const at0 = (k: Kit): [number, number] => [k.w >> 1, Math.round(k.h * at)]
  const stand = painted(212, (k) => {
    const [x, y] = at0(k)
    k.soft(0.35, () => k.blot(x, y + 52, 72, 9, '#060a20', true))
    lathe(k, x, y + 26, [[0, 62], [22, 62]], MARBLE); k.blot(x, y + 48, 62, 8, MARBLE[4], true); lathe(k, x, y + 40, [[0, 62], [3, 62]], GOLD); lathe(k, x, y + 43, [[0, 62], [5, 60]], MARBLE); lid(k, x, y + 26, 62, 9, MARBLE)
    k.blot(x, y + 23, 42, 5, MARBLE[3], true); lathe(k, x, y, [[0, 42], [22, 42]], MARBLE); lathe(k, x, y + 6, [[0, 43], [3, 43]], GOLD); lid(k, x, y, 42, 7, MARBLE, 0.6)
    on(k, x, y)
  }, (k, t) => { if (party) confetti(k, t, 54, 46) })
  return (g, v, t) => {
    const k = kitFor(g, v, 5), [x, y] = at0(k)
    for (const s of [-1, 1]) k.soft(0.09, () => { for (let j = 0; j < y; j += 2) { const u = j / y, m = x + s * (1 - u) * k.w * 0.42; k.raw(m - 5 - u * 27, j, 10 + u * 54, 2, '#fff6d0') } })
    wheel(k, x, y - 34, t, 84, light)
    stand(g, v, t)
  }
}

/** Cloths for the draped room: lit, body, fold, deep. */
const DRAPE = { plum: ['#9a3f6e', '#742b57', '#531d44', '#30102e'], teal: ['#3f8f92', '#2a6b74', '#1d4c59', '#102b3a'], navy: ['#5666b8', '#3d4a94', '#2b346f', '#181d47'], moss: ['#6f9a4e', '#4f7740', '#365637', '#1b3127'] } as const
export type Drape = keyof typeof DRAPE
/** A small room hung with cloth, a pillar in its one light, and a cushion on that. `at`: how far down the cushion is. */
export const draped = (cloth: Drape, cushion: string, at = 0.55): Painter => painted(318 + cloth.length, (k) => {
  const [lit, body, fold, deep] = DRAPE[cloth], x = k.w >> 1, top = Math.round(k.h * at), floor = Math.round(k.h * 0.72), r = k.raw
  // the cloth at the back, in folds that are never quite the same width
  for (let i = 0, q = -4; q < k.w; i++) { const w = 9 + k.rnd(8), c = [deep, fold, body, lit, body, fold]; for (let j = 0; j < w; j++) { const s = c[Math.min(5, Math.floor((j / w) * 6))]; r(q + j, 0, 1, floor, s) } for (let y = 40 + k.rnd(30); y < floor; y += 26 + k.rnd(40)) r(q + 1, y, 1, 7 + k.rnd(12), fold); q += w }
  k.soft(0.4, () => r(0, 0, k.w, floor, deep)); k.soft(0.35, () => { for (let y = 0; y < 60; y++) r(0, y, k.w, 1 + (60 - y) * 0.12, deep) })
  // two curtains drawn aside, tied, and the swags above them
  for (const s of [-1, 1]) {
    const tie = Math.round(k.h * 0.43)
    for (let y = 0; y < floor + 8; y++) { const u = y < tie ? 1 - (y / tie) ** 2.2 : ((y - tie) / (floor - tie)) ** 0.7 * 0.5, w = Math.round(k.w * (0.09 + u * 0.2)); for (let j = 0; j < w; j++) { const f = ((j / w) * 5 + u * 0.6) % 1, c = f < 0.18 ? deep : f < 0.38 ? fold : f < 0.66 ? body : f < 0.86 ? lit : body; r(s < 0 ? j : k.w - 1 - j, y, 1, 1, c) } r(s < 0 ? w : k.w - 1 - w, y, 1, 1, '#1b0a1f') }
    const w = Math.round(k.w * 0.1); r(s < 0 ? 0 : k.w - w - 3, tie - 3, w + 3, 6, GOLD[4]); r(s < 0 ? 0 : k.w - w - 2, tie - 2, w + 2, 4, GOLD[2]); r(s < 0 ? 0 : k.w - w - 2, tie - 2, w + 2, 1, GOLD[0])
    const q = s < 0 ? w : k.w - w; lathe(k, q, tie + 2, [[0, 2], [3, 4], [6, 3], [18, 5]], GOLD); for (let i = -4; i < 5; i += 2) r(q + i, tie + 11, 1, 9, GOLD[3])
  }
  const n = 3, W = k.w / n
  for (let i = 0; i < n; i++) for (let q = 0; q < W; q++) { const u = (q / W) * 2 - 1, drop = Math.round(17 + 20 * (1 - u * u)); for (let y = 0; y < drop; y++) { const f = ((y / drop) * 4 + u * u * 1.5) % 1; r(i * W + q, y, 1, 1, f < 0.2 ? deep : f < 0.45 ? fold : f < 0.78 ? body : lit) } r(i * W + q, drop, 1, 1, GOLD[4]); r(i * W + q, drop + 1, 1, 2, q % 2 ? GOLD[1] : GOLD[2]); r(i * W + q, drop + 3, 1, 2, q % 2 ? GOLD[3] : GOLD[4]) }
  // boards underfoot, a runner on them
  for (let y = floor; y < k.h; y++) { const u = (y - floor) / (k.h - floor); r(0, y, k.w, 1, y === floor ? '#1a0c18' : mix('#6a3a34', '#32182a', u)); for (let i = -9; i <= 9; i++) r(x + i * (14 + u * 16), y, 1, 1, '#2a1420'); const a = 30 + u * 34; r(x - a, y, a * 2, 1, mix(cushion, '#160a1e', 0.5 + u * 0.14)); for (const s of [-1, 1]) r(x + s * (a - 3) - 1, y, 2, 1, GOLD[3]) }
  for (let y = floor + 9, d = 9; y < k.h; y += d, d += 3) for (let i = -10; i <= 10; i++) if ((i + d) % 3 === 0) { const u = (y - floor) / (k.h - floor), q = x + i * (14 + u * 16); if (Math.abs(q - x) > 34 + u * 34) r(q, y, 14 + u * 16, 1, '#2a1420') }
  // the light comes down in three widths of itself
  for (const [a, w] of [[0.1, 1], [0.1, 0.72], [0.1, 0.46]] as const) k.soft(a, () => { for (let y = 30; y < floor + 12; y++) { const q = (14 + (y / floor) * 58) * w; r(x - q, y, q * 2, 1, '#fff0c0') } })
  k.soft(0.22, () => k.blot(x, floor + 14, 58, 11, '#ffe6a8', true)); k.soft(0.5, () => k.blot(x + 5, floor + 18, 36, 6, '#12061a', true))
  // the pillar: a round of marble, fluted
  const foot = floor + 16, tall = foot - top - 8
  lathe(k, x, top + 8, [[0, 34], [4, 34], [5, 31], [8, 26], [10, 24], [tall - 11, 24], [tall - 9, 28], [tall - 6, 33], [tall, 33]], MARBLE)
  for (let i = -3; i <= 3; i++) { r(x + i * 7 - 1, top + 20, 2, tall - 33, i > 1 ? MARBLE[4] : MARBLE[3]); r(x + i * 7 + 1, top + 20, 1, tall - 33, i > 1 ? MARBLE[3] : MARBLE[0]) }
  r(x - 34, top + 11, 68, 1, GOLD[1]); k.blot(x, foot, 33, 3, MARBLE[3], true); k.blot(x, top + 8, 34, 4, MARBLE[1], true)
  // the cushion, dented where something lies on it
  const hue: Metal = [mix(cushion, '#ffffff', 0.55), mix(cushion, '#ffffff', 0.25), cushion, mix(cushion, '#1a0a2a', 0.4), mix(cushion, '#120620', 0.76)]
  k.blot(x, top + 2, 33, 10, hue[4], true); k.blot(x, top + 2, 32, 9, hue[3], true); k.blot(x - 1, top, 31, 8, hue[2], true); k.blot(x - 6, top - 3, 22, 4, hue[1], true); k.blot(x - 12, top - 5, 10, 1, hue[0], true); k.blot(x + 1, top - 1, 15, 3, hue[3], true); k.blot(x + 1, top, 13, 2, hue[4], true)
  for (let i = -31; i <= 31; i += 2) r(x + i, top + 2 + Math.round(8.4 * Math.sqrt(1 - (i / 33) ** 2)), 1, 2, GOLD[i % 4 ? 1 : 2]); for (const s of [-1, 1]) { k.blot(x + s * 33, top + 2, 3, 3, GOLD[4], true); k.blot(x + s * 33, top + 2, 2, 2, GOLD[1], true); lathe(k, x + s * 34, top + 5, [[0, 1], [2, 3], [11, 3]], GOLD) }
}, (k, t) => {
  // dust in the light, and a glint now and then
  const x = k.w >> 1, top = Math.round(k.h * at); for (let i = 0; i < 26; i++) { const y = k.h * 0.68 - ((i * 37 + t * (0.4 + (i % 3) * 0.2)) % (k.h * 0.56)), w = 14 + (y / k.h) * 60; k.soft(i % 3 ? 0.4 : 0.8, () => k.raw(x + Math.sin(i * 7.1 + t * 0.03) * w * 0.8, y, 1, 1, '#fff4c8')) }
  for (let i = 0; i < 3; i++) { const u = (t + i * 11) % 33; if (u < 5) { const q = u < 3 ? u : 4 - u, a = x + [-24, 22, 9][i], b = top - [30, 22, 46][i]; k.raw(a - q, b, q * 2 + 1, 1, '#ffffff'); k.raw(a, b - q, 1, q * 2 + 1, '#ffffff') } }
})

/** A cork board in a wooden frame, under a lamp. */
export const cork: Painter = painted(77, (k) => {
  const r = k.raw, e = 7
  r(0, 0, k.w, k.h, '#c08a52')
  for (let i = 0; i < k.w * k.h * 0.02; i++) { const x = k.rnd(k.w), y = k.rnd(k.h), w = 2 + k.rnd(4), c = k.one(['#a8743f', '#d39d62', '#b27c46', '#cc9459', '#96632f']); r(x, y, w, 1, c); r(x + 1, y + 1, Math.max(1, w - 2), 1, c) }
  for (let i = 0; i < k.w * 0.9; i++) { const x = k.rnd(k.w), y = k.rnd(k.h); r(x, y, 1, 1, '#7a4c26'); r(x + 1, y, 1, 1, '#e4b77c') }
  // the lamp over it, in steps, and the corners it does not reach
  for (const [a, b] of [[0.95, 0.72], [0.74, 0.54], [0.52, 0.36]]) k.soft(0.1, () => k.blot(k.w * 0.46, k.h * 0.3, k.w * a * 0.62, k.h * b * 0.62, '#ffe9b0', true))
  k.soft(0.24, () => { for (let y = 0; y < k.h; y++) { const u = Math.max(0, (y - k.h * 0.62) / (k.h * 0.38)); r(0, y, k.w, u > 0.1 ? 1 : 0, u > 0.66 ? '#3a1a22' : u > 0.33 ? '#5a2f26' : '#7a4a2c') } })
  for (const [x, y, w, h] of [[0, 0, k.w, e], [0, k.h - e, k.w, e], [0, 0, e, k.h], [k.w - e, 0, e, k.h]]) { r(x, y, w, h, '#7c4a30'); const long = w > h; for (let i = 0; i < (long ? w : h) / 6; i++) { const q = k.rnd(long ? w : h), l = 8 + k.rnd(20); if (long) r(q, y + 1 + k.rnd(e - 2), l, 1, k.one(['#92593a', '#683b2a'])); else r(x + 1 + k.rnd(e - 2), q, 1, l, k.one(['#92593a', '#683b2a'])) } }
  r(0, 0, k.w, 1, '#c98a58'); r(0, 0, 1, k.h, '#b0744a'); r(e - 1, e - 1, k.w - e * 2 + 2, 1, '#3f2019'); r(e - 1, e - 1, 1, k.h - e * 2 + 2, '#3f2019'); k.soft(0.35, () => { r(e, e, k.w - e * 2, 3, '#3f2019'); r(e, e, 2, k.h - e * 2, '#3f2019') }); r(e, k.h - e, k.w - e * 2, 1, '#c98a58'); r(k.w - e, e, 1, k.h - e * 2, '#b0744a')
  for (const x of [3, k.w - 5]) for (const y of [3, k.h - 5]) { r(x, y, 2, 2, '#e8c060'); r(x + 1, y + 1, 1, 1, '#7a4a1c') }
  // what was pinned there before: corners of paper still under their pins
  for (let i = 0; i < 5; i++) { const x = 14 + k.rnd(k.w - 34), y = k.h * 0.12 + k.rnd(k.h * 0.76); r(x, y, 6, 4, '#e9dcc0'); r(x, y + 4, 3, 2, '#e9dcc0'); r(x, y + 6, 1, 1, '#c9b896'); r(x + 2, y + 1, 2, 2, '#6b7d92') }
})

// ── the sign ──
/** Lit, body, shade, deep, and what it is edged with: every place paints its own boards. */
export type Boards = readonly [string, string, string, string, string]
/** Two boards on chains, the second hung from the first. `w` across, `rope` of chain above, `a` and `b` high. */
export function sign(g: Ctx, w: number, rope: number, a: number, b: number, c: Boards, seed: number): void {
  const r = (x: number, y: number, p: number, q: number, s: string) => { if (p < 1 || q < 1) return; g.fillStyle = s; g.fillRect(Math.round(x), Math.round(y), Math.round(p), Math.round(q)) }, n = scatter(seed), GAP = 9
  const chain = (x: number, y0: number, y1: number) => { for (let y = y0, i = 0; y < y1; y += 4, i++) if (i % 2) { r(x - 1, y - 1, 3, 6, '#1e2134'); r(x, y, 1, 4, '#c5cee0') } else { r(x - 2, y - 1, 5, 6, '#1e2134'); r(x - 1, y, 3, 4, '#8f9ab5'); r(x, y + 1, 1, 2, '#1e2134'); r(x - 1, y, 1, 3, '#eef3ff') } }
  const board = (x: number, y: number, p: number, q: number, pale: boolean) => {
    const [lit, body, shade, deep] = pale ? (['#fff3d0', '#f0d8a4', '#d9b679', '#8a5c34'] as const) : c, rows = pale ? 2 : 3
    r(x + 2, y + 3, p, q, 'rgba(18,12,34,0.35)')
    for (let j = 0; j < q; j++) { const notch = (s: number) => (j < 1 || j > q - 2 ? 2 : (scatter(seed + s + Math.floor((j / q) * rows) * 7)(3))), l = notch(1), m = notch(5); r(x + l, y + j, p - l - m, 1, deep); r(x + l + 1, y + j, p - l - m - 2, j < 1 || j > q - 2 ? 0 : 1, body) }
    for (let i = 0; i < rows; i++) { const at = y + 1 + Math.round((i * (q - 2)) / rows); r(x + 3, at, p - 6, 1, lit); if (i) r(x + 1, at - 1, p - 2, 1, deep); for (let z = 0; z < p / 9; z++) { const l = 5 + n(18), s = x + 4 + n(p - l - 8); r(s, at + 2 + n(Math.max(1, (q - 2) / rows - 4)), l, 1, n(3) ? shade : lit) } }
    r(x + 3, y + q - 3, p - 6, 1, shade)
    if (!pale) for (const s of [x + 3, x + p - 10]) { r(s, y, 7, q, '#1e2134'); r(s + 1, y, 5, q, '#69748f'); r(s + 1, y, 1, q, '#b4bfd6'); for (const z of [y + 3, y + q - 6]) { r(s + 2, z, 3, 3, '#1e2134'); r(s + 2, z, 2, 2, '#e8eefb') } }
    else for (const s of [x + 5, x + p - 7]) { r(s, y + 4, 2, 2, '#5a3a24'); r(s, y + 4, 1, 1, '#c9a070') }
  }
  const x = 3, W = w - 6
  chain(x + 6, 0, rope + 2); chain(w - x - 7, 0, rope + 2)
  if (b) { chain(x + 26, rope + a - 2, rope + a + GAP + 2); chain(w - x - 27, rope + a - 2, rope + a + GAP + 2); board(x + 9, rope + a + GAP, W - 18, b, true) }
  board(x, rope, W, a, false)
  r(x + 11, rope + a - 4, W - 22, 1, c[4]); r(x + 11, rope + 3, W - 22, 1, c[4])
}
export const SIGN_GAP = 9

// ── how a place comes into view ──
export type Way = 'mist' | 'gate' | 'dark'
/** `at`: where the first light falls, as shares of the size. `p` 0 to 1. */
export interface Veil { way: Way; at?: readonly (readonly [number, number])[]; tint?: string }
const store = new Map<string, HTMLCanvasElement>()
const kept = (key: string, w: number, h: number, draw: (g: Ctx) => void): HTMLCanvasElement => { let c = store.get(key); if (!c) { if (store.size > 12) store.clear(); c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!); store.set(key, c) } return c }
const ease = (p: number): number => { const q = Math.min(1, Math.max(0, p)); return q < 0.5 ? 4 * q * q * q : 1 - (-2 * q + 2) ** 3 / 2 }

/** Banks of it, drawn off to both sides, the lowest last. */
function mist(g: Ctx, w: number, h: number, p: number): void {
  const step = 26, n = Math.ceil(h / step) + 2, W = Math.round(w * 1.5), H = 66, c = g as CanvasRenderingContext2D
  for (let i = 0; i < n; i++) {
    const bank = kept(`mist${W}/${i % 4}`, W, H, (q) => {
      const s = scatter(40 + (i % 4) * 13), disc = (x: number, y: number, a: number, f: string) => { q.fillStyle = f; for (let j = -a; j <= a; j++) { const z = Math.round(Math.sqrt(a * a - j * j)); q.fillRect(Math.round(x - z), Math.round(y + j), z * 2 + 1, 1) } }
      const puffs = Array.from({ length: Math.ceil(W / 9) }, (_, z) => ({ x: 16 + (z / Math.ceil(W / 9)) * (W - 32), y: 26 + s(11), a: 11 + s(9) }))
      for (const [d, f] of [[0, '#8fabcf'], [-3, '#b9cfe6'], [-6, '#dbe8f4'], [-10, '#ffffff']] as const) for (const u of puffs) disc(u.x + d * 0.4, u.y + d + 6, Math.round(u.a + d * 0.45), f)
for (let z = 0; z < W / 14; z++) { q.fillStyle = s(2) ? '#e3edf7' : '#c4d7ea'; q.fillRect(26 + s(W - 70), 24 + s(12), 5 + s(12), 1) }
    })
    const late = (i % 3) * 0.1 + (i / n) * 0.16, e = ease((p - late) / 0.72), side = i % 2 ? 1 : -1
    if (e < 1) c.drawImage(bank, Math.round((w - W) / 2 + side * e * (w * 0.75 + W / 2) + (i % 2 ? 9 : -7)), i * step - 34 - Math.round(e * 10))
  }
}
/** Iron bars across the whole of it, drawn up in pulls. */
function gate(g: Ctx, w: number, h: number, p: number): void {
  const H = h + 14, c = g as CanvasRenderingContext2D, pulls = 3, q = Math.min(0.9999, Math.max(0, (p - 0.14) / 0.86)) * pulls, up = (Math.floor(q) + ease((q % 1) * 1.25)) / pulls, y = p <= 0.14 ? 0 : -Math.round(up * (H + 4))
  const bars = kept(`gate${w}/${h}`, w, H, (b) => {
    const r = (x: number, t: number, a: number, d: number, f: string) => { b.fillStyle = f; b.fillRect(Math.round(x), Math.round(t), a, d) }, gap = w / Math.max(5, Math.round(w / 19))
    b.globalAlpha = 0.5; r(0, 0, w, h, '#170d22'); b.globalAlpha = 1
    for (let x = gap / 2; x < w; x += gap) { r(x - 4, 0, 8, h, '#170d22'); r(x - 3, 0, 6, h, '#5b4a5e'); r(x - 3, 0, 2, h, '#a08d95'); r(x - 2, 0, 1, h, '#e4d3c4'); r(x + 2, 0, 1, h, '#352740'); for (let i = 0; i < 9; i++) { const z = 3 - Math.floor(i / 3); if (z > 0) { r(x - z - 1, h + i, z * 2 + 2, 1, '#170d22'); r(x - z, h + i, z * 2, 1, i < 2 ? '#f0c866' : '#a08d95') } } }
    for (let t = 14; t < h; t += 34) { r(0, t - 1, w, 10, '#170d22'); r(0, t, w, 8, '#6d5663'); r(0, t, w, 2, '#c0a79c'); r(0, t + 6, w, 2, '#443246'); for (let x = gap / 2; x < w; x += gap) { r(x - 3, t + 1, 6, 6, '#170d22'); r(x - 2, t + 2, 4, 4, '#f0c866'); r(x - 2, t + 2, 2, 2, '#fff6c8'); r(x + 1, t + 5, 1, 1, '#a8641e') } }
    r(0, h - 3, w, 3, '#170d22')
  })
  if (up < 1) c.drawImage(bars, 0, y)
}
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]
/** Night over everything, and the light eating into it a pixel at a time. */
function dark(g: Ctx, w: number, h: number, p: number, at: readonly (readonly [number, number])[], tint: string): void {
  const c = g as CanvasRenderingContext2D, d = c.createImageData(w, h), n = parseInt(tint.slice(1), 16), R = n >> 16, G = (n >> 8) & 255, B = n & 255, far = Math.hypot(w, h) * 1.12, r = ease(p) * far
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) {
    let near = 1e9; for (let j = 0; j < at.length; j++) near = Math.min(near, Math.hypot(x - at[j][0] * w, y - at[j][1] * h) + j * 16)
    const e = r - near + (BAYER[(y & 3) * 4 + (x & 3)] - 8) * 2.4
    d.data[i] = R; d.data[i + 1] = G; d.data[i + 2] = B; d.data[i + 3] = p <= 0 || e < 0 ? 255 : e < 20 ? 150 : 0
  }
  c.putImageData(d, 0, 0)
}
export function veil(g: Ctx, w: number, h: number, p: number, v: Veil): void {
  (g as CanvasRenderingContext2D).clearRect(0, 0, w, h)
  if (p >= 1) return
  if (v.way === 'mist') mist(g, w, h, p); else if (v.way === 'gate') gate(g, w, h, p); else dark(g, w, h, p, v.at ?? [[0.5, 0.5]], v.tint ?? '#0a0a20')
}
