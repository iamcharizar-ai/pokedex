// Redstep Halt: one platform, one water tower, and an arena as old as the red mesas. Everything else is shade.
import { mix } from '../../screens/stage.ts'
import type { TownArt } from '../townart.ts'
import { cloud, floor, sky, type Kit } from './kit.ts'
import { ball, banner, barrel, birds, cast, crate, doorway, face, flame, flank, lamp, glow, lampsOn, letters, pane, person, rings, slope, stroll, sunny, type Look, type Tones } from './town-kit.ts'

const ADOBE: Tones = ['#ffe2b0', '#efbf86', '#c08262', '#7d4a48'], SAND: Tones = ['#fff0cc', '#f0d5a0', '#c9a078', '#86605a'], BRICK: Tones = ['#f08a5c', '#cc5238', '#963437', '#571f30']
const WOOD: Tones = ['#dca467', '#a8703f', '#78482f', '#412525'], IRON: Tones = ['#a6b4c4', '#66758e', '#465070', '#272b48'], RED: Tones = ['#ff8064', '#dc3b34', '#a02338', '#5c1830'], BRASS: Tones = ['#fff0a0', '#f2bd48', '#bd7c2e', '#6d4024'], PATH: Tones = ['#ffe9bc', '#f6d6a0', '#d3a172', '#b27a5c']

const lay = (w: number, h: number) => {
  const roomy = h > 212, line = Math.round(h * (roomy ? 0.34 : 0.3)), gx = Math.round(Math.max(54, w * 0.285 + 6)), yard = Math.max(line + 46, Math.round(h * (roomy ? 0.6 : 0.645))), den = Math.round(Math.max(gx + 84, w * 0.83))
  return { roomy, line, gx, yard, den, mouth: yard - (roomy ? 6 : 2), rail: h - 9, dock: h - (roomy ? 27 : 24), cx: Math.round(w / 2) }
}
/** A mesa from x0 to x1: a flat top, a banded wall, and its own rubble at its foot. */
function mesa(k: Kit, x0: number, x1: number, foot: number, tall: number, c: Tones): void {
  const { r, rnd } = k, cuts = Array.from({ length: Math.round((x1 - x0) / 9) }, () => [x0 + rnd(x1 - x0), rnd(3) + 1, rnd(Math.round(tall * 0.5))] as const), wall = Math.round(tall * 0.62)
  for (let j = 0; j < tall; j++) {
    const spread = j < wall ? Math.round(j * 0.05) + (j < 2 ? 2 - j : 0) * -1 : (j - wall) * 1.5, a = x0 - spread + ((j * 5) % 3 === 0 ? 1 : 0), b = x1 + spread, y = foot - tall + j, band = j < wall ? [c[1], c[1], mix(c[1], c[0], 0.45), c[1], c[2], mix(c[1], c[2], 0.5)][Math.floor(j / 3 + Math.sin(j) * 0.6 + 6) % 6] : mix(c[1], c[2], 0.3)
    r(a, y, b - a, 1, j === 0 ? c[0] : band); r(b - (b - a) * 0.3, y, (b - a) * 0.3, 1, mix(band, c[2], 0.75)); if (j < wall) r(a, y, 2, 1, c[0])
  }
  for (const [x, a, q] of cuts) { r(x, foot - tall + q, a, wall - q, mix(c[2], c[3], 0.3)); r(x + a, foot - tall + q, 1, wall - q, mix(c[1], c[0], 0.5)) }
  for (let i = 0; i < (x1 - x0) * 0.7; i++) { const q = rnd(tall - wall), x = x0 - q * 1.4 + rnd(x1 - x0 + q * 2.8); r(x, foot - tall + wall + q, 2 + rnd(3), 1, rnd(2) ? c[0] : c[2]) }
}
function cactus(k: Kit, x: number, y: number, s: number, bloom = false): void {
  const { r } = k, arm = (a: number, top: number, n: number, w = 3) => { r(a - 1, top - 1, w + 2, n + 1, '#1f4a44'); r(a, top, w, n, '#4b9a56'); r(a, top, 1, n, '#a5d873'); r(a + w - 1, top, 1, n, '#2f7350') }
  k.soft(0.3, () => k.blot(x + 4, y, s * 0.5, 1, '#3a1a40')); const w = Math.max(3, Math.round(s * 0.24)); arm(x - w - 4, y - s * 0.68, s * 0.34); r(x - w - 4, y - s * 0.36, w + 4, 2, '#4b9a56'); arm(x + w + 2, y - s * 0.86, s * 0.4); r(x + 1, y - s * 0.48, w + 2, 2, '#2f7350'); arm(x - 1, y - s, s, w); for (let j = 3; j < s; j += 4) { r(x + 1, y - j, 1, 1, '#e6f2b0') } if (bloom) { r(x - 1, y - s - 2, 3, 2, '#ff6f9f'); r(x, y - s - 2, 1, 1, '#ffe27a'); r(x + w + 2, y - s * 0.86 - 2, 3, 2, '#ff6f9f') }
}

function gym(k: Kit, cx: number, base: number): void {
  const { r, soft, blot, raw } = k, W = 88, S = 12, x = cx - 50, H = 36, floorAt = base - 6, top = floorAt - H, mid = x + W / 2, on = lampsOn(k)
  cast(k, x - 4, x + W + 4, base, S, 12)
  // three wide steps
  for (let i = 0; i < 3; i++) { const a = x - 3 + i * 2, n = W + 7 - i * 4, y = base - 2 - i * 2; r(a, y, n, 2, SAND[1]); r(a, y, n, 1, SAND[0]); r(a, y + 1, n, 1, i ? SAND[2] : SAND[3]) }
  flank(k, x + W, floorAt, H + 18, S, ADOBE)
  face(k, x, floorAt, W, H, ADOBE, SAND)
  slope(k, x + 10, x + W - 10, top + 1, 14, 6, BRICK, 4, 6)
  for (let i = 15; i < W - 14; i += 7) { r(x + i, top + 3, 3, 3, WOOD[3]); r(x + i, top + 3, 2, 2, WOOD[1]) }
  // a tower at either end, with a slit of light in it and a mast on top
  for (const q of [0, W - 14]) {
    const a = x + q, T = floorAt - 56; face(k, a, floorAt, 14, 56, ADOBE, SAND); if (!q) soft(0.25, () => r(a + 14, top + 3, 3, H - 7, '#3a1a40'))
    r(a - 1, T, 16, 3, SAND[1]); r(a - 1, T, 16, 1, SAND[0]); r(a - 1, T + 3, 16, 1, BRICK[1]); r(a - 1, T + 4, 16, 1, ADOBE[3]); for (const m of [-1, 5, 11]) { r(a + m, T - 4, 4, 4, SAND[1]); r(a + m, T - 4, 4, 1, SAND[0]); r(a + m + 3, T - 3, 1, 3, SAND[3]) } for (let i = 0; i < 6; i++) r(a + 15 + i * 2, T - 1 - i, 2, 4, SAND[2])
    r(a + 4, T + 9, 6, 11, ADOBE[3]); (on ? raw : r)(a + 5, T + 10, 4, 9, on ? '#ffcf6a' : '#7a4358'); if (on) raw(a + 5, T + 10, 4, 4, '#fff0b0'); r(a + 6, T - 26, 2, 22, WOOD[2]); r(a + 6, T - 26, 1, 22, WOOD[0]); r(a + 5, T - 28, 4, 2, BRASS[0])
  }
  // the hall in the middle stands forward and higher, its brow cut in steps
  const a = mid - 22, n = 44, T = floorAt - 60; soft(0.28, () => r(a + n, T + 14, 4, 46, '#3a1a40'))
  r(a, T + 6, n, 54, ADOBE[1]); r(a, T + 6, 9, 54, ADOBE[0]); r(a + n - 3, T + 6, 3, 54, ADOBE[2])
  for (let j = 0; j < 14; j++) { const q = j < 5 ? 13 : j < 10 ? 6 : 0; r(a + q, T - 8 + j, n - q * 2, 1, ADOBE[1]); r(a + q, T - 8 + j, 8, 1, ADOBE[0]); if (j === 0 || j === 5 || j === 10) { r(a + q - 1, T - 10 + j, n - q * 2 + 2, 2, SAND[0]); r(a + q - 1, T - 8 + j, n - q * 2 + 2, 1, BRICK[1]); r(a + q - 1, T - 7 + j, n - q * 2 + 2, 1, BRICK[2]) } r(a + n - q - 2, T - 6 + j, 2, 1, ADOBE[2]) }
  for (const q of [1, n - 9]) { r(a + q, T + 27, 8, 33, SAND[3]); r(a + q, T + 27, 7, 33, SAND[1]); r(a + q, T + 27, 2, 33, SAND[0]); r(a + q + 5, T + 27, 2, 33, SAND[2]); r(a + q - 1, T + 25, 10, 3, SAND[0]); r(a + q - 1, T + 28, 10, 1, SAND[3]); r(a + q - 1, floorAt - 5, 10, 5, SAND[2]); r(a + q - 1, floorAt - 5, 10, 1, SAND[0]) }
  // the ball over the door, on brass, and the word
  const L: Kit = on ? { ...k, r: raw, blot: (p, q, m, o, c) => blot(p, q, m, o, c, true) } : k, y = T + 6
  if (on) glow(k, 0.13, () => { blot(mid, y, 23, 21, '#ffc45e', true); blot(mid, y, 17, 16, '#ffc45e', true) })
  L.blot(mid, y, 13, 13, BRASS[3]); L.blot(mid, y, 12, 12, BRASS[1]); L.blot(mid - 1, y - 1, 11, 11, BRASS[0]); L.blot(mid, y, 10, 10, BRASS[2]); ball(L, mid, y, 9); L.r(mid - 2, y - 2, 5, 5, '#2a2136'); L.r(mid - 1, y - 1, 3, 3, '#ffffff')
  r(mid - 11, T + 22, 23, 9, RED[3]); L.r(mid - 10, T + 23, 21, 7, RED[1]); L.r(mid - 10, T + 23, 21, 1, RED[0]); letters(k, mid - 5, T + 25, 'GYM', '#fff3cf', on)
  doorway(k, mid - 9, floorAt, 19, 26, RED, { round: true, step: SAND }); r(mid, floorAt - 25, 1, 25, RED[3]); for (const q of [-3, 2]) r(mid + q, floorAt - 12, 2, 2, BRASS[1]); for (const q of [6, 18]) for (const m of [-7, 4]) r(mid + m, floorAt - q, 4, 1, BRASS[2])
  // braziers on the lowest step
  for (const q of [-19, 20]) { r(mid + q - 1, base - 13, 3, 12, IRON[2]); r(mid + q - 1, base - 13, 1, 12, IRON[0]); r(mid + q - 3, base - 1, 7, 1, IRON[3]); r(mid + q - 5, base - 16, 11, 3, IRON[1]); r(mid + q - 5, base - 16, 11, 1, IRON[0]); r(mid + q - 3, base - 13, 7, 1, IRON[3]) }
}
const CRACKS = [[[-14, -20], [-18, -27], [-14, -34], [-17, -42]], [[1, -28], [4, -36], [-1, -43], [2, -55]], [[13, -18], [19, -24], [16, -31], [19, -37]], [[-15, -8], [-23, -12], [-27, -9]], [[14, -6], [22, -10], [27, -7]]] as const
function den(k: Kit, cx: number, base: number): void {
  const { r, raw, rnd, soft, blot } = k, tall = 64
  soft(0.3, () => blot(cx + 6, base + 1, 38, 4, '#3a1a40'))
  // a stump of a mesa that something has got inside of: ledge under ledge, each a little wider
  const L: Tones = ['#ee8a6c', '#b34d52', '#7a324f', '#421c3c'], LEDGE = [[0, 9, 6], [5, 15, 11], [13, 20, 14], [25, 23, 21], [38, 27, 25], [51, 32, 31]] as const
  for (let j = 0; j < tall; j++) {
    const n = LEDGE.filter((x) => x[0] <= j).length - 1, [from, a, b] = LEDGE[n], d = j - from, y = base - tall + j, l = a + (d > 2 ? 0 : 1) + ((j * 5) % 7 === 0 ? -1 : 0), q = b + (d > 2 ? 0 : 1) + ((j * 3) % 8 === 0 ? -1 : 0), c = d < 2 ? sunny(L[0], 0.35 - d * 0.2) : d === 2 ? L[0] : mix(L[1], L[2], ((n * 5 + (d >> 2)) % 4) * 0.14)
    r(cx - l - 1, y, l + q + 2, 1, L[3]); r(cx - l, y, l + q, 1, c); r(cx + q * 0.45, y, q * 0.55, 1, mix(c, L[2], 0.7)); if (d > 1) r(cx - l, y, 3 + ((j * 7) % 4), 1, mix(c, L[0], 0.6)); if (d === 3) r(cx - l + 2, y, l + q - 3, 1, mix(L[2], L[3], 0.3))
  }
  r(cx - 10, base - tall - 1, 17, 1, L[3]); for (const [q, m, n] of [[-19, 26, 9], [-24, 40, 10], [12, 14, 9], [18, 27, 10], [25, 40, 11], [-8, 6, 6]] as const) { r(cx + q, base - tall + m, 1, n, L[3]); r(cx + q + 1, base - tall + m, 1, n, L[0]) }
  for (let i = 0; i < 22; i++) { const j = 8 + rnd(tall - 12); r(cx - 18 + rnd(36), base - tall + j, 2 + rnd(4), 1, rnd(2) ? L[2] : L[0]) }
  // the mouth: broken teeth round it, and a light far down inside
  for (let j = 0; j < 31; j++) { const f = (j + 0.5) / 31, q = Math.sqrt(1 - Math.pow(1 - f, 2.2)) * 16 + ((j * 7) % 5) * 0.6, y = base - 31 + j; r(cx - q - 3, y, q * 2 + 6, 1, L[3]); raw(cx - q, y, q * 2, 1, '#2c0c33') }
  for (const [m, c] of [[0.86, '#4e1150'], [0.7, '#8a1c68'], [0.52, '#d3387f'], [0.34, '#ff7fa6'], [0.17, '#ffe0d8']] as const) for (let j = 0; j < 29 * m; j++) { const f = (j + 0.5) / (29 * m), q = Math.sqrt(1 - Math.pow(1 - f, 2)) * 14 * m; raw(cx - q + ((j * 3) % 2), base - 29 * m + j, q * 2, 1, c) }
  for (const [q, n] of [[-12, 8], [-6, 5], [5, 6], [11, 9]] as const) for (let i = 0; i < n; i++) r(cx + q - (n - i) / 3, base - 29 + Math.abs(q) * 0.7 + i, (n - i) * 0.7, 1, L[2])
  // the same light, wherever the rock has split
  for (const line of CRACKS) line.slice(1).forEach(([bx, by], i) => { const [ax, ay] = line[i], n = Math.max(Math.abs(bx - ax), Math.abs(by - ay)); for (let q = 0; q <= n; q++) { const x = cx + ax + ((bx - ax) * q) / n, y = base + ay + ((by - ay) * q) / n; r(x - 1, y, 4 - i, 1, L[3]); raw(x, y, 2 - (i > 1 ? 1 : 0), 1, i ? '#ff5a94' : '#ffb0b8') } })
  glow(k, 0.16, () => { blot(cx, base - 12, 26, 20, '#ff4f94', true); blot(cx, base + 3, 30, 5, '#ff6fa4', true) })
  for (const [q, n, c] of [[-23, 13, 0], [-28, 8, 1], [21, 11, 1], [26, 14, 0]] as const) for (let i = 0; i < n; i++) { const a = Math.min(3, 1 + i * 0.4); raw(cx + q - a, base + 1 - n + i, a * 2, 1, c ? '#d8468e' : '#f06aa8'); raw(cx + q - a, base + 1 - n + i, 1, 1, '#ffd0de'); raw(cx + q + a - 1, base + 1 - n + i, 1, 1, '#8a2368') }
  for (let i = 0; i < 4; i++) r(cx - 13 + i * 2, base + i, 27 - i * 4, 1, i % 2 ? '#8a5660' : '#d69a86')
  // boards somebody nailed up as a warning
  r(cx - 32, base - 10, 2, 16, WOOD[2]); r(cx - 38, base - 11, 14, 8, WOOD[3]); r(cx - 37, base - 10, 12, 6, BRASS[1]); r(cx - 37, base - 10, 12, 1, BRASS[0]); r(cx - 32, base - 9, 2, 3, RED[3]); r(cx - 32, base - 5, 2, 1, RED[3])
}
const DALE: Look = { hair: '#5a3a28', top: '#d8a85c', legs: '#4a3a34', hat: '#8a6a44' }, SMITH: Look = { hair: '#2f2a3c', top: '#4f86c4', legs: '#6b4a3a', skin: '#c88a62' }, PORTER: Look = { hair: '#a33c30', top: '#3f4f7c', legs: '#2f3352', hat: '#d9443a' }

function tower(k: Kit, x: number, y: number, s: number): void {
  const { r, soft, blot } = k, legs = Math.round(26 * s), tank = Math.round(20 * s), a = Math.round(13 * s), top = y - legs - tank
  soft(0.3, () => blot(x + 5, y, a + 6, 2, '#3a1a40'))
  for (const q of [-a + 1, a - 3]) { r(x + q, y - legs, 3, legs, WOOD[3]); r(x + q, y - legs, 2, legs, WOOD[1]); r(x + q, y - legs, 1, legs, WOOD[0]) } for (const q of [-3, 2]) r(x + q, y - legs, 1, legs, WOOD[2])
  for (let i = 0; i < legs - 4; i++) { const f = (i / (legs - 4)) * (a * 2 - 4); r(x - a + 2 + f, y - 2 - i, 1, 1, WOOD[2]); r(x + a - 3 - f, y - 2 - i, 1, 1, WOOD[1]) }
  r(x - a - 2, y - legs - 1, a * 2 + 4, 3, WOOD[3]); r(x - a - 2, y - legs - 1, a * 2 + 4, 1, WOOD[0])
  for (let i = -a; i < a; i++) { const f = (i + a) / (a * 2), c = f < 0.22 ? WOOD[0] : f > 0.72 ? WOOD[2] : WOOD[1]; r(x + i, top, 1, tank - 1, (i + a) % 4 === 3 ? WOOD[3] : c) } for (const q of [0.2, 0.75]) { r(x - a, top + tank * q, a * 2, 2, IRON[1]); r(x - a, top + tank * q, a, 1, IRON[0]) }
  r(x - a, top - 1, a * 2, 1, WOOD[3]); for (let j = 0; j < 8 * s; j++) { const q = (a + 3) * (1 - j / (8 * s)); r(x - q, top - 1 - j, q * 2, 1, j % 3 === 2 ? BRICK[2] : BRICK[1]); r(x - q, top - 1 - j, q * 0.7, 1, BRICK[0]) }
  r(x - a - 7, y - legs - 4, 8, 2, IRON[1]); r(x - a - 7, y - legs - 4, 2, 8, IRON[1]); r(x - a - 7, y - legs - 4, 1, 8, IRON[0])
}
/** Which way is which: boards nailed to a post, one for each road that comes here. */
function post(k: Kit, x: number, y: number): void {
  const { r } = k; k.soft(0.3, () => k.blot(x + 4, y, 8, 2, '#3a1a40')); k.blot(x, y - 1, 6, 2, SAND[3]); k.blot(x, y - 2, 5, 2, SAND[1]); r(x - 1, y - 34, 4, 33, WOOD[3]); r(x - 1, y - 34, 3, 33, WOOD[1]); r(x - 1, y - 34, 1, 33, WOOD[0]); r(x - 2, y - 36, 5, 2, BRASS[1])
  for (const [q, j, n, way, c] of [[-3, -31, 17, 1, RED], [3, -23, 15, -1, ['#8fe0d8', '#3fa8a8', '#2c7488', '#1d3f58']], [-3, -15, 13, 1, BRASS]] as [number, number, number, number, Tones][]) { const a = way > 0 ? x + q : x + q - n; r(a - 1, y + j - 1, n + 2, 8, c[3]); r(a, y + j, n, 6, c[1]); r(a, y + j, n, 1, c[0]); for (let i = 0; i < 4; i++) r(way > 0 ? a + n + i : a - 1 - i, y + j + i, 1, 6 - i * 2 + (i > 2 ? 1 : 0), i > 2 ? c[3] : c[1]); r(a + 3, y + j + 2, n - 6, 1, '#fff6dc'); r(a + 3, y + j + 4, n - 9, 1, '#fff6dc') }
}
/** A stall under a cloth, with what the caravans brought. */
function stall(k: Kit, x: number, y: number): void {
  const { r, soft, blot, raw } = k
  soft(0.3, () => r(x - 2, y - 1, 46, 4, '#3a1a40')); r(x + 2, y - 11, 36, 11, WOOD[3]); r(x + 3, y - 10, 34, 9, WOOD[1]); r(x + 1, y - 13, 38, 3, WOOD[0]); r(x + 1, y - 11, 38, 1, WOOD[3]); for (let i = 7; i < 36; i += 7) r(x + i, y - 10, 1, 9, WOOD[2])
  const wares = ['#ef5a4a', '#f2bd48', '#6cc06a', '#8a6ae0', '#4fa8d8']; for (let i = 0; i < 5; i++) { r(x + 4 + i * 7, y - 16, 5, 3, WOOD[2]); const L = lampsOn(k) ? raw : r; L(x + 4 + i * 7, y - 18, 5, 3, wares[i]); L(x + 4 + i * 7, y - 18, 2, 1, sunny(wares[i], 0.6)) }
  for (const q of [1, 37]) { r(x + q, y - 32, 2, 32, WOOD[1]); r(x + q, y - 32, 1, 32, WOOD[0]) } r(x + 19, y - 29, 1, 5, IRON[3]); if (lampsOn(k)) { raw(x + 17, y - 24, 5, 5, '#ffd873'); glow(k, 0.12, () => blot(x + 19, y - 20, 22, 14, '#ffc45e', true)) } else r(x + 17, y - 24, 5, 5, '#ffe2a0')
}

export const halt: TownArt = {
  plan: (w, h) => {
    const a = lay(w, h)
    return { line: a.line, houses: [{ room: 'gym', x: a.gx - 6, base: a.yard, wide: 104, tall: 84 }, { room: 'boss', x: a.den, base: a.mouth, wide: 70, tall: 62 }], strays: a.roomy ? [{ x: a.cx + 34, y: a.yard + (a.dock - a.yard) * 0.52 + 9, form: 'mudbray', size: 70, walk: 16 }, { x: w * 0.1, y: a.yard + 31, form: 'sandshrew', size: 40, walk: 12 }] : [] }
  },
  behind: (k) => {
    const { w, h, y, r, rnd, soft } = k, a = lay(w, h)
    sky(k, { noon: ['#3f9ac8', '#6cb8d2', '#a4d4d0', '#dce4bc', '#ffe3a4', '#ffc987'] }, [0.8, 0.4])
    cloud(k, w * 0.1, y * 0.42, 40, 8, ['#fffaf0', '#fbe6cc', '#e6bda4']); cloud(k, w * 0.5, y * 0.34, 34, 6, ['#fffaf0', '#fbe6cc', '#e6bda4'])
    // red country, one wall behind another
    const FAR: Tones = ['#f6bc94', '#dd9682', '#bf7a80', '#a0667a'], MID: Tones = ['#f29c6c', '#d06c50', '#a04a50', '#6e3350']
    mesa(k, -10, w * 0.24, y + 2, y * 0.42, FAR); mesa(k, w * 0.52, w * 0.74, y + 2, y * 0.52, FAR); mesa(k, w * 0.34, w * 0.4, y + 2, y * 0.36, FAR)
    mesa(k, w * 0.06, w * 0.3, y + 5, y * 0.36, MID); mesa(k, w * 0.62, w * 0.655, y + 6, y * 0.46, MID); mesa(k, w * 0.84, w + 14, y + 6, y * 0.6, MID)
    const F = { ...k, y } as Kit; floor(F, '#f2b878', '#d98f56', ['#ffdc9e', '#b9683f'], 5)
    // dunes and stones out in the open
    for (let i = 0; i < 7; i++) { const q = y + 4 + i * 6, x = rnd(w); soft(0.45, () => { r(x - 26, q, 60 + rnd(30), 1, '#ffe0a8'); r(x - 14, q + 1, 60, 1, '#c97a4c') }) }
    for (let i = 0; i < 46; i++) { const x = rnd(w), q = y + 6 + rnd(h - y - 10), s = 1 + rnd(3); r(x, q, s + 1, s, '#a85a44'); r(x, q, s, 1, '#f6bd8a') }
    for (let i = 0; i < 30; i++) { const x = rnd(w), q = y + 6 + rnd(h - y - 10); for (let j = 0; j < 4; j++) r(x + j * 2 - 3, q - 2 - (j % 2) * 2, 1, 3 + (j % 2), j % 2 ? '#8a9a4a' : '#c6b45c') }
    // houses of the ones who stayed, stacked at the back
    if (a.roomy) for (const [x, q, W, H, c] of [[a.gx + 46, a.yard - 34, 26, 17, SAND], [a.gx + 50, a.yard - 17, 20, 14, ADOBE]] as const) { cast(k, x, x + W, q, 8, 6); flank(k, x + W, q, H, 8, ADOBE); face(k, x, q, W, H, c); for (let i = 0; i < 4; i++) r(x + i * 2, q - H - 1 - i, W, 1, mix(c[1], c[2], 0.35)); r(x - 1, q - H - 1, W + 2, 2, c[0]); for (let i = 3; i < W; i += 5) r(x + i, q - H + 3, 2, 2, WOOD[2]); pane(k, x + 4, q - 10, 4, 5, WOOD, { cross: false }); doorway(k, x + W - 9, q, 5, 9, ['#7cc4c0', '#3f8f98', '#2c6678', '#1d3f58'], { round: true }) }
    
    // the road: from the gym's steps and the den's mouth to the platform
    const mid = a.gx - 6, ym = a.yard + (a.dock - a.yard) * 0.52, on = (x: number, q: number) => ((x - a.cx) / (w * 0.4)) ** 2 + ((q - ym) / ((a.dock - a.yard) * 0.36)) ** 2 < 1 || (q >= a.yard - 1 && q < ym && Math.abs(x - mid) < 20) || (q > a.mouth && q < ym && Math.abs(x - a.den + (q - a.mouth) * 0.25) < 12) || (q >= ym && Math.abs(x - a.cx) < 34 + (q - ym) * 0.3)
    // trodden sand, the ruts of the wagons in it, and flat stones where it used to be mud
    for (let q = Math.min(a.yard, a.mouth) - 1; q < a.dock; q++) { let from = -1; for (let x = 0; x <= w; x++) { const o = x < w && on(x + Math.round(Math.sin(q * 0.4 + (x > w / 2 ? 2 : 0)) * 1.2), q); if (o && from < 0) from = x; if (!o && from >= 0) { r(from - 1, q, x - from + 2, 1, PATH[2]); r(from + 1, q, x - from - 2, 1, PATH[1]); if (q % 3 === 0) r(from + 2 + rnd(Math.max(1, x - from - 16)), q, 6 + rnd(8), 1, rnd(3) ? PATH[0] : PATH[2]); from = -1 } } }
    for (let i = 0; i < 70; i++) { const q = a.yard + 1 + rnd(a.dock - a.yard - 6), f = (q - a.yard) / (a.dock - a.yard), n = 5 + Math.round(f * 6) + rnd(4), x = rnd(w), m = Math.round(n * 0.42); if (!on(x - 1, q) || !on(x + n + 1, q + m)) continue; r(x, q + 1, n, m, PATH[3]); r(x + 1, q, n - 2, m, mix(SAND[1], ADOBE[1], 0.4)); r(x, q + 1, n, m - 1, mix(SAND[1], ADOBE[1], 0.4)); r(x + 1, q, n - 3, 1, SAND[0]) }
    rings(k, a.cx + 4, Math.round(ym) + (a.roomy ? 1 : 3), a.roomy ? 41 : 31, a.roomy ? 17 : 11, [SAND[0], SAND[1], SAND[2], SAND[3]], [BRICK[0], '#d97a56', '#a8503f', '#7d4a48'], 8)
    // the platform: a stone edge, boards, a yellow line, and the rails under it
    const d = a.dock; soft(0.25, () => r(0, d - 1, w, 1, '#3a1a40')); r(0, d, w, 9, WOOD[1]); for (let j = 0; j < 9; j += 3) { r(0, d + j, w, 1, j ? WOOD[2] : WOOD[0]); for (let x = (j * 7) % 19; x < w; x += 19) r(x, d + j, 1, 3, WOOD[3]) } r(0, d + 7, w, 2, BRASS[1]); r(0, d + 7, w, 1, BRASS[0]); for (let x = 0; x < w; x += 8) r(x, d + 7, 2, 2, BRASS[2])
    r(0, d + 9, w, h - d - 9, '#5d3540'); r(0, d + 9, w, 2, '#43223a'); for (let i = 0; i < w * 0.8; i++) r(rnd(w), d + 11 + rnd(h - d - 11), 2, 1, ['#8a5650', '#7a4a4c', '#b0776a'][rnd(3)])
    for (let x = -4; x < w; x += 9) { r(x, a.rail - 3, 5, h - a.rail + 1, '#6b4434'); r(x, a.rail - 3, 5, 1, '#a8744e') } for (const q of [a.rail - 1, a.rail + 5]) { r(0, q, w, 2, IRON[2]); r(0, q, w, 1, '#d8e2ea') }
  },
  houses: { gym, boss: den },
  front: (k) => {
    const { w, r, blot } = k, a = lay(w, k.h), d = a.dock
    cactus(k, w - 8, a.yard + (a.roomy ? 30 : 8), 24, true)
    if (a.roomy) {
      stall(k, 3, d - 3); tower(k, w - 24, d - 1, 1.05); cactus(k, a.gx + 52, a.yard + 4, 13); post(k, a.cx + 4, Math.round(a.yard + (d - a.yard) * 0.52) + 1); lamp(k, 52, d - 1, 27, IRON)
      crate(k, w - 62, d + 3, 11); crate(k, w - 52, d + 4, 9); crate(k, w - 60, d - 8, 8); barrel(k, 58, d + 3, ['#8fd0c0', '#4b9a9a', '#33707c', '#1d3f58'])
      // a flat wagon waiting to be loaded
      const x = w * 0.28, q = a.rail; r(x, q - 9, 74, 5, WOOD[3]); r(x + 1, q - 8, 72, 3, WOOD[1]); r(x + 1, q - 8, 72, 1, WOOD[0]); for (const p of [9, 22, 52, 65]) { blot(x + p, q, 4, 4, IRON[3]); blot(x + p, q, 3, 3, IRON[1]); r(x + p - 1, q - 1, 2, 2, IRON[0]) } r(x - 5, q - 6, 5, 2, IRON[1]); r(x + 74, q - 6, 5, 2, IRON[1]); crate(k, x + 6, q - 8, 11); crate(k, x + 18, q - 8, 9); for (let i = 0; i < 3; i++) barrel(k, x + 36 + i * 11, q - 8)
    } else { crate(k, 3, d + 4, 9); crate(k, 13, d + 4, 7); barrel(k, w - 24, d + 4); post(k, a.cx + 4, Math.round(a.yard + (d - a.yard) * 0.52) + 2); lamp(k, 40, d - 1, 24, IRON) }
  },
  move: (k, _p, t) => {
    const { w, h, r, raw, soft, blot, dark } = k, a = lay(w, h), gx = a.gx - 6, d = a.dock
    // the gym's cloths and its two fires
    for (const q of [-34, 21]) banner(k, gx + q, a.yard - 34, 8, 23, t + q, RED, '#ffd45e')
    for (const [q, n] of [[-42, 0], [32, 4]] as const) for (let i = 0; i < 17; i++) { const o = Math.sin(t * 0.55 + n - i * 0.42) * Math.min(1.8, i * 0.2), tall = 11 - Math.floor(i * 0.42), c = Math.cos(t * 0.55 + n - i * 0.42); r(gx + q + i, a.yard - 87 + o + i * 0.2, 1, tall, c > 0.4 ? sunny(RED[1], 0.22) : c < -0.5 ? RED[2] : RED[1]); r(gx + q + i, a.yard - 87 + o + i * 0.2, 1, 1, RED[0]); if (i > 3 && i < 9) r(gx + q + i, a.yard - 84 + o + i * 0.2 + Math.abs(i - 6) * 0.7, 1, 5 - Math.abs(i - 6) * 1.4, '#ffe9a0') }
    for (const q of [-25, 14]) flame(k, gx + q, a.yard - 17, 8, t + q)
    // the den breathes, and lets go of sparks
    const b = 0.5 + 0.5 * Math.sin(t * 0.22); glow(k, 0.05 + b * 0.12, () => { blot(a.den, a.mouth - 12, 20, 18, '#ff6fa8', true); blot(a.den, a.mouth - 9, 11, 11, '#ffd0d8', true) })
    for (let i = 0; i < 14; i++) { const q = (t * (0.5 + (i % 3) * 0.2) + i * 9) % 58, f = q / 58, x = a.den - 12 + ((i * 11) % 25) + Math.sin(q * 0.2 + i) * 4; soft(1 - f, () => raw(x, a.mouth - 4 - q, f < 0.4 ? 2 : 1, f < 0.4 ? 2 : 1, i % 3 ? '#ff7ab0' : '#ffe0e8')) }
    birds(k, t, 3, k.y * 0.42, dark > 0.5 ? '#2a3260' : '#5a3a50')
    if (a.roomy) {
      // the stall's cloth, and the kettle behind it
      for (let i = 0; i < 46; i++) { const o = Math.round(Math.sin(t * 0.3 + i * 0.22) * 0.9 + Math.sin((i / 46) * Math.PI) * 2), c = Math.floor(i / 6) % 2 ? ['#fff6dc', '#f6e2b4', '#d0a884'] : ['#8fe0d8', '#3fa8a8', '#2c7488']; r(i, d - 37 + o, 1, 9, c[1]); r(i, d - 37 + o, 1, 2, c[0]); r(i, d - 29 + o, 1, i % 6 > 0 && i % 6 < 5 ? 3 : 2, c[2]) }
      const n = (t * 0.9) % 14; r(w - 24 - 20, d - 26 + n, 1, 2, '#bfeaf6')
    }
    // a bush going where the wind goes
    const x = ((t * 1.7) % (w + 160)) - 30, q = a.yard + (a.roomy ? 24 : 14) - Math.abs(Math.sin(t * 0.32)) * 6; if (t && x < w + 8) { soft(0.25, () => blot(x, a.yard + (a.roomy ? 29 : 19), 5, 1, '#3a1a40')); for (let i = 0; i < 16; i++) { const f = (i / 16) * 6.28 + t * 0.3; r(x + Math.cos(f) * (i % 2 ? 5 : 3), q + Math.sin(f) * (i % 2 ? 5 : 3), 2, 1, i % 3 ? '#a8743f' : '#dcb06a') } }
    const [m, u] = stroll(t, a.cx - 6, a.cx + 24, 0.5, 12); person(k, m, d + 5, t, u, PORTER)
    if (a.roomy) { person(k, 24, d + 4, 0, 0, SMITH); const [e, v] = stroll(t, a.cx - 22, a.cx - 44, 0.5, 30); person(k, e, a.yard + (d - a.yard) * 0.52 + 6, t, v, DALE) }
    for (let i = 0; i < 12; i++) { const p = (i * 47 + t * (1.2 + (i % 3) * 0.5)) % (w + 20), s = k.y + 10 + ((i * 29) % Math.max(1, h - k.y - 30)); soft(0.4, () => r(p - 10, s, 6 + (i % 4) * 3, 1, '#fff0c8')) }
  },
}
