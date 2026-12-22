// Cinder Gate: the last town before the sea, built out of what the mountain threw at it. The forge has never gone out, and the gate has never been shut.
import { mix } from '../../screens/stage.ts'
import type { TownArt } from '../townart.ts'
import { cloud, floor, ridge, sky, type Kit } from './kit.ts'
import { barrel, birds, cast, chimney, cobbles, crate, doorway, flame, flank, glow, lampsOn, pane, person, slope, smoke, stroll, sunny, type Look, type Tones } from './town-kit.ts'

const SLATE: Tones = ['#8d97c0', '#5b628f', '#3f4270', '#25254c'], WALL: Tones = ['#b9a7b4', '#8f7c92', '#64547a', '#3b3054'], BASALT: Tones = ['#8b80a0', '#5f5479', '#42395f', '#272042'], PALE: Tones = ['#fff3e4', '#e2cfd2', '#a994b4', '#5f5080']
const WOOD: Tones = ['#c88a5a', '#8f5a42', '#643b3b', '#38223a'], IRON: Tones = ['#b4bfd4', '#707b98', '#4b5276', '#282a4a'], CLAY: Tones = ['#e0967a', '#a8584e', '#743a48', '#3c2036'], BRASS: Tones = ['#fff0a0', '#f2bd48', '#bd7c2e', '#6d4024'], VIOLET: Tones = ['#b49cf4', '#7a5ccc', '#523b96', '#2f225e'], ROAD: Tones = ['#a493a8', '#8b7a95', '#75658a', '#584a70']

const lay = (w: number, h: number) => {
  const roomy = h > 232, arch = Math.round(h * (roomy ? 0.565 : 0.62)), tall = Math.min(92, arch - (roomy ? 40 : 49)), line = arch - Math.round(tall * 0.5), forge = Math.min(h - 17, Math.round(h * (roomy ? 0.835 : 0.89))), fx = Math.round(Math.max(43, w * 0.255)), ax = Math.round(Math.min(w - 47, w * 0.72))
  return { roomy, arch, tall, line, forge, fx, ax, cx: Math.round(w * 0.58), px: Math.round(w * 0.24), peak: line - Math.round(h * (roomy ? 0.225 : 0.17)) }
}
/** Rough stones in courses over a front already painted. */
function courses(k: Kit, x: number, base: number, wide: number, tall: number, c: Tones): void {
  const { r, rnd } = k
  for (let j = 0, n = 0; j < tall; j += 5, n++) for (let i = -(n % 2) * 4; i < wide;) { const s = 6 + rnd(5), a = Math.max(0, i), b = Math.min(wide, i + s - 1), y = base - tall + j, t = Math.min(4, tall - j), q = [c[1], c[1], c[0], mix(c[1], c[2], 0.5), mix(c[1], c[0], 0.5)][rnd(5)]; if (b > a) { r(x + a, y, b - a, t, q); r(x + a, y, b - a, 1, sunny(q, 0.22)); r(x + a, y + t, b - a, 1, c[3]); r(x + b, y, 1, t, c[3]) } i += s }
  r(x + wide - 2, base - tall, 2, tall, c[2])
}
function forge(k: Kit, cx: number, base: number): void {
  const { r, raw, blot, rnd } = k, W = 66, S = 14, x = cx - 40, H = 31, top = base - H
  cast(k, x, x + W, base, S, 12)
  // the stack: half the height of the house again
  const sx = x + 47, sy = top - 47; flank(k, sx + 14, top - 8, 38, 6, CLAY); r(sx, sy, 14, 50, CLAY[1]); courses(k, sx, top + 1, 14, 46, CLAY); r(sx - 2, sy - 3, 18, 5, BASALT[3]); r(sx - 1, sy - 3, 16, 4, BASALT[1]); r(sx - 1, sy - 3, 16, 1, BASALT[0]); raw(sx + 2, sy - 4, 10, 1, '#ff9a3c'); r(sx - 1, sy + 16, 16, 2, IRON[2]); r(sx - 1, sy + 16, 16, 1, IRON[0])
  flank(k, x + W, base, H, S, WALL, 20, SLATE)
  r(x, top, W, H, WALL[3]); courses(k, x, base, W, H, WALL); r(x, top, W, 2, WALL[3])
  slope(k, x - 3, x + W + 2, top + 1, 20, 7, SLATE, 4, 7)
  // the hearth: a wide arch, and the fire filling the back of it
  const a = x + 5, n = 36, T = base - 26
  for (let j = 0; j < 26; j++) { const q = j < 9 ? Math.round(9 - Math.sqrt(81 - (9 - j) ** 2)) * 1.5 : 0; r(a - 3 + q, T - 3 + j, n + 6 - q * 2, 1, BASALT[3]) } r(a - 3, T + 20, n + 6, 6, BASALT[3])
  for (let i = 0; i < 11; i++) { const f = (i / 10) * Math.PI, px = a + n / 2 - Math.cos(f) * (n / 2 + 1), py = T + 8 - Math.sin(f) * 9; r(px - 2, py - 2, 5, 4, i % 2 ? BASALT[0] : PALE[2]); r(px - 2, py - 2, 5, 1, PALE[1]); r(px - 2, py + 2, 5, 1, BASALT[3]) }
  for (let j = 0; j < 26; j++) { const q = j < 9 ? Math.round(9 - Math.sqrt(81 - (9 - j) ** 2)) * 1.5 : 0; raw(a + q, T + j, n - q * 2, 1, j < 5 ? '#3a1530' : j < 10 ? '#5e1f34' : j < 16 ? '#93303a' : '#c2452f') }
  glow(k, 0.4, () => { blot(a + 25, base - 8, 12, 11, '#ff7a2a', true); blot(a + 25, base - 6, 9, 8, '#ffc04a', true) })
  // tongs, hammers and a chain along the beam
  r(a + 2, T + 7, n - 4, 1, WOOD[2]); for (const [q, m] of [[6, 4], [10, 6], [31, 4]] as const) { raw(a + q, T + 8, 1, m, '#2a1026'); raw(a + q - 1, T + 7 + m, 3, 2, '#2a1026') }
  // coal, and the bed it burns in
  r(a + 17, base - 5, 18, 5, BASALT[3]); r(a + 17, base - 5, 18, 1, BASALT[0]); for (let i = 0; i < 12; i++) raw(a + 18 + rnd(15), base - 6 - rnd(2), 2, 1, ['#ffb03a', '#ff6a2a', '#5a2030'][rnd(3)])
  // the anvil stands out in the light, on its block
  const v = a + 19; r(v - 4, base - 3, 10, 6, WOOD[3]); r(v - 3, base - 3, 8, 5, WOOD[1]); r(v - 3, base - 3, 8, 1, WOOD[0]); r(v - 2, base - 6, 6, 3, IRON[2]); r(v - 8, base - 10, 16, 4, IRON[3]); r(v - 7, base - 10, 14, 3, IRON[1]); r(v - 8, base - 10, 15, 1, '#ffd9a0'); r(v - 10, base - 9, 3, 1, IRON[1]); raw(v - 3, base - 11, 7, 1, '#ff9a3c'); raw(v - 1, base - 11, 3, 1, '#fff0b0')
  // the door beside it, a high window, and the sign: a hammer on iron
  doorway(k, x + 50, base, 10, 17, ['#e8925a', '#b05a3c', '#7c3b3a', '#3a2038'], { round: true, step: PALE }); pane(k, x + 51, top + 6, 8, 5, WOOD, { cross: false })
  const L = lampsOn(k) ? raw : r, gx = x + 22, gy = top - 18; r(gx - 9, gy - 1, 19, 15, IRON[3]); L(gx - 8, gy, 17, 13, '#f8dfa8'); L(gx - 8, gy, 17, 1, '#fff6dc'); L(gx - 8, gy + 11, 17, 2, '#d09a58'); for (let i = 0; i < 7; i++) L(gx - 5 + i, gy + 10 - i, 2, 2, WOOD[1]); for (let i = 0; i < 4; i++) L(gx - 1 + i, gy + 1 + i, 5, 2, i ? '#4b5276' : '#707b98'); L(gx + 2, gy + 8, 5, 1, '#e2482a'); L(gx + 3, gy + 7, 3, 1, '#f0752e'); L(gx - 6, gy + 2, 3, 1, '#f0752e')
  if (lampsOn(k)) { glow(k, 0.1, () => blot(gx, gy + 6, 16, 13, '#ffb04a', true)) }
  // what it throws on the road
  for (const [m, q] of [[26, 0.1], [18, 0.14], [11, 0.2]] as const) glow(k, q * (0.6 + k.dark * 0.5), () => blot(a + 18, base + 3, m, m * 0.24, '#ff9a3c', true)); if (lampsOn(k)) glow(k, 0.09, () => blot(a + 15, base - 10, 34, 24, '#ff8a34', true))
}
function arch(k: Kit, cx: number, base: number, tall: number): void {
  const { r, raw, blot, rnd } = k, half = 44, leg = 17, on = lampsOn(k), top = base - tall
  cast(k, cx - half, cx - half + leg + 2, base, 10, 8); cast(k, cx + half - leg - 8, cx + half - 6, base, 10, 8)
  const inner = half - leg - 3, spring = top + 20 + inner * 0.8
  // two piers, a round span, and a brow over it
  for (let y = top + 15; y < base; y++) {
    const q = y < spring ? Math.sqrt(Math.max(0, 1 - ((spring - y) / (inner * 0.8)) ** 2)) * inner : inner, c = mix(PALE[1], PALE[2], ((y >> 3) % 3) * 0.12), a = half - 4
    r(cx - a, y, a - q, 1, c); r(cx - a, y, 4, 1, PALE[0]); r(cx - q - 3, y, 3, 1, PALE[2]); r(cx - q - 1, y, 1, 1, PALE[3]); r(cx + q, y, a - q, 1, c); r(cx + q, y, 1, 1, PALE[0]); r(cx + q + 1, y, 5, 1, PALE[2]); r(cx + a - 3, y, 3, 1, PALE[2]); r(cx + a, y, 1, 1, PALE[3]); r(cx - a - 1, y, 1, 1, PALE[3])
    // the thickness of the far side, seen through the opening
    if (y > spring - inner * 0.5) { r(cx + q - 5, y, 5, 1, VIOLET[3]); r(cx + q - 5, y, 1, 1, VIOLET[2]) }
  }
  for (let y = top + 22; y < base - 6; y += 6) for (const [a, b] of [[-half + 5, -inner - 4], [inner + 7, half - 8]] as const) { r(cx + a, y, b - a, 1, mix(PALE[1], PALE[3], 0.35)); r(cx + a, y + 1, b - a, 1, PALE[0]); r(cx + a + 2 + rnd(Math.max(1, b - a - 3)), y - 5, 1, 5, mix(PALE[1], PALE[3], 0.35)) }
  // wedge stones round the opening, the middle one a star
  for (let i = 0; i <= 12; i++) { const f = (i / 12) * Math.PI, x = cx - Math.cos(f) * (inner + 3), y = spring - Math.sin(f) * (inner * 0.8 + 3); r(x - 2, y - 2, 5, 5, i % 2 ? VIOLET[1] : BRASS[1]); r(x - 2, y - 2, 5, 1, i % 2 ? VIOLET[0] : BRASS[0]); r(x - 2, y + 2, 5, 1, i % 2 ? VIOLET[3] : BRASS[3]) }
  // the brow: a cornice, a frieze of lights, a stepped crown
  r(cx - half - 1, top + 13, half * 2 + 2, 4, PALE[3]); r(cx - half, top + 12, half * 2, 4, PALE[1]); r(cx - half, top + 12, half * 2, 1, '#ffffff'); r(cx - half, top + 15, half * 2, 1, PALE[2])
  r(cx - half + 3, top + 3, half * 2 - 6, 9, VIOLET[2]); r(cx - half + 3, top + 3, half * 2 - 6, 1, VIOLET[0]); r(cx - half + 3, top + 11, half * 2 - 6, 1, VIOLET[3])
  for (let i = 0; i < 9; i++) if (i !== 4) { const x = cx - 36 + i * 9; r(x - 2, top + 5, 5, 5, VIOLET[3]); (on ? raw : r)(x - 1, top + 6, 3, 3, on ? '#ffd873' : BRASS[1]) }
  r(cx - half, top, half * 2, 3, PALE[1]); r(cx - half, top, half * 2, 1, '#ffffff'); r(cx - half, top + 3, half * 2, 1, PALE[3])
  for (let i = 0; i < 3; i++) { const q = 22 - i * 6; r(cx - q - 1, top - 4 - i * 4, q * 2 + 2, 4, PALE[3]); r(cx - q, top - 4 - i * 4, q * 2, 4, i === 1 ? VIOLET[1] : PALE[1]); r(cx - q, top - 4 - i * 4, q * 2, 1, i === 1 ? VIOLET[0] : '#ffffff'); r(cx + q - 4, top - 3 - i * 4, 4, 3, i === 1 ? VIOLET[2] : PALE[2]) }
  // the sign of the Frontier: a star in a ring
  const y = top + 4; if (on) glow(k, 0.16, () => blot(cx, y, 18, 16, '#ffd873', true)); blot(cx, y, 10, 10, BRASS[3]); blot(cx, y, 9, 9, BRASS[1]); blot(cx - 1, y - 1, 8, 8, BRASS[0]); blot(cx, y, 7, 7, VIOLET[3]); const P = on ? raw : r; for (let i = 0; i < 6; i++) { P(cx - i * 0.35, y - 6 + i, 1 + i * 0.7, 1, '#fff6cf'); P(cx - i * 0.35, y + 6 - i, 1 + i * 0.7, 1, '#ffd873'); P(cx - 6 + i, y - i * 0.35, 1, 1 + i * 0.7, '#fff0b0'); P(cx + 6 - i, y - i * 0.35, 1, 1 + i * 0.7, '#ffd873') } P(cx - 1, y - 1, 3, 3, '#ffffff')
  if (on) for (const q of [-half + 4, inner + 1]) for (const [m, n] of [[44, 0.1], [32, 0.12], [20, 0.14]] as const) glow(k, n, () => { raw(cx + q, base - m, 19, m - 9, '#ffb860'); raw(cx + q + 1, base - m - 2, 17, 2, '#ffb860') })
  // a lamp on each shoulder, a plinth under each foot
  for (const q of [-half + 7, half - 8]) { r(cx + q - 4, top - 3, 9, 3, PALE[1]); r(cx + q - 4, top - 3, 9, 1, '#ffffff'); r(cx + q - 3, top - 4, 7, 1, IRON[2]) }
  for (const [a, b] of [[-half, -inner], [inner - 1, half]] as const) { r(cx + a - 1, base - 9, b - a + 2, 9, PALE[3]); r(cx + a, base - 9, b - a, 8, PALE[1]); r(cx + a, base - 9, b - a, 2, '#ffffff'); r(cx + a, base - 4, b - a, 1, PALE[2]); r(cx + b - 5, base - 7, 5, 6, PALE[2]) }
}
const MAUD: Look = { hair: '#3a3048', top: '#7a3f5c', legs: '#4a2a40', long: true }, SMITH: Look = { hair: '#b0482e', top: '#c98a52', legs: '#3b3a5c', skin: '#d99a70' }, GUARD: Look = { hair: '#2f2a4c', top: '#7a5ccc', legs: '#2f225e', hat: '#f2bd48' }
function lantern(k: Kit, x: number, y: number, c: Tones = ['#ffb08a', '#e2553c', '#a8304a', '#571a38']): void {
  const { r, raw, blot } = k; if (lampsOn(k)) { glow(k, 0.09, () => blot(x, y + 3, 10, 9, '#ff9a4a', true)); glow(k, 0.14, () => blot(x, y + 3, 6, 6, '#ffb45a', true)); raw(x - 2, y, 5, 6, '#ff8a4a'); raw(x - 1, y + 1, 3, 4, '#ffdf90') } else { r(x - 2, y, 5, 6, c[1]); r(x - 2, y, 2, 5, c[0]); r(x + 2, y, 1, 6, c[2]) } r(x - 1, y - 1, 3, 1, c[3]); r(x - 1, y + 6, 3, 1, c[3]); r(x, y + 7, 1, 2, BRASS[1])
}

export const gate: TownArt = {
  plan: (w, h) => {
    const a = lay(w, h)
    return { line: a.line, houses: [{ room: 'frontier', x: a.ax, base: a.arch, wide: 88, tall: a.tall + 8 }, { room: 'forge', x: a.fx, base: a.forge, wide: 82, tall: 58 }], strays: a.roomy ? [{ x: w * 0.86, y: a.arch + 60, form: 'growlithe', size: 54, walk: -26 }, { x: w * 0.45, y: h - 4, form: 'torkoal', size: 64, walk: 0 }] : [] }
  },
  behind: (k) => {
    const { w, h, y, r, raw, rnd, blot, soft } = k, a = lay(w, h)
    sky(k, { noon: ['#4a4a8e', '#6a5a9e', '#96699f', '#cc7c92', '#f3a07c', '#ffcf8a'], dusk: ['#2f2f6c', '#533f86', '#8a4c8a', '#cf6276', '#f88c5c', '#ffc772'] }, [0.93, 0.8])
    cloud(k, w * 0.62, y * 0.52, 46, 7, ['#ffd9b8', '#d99aa4', '#a0739c']); cloud(k, w * 0.98, y * 0.36, 40, 7, ['#ffd9b8', '#d99aa4', '#a0739c'])
    // the mountain, and what runs down it
    const H = y - a.peak + 6, side = (x: number) => { const d = Math.abs(x - a.px); return d < 9 ? H - 3 + (d % 3) : (H - 3) * Math.pow(Math.max(0, 1 - (d - 9) / (w * 0.52)), 1.5) + Math.sin(x * 0.7) * 1.2 }
    ridge(k, (x) => 8 + Math.sin(x * 0.07) * 3 + (x < w * 0.5 ? 6 : 0), '#6f5a8e', { lit: '#8f74a0' })
    for (let x = 0; x < w * 0.8; x++) { const t = side(x); if (t < 1) continue; const e = x - a.px; r(x, y - t, 1, t + 3, e < 0 ? '#5a4678' : '#3f3260'); r(x, y - t, 1, 1 + ((x * 7) % 3), e < 0 ? '#a07a9c' : '#5a4678'); for (let i = 0; i < 3; i++) if (rnd(3)) r(x, y - rnd(Math.max(1, t - 2)), 1, 2 + rnd(5), e < 0 ? ['#6c5488', '#4c3b6c'][rnd(2)] : ['#352a54', '#4a3a6c'][rnd(2)]) }
    raw(a.px - 8, a.peak - 3, 17, 3, '#ff8a3c'); raw(a.px - 6, a.peak - 3, 13, 2, '#ffd25a'); r(a.px - 10, a.peak - 1, 3, 3, '#5a4678'); r(a.px + 8, a.peak - 1, 3, 3, '#3f3260')
    for (const [q, s, n] of [[-4, -0.42, 0.8], [3, 0.3, 0.94], [6, 0.75, 0.55]] as const) for (let j = 0; j < H * n; j++) { const x = a.px + q + j * s + Math.sin(j * 0.22 + q) * 2.4, f = j / (H * n); soft(0.25, () => raw(x - 2, a.peak + j, 6, 1, '#ff5a2a')); raw(x, a.peak + j, f < 0.5 ? 2 : 1, 1, f < 0.35 ? '#ffd25a' : f < 0.7 ? '#ff8a34' : '#e2482a') }
    glow(k, 0.12, () => { blot(a.px, a.peak - 4, 30, 14, '#ff7a3c', true); blot(a.px, a.peak - 4, 18, 9, '#ffb04a', true) })
    // the sea, the island the road goes to, and the light on its hill
    const coast = Math.round(y + (a.arch - y) * 0.62), from = Math.round(w * 0.42)
    for (let j = y; j < coast + 4; j++) { const f = (j - y) / (coast - y); r(from, j, w - from, 1, mix('#e0a08c', '#4a5c9c', Math.min(1, f * 1.5))); for (let i = 0; i < 3; i++) r(from + rnd(w - from), j, 3 + rnd(12), 1, rnd(2) ? '#ffd2a8' : '#6f7cb8') }
    const ix = a.ax + 1, iy = y + 5; for (let q = -21; q <= 21; q++) { const t = 9 * Math.sqrt(1 - (q / 22) ** 2) + Math.sin(q * 0.8) * 1.2 + (q > 2 && q < 12 ? 3 : 0); r(ix + q, iy - t, 1, t, q < 0 ? '#5f8a72' : '#41627a'); r(ix + q, iy - t, 1, 2, '#9cc07c') } soft(0.4, () => { for (let j = 0; j < 6; j++) r(ix - 18 + j * 2, iy + j, 36 - j * 4, 1, '#3f4a80') })
    r(ix - 13, iy - 15, 6, 8, '#efe2e4'); r(ix - 9, iy - 15, 2, 8, '#b09abc'); r(ix - 14, iy - 17, 8, 2, '#7a5ccc'); r(ix + 4, iy - 23, 5, 13, '#fff3e4'); r(ix + 7, iy - 23, 2, 13, '#b9a2c0'); r(ix + 3, iy - 25, 7, 2, '#d84a4a'); raw(ix + 5, iy - 28, 3, 3, '#fff0a0'); r(ix + 4, iy - 29, 5, 1, '#7a3050'); r(ix - 3, iy - 12, 5, 5, '#d9c6d0')
    for (let x = 0; x < from; x++) { const j = y - 3 - Math.sin(x * 0.2) * 1.5; r(x, j, 1, coast - j + 3, x > from - 3 ? '#4d3f66' : '#66557c'); r(x, j, 1, 1, '#a58aa4'); if (rnd(2)) r(x, y + rnd(Math.max(1, coast - y)), 2 + rnd(4), 1, rnd(2) ? '#7d6a8e' : '#524470') }
    // the ground, dark and glassy, with grass that likes ash
    for (let x = 0; x < w; x++) { const q = coast + Math.round(Math.sin(x * 0.11) * 1.6) + (x < from ? -Math.round((from - x) * 0.2) : 0); r(x, q - 1, 1, h - q + 1, '#6a5a78'); r(x, q - 1, 1, 1, '#b59aa8') }
    const F = { ...k, y: coast + 2 } as Kit; floor(F, '#77667f', '#4d4164', ['#96809a', '#41365a'], 5)
    for (let i = 0; i < w; i++) { const x = rnd(w), q = coast + 5 + rnd(h - coast - 5); if (i % 3) { r(x, q, 3 + rnd(3), 2, '#3a3054'); r(x, q, 3, 1, '#8f7c98') } else for (let j = 0; j < 4; j++) r(x + j * 2, q - 3 + (j % 2), 1, 4, ['#b0765a', '#8a5a5c', '#d99a62'][j % 3]) }
    // houses under slate, going up the hill, somebody home in every one
    const up: [number, number, number, number][] = a.roomy ? [[-6, a.arch - 26, 26, 14], [27, a.arch - 20, 24, 13], [w * 0.02, a.arch + 6, 30, 17], [w * 0.24, a.arch + 12, 27, 16]] : [[-4, a.arch - 12, 24, 13], [28, a.arch - 6, 22, 13]]
    for (const [x, q, W, t] of up) { cast(k, x, x + W, q, 8, 6); flank(k, x + W, q, t, 9, WALL, 11, SLATE); r(x, q - t, W, t, WALL[1]); courses(k, x, q, W, t, WALL); slope(k, x - 2, x + W + 1, q - t + 1, 12, 5, SLATE, 4, 6); pane(k, x + 4, q - t + 5, 5, 5, WOOD); doorway(k, x + W - 11, q, 6, 10, ['#d98a5a', '#a0563f', '#6f3a3c', '#38223a'], { round: true, step: PALE }); chimney(k, x + W - 6, q - t - 17, 5, 9, BASALT) }
    // basalt steps up to the gate, and the road that comes to them
    const n = a.roomy ? 7 : 4, foot = a.arch + n * 5, on = (x: number, q: number) => { const f = Math.max(0, (q - foot) / (h - foot)), m = a.ax + (w * 0.6 - a.ax) * Math.min(1, f * 1.3); return q > foot - 1 && Math.abs(x - m) < 30 + f * 10 || (q > a.forge && q < a.forge + 9 && x > a.fx - 34 && x < w * 0.7) || (a.roomy && Math.abs(q - a.arch - 33) < 7 - Math.max(0, (w * 0.3 - x) * 0.1) && x > 4 && x < w * 0.6) }
    cobbles(k, Math.min(foot, a.arch + 26), h, on, ROAD, [7, 13], 0.12)
    for (let i = n - 1; i >= 0; i--) { const q = a.arch + i * 5, s = 27 + i * 1.8; r(a.ax - s - 3, q, s * 2 + 6, 5, BASALT[3]); r(a.ax - s, q, s * 2, 3, mix(PALE[2], BASALT[0], 0.5)); r(a.ax - s, q, s * 2, 1, PALE[1]); r(a.ax - s, q + 3, s * 2, 2, BASALT[2]); for (let x = -s + 8 + ((i * 17) % 22); x < s - 4; x += 24) r(a.ax + x, q + 1, 1, 4, mix(BASALT[1], BASALT[2], 0.5)); r(a.ax - s - 4, q - 3, 5, 8, BASALT[1]); r(a.ax - s - 4, q - 3, 5, 1, BASALT[0]); r(a.ax + s - 1, q - 3, 5, 8, BASALT[2]); r(a.ax + s - 1, q - 3, 5, 1, BASALT[0]) }
    soft(0.2, () => r(a.ax - 24, a.arch, 48, 2, '#ffd2a0'))
    // columns the mountain made, six-sided, at the edge of everything
    for (const [x, q, s] of a.roomy ? [[w - 6, a.arch + 36, 20], [w + 1, a.arch + 44, 32], [w - 13, a.arch + 42, 13]] as const : [[w - 3, a.arch + 26, 16]] as const) { r(x - 4, q - s, 9, s, BASALT[1]); r(x - 4, q - s, 3, s, BASALT[0]); r(x + 2, q - s, 3, s, BASALT[2]); r(x - 5, q - s, 1, s, BASALT[3]); r(x - 3, q - s - 2, 7, 1, PALE[2]); r(x - 4, q - s - 1, 9, 2, BASALT[0]); for (let j = 6; j < s; j += 8) r(x - 4, q - s + j, 9, 1, BASALT[3]) }
  },
  houses: { forge, frontier: (k, x, base) => arch(k, x, base, lay(k.w, k.h).tall) },
  front: (k) => {
    const { w, h, r, raw, blot } = k, a = lay(w, h), on = lampsOn(k)
    for (const q of [-37, 36]) { const x = a.ax + q, y = a.arch - a.tall - 10; if (on) { glow(k, 0.1, () => blot(x, y + 3, 12, 11, '#ffc860', true)); raw(x - 2, y, 5, 6, '#ffe08a'); raw(x - 1, y + 1, 3, 3, '#fffbe0') } else { r(x - 2, y, 5, 6, '#ffe6b0'); r(x - 2, y, 2, 4, '#ffffff') } r(x - 3, y - 1, 7, 1, IRON[2]); r(x - 1, y - 3, 3, 2, IRON[1]); r(x - 3, y, 1, 6, IRON[3]); r(x + 3, y, 1, 6, IRON[3]) }
    // lanterns on a line over the street
    const x0 = a.fx + 24, y0 = a.forge - 50, x1 = w + 4, y1 = a.arch + (a.roomy ? 44 : 22); if (a.roomy) { const sag = (f: number) => y0 + (y1 - y0) * f + Math.sin(f * Math.PI) * 12; for (let i = 0; i <= 90; i++) r(x0 + ((x1 - x0) * i) / 90, sag(i / 90), 2, 1, '#2a2348'); for (const f of [0.2, 0.42, 0.64, 0.86]) lantern(k, Math.round(x0 + (x1 - x0) * f), Math.round(sag(f)) + 1, f === 0.42 || f === 0.86 ? ['#d9c8ff', '#9a7ce0', '#5f46a8', '#2f225e'] : undefined) }
    // what a smith leaves lying about; a stone lantern; a crack with the mountain in it
    barrel(k, a.fx - 42, a.forge + 3, IRON); crate(k, a.fx + 40, a.forge + 4, 9)
    const lx = w - 14, ly = h - (a.roomy ? 22 : 12); r(lx - 6, ly - 3, 13, 4, BASALT[2]); r(lx - 6, ly - 3, 13, 1, BASALT[0]); r(lx - 3, ly - 14, 7, 11, BASALT[1]); r(lx - 3, ly - 14, 2, 11, BASALT[0]); r(lx - 6, ly - 16, 13, 2, BASALT[0]); r(lx - 5, ly - 24, 11, 8, BASALT[3]); (on ? raw : r)(lx - 3, ly - 23, 7, 6, on ? '#ffc45e' : '#f0a860'); r(lx, ly - 23, 1, 6, BASALT[3]); r(lx - 8, ly - 26, 17, 2, BASALT[1]); r(lx - 8, ly - 26, 17, 1, BASALT[0]); r(lx - 5, ly - 28, 11, 2, BASALT[1]); r(lx - 1, ly - 31, 3, 3, BASALT[0]); if (on) { glow(k, 0.1, () => blot(lx, ly - 18, 18, 16, '#ffb45a', true)); glow(k, 0.12, () => blot(lx, ly + 2, 18, 5, '#ffb45a', true)) }
    // more of the mountain's columns, close by
    if (a.roomy) for (const [x, t, s] of [[4, 24, 5], [13, 15, 5], [22, 8, 4]] as const) { const q = h - t; r(x - s - 1, q - 1, s * 2 + 3, t + 1, BASALT[3]); r(x - s, q, s, t, BASALT[0]); r(x - s + Math.round(s * 0.7), q, s, t, BASALT[1]); r(x + s * 0.6, q, s * 0.5 + 1, t, BASALT[2]); k.blot(x, q, s, 2, PALE[2]); k.blot(x - 1, q, s - 2, 1, PALE[1]) }
  },
  move: (k, _p, t) => {
    const { w, h, y, r, raw, soft, blot, dark } = k, a = lay(w, h), hx = a.fx - 23, sx = a.fx + 14, sy = a.forge - 82
    // the mountain smokes; the stack smokes and spits
    smoke(k, a.px, a.peak - 6, t, '#a68aa8', 12, 2.1, Math.min(44, a.peak)); smoke(k, sx, sy, t, '#8d7f9c', 5, 1.1, 32)
    for (let i = 0; i < 12; i++) { const q = (t * 1.3 + i * 5) % 26, f = q / 26; raw(sx + Math.sin(i * 2.4) * q * 0.5 + q * 0.2, sy - q * 1.1 + f * f * 8, f < 0.4 ? 2 : 1, 1, f < 0.4 ? '#ffe08a' : f < 0.75 ? '#ff9a3c' : '#c2452f') }
    const b = 0.6 + 0.4 * Math.sin(t * 0.7) * Math.sin(t * 0.31); glow(k, 0.1 * b, () => blot(hx + 18, a.forge - 9, 20, 14, '#ffb04a', true)); flame(k, hx + 11, a.forge - 6, 6, t + 9); flame(k, hx + 24, a.forge - 6, 8, t); flame(k, hx + 18, a.forge - 6, 11, t + 4)
    // every so often the hammer comes down
    const m = t % 14, up = m < 10 ? Math.min(6, m) : m === 10 ? 2 : 0, ax = hx + 7, smith = ax - 12; person(k, smith, a.forge + 3, 0, 1, SMITH); r(smith + 5, a.forge - 8 - up, 2, 6, '#8f5a42'); r(smith + 4, a.forge - 12 - up, 7, 5, '#2a1a34'); r(smith + 5, a.forge - 11 - up, 5, 3, IRON[1]); r(smith + 5, a.forge - 11 - up, 5, 1, IRON[0])
    // the anvil again, over whoever is behind it
    r(ax - 8, a.forge - 9, 16, 4, IRON[3]); r(ax - 7, a.forge - 9, 15, 3, IRON[1]); r(ax - 7, a.forge - 9, 15, 1, IRON[0]); r(ax - 2, a.forge - 5, 6, 3, IRON[2]); r(ax - 4, a.forge - 2, 10, 4, WOOD[1]); r(ax - 4, a.forge - 2, 10, 1, WOOD[0]); raw(ax - 2, a.forge - 10, 6, 1, m > 9 ? '#fff6d0' : '#ff9a3c'); if (m > 10) for (let i = 0; i < 9; i++) raw(ax + Math.cos(i * 0.75 + 3.3) * (m - 9) * 3, a.forge - 12 - Math.abs(Math.sin(i * 1.3)) * (m - 9) * 3, 1, 1, i % 2 ? '#fff0b0' : '#ffb03a')
    // the sea through the arch, and the light on the island going round
    for (let i = 0; i < 9; i++) if ((t + i * 4) % 13 < 8) { const q = y + 7 + ((i * 3) % Math.max(1, Math.round((a.arch - y) * 0.5) - 6)); soft(0.7, () => (dark > 0.5 ? raw : r)(a.ax - 17 + ((i * 11 + (t >> 2)) % 32), q, 4, 1, dark > 0.5 ? '#ffe0a0' : '#ffe6c8')) }
    if (t % 18 < 5) { glow(k, 0.35, () => blot(a.ax + 7, y - 21, 5, 4, '#fff6c0', true)); if (dark > 0.4) soft(0.16, () => { for (let i = 0; i < 14; i++) raw(a.ax + 7 - i, y - 22 - i * 0.3, 2, 2 + i * 0.5, '#fff6c0') }) }
    if (dark < 0.6) birds(k, t, 4, y * 0.6, '#ffe2c8')
    const lane = a.roomy ? a.arch + 48 : a.arch + 34, [p, u] = stroll(t, w * 0.56, w * 0.72, 0.5, 18); person(k, p, lane + 12, t, u, MAUD); person(k, a.ax - 33, a.arch + 13, 0, 0, GUARD)
    // ash, and embers in it
    for (let i = 0; i < 22; i++) { const q = (i * 37 + t * (0.5 + (i % 3) * 0.3)) % (h + 8), x = (i * 53 + Math.sin(t * 0.08 + i) * 8 + t * 0.3) % (w + 6); if (i % 4) soft(0.5, () => r(x, q, 1, 1, '#e6d4dc')); else raw(x, h - q, 1, 1, '#ff9a4a') }
  },
}
