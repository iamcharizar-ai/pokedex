// Dewfall Village: a cobbled square by the lake, four roofs, a mill, and washing out by eight in the morning.
import { mix } from '../../screens/stage.ts'
import type { Plan, TownArt } from '../townart.ts'
import { cloud, floor, ridge, sky, type Kit } from './kit.ts'
import { ball, barrel, birds, bush, cast, cobbles, cool, crate, doorway, face, fence, flank, gable, lamp, glow, lampsOn, letters, pane, person, rings, slope, smoke, stroll, sunny, timber, tree, tufts, type Leaf, type Look, type Tones } from './town-kit.ts'

const CREAM: Tones = ['#fff8e6', '#f3e3c2', '#c9ab94', '#7d5f5c'], OAK: Tones = ['#b07a4a', '#7e4f33', '#5b3630', '#3b2329'], STONE: Tones = ['#e9e3d2', '#c3bba9', '#968f8c', '#5d5866']
const BLUE: Tones = ['#7cc0f2', '#3f86d4', '#2a5ea8', '#1c3a74'], ROSE: Tones = ['#ff9f98', '#e2616b', '#ad3f58', '#6d2743'], WHITE: Tones = ['#ffffff', '#e6edf2', '#a9b9ca', '#61718c'], TEAL: Tones = ['#a5e8e2', '#55b0bd', '#347d98', '#1e4c6b']
const ROAD: Tones = ['#f0dfb4', '#dfc795', '#bfa277', '#a3886a'], PAVE: Tones = ['#f3e6c4', '#e6d2a6', '#c4a884', '#957a68'], TRIM: Tones = ['#e6b48c', '#cf9474', '#a86f5e', '#7d5050'], SPRING: Leaf = ['#2a6a45', '#4c9a45', '#86c552', '#d3ec7c'], PLUM: Leaf = ['#8c3f6d', '#d0709a', '#f2a3bd', '#ffe0ea'], DEEP: Leaf = ['#163f3c', '#24653f', '#458f3f', '#8fc052']
const BLOOM = ['#ff7f9d', '#ffd24a', '#ffffff', '#8f8bf0'], GRASS = ['#a6d860', '#5fae48', '#3c8b43', '#2e7540']

/** Where everything is. `cx` is the middle of the square, `roomy` a picture tall enough for a green between the rows. */
const lay = (w: number, h: number) => {
  const line = Math.round(h * (h < 220 ? 0.27 : 0.285)), back = Math.max(line + 42, Math.round(h * (h < 220 ? 0.5 : 0.475))), near = Math.min(h - 17, Math.round(h * 0.915)), edge = Math.round(Math.max(31, w * 0.205)), cx = Math.round(w / 2)
  return { line, back, near, l: edge, r: w - edge, cx, well: Math.round(back + (near - back) * 0.43), roomy: near - back > 96 }
}
const road = (w: number, h: number) => {
  const a = lay(w, h), mid = (a.back + a.near) / 2 + 1
  return (x: number, y: number): boolean => {
    const q = Math.abs(x - a.cx)
    if (y < a.back - 2) return q < 4 + ((y - a.line) / (a.back - a.line)) * 6
    const dx = q / (w * 0.4), dy = (y - mid) / ((a.near - a.back) * 0.43)
    return dx * dx + dy * dy < 1 || q < 10 + ((y - a.back) / (h - a.back)) * w * 0.07 || (y > a.near - 1 && y < a.near + 9 && q < w * 0.31) || (y < a.back + 14 && Math.abs(q - (a.cx - a.l) + 14) < 9)
  }
}

function lab(k: Kit, cx: number, base: number): void {
  const { r, raw, blot } = k, x = cx - 36, W = 60, S = 12, H = 27, top = base - H
  cast(k, x, x + W, base, S); flank(k, x + W, base, H, S, ['#d8e2ea', '#c2d0dc', '#8fa3b8', '#5b6c88'])
  face(k, x, base, W, H, WHITE, TEAL); for (const q of [15, 34, 53]) r(x + q, top + 3, 1, H - 7, WHITE[2])
  // the flat roof, and a rim round it
  for (let i = 0; i < S / 2; i++) r(x + i * 2, top - 1 - i, W, 1, i < 2 ? '#9fb2c4' : '#b9c9d6')
  r(x - 1, top - 1, W + 2, 3, TEAL[1]); r(x - 1, top - 1, W + 2, 1, TEAL[0]); r(x - 1, top + 2, W + 2, 1, TEAL[3])
  // the dome turns to whatever is up tonight
  const a = x + 20, b = top - 3; r(a - 17, b - 2, 34, 5, WHITE[1]); r(a - 17, b - 2, 34, 1, WHITE[0]); r(a + 10, b - 1, 7, 4, WHITE[2]); r(a - 17, b + 3, 34, 1, WHITE[3])
  for (let j = 0; j < 17; j++) { const q = Math.sqrt(1 - ((j + 0.5) / 17) ** 2) * 16, y = b - 3 - j; r(a - q, y, q * 2, 1, TEAL[1]); r(a - q, y, q * 0.6, 1, TEAL[0]); r(a + q * 0.42, y, q * 0.58, 1, TEAL[2]); r(a + q - 1, y, 1, 1, TEAL[3]); r(a - q * 0.45, y, 1, 1, '#d8f7f2'); r(a + q * 0.42, y, 1, 1, TEAL[3]) }
  r(a - 4, b - 20, 9, 1, TEAL[3])
  for (let j = 0; j < 15; j++) { r(a - 3 + j * 0.1, b - 19 + j, 6, 1, '#1f3558'); if (lampsOn(k) && j > 5) raw(a - 2, b - 19 + j, 4, 1, '#ffd98a') }
  for (let i = 0; i < 12; i++) { r(a - 2 - i, b - 13 - i, 5, 3, '#e9eef6'); r(a - 1 - i, b - 11 - i, 4, 1, '#7e8cab') } r(a - 16, b - 27, 6, 5, '#46567c'); r(a - 16, b - 27, 6, 1, '#93b5dc')
  // the aerial, its dish and its ears
  const m = x + 48; r(m, top - 32, 1, 32, '#5c6a86'); r(m + 1, top - 32, 1, 32, '#33405e'); for (let i = 0; i < 4; i++) r(m - 3 + (i >> 1), top - 27 + i * 4, 8 - i, 1, '#8b9ab6'); for (let i = 0; i < 9; i++) { r(m - i * 0.5, top - i, 1, 1, '#8b9ab6'); r(m + 1 + i * 0.5, top - i, 1, 1, '#33405e') }
  blot(m + 6, top - 12, 6, 6, '#5b6c88'); blot(m + 5, top - 13, 5, 6, '#f6fafd'); blot(m + 6, top - 12, 3, 4, '#b7c6d6'); r(m + 1, top - 13, 5, 1, '#46567c'); r(m, top - 14, 2, 3, '#e2574c')
  // a long window with somebody's experiment in it, and the sliding door
  const wx = x + 5, wy = top + 7; pane(k, wx, wy, 28, 10, WHITE, { cross: false }); for (const q of [9, 19]) r(wx + q, wy, 1, 10, WHITE[0])
  const glassy: [number, string][] = [[3, '#4ec27a'], [13, '#e86aa0'], [23, '#f0a83c']]; for (const [q, c] of glassy) { r(wx + q, wy + 3, 2, 3, '#eef7fb'); r(wx + q - 1, wy + 6, 4, 4, c); r(wx + q - 1, wy + 6, 1, 3, sunny(c, 0.5)) }
  doorway(k, x + 39, base, 13, 17, TEAL, { glass: true }); r(x + 36, base - 21, 19, 3, TEAL[1]); r(x + 36, base - 21, 19, 1, TEAL[0]); r(x + 36, base - 18, 19, 1, TEAL[3])
  // the sign: a flask
  r(x + 39, top - 8, 13, 12, '#22486c'); r(x + 40, top - 7, 11, 10, '#f7fbfd'); r(x + 44, top - 6, 3, 4, '#3a6f94'); r(x + 43, top - 6, 5, 1, '#3a6f94'); for (let i = 0; i < 5; i++) r(x + 44 - i * 0.7, top - 3 + i, 3 + i * 1.4, 1, i < 2 ? '#3a6f94' : '#42b86f')
  if (lampsOn(k)) { raw(x + 40, top - 7, 11, 10, '#d8fff0'); raw(x + 44, top - 6, 3, 4, '#2a6a80'); raw(x + 43, top - 6, 5, 1, '#2a6a80'); for (let i = 0; i < 5; i++) raw(x + 44 - i * 0.7, top - 3 + i, 3 + i * 1.4, 1, i < 2 ? '#2a6a80' : '#2fae62'); glow(k, 0.14, () => blot(x + 45, top - 2, 10, 8, '#7fffd0', true)) }
}
function mart(k: Kit, cx: number, base: number): void {
  const { r, raw, rnd, soft, blot } = k, x = cx - 34, W = 56, S = 12, H = 26, top = base - H
  cast(k, x, x + W, base, S); flank(k, x + W, base, H, S, ['#e2e6ee', '#ccd3e2', '#9aa3c2', '#5a6390'], 21, BLUE)
  face(k, x, base, W, H, ['#ffffff', '#f2f1ec', '#c9c9d6', '#7a7f9c'], ['#8fc4ee', '#4c86c4', '#33619c', '#203f70'])
  slope(k, x - 3, x + W + 2, top + 1, 21, 6, BLUE)
  // the sign stands up on the roof
  const sx = x + 14, sy = top - 21; r(sx + 4, sy + 13, 2, 5, '#33406a'); r(sx + 26, sy + 13, 2, 5, '#33406a'); r(sx - 1, sy - 1, 36, 15, '#1c2c5c'); r(sx, sy, 34, 13, '#fdfcf4'); r(sx, sy + 10, 34, 3, '#3f86d4'); r(sx, sy, 34, 1, '#ffffff'); ball(k, sx + 8, sy + 5, 4); letters(k, sx + 16, sy + 3, 'MART', '#1c3a74')
  if (lampsOn(k)) { raw(sx, sy, 34, 10, '#fff3c4'); raw(sx, sy + 10, 34, 3, '#4f9bee'); ball({ ...k, r: raw, blot: (x, y, a, b, c) => blot(x, y, a, b, c, true) }, sx + 8, sy + 5, 4); letters(k, sx + 16, sy + 3, 'MART', '#1c3a74', true); glow(k, 0.12, () => blot(sx + 17, sy + 6, 22, 11, '#ffe7a0', true)) }
  // a window full of shelves, under the awning
  const wx = x + 4, wy = top + 11; pane(k, wx, wy, 28, 10, WHITE, { cross: false }); const jars = ['#e8574c', '#f4c23c', '#58b867', '#4f8fe0', '#b872d8', '#f08a3c']
  for (const q of [4, 9]) { for (let i = 0; i < 8; i++) { const c = jars[rnd(6)]; r(wx + 1 + i * 3.4, wy + q - 3, 2, 3, c); r(wx + 1 + i * 3.4, wy + q - 3, 1, 1, sunny(c, 0.6)) } r(wx, wy + q, 28, 1, '#8a5a3c') }
  for (let i = 0; i < 34; i++) { const c = Math.floor(i / 4) % 2 ? ['#ffffff', '#f4f0e6', '#c8cbdc'] : ['#ff8a72', '#e04a42', '#a83048']; for (let j = 0; j < 7; j++) r(x + 1 + i - (j > 2 ? 0 : 0), top + 3 + j, 1, 1, j === 0 ? c[0] : j > 5 ? c[2] : c[1]); if (i % 4 === 1 || i % 4 === 2) r(x + 1 + i, top + 10, 1, 1, c[2]) }
  soft(0.28, () => r(x + 1, top + 11, 34, 2, '#1c2456'))
  doorway(k, x + 39, base, 12, 17, BLUE, { glass: true }); r(x + 41, base - 21, 8, 3, '#d93a34'); r(x + 41, base - 21, 8, 1, '#ff8a72')
  // out on the step: apples, greens, and something in a barrel
  crate(k, x + 3, base + 3, 8); crate(k, x + 12, base + 3, 8); for (let i = 0; i < 7; i++) { r(x + 4 + (i % 4) * 2 - (i > 3 ? -1 : 0), base - 6 - (i > 3 ? 1 : 0), 2, 2, i % 3 ? '#e2443c' : '#ff7a5c'); r(x + 13 + (i % 4) * 2 - (i > 3 ? -1 : 0), base - 6 - (i > 3 ? 1 : 0), 2, 2, i % 3 ? '#5fae48' : '#a6d860') } barrel(k, x + 23, base + 3)
}
function nursery(k: Kit, cx: number, base: number, p: Plan): void {
  const { r, rnd, blot, raw } = k, x = cx - 31, W = 50, S = 12, H = 22, R = 23, mid = x + W / 2, top = base - H
  cast(k, x, x + W, base, S)
  gable(k, x, base, W, H, R, S, CREAM, ROSE); r(x, base - 4, W, 4, STONE[1]); r(x, base - 4, W, 1, STONE[0]); for (let i = 2; i < W; i += 6) r(x + i, base - 3, 1, 3, STONE[2]); timber(k, x, base, W, H, [15, 33], OAK); for (let i = 0; i < 9; i++) { r(x + 4 + i, top + 13 - i, 2, 1, OAK[1]); r(x + W - 6 - i, top + 13 - i, 2, 1, OAK[1]) }
  // the egg over the door
  blot(mid, top - 6, 9, 9, OAK[3]); blot(mid, top - 6, 8, 8, '#8fd0c0'); blot(mid - 1, top - 7, 6, 6, '#b8ead8')
  { const on = lampsOn(k), L: Kit = on ? { ...k, r: raw } : k; if (on) { glow(k, 0.12, () => blot(mid, top - 6, 17, 17, '#ffd88a', true)); blot(mid, top - 6, 8, 8, '#e8a24a', true); blot(mid, top - 7, 6, 6, '#ffcf72', true) } egg(L, mid, top - 1, 5, 11) }
  pane(k, x + 5, top + 6, 8, 8, OAK, { box: true }); pane(k, x + W - 13, top + 6, 8, 8, OAK, { box: true })
  doorway(k, mid - 5, base, 11, 17, ['#f08c74', '#c9514f', '#933a49', '#4a2333'], { round: true })
  // a nest on the ridge, bigger than any bird would need, where the row behind leaves it room
  if (p.houses[2].base - p.houses[0].base < 76) return
  const nx = mid + 5, ny = top - R - 1; egg(k, nx - 1, ny, 6, 13); for (let j = 0; j < 7; j++) { const q = 13 - Math.abs(j - 2) * 1.2 - (j > 4 ? 2 : 0); r(nx - q, ny - 4 + j, q * 2 + 1, 1, j < 2 ? '#d9a648' : j < 5 ? '#b17c36' : '#6d4430') } for (let i = 0; i < 40; i++) { const q = rnd(22) - 11, j = rnd(6); r(nx + q - 1, ny - 4 + j, 3 + rnd(3), 1, ['#ffe39a', '#e6b757', '#8a5a30'][rnd(3)]) } for (const [q, j] of [[-14, -5], [-13, -2], [12, -5], [13, -1]] as const) r(nx + q, ny + j, 3, 1, '#d9a648')
}
function egg(k: Kit, x: number, foot: number, a: number, tall: number): void {
  const { r } = k; for (let j = 0; j < tall; j++) { const f = j / tall, q = a * Math.sin(Math.PI * Math.pow(f, 0.72) * 0.93 + 0.2) ** 0.75; const y = foot - tall + j; r(x - q - 1, y, q * 2 + 2, 1, '#6a5a72'); r(x - q, y, q * 2, 1, '#f6efdc'); r(x - q, y, q * 0.9, 1, '#ffffff'); r(x + q * 0.5, y, q * 0.5, 1, '#d2c3c0') }
  for (const [p, q] of [[-0.5, 0.35], [0.4, 0.55], [-0.2, 0.75]] as const) r(x + p * a - 1, foot - tall + q * tall, 3, 2, '#62b86f')
}
function garden(k: Kit, cx: number, base: number): void {
  const { r, raw, rnd, soft, blot } = k, x = cx - 36, W = 60, S = 12, wall = 17, R = 21, mid = x + W / 2, on = lampsOn(k), rib: Tones = ['#ffffff', '#dcefe4', '#8fbfae', '#3f7a70']
  const half = (y: number): number => (y > base - wall ? W / 2 : (W / 2) * Math.sqrt(Math.max(0, 1 - ((base - wall - y) / R) ** 2)))
  cast(k, x, x + W, base, S)
  // the long glass side, going back
  for (let i = S; i >= 0; i--) for (let y = base - wall - R; y < base; y++) { const q = half(y); r(mid + q + i - 1, y - Math.round(i / 2), 2, 1, i === S || i === 0 || i === 6 ? rib[2] : y > base - 5 ? '#8a5a44' : (y + i) % 9 === 0 ? '#c4ebe0' : '#6fb5ab') }
  // inside: beds, vines, and what hangs from them
  for (let y = base - wall - R; y < base; y++) { const q = half(y), c = y < base - wall - 8 ? '#8fcfc6' : y < base - 14 ? '#5fa894' : '#35775f'; if (on) raw(mid - q, y, q * 2, 1, mix(c, '#ffdf80', y < base - 14 ? 0.55 : 0.3)); else r(mid - q, y, q * 2, 1, c) }
  const p = on ? raw : r
  for (let i = 0; i < 46; i++) { const q = rnd(W - 4) - W / 2 + 2, y = base - 5 - rnd(11); if (Math.abs(q) < half(y - 3) - 1) { const c = ['#1f5f3c', '#2f8045', '#57ad4a', '#9bd65a'][rnd(4)]; p(mid + q - 1, y - 2, 3, 3, c); p(mid + q, y - 3, 1, 1, '#c5ee80') } }
  for (let i = 0; i < 9; i++) { const q = -24 + i * 6, tall = 4 + rnd(9), y = base - wall - half(0) * 0 - Math.round(R * Math.sqrt(1 - (q / (W / 2)) ** 2)) + 2; p(mid + q, y, 1, tall, '#3f8f45'); p(mid + q - 1, y + 2, 2, 1, '#7cc552'); p(mid + q + 1, y + tall - 3, 2, 1, '#7cc552'); p(mid + q - 1, y + tall, 3, 3, ['#ef4f52', '#4f86f0', '#ffcf3f', '#f08ab8'][i % 4]); p(mid + q - 1, y + tall, 1, 1, '#fff4d0') }
  for (const q of [-24, -16, 15, 23]) { p(mid + q, base - 13, 1, 9, '#4a8f45'); p(mid + q - 1, base - 11, 3, 3, ['#ff5f5a', '#6f8ff5', '#ffd24a', '#ff8f3a'][(q + 24) % 4]); p(mid + q - 1, base - 11, 1, 1, '#ffffff') }
  // light sliding down the panes
  soft(on ? 0.12 : 0.34, () => { for (const o of [-20, -15, 9]) for (let y = base - wall - R + 1; y < base - 5; y++) { const a = mid + o + (base - y) * 0.42, q = half(y) - 1; if (Math.abs(a - mid) < q && Math.abs(a + 3 - mid) < q) r(a, y, o === -15 ? 1 : 3, 1, '#ffffff') } })
  // ribs
  for (let y = base - wall - R; y < base; y++) { const q = half(y); r(mid - q - 1, y, 2, 1, rib[0]); r(mid + q - 1, y, 2, 1, rib[2]); for (const f of [-0.6, -0.27, 0.27, 0.6]) { const a = y > base - wall ? f * W / 2 : f * q + (f * W / 2 - f * q) * 0.35; if (Math.abs(a) < q) r(mid + a, y, 1, 1, f < 0 ? rib[0] : rib[1]) } }
  r(mid - half(base - wall), base - wall - 1, W, 2, rib[1]); r(mid - W / 2, base - wall - 1, W, 1, rib[0]); r(mid - half(base - wall - 12), base - wall - 12, half(base - wall - 12) * 2, 1, rib[1])
  for (let i = -8; i <= 8; i++) r(mid + i, base - wall - R - 1 + Math.round(Math.abs(i) * 0.18), 1, 2, rib[0]); r(mid - 1, base - wall - R - 6, 3, 5, rib[1]); r(mid, base - wall - R - 9, 1, 4, rib[0])
  // the brick it stands on, and its doors
  r(x - 1, base - 5, W + 2, 5, '#a8624a'); r(x - 1, base - 5, W + 2, 1, '#e8a478'); r(x - 1, base - 1, W + 2, 1, '#5d3238'); for (let i = 0; i < W; i += 5) { r(x + i, base - 4, 1, 2, '#7c4440'); r(x + i + 2, base - 2, 1, 1, '#7c4440') }
  doorway(k, mid - 6, base, 13, 18, rib, { glass: true })
  // the sign: a leaf and a drop
  r(mid - 7, base - wall - 11, 15, 10, '#2c5a4a'); r(mid - 6, base - wall - 10, 13, 8, '#f8f6e4'); for (let i = 0; i < 5; i++) r(mid - 4 + i, base - wall - 5 - i + (i > 2 ? 1 : 0), 4 - (i >> 1), 2, i % 2 ? '#6cc24a' : '#3f9a45'); r(mid + 3, base - wall - 7, 2, 3, '#4f9be8'); r(mid + 3, base - wall - 8, 1, 1, '#4f9be8')
  if (on) { for (const [a, q] of [[44, 0.06], [34, 0.08]] as const) glow(k, q, () => blot(mid, base - 17, a, a * 0.62, '#ffe68a', true)); glow(k, 0.12, () => blot(mid, base + 4, 34, 5, '#ffe68a', true)) }
}

const WREN: Look = { hair: '#6b4030', top: '#f2c94c', legs: '#e8e4ee', long: true }, BAKER: Look = { hair: '#e8e2da', top: '#6fa8dc', legs: '#4a4a68', hat: '#ffffff' }, BOY: Look = { hair: '#3f3350', top: '#e2584c', legs: '#39507c', skin: '#d99a70' }

export const dewfall: TownArt = {
  plan: (w, h) => {
    const a = lay(w, h)
    return { line: a.line, houses: [{ room: 'lab', x: a.l, base: a.back, wide: 74, tall: 60 }, { room: 'mart', x: a.r, base: a.back, wide: 72, tall: 56 }, { room: 'nursery', x: a.l, base: a.near, wide: 66, tall: 62 }, { room: 'garden', x: a.r, base: a.near, wide: 74, tall: 52 }], strays: a.roomy ? [{ x: w * 0.25, y: a.back + 38, form: 'sentret', size: 50, walk: 14 }, { x: w * 0.8, y: a.well + 15, form: 'bidoof', size: 46, walk: -14 }] : [] }
  },
  behind: (k) => {
    const { w, h, y, r, rnd, blot, soft } = k, a = lay(w, h)
    sky(k, { noon: ['#4b9fdc', '#69b6e6', '#8fcdec', '#b6e2ee', '#dcf2e6', '#fff3cf'] }, [0.86, 0.36])
    cloud(k, w * 0.2, y * 0.78, 54, y * 0.4, ['#ffffff', '#e8f4f8', '#b7d6e8']); cloud(k, w * 0.68, y * 0.6, 40, y * 0.24, ['#ffffff', '#edf6f6', '#c3dfea']); cloud(k, w * 1.0, y * 0.86, 40, y * 0.3, ['#fffdf2', '#e4f0ee', '#b4d2de'])
    ridge(k, (x) => 25 + Math.sin(x * 0.036 + 2) * 8 + Math.sin(x * 0.1) * 2, '#8dbcc6', { lit: '#b9dcd2' }); ridge(k, (x) => 14 + Math.sin(x * 0.05 + 0.4) * 6 + Math.sin(x * 0.17) * 1.4, '#6ba594', { lit: '#9cc896' })
    for (let x = 0; x < w; x += 4) { const q = 7 + rnd(5); blot(x, y - q + 5, 4, q * 0.7, '#3f7f62'); blot(x - 1, y - q + 3, 2, 2, '#74ab62') }
    // farms on the far shore
    for (const f of [0.38, 0.44, 0.6]) { const x = w * f, q = y - 1; r(x, q - 6, 8, 6, '#f6e6c0'); r(x + 6, q - 6, 3, 6, '#b99a88'); for (let j = 0; j < 4; j++) r(x - 1 + j, q - 7 - j, 10 - j, 1, j ? '#d8604f' : '#94404a'); if (lampsOn(k)) k.raw(x + 2, q - 4, 2, 2, '#ffd873'); else r(x + 2, q - 4, 2, 2, '#6a6a80') }
    // the lake, with the sky lying in it
    const shore = Math.round(y + (a.back - y) * 0.42)
    for (let j = y; j <= shore + 3; j++) { const f = (j - y) / (shore - y); r(0, j, w, 1, mix('#a8e0ea', '#3f94c4', f)); for (let i = 0; i < 5; i++) r(rnd(w), j, 4 + rnd(13), 1, rnd(2) ? '#d8f6f4' : '#5cb0d2') } r(0, y, w, 1, '#4c8f8a')
    for (let x = 0; x < w; x++) { const q = shore + Math.round(Math.sin(x * 0.09) * 2); r(x, q, 1, h - q, '#7fbf55'); r(x, q - 1, 1, 2, '#e9e2b0'); r(x, q - 2, 1, 1, '#e6fbf6') }
    // a boat gone out for the morning
    const bx = w * 0.42, by = y + (shore - y) * 0.45; r(bx - 6, by, 13, 2, '#8c4a3c'); r(bx - 5, by + 2, 11, 1, '#552e38'); r(bx, by - 12, 1, 12, '#5a3a32'); for (let j = 0; j < 10; j++) { r(bx + 1, by - 11 + j, 1 + j * 0.7, 1, '#fffaf0'); r(bx - 1 - j * 0.4, by - 9 + j * 0.8, 1 + j * 0.4, 1, '#f2b0a0') } soft(0.4, () => r(bx - 5, by + 3, 11, 1, '#2a6b98'))
    // the green
    const F = { ...k, y: shore + 3 } as Kit; floor(F, '#8fce5c', '#4f9f4b', ['#c2ea78', '#3f8f48'], 5)
    const on = road(w, h), free = (x: number, q: number) => !on(x, q) && !on(x + 6, q) && !on(x - 3, q)
    tufts(k, Math.round(w * 1.5), shore + 6, h, free, GRASS, BLOOM, 5)
    // the mill, at the end of the road, with its feet in the water
    blot(a.cx - 9, shore + 5, 14, 6, '#3f94c4'); blot(a.cx - 9, shore + 5, 12, 4, '#6cc0dc'); const mx = a.cx + 9, mb = shore + 9; cast(k, mx - 12, mx + 9, mb, 8, 7); gable(k, mx - 12, mb, 21, 15, 12, 8, CREAM, ['#e8a06a', '#b8683f', '#83443a', '#4e2a30'], 2); r(mx - 12, mb - 4, 21, 4, STONE[2]); r(mx - 12, mb - 4, 21, 1, STONE[0]); timber(k, mx - 12, mb, 21, 15, [10], OAK); pane(k, mx - 8, mb - 12, 4, 5, OAK, { cross: false }); doorway(k, mx + 1, mb, 5, 9, OAK); pane(k, mx - 3, mb - 20, 3, 3, OAK, { cross: false })
    // a little pier for the boat
    for (let i = 0; i < 5; i++) { const x = a.cx - 27 + i * 3; r(x, shore - 6 + i, 14 - i, 1, i % 2 ? '#c8925a' : '#8f5d3c') } for (const q of [-28, -17]) r(a.cx + q, shore - 8, 1, 8, '#5b3630')
    cobbles(k, a.back - 14, h, on, ROAD, [6, 10], 0.6); { const mid = (a.back + a.near) / 2 + 1; rings(k, a.cx, Math.round(mid), Math.round(w * 0.4), Math.round((a.near - a.back) * 0.43), PAVE, TRIM, 9) }
    // grass creeping over the edge of the stones
    for (let j = a.back + 2; j < h; j += 1) for (let x = 1; x < w; x++) if (on(x, j) !== on(x - 1, j) && rnd(3)) { const q = on(x, j) ? 0 : -1; r(x + q - 1, j - 2, 1, 3, '#5fae48'); r(x + q, j - 1, 2, 2, '#79c04f'); r(x + q + 1, j - 2, 1, 1, '#b4dd66') }
    // trees behind the back row, and in the lane beside it
    tree(k, a.l - 32, a.back - 12, 22, DEEP); tree(k, a.r + 30, a.back - 10, 24, DEEP); 
    bush(k, a.cx + 24, a.back - 14, 5, [], SPRING)
  },
  houses: { lab, mart, nursery, garden },
  front: (k) => {
    const { w, h, r, blot, rnd } = k, a = lay(w, h), s = a.roomy ? 1 : 0
    if (s) {
      // the side of the square: an orchard tree, a line for the washing, a pond
      const wy = a.back + 40; tree(k, 5, wy + 14, 19, PLUM); r(40, wy - 15, 2, 16, OAK[1]); r(40, wy - 15, 1, 16, OAK[0]); r(37, wy - 14, 8, 1, OAK[1])
      const px = w - 20, py = a.back + 38; blot(px, py, 24, 9, '#5f7a58'); blot(px, py - 1, 23, 8, '#d8d2ac'); blot(px, py, 21, 7, '#2f7fae'); blot(px - 2, py - 1, 18, 5, '#5fb4d6'); blot(px - 8, py - 3, 7, 1, '#c8f0f4'); for (const [q, j] of [[-11, 2], [4, 3], [9, -2]] as const) { blot(px + q, py + j, 3, 1, '#3f9a4c'); r(px + q, py + j - 1, 2, 1, '#ff9fc0') } for (let i = 0; i < 9; i++) { r(px - 23 + rnd(6), py - 5 - rnd(5), 1, 7, '#3c8b43'); r(px + 8 + rnd(10), py - 11 - rnd(4), 1, 6, '#5fae48') } r(px - 20, py - 11, 2, 4, '#8a5a3c'); r(px + 12, py - 16, 2, 4, '#8a5a3c')
      bush(k, w - 5, py - 9, 9, BLOOM)
    }
    fountain(k, a.cx, a.well, s ? 17 : 12)
    lamp(k, a.cx - (s ? 31 : 21), a.back + (s ? 28 : 12), 25); lamp(k, a.cx + (s ? 28 : 21), a.near - (s ? 38 : 34), 25)
    // round the front row: pickets, flowers, and what grows at the very front
    fence(k, a.l - 45, a.l - 19, a.near + 4, ['#ffffff', '#eadfce', '#b9a8a8', '#77687c']); fence(k, a.l + 13, a.l + 28, a.near + 4, ['#ffffff', '#eadfce', '#b9a8a8', '#77687c'])
    bush(k, a.l - 26, a.near + 7, 5, BLOOM); bush(k, a.l + 28, a.near + 7, 5, BLOOM, SPRING); bush(k, a.r + 33, a.near + 6, 8, BLOOM); bush(k, a.r - 38, a.near + 2, 5, ['#ffd24a', '#ffffff'], SPRING)
    for (const [x, q] of [[4, 11], [w - 3, 12], [w * 0.2, 7], [w * 0.83, 8]] as const) bush(k, x, h + 4, q, BLOOM, DEEP)
    if (lampsOn(k)) glow(k, 0.06, () => blot(a.cx, a.well, 40, 16, '#ffd88a', true))
  },
  move: (k, _p, t) => {
    const { w, h, y, r, raw, soft, blot, dark } = k, a = lay(w, h), shore = Math.round(y + (a.back - y) * 0.42)
    // light on the water; the mill wheel; smoke from three chimneys
    for (let i = 0; i < 16; i++) { const q = y + 3 + ((i * 5) % Math.max(1, shore - y - 5)), x = (i * 47 + Math.floor(t / 3) * 3) % w, on = (t + i * 3) % 12 < 7; if (on) soft(0.7, () => (dark > 0.5 ? raw : r)(x, q, 3 + (i % 4), 1, dark > 0.5 ? '#9fb8f0' : '#ffffff')) }
    const mx = a.cx - 8, my = shore + 1; for (let i = 0; i < 44; i++) { const q = (i / 44) * Math.PI * 2; r(mx + Math.cos(q) * 9, my + Math.sin(q) * 9, 2, 2, OAK[3]); r(mx + Math.cos(q) * 7, my + Math.sin(q) * 7, 1, 1, '#c8925a') } for (let i = 0; i < 8; i++) { const q = (i / 8) * Math.PI * 2 + t * 0.09, c = Math.cos(q), s = Math.sin(q); for (let j = 1; j < 9; j++) r(mx + c * j, my + s * j, 1, 1, OAK[2]); r(mx + c * 9 - 1, my + s * 9 - 1, 3, 3, OAK[3]); r(mx + c * 9 - 1, my + s * 9 - 1, 2, 2, i % 2 ? '#c8925a' : '#a06c42') } r(mx - 1, my - 1, 3, 3, '#e8c890'); for (let i = 0; i < 4; i++) r(mx - 8 + ((i * 5 + t) % 13), my + 9 + (i % 2), 3, 1, '#e8fbff')
    smoke(k, a.cx + 16, shore - 21, t, '#e2e4ec', 5, 0.8, 26); if (dark < 0.5) birds(k, t, 5, y * 0.5, '#f8fbff')
    if (a.roomy) {
      const wy = a.back + 27, cl = [['#fdfbf4', 9], ['#f2a3b4', 6], ['#8fc4ee', 8]] as const; for (let x = 12; x < 41; x++) r(x, wy + Math.sin(((x - 12) / 29) * Math.PI) * 3, 1, 1, '#f4ead8'); let x = 14; for (const [c, n] of cl) { for (let i = 0; i < n; i++) { const o = Math.sin(t * 0.4 + (x + i) * 0.45), tall = 10 + Math.round(o); r(x + i, wy + 2, 1, tall, o > 0.45 ? sunny(c, 0.4) : o < -0.45 ? cool(c, 0.22) : c); r(x + i, wy + 2 + tall, 1, 1, cool(c, 0.4)) } x += n + 2 }
      const n = (t * 0.5) % 40; soft(0.5 * (1 - n / 40), () => { const p = w - 24, q = a.back + 39; r(p - n * 0.3, q, 3 + n * 0.6, 1, '#ffffff') })
    }
    if (lampsOn(k)) glow(k, 0.3 + 0.06 * Math.sin(t * 0.4), () => { const q = a.roomy ? 17 : 12; blot(a.cx, a.well - 6, q - 1, q * 0.24, '#5fd0ff', true); blot(a.cx, a.well - 18, 5, 12, '#2f6fae', true) })
    // the fountain runs
    const f = a.roomy ? 17 : 12, top = a.well - (a.roomy ? 33 : 25); for (let i = 0; i < 14; i++) { const q = ((t * 1.1 + i * 3) % 14) / 14, s = i % 2 ? 1 : -1, d = (f * 0.42 + (i % 3)) * q; const c = dark > 0.5 ? '#a9c8ff' : '#f2fdff'; (dark > 0.5 ? raw : r)(a.cx + s * d, top + 2 - Math.sin(q * 2.2) * 4 + q * q * 18, 1, 2, c) } for (let i = 0; i < 5; i++) if ((t + i * 4) % 9 < 5) r(a.cx - f + 4 + ((i * 7) % (f * 2 - 8)), a.well - 6 + (i % 3), 3, 1, '#e8fbff')
    // who is about
    const lane = a.back + (a.roomy ? 33 : 24), [p, d] = stroll(t, a.cx - 24, a.cx - (a.roomy ? 38 : 14), 0.7, 9); if (a.roomy) person(k, p - 6, lane + 34, t, d, BOY); const [q, e] = stroll(t, a.cx + 26, a.cx + 42, 0.55, 20); if (a.roomy) person(k, q, lane + 6, t, e, BAKER)
    const [m, u] = stroll(t, a.cx - 5, a.cx + 7, 0.5, 40); person(k, m, a.near - (a.roomy ? 16 : 6), t, u, WREN)
    for (let i = 0; i < 7; i++) { const x = (i * 43 + t * 0.6) % (w + 6), j = a.back + 10 + ((i * 31 + t * 0.2) % Math.max(1, h - a.back - 14)) + Math.sin(t * 0.15 + i) * 3; if (dark > 0.5) { raw(x, j, 1, 1, '#f4ff9a'); glow(k, 0.25, () => blot(x, j, 2, 2, '#e8ff7a', true)) } else r(x, j, 2, 1, '#ffd3e0') }
  },
}
/** Three basins, one over another. */
function fountain(k: Kit, x: number, y: number, a: number): void {
  const { r, blot, soft } = k, tall = a > 14 ? 33 : 25; soft(0.3, () => blot(x + 3, y + 2, a + 5, a * 0.42, '#1a1c48'))
  blot(x, y, a + 1, a * 0.36, STONE[3]); r(x - a, y - 6, a * 2 + 1, 6, STONE[1]); r(x - a, y - 6, a * 0.5, 6, STONE[0]); r(x + a * 0.5, y - 6, a * 0.5 + 1, 6, STONE[2]); blot(x, y - 1, a, a * 0.3, STONE[1]); for (let i = -a + 3; i < a; i += 5) r(x + i, y - 5, 1, 7, STONE[2])
  blot(x, y - 6, a + 1, a * 0.32, STONE[0]); blot(x, y - 6, a - 1, a * 0.24, '#2f7fae'); blot(x - 1, y - 6, a - 4, a * 0.14, '#7fd0e6')
  r(x - 2, y - tall + 6, 5, tall - 12, STONE[1]); r(x - 2, y - tall + 6, 2, tall - 12, STONE[0]); r(x + 2, y - tall + 6, 1, tall - 12, STONE[3])
  const m = y - Math.round(tall * 0.55); blot(x, m, a * 0.58, 3, STONE[2]); blot(x, m - 1, a * 0.58, 2, STONE[0]); blot(x, m - 1, a * 0.46, 1, '#5fb4d6'); blot(x, y - tall + 4, 3, 2, STONE[1]); r(x - 1, y - tall, 3, 3, '#f0c95a'); r(x - 1, y - tall, 1, 2, '#fff2b0')
}
