// What stands on the ground you walk, drawn in code: trees of every kind, tall grass, rock, houses, a signpost. Original art. Light comes from the upper left.
import type { Biome } from '../../../core/trips.ts'
import { Pix, blend, grain, hex, type Rgb } from './pix.ts'

type Tones = readonly [string, string, string, string, string] // light to dark, the last one the line round it
const LEAF: Record<'oak' | 'blossom' | 'gold' | 'swamp' | 'dusk', Tones> = {
  oak: ['#a6e05a', '#62bc4a', '#3a9446', '#22693d', '#123f30'], blossom: ['#ffe3ee', '#ffb0cd', '#ef7fae', '#b9517f', '#6b2a55'], gold: ['#e9e27a', '#bcbc48', '#8d9638', '#5e6f31', '#374225'],
  swamp: ['#86a866', '#5c8453', '#3f6549', '#2a483d', '#182c2d'], dusk: ['#a99ad0', '#7f70ad', '#5c5089', '#3f3766', '#251f42'],
}
const ball = (p: Pix, cx: number, cy: number, a: number, b: number, t: Tones, seed: number): void => {
  const c = t.map(hex)
  for (let y = Math.floor(cy - b); y <= cy + b; y++) for (let x = Math.floor(cx - a); x <= cx + a; x++) {
    const u = (x - cx) / a, v = (y - cy) / b, r = u * u + v * v, lump = Math.sin((Math.atan2(v, u) + seed) * 7) * 0.07
    if (r > 1 + lump) continue
    // leaves lie in small overlapping scales, lit on their upper left edges
    const row = Math.floor((y + 40) / 3), i = (x + (row % 2) * 2 + 40) % 4, j = (y + 40) % 3, scale = i === 0 ? 0.1 : j === 2 ? 0.16 : j === 0 && i === 2 ? -0.16 : 0, s = u * 0.36 + v * 0.72 + scale + (r > 0.72 ? (u + v > 0 ? 0.2 : -0.04) : 0)
    p.set(x, y, c[s < -0.44 ? 0 : s < -0.02 ? 1 : s < 0.52 ? 2 : 3])
  }
}
const shade = (p: Pix, cx: number, y: number, a: number): void => { for (let j = -2; j <= 2; j++) for (let i = -a; i <= a; i++) if ((i / a) ** 2 + (j / 2.6) ** 2 <= 1) p.set(cx + i, y + j, 0x55201408) }
function cell(x: number, y: number, k: number, s: number): [number, number, number, number] { const u = x / s, v = y / (s * 0.8), i = Math.floor(u), j = Math.floor(v); let best = 9, who = 0, dx = 0, dy = 0; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const px = i + a + grain(i + a, j + b, k), py = j + b + grain(i + a, j + b, k + 1), d = Math.hypot(u - px, v - py); if (d < best) { best = d; who = grain(i + a, j + b, k + 2); dx = u - px; dy = v - py } } return [best, who, dx, dy] }
/** Rounded masses of leaves, back to front, each leaf taking the light by itself. */
function foliage(p: Pix, blobs: readonly (readonly [number, number, number, number])[], tones: readonly string[], k: number, size = 3.6): void {
  const c = tones.map(hex)
  for (const [cx, cy, a, b] of blobs) for (let y = Math.floor(cy - b - 2); y <= cy + b + 2; y++) for (let x = Math.floor(cx - a - 2); x <= cx + a + 2; x++) {
    const u = (x - cx) / a, v = (y - cy) / b, [, who, dx, dy] = cell(x + 60, y + 60, k, size), r = Math.hypot(u, v) + (who - 0.5) * 0.24; if (r > 1) continue
    const lit = 0.5 - (u * 0.55 + v * 0.8) * 0.42 + (who - 0.5) * 0.3 - (dx + dy) * 0.26 - Math.max(0, r - 0.72) * (v > 0 ? 1.1 : 0.2); p.set(x, y, c[Math.max(0, Math.min(5, Math.floor(lit * 6)))])
  }
}
/** Dark to light, for leaves that take the light one by one. */
const CROWN = {
  oak: ['#0f3a3a', '#1a5a40', '#2c7d46', '#4fa24a', '#86c94f', '#cdee72'], deep: ['#0c2f3a', '#144a42', '#1f6846', '#35864a', '#5fa94e', '#a3d162'], lime: ['#1c4a34', '#2f7038', '#4c9640', '#7bbb48', '#b2da58', '#ecf68c'], rose: ['#5a2350', '#8f3a6c', '#c85a86', '#ee8aa8', '#ffb9c8', '#ffe6e4'],
  gold: ['#5a3220', '#8f5228', '#c67c34', '#e8a744', '#fbd068', '#fff2a8'], swamp: ['#16302e', '#24473a', '#3a6444', '#567f4e', '#7ea25e', '#b2c983'], dusk: ['#231c42', '#3a2f63', '#574a88', '#7a6bab', '#a294cd', '#d3c8ee'],
} as const
/** A broad tree is 46 by 60; it stands on two tiles by two and leans over its neighbours, its feet on the last row but two. */
function broad(kind: keyof typeof CROWN, k: number): Pix {
  const p = new Pix(46, 60), j = (n: number) => (grain(k, n, 77) - 0.5) * 5
  for (let y = 38; y < 57; y++) { const w = 3 + Math.max(0, y - 51) * 0.6; for (let x = -Math.ceil(w); x <= w; x++) p.set(23 + x, y, hex(x < -w * 0.4 ? '#a87850' : x < w * 0.4 ? '#7d5238' : '#4d2f2c')) }
  foliage(p, [[23, 31 + j(1), 19, 13], [11 + j(2), 27, 11, 10], [35 + j(3), 27, 11, 10], [23 + j(4), 21, 16, 12], [16 + j(5), 13, 11, 9], [30 + j(6), 14, 11, 9], [23, 9 + j(7) * 0.4, 9, 7]], CROWN[kind], 100 + k * 7)
  p.edge(hex(CROWN[kind][0])); return p
}
function pine(t: Tones, snow: boolean): Pix {
  const p = new Pix(34, 46), c = t.map(hex); p.box(15, 36, 4, 7, hex('#6d4a35')).box(15, 36, 1, 7, hex('#96694a'))
  for (const [top, foot, a] of [[22, 38, 14], [13, 29, 11.5], [4, 20, 9]]) for (let y = top; y <= foot; y++) {
    const k = (y - top) / (foot - top), w = a * (0.16 + 0.84 * k)
    for (let x = Math.ceil(17 - w); x <= 17 + w; x++) { const u = (x - 17) / Math.max(1, w), hang = y > foot - 2 && (x + top) % 4 === 0; if (hang) continue; let q = u < -0.35 ? 1 : u < 0.3 ? 2 : 3; if ((x + y * 2) % 5 === 0) q = Math.min(3, q + 1); if ((x * 2 + y) % 7 === 0 && u < 0.2) q = Math.max(0, q - 1); p.set(x, y, k > 0.82 ? c[3] : c[q]); if (snow && k < 0.62 - Math.abs(u) * 0.12 + ((x * 3 + top) % 5) * 0.05) p.set(x, y, hex(u < 0.1 ? '#ffffff' : u < 0.55 ? '#dfeafa' : '#a9bede')) }
  }
  p.edge(c[4]); return p
}
function palm(): Pix {
  const p = new Pix(38, 46); for (let j = 0; j < 27; j++) { const x = 17 + Math.round(Math.sin(j / 15) * 3); p.box(x, 16 + j, 5, 1, hex(j % 4 === 3 ? '#8a5f38' : '#c0905a')); p.set(x, 16 + j, hex('#e2b77c')); p.set(x + 4, 16 + j, hex('#7c5231')) }
  const c = LEAF.oak.map(hex)
  for (const [dx, dy, len, side] of [[-1, 0.5, 15, 0], [1, 0.5, 15, 1], [-0.95, -0.3, 15, 0], [0.95, -0.3, 15, 1], [-0.55, -0.75, 12, 0], [0.6, -0.75, 12, 1], [-0.45, 0.9, 11, 0], [0.5, 0.9, 11, 1]] as const) for (let i = 0; i < len; i++) { const k = i / len, x = 19 + dx * i, y = 14 + dy * i + k * k * 7, w = Math.round(3.6 * Math.sin(Math.PI * (0.15 + k * 0.85))); for (let q = -w; q <= w; q++) if (!(q > 0 && i % 3 === 0)) p.set(Math.round(x), Math.round(y + q * 0.8), c[q < -1 ? (side ? 1 : 0) : q <= 0 ? 1 : q < 2 ? 2 : 3]) }
  p.box(16, 15, 3, 3, hex('#8a5a34')).box(20, 16, 3, 3, hex('#6e4526')); p.edge(hex('#1b4030')); return p
}
export const TREES: Partial<Record<Biome, Pix[]>> = {}
export function treesOf(b: Biome): Pix[] {
  return (TREES[b] ??= b === 'flowers' ? [broad('rose', 1), broad('oak', 2), broad('rose', 4)] : b === 'shore' ? [palm()] : b === 'plain' ? [broad('gold', 2), broad('oak', 5)] : b === 'marsh' ? [broad('swamp', 1), pine(LEAF.swamp, false)] : b === 'snow' ? [pine(['#9fc4c4', '#6d9ba6', '#4a7689', '#33566f', '#1d3352'], true)] : b === 'ruins' ? [broad('dusk', 3)] : b === 'cliff' || b === 'pass' ? [pine(['#8fd07a', '#58a964', '#37845a', '#235d4b', '#143a36'], false)] : [broad('oak', 1), broad('oak', 3)])
}
/** A low bush, one tile, where a whole tree has no room. */
export function bush(b: Biome): Pix { const p = new Pix(18, 18), t = b === 'flowers' ? LEAF.blossom : b === 'plain' ? LEAF.gold : b === 'marsh' ? LEAF.swamp : b === 'snow' ? (['#ffffff', '#dfeafa', '#a9bede', '#6d86b0', '#33466f'] as Tones) : b === 'ruins' ? LEAF.dusk : LEAF.oak; ball(p, 9, 10, 7.6, 6.6, t, 2); p.edge(hex(t[4])); return p }

const BLADE: Record<string, Tones> = {
  meadow: ['#b9ee62', '#6fce4b', '#3da548', '#23783c', '#155033'], plain: ['#f2ec86', '#d6cd55', '#aaa53c', '#7c7c30', '#525527'], marsh: ['#a9c96b', '#75a056', '#4f7a49', '#35583c', '#213c30'], shore: ['#dcec8e', '#a4cc62', '#6fa552', '#4b7d45', '#305636'],
  canyon: ['#f6d592', '#dba65b', '#b57c3f', '#87572f', '#5a3825'], volcano: ['#ff9a4a', '#c2543a', '#7e3a3c', '#53292f', '#331b25'], snow: ['#ffffff', '#cfe0f4', '#9ab4d8', '#6c87b4', '#475e8c'], cave: ['#a8d0b4', '#6d9d8c', '#4c7571', '#345455', '#22393e'], steel: ['#c5d2bc', '#93a592', '#6c7d70', '#4c5a54', '#333e3d'], ruins: ['#c9b4ea', '#9a82c4', '#71609c', '#4f4374', '#332a50'],
}
const bladeOf = (b: Biome): Tones => BLADE[b] ?? BLADE.meadow
/** One tile of tall grass; `lean` -1, 0 or 1 as the wind has it. */
export function grassTile(b: Biome, lean: number): Pix {
  const p = new Pix(16, 16), c = bladeOf(b).map(hex)
  for (const [ox, oy] of [[0, 0], [8, 0], [4, 5], [12, 5], [-4, 5], [0, 10], [8, 10]]) {
    for (const [i, h, q] of [[1, 4, 2], [2, 6, 1], [3, 8, 0], [4, 8, 1], [5, 6, 2], [6, 4, 3]]) for (let j = 0; j < h; j++) { const x = ox + i + (j > h - 3 ? lean : 0) + (j > h - 3 ? (i < 3 ? -1 : i > 4 ? 1 : 0) : 0), y = oy + 7 - j; if (y >= 0 && y < 16 && x >= 0 && x < 16) p.set(x, y, j < 2 ? c[3] : c[q]) }
    for (let i = 1; i < 7; i++) if (oy + 8 < 16) p.set(ox + i, oy + 8, c[4])
  }
  return p
}
/** The front of it, over whoever is wading through. */
export function grassFront(b: Biome): Pix { const p = grassTile(b, 0), q = new Pix(16, 16); for (let y = 9; y < 16; y++) for (let x = 0; x < 16; x++) q.set(x, y, p.get(x, y)); return q }
const PETALS: Partial<Record<Biome, string[]>> = { meadow: ['#ffffff', '#ffe066', '#ff9ab8'], flowers: ['#ff7fb0', '#ffffff', '#c79bff', '#ffd84f'], shore: ['#ffffff', '#ffb27a'], plain: ['#ffd84f', '#fff2b0'], marsh: ['#cfe07a', '#b58ad6'], snow: ['#bfe0ff', '#ffffff'], ruins: ['#d8c4ff', '#8ff0e0'], cliff: ['#ffffff', '#9fc4ff'], pass: ['#ffffff', '#ffd9a0'] }
export function bloomTile(b: Biome, k: number, up: number): Pix {
  const p = new Pix(16, 16), of = PETALS[b]
  if (!of) { for (const [x, y, w] of [[3, 5, 4], [10, 10, 3], [5, 12, 2]]) { p.box(x, y, w, 2, hex('#6b5f58')).box(x, y - 1, w - 1, 1, hex('#b3a698')).box(x, y + 2, w + 1, 1, hex('#3d3438')) } return p }
  const stem = hex(bladeOf(b)[3])
  for (const [i, [x, y]] of ([[3, 4], [11, 3], [7, 9], [13, 11], [2, 12]] as const).entries()) { if ((i + k) % 5 === 4) continue; const c = hex(of[(i + k) % of.length]), d = blend(c, hex('#5a2a60'), 0.28), t = y - ((i + up) % 2); p.box(x, t + 2, 1, 2, stem); p.set(x - 1, t, c); p.set(x + 1, t, d); p.set(x, t - 1, c); p.set(x, t + 1, d); p.set(x, t, hex('#ffcf3a')) }
  return p
}

export interface Rock { top: Rgb; lit: Rgb; body: Rgb; dark: Rgb; deep: Rgb; line: Rgb }
const rock = (a: string[]): Rock => { const [top, lit, body, dark, deep, line] = a.map(hex); return { top, lit, body, dark, deep, line } }
export const ROCK: Partial<Record<Biome, Rock>> = {
  canyon: rock(['#e2ab6c', '#f7cf95', '#cd8a50', '#a5653a', '#7d472d', '#4c2a22']), cliff: rock(['#8fcf74', '#c3cbd8', '#98a2b6', '#737d95', '#535c76', '#2d3450']), steel: rock(['#8f99aa', '#ccd5e2', '#8892a6', '#646e84', '#474f66', '#262b40']), ruins: rock(['#8d84a8', '#cfc6e4', '#9f95bb', '#766c95', '#544b72', '#2d2648']),
  cave: rock(['#8b7a69', '#bda78f', '#8a7663', '#66554a', '#483b38', '#271f26']), volcano: rock(['#6d5350', '#a07a6e', '#70504c', '#513837', '#382629', '#1d1219']), pass: rock(['#9aa38f', '#d7dbd6', '#9da3a0', '#737a7f', '#525a66', '#2a3044']),
}
/** The face of a cliff, 32 by 32, two tiles down from its lip: blocks that lean on each other. */
export function cliffFace(r: Rock, seed: number, brick: boolean): Pix {
  const p = new Pix(32, 32)
  for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
    if (brick) { const row = Math.floor(y / 6), i = (x + (row % 2) * 6) % 12, j = y % 6; p.set(x, y, j === 5 || i === 11 ? r.deep : j === 0 || i === 0 ? r.lit : grain(x, y, seed) > 0.9 ? r.dark : y > 24 ? r.dark : r.body); continue }
    const row = Math.floor((y + 3) / 11), w = 11 + ((row * 5 + seed) % 3), sh = row * 5 + seed * 3, i = (x + sh) % w, j = (y + 3) % 11, cut = i === w - 1 || (j === 10 && i > 0) || (j === 0 && (i === 0 || i === w - 2))
    p.set(x, y, cut ? r.deep : j < 2 || (i < 2 && j < 8) ? r.lit : i > w - 4 || j > 7 ? r.dark : r.body)
  }
  for (let x = 0; x < 32; x++) { p.set(x, 0, r.line); p.dim(x, 1, r.deep, 0.5); p.set(x, 31, r.line); p.dim(x, 30, r.deep, 0.7); p.dim(x, 29, r.deep, 0.35) }
  return p
}
export function boulder(r: Rock): Pix { const p = new Pix(18, 18); for (let y = 0; y < 13; y++) for (let x = 0; x < 16; x++) { const u = (x - 7.5) / 8, v = (y - 7) / 6.6, q = u * u + v * v; if (q < 1) p.set(x + 1, y + 2, u * 0.7 + v < -0.5 ? r.lit : u * 0.6 + v < 0.25 ? r.body : r.dark) } p.edge(r.line); return p }

const mixOf = (a: string, b: string, t: number): Rgb => blend(hex(a), hex(b), t)
/** A house, 80 wide and 74 high: five tiles, its door in the middle of the last row. */
export function house(roof: string, k: number): Pix {
  const p = new Pix(82, 76), wall = [hex('#fff4d8'), hex('#eed9b0'), hex('#cfb286')], ink = hex('#33263c'), r = [mixOf(roof, '#ffffff', 0.45), mixOf(roof, '#ffffff', 0.16), hex(roof), mixOf(roof, '#1c1440', 0.28), mixOf(roof, '#1c1440', 0.5)]
  p.box(6, 38, 70, 36, wall[1]); for (let y = 38; y < 74; y++) for (let x = 6; x < 76; x++) if ((y - 38) % 6 === 5) p.set(x, y, wall[2]); p.box(6, 38, 3, 36, wall[0]).box(72, 38, 4, 36, wall[2]).box(6, 38, 70, 4, mixOf('#cfb286', '#4b3550', 0.4)); p.box(6, 69, 70, 5, hex('#a8968e')).box(6, 69, 70, 1, hex('#d5c6b8'))
  // the roof, tile over tile, wider at the eaves
  for (let y = 4; y < 42; y++) { const w = 27 + Math.min(12, (y - 4) * 0.42), row = Math.floor((y - 4) / 5), j = (y - 4) % 5; for (let x = Math.ceil(41 - w); x < 41 + w; x++) { const i = (x + (row % 2) * 4) % 8, u = (x - 41) / w; p.set(x, y, j === 4 ? r[3] : i === 0 ? r[3] : j === 0 && i < 5 ? r[u < 0.2 ? 0 : 1] : u < -0.45 ? r[1] : u > 0.55 ? r[3] : r[2]) } }
  p.box(12, 2, 58, 3, r[0]).box(12, 4, 58, 1, r[3]); p.box(2, 41, 78, 2, r[4])
  if (k % 2) { p.box(57, 0, 9, 12, hex('#b9654d')).box(57, 0, 3, 12, hex('#dc8d6e')).box(56, 0, 11, 3, hex('#7a3f3a')) }
  const win = (x: number, y: number): void => { p.box(x - 1, y - 1, 15, 13, hex('#8a5a3c')).box(x, y, 13, 11, hex('#6fc0ec')).box(x, y, 13, 4, hex('#b4e6fb')).box(x + 6, y, 1, 11, hex('#fff4d8')).box(x, y + 5, 13, 1, hex('#fff4d8')).box(x - 2, y + 12, 17, 2, hex('#a8714a')); for (let i = 0; i < 6; i++) p.box(x - 1 + i * 3, y + 10, 2, 2, hex(['#ff7fa0', '#ffd84f', '#ffffff'][(i + k) % 3])) }
  win(13, 49); win(56, 49)
  p.box(32, 46, 18, 28, hex('#5f3a2a')).box(34, 48, 14, 26, hex('#a8643c')).box(34, 48, 4, 26, hex('#c98352')).box(46, 48, 2, 26, hex('#7c452c')).box(36, 51, 10, 7, hex('#8fd0ee')).box(36, 51, 10, 2, hex('#d5f3ff')).box(44, 62, 2, 2, hex('#ffd84f')); p.box(30, 44, 22, 3, r[2]).box(30, 44, 22, 1, r[0]).box(30, 47, 22, 1, r[4])
  p.edge(ink); return p
}
export function signpost(): Pix { return new Pix(18, 20).rows(['................', '.wwwwwwwwwwwwww.', '.wbbbbbbbbbbbbd.', '.wbllbllblllbbd.', '.wbbbbbbbbbbbbd.', '.wblllbblbllbbd.', '.wbbbbbbbbbbbbd.', '.dddddddddddddd.', '......wpd.......', '......wpd.......', '......wpd.......', '......wpd.......', '.....ggpdgg.....'], { w: '#f2c98a', b: '#c98f55', d: '#7c4f31', l: '#6b4028', p: '#a8703f', g: '#3f8f48' }, 1, 2).edge(hex('#33213a')) }
export { shade }
