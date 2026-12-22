// The keepsakes as objects, drawn on the room's own pixel grid: one pixel here is one pixel of the room. Each is painted once and kept.
import { readBadge } from '../../core/room.ts'
import { badgeArt, still } from '../lib/art.ts'

type Put = (x: number, y: number, w: number, h: number, c: string) => void
interface Pad { w: number; h: number; a: string[]; r: Put; o: (x: number, y: number, a: number, b: number, c: string) => void; l: (x: number, y: number, to: number, down: number, c: string, thick?: number) => void }
function pad(w: number, h: number): Pad {
  const a = Array<string>(w * h).fill('')
  const r: Put = (x, y, p, q, c) => { for (let j = Math.round(y); j < Math.round(y + q); j++) for (let i = Math.round(x); i < Math.round(x + p); i++) if (i >= 0 && j >= 0 && i < w && j < h) a[j * w + i] = c }
  return {
    w, h, a, r,
    o: (x, y, p, q, c) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (((i - x) / (p + 0.35)) ** 2 + ((j - y) / (q + 0.35)) ** 2 <= 1) a[j * w + i] = c },
    l: (x, y, to, down, c, thick = 1) => { const n = Math.max(Math.abs(to - x), Math.abs(down - y), 1); for (let i = 0; i <= n; i++) r(x + ((to - x) * i) / n, y + ((down - y) * i) / n, thick, thick, c) },
  }
}
const INK = '#2a1a33', GOLD = ['#fff3b8', '#ffd45c', '#eaa030', '#a8601f'], WOOD = ['#e2a466', '#b9743f', '#8a4c30', '#5c2f2a'], IRON = ['#d5dde8', '#97a5bb', '#647089', '#3f4660']
/** Every edge of what was drawn gets one dark pixel outside it, as the sprites have. */
function edged(p: Pad): Pad {
  const { w, h, a } = p, b = [...a], at = (x: number, y: number) => (x < 0 || y < 0 || x >= w || y >= h ? '' : a[y * w + x])
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!at(x, y) && (at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1))) b[y * w + x] = INK
  p.a.splice(0, a.length, ...b)
  return p
}
const HALL: Record<string, [string, string, string, (p: Pad) => void]> = {
  tower: ['#7d5bd0', '#a98cf0', '#4d3596', (p) => { p.r(10, 6, 4, 11, GOLD[1]); p.r(9, 5, 6, 2, GOLD[0]); p.r(8, 16, 8, 2, GOLD[2]); p.r(11, 8, 2, 2, INK); p.r(11, 12, 2, 2, INK) }],
  factory: ['#4f7a96', '#83b4cc', '#2f4f6b', (p) => { p.r(8, 9, 8, 6, GOLD[1]); p.r(10, 7, 4, 10, GOLD[1]); p.r(8, 9, 3, 2, GOLD[0]); p.r(11, 11, 2, 2, INK) }],
  dome: ['#c8506a', '#f08c98', '#8a2c50', (p) => { p.o(12, 13, 5, 5, GOLD[1]); p.r(6, 14, 13, 5, '#c8506a'); p.r(7, 14, 11, 2, GOLD[2]); p.r(9, 10, 2, 2, GOLD[0]); p.r(12, 6, 1, 3, GOLD[0]) }],
  arena: ['#c8622e', '#f59a55', '#853a1f', (p) => { p.l(8, 7, 15, 15, GOLD[1], 2); p.l(15, 7, 8, 15, GOLD[0], 2); p.r(7, 14, 3, 2, GOLD[2]); p.r(15, 14, 3, 2, GOLD[2]) }],
  palace: ['#3d8f5a', '#76c987', '#225c42', (p) => { p.r(8, 12, 9, 4, GOLD[1]); for (const x of [8, 12, 16]) p.r(x, 8, 1, 4, GOLD[0]); p.r(10, 10, 1, 2, GOLD[1]); p.r(14, 10, 1, 2, GOLD[1]); p.r(8, 15, 9, 1, GOLD[2]) }],
  pike: ['#2f7f8c', '#67bfc4', '#1d4f63', (p) => { p.r(8, 7, 8, 2, GOLD[1]); p.r(8, 9, 2, 2, GOLD[1]); p.r(8, 11, 8, 2, GOLD[1]); p.r(14, 13, 2, 2, GOLD[2]); p.r(8, 15, 8, 2, GOLD[2]); p.r(14, 7, 1, 1, INK) }],
  pyramid: ['#b08a2e', '#e6c45e', '#73551d', (p) => { for (let j = 0; j < 9; j++) { p.r(12 - j * 0.7, 7 + j, 1 + j * 1.4, 1, GOLD[0]); p.r(12, 7 + j, 1 + j * 0.7, 1, GOLD[2]) } }],
}
const DRAW: Record<string, () => Pad> = {
  /** the cracked half of an egg, in a little straw */
  shell: () => { const p = pad(27, 22); for (let i = 0; i < 12; i++) p.l(1 + i * 2, 20 - (i % 2), 4 + i * 1.8, 16 + (i % 3), i % 3 ? '#e2b24e' : '#a9752f'); p.o(12, 10, 9, 9, '#efdcae'); p.o(11, 9, 8, 8, '#fff6dc'); p.r(18, 9, 3, 7, '#d3b57c'); p.r(0, 0, 27, 5, ''); for (let x = 0; x < 27; x++) { const t = Math.abs((x % 6) - 3); p.r(x, 5, 1, 1 + t, ''); if (x > 3 && x < 21) p.r(x, 6 + t, 1, 1, '#c9a468') } p.r(5, 12, 4, 3, '#5fb893'); p.r(6, 11, 2, 1, '#5fb893'); p.r(13, 13, 4, 3, '#5fb893'); p.r(14, 12, 2, 1, '#8fdcb8'); p.r(6, 12, 1, 1, '#8fdcb8'); p.r(2, 18, 22, 2, '#cf9a3c'); for (let i = 0; i < 7; i++) p.r(2 + i * 3, 17 + (i % 2), 2, 1, '#f0cd74'); return edged(p) },
  chip: () => { const p = pad(22, 23); const c = (x: number, top: number, w: number, q: string[]) => { for (let j = top; j < 21; j++) { const n = Math.min(w, 1 + (j - top)); p.r(x - n / 2, j, n, 1, q[1]); p.r(x - n / 2, j, Math.max(1, n / 3), 1, q[0]); p.r(x + n / 2 - Math.max(1, n / 3), j, Math.max(1, n / 3), 1, q[2]) } }; c(5, 10, 5, ['#c9f4ff', '#6cc7f0', '#3a7fc4']); c(16, 7, 6, ['#ffe0f3', '#f58bc4', '#b0478f']); c(11, 2, 7, ['#fffbe0', '#ffd66e', '#e58f3c']); p.r(10, 6, 1, 7, '#ffffff'); p.r(3, 19, 16, 2, '#6d5a86'); p.r(3, 19, 16, 1, '#9c8ab4'); return edged(p) },
  /** a rosette that has been worn a good while */
  ribbon: () => { const p = pad(20, 25); p.l(6, 13, 3, 22, '#b32c4d', 4); p.l(10, 13, 13, 22, '#d8455f', 4); p.r(4, 22, 1, 2, ''); p.r(15, 22, 1, 2, ''); p.o(9, 8, 8, 7, '#d8455f'); p.o(8, 7, 7, 6, '#f1707c'); for (let i = 0; i < 10; i++) { const t = (i / 10) * 6.28; p.l(9, 8, 9 + Math.cos(t) * 8, 8 + Math.sin(t) * 7, '#b32c4d') } p.o(9, 8, 4, 4, GOLD[2]); p.o(9, 8, 3, 3, GOLD[1]); p.r(8, 6, 2, 1, GOLD[0]); p.r(8, 8, 3, 1, '#c8465c'); p.r(9, 7, 1, 3, '#c8465c'); return edged(p) },
  plate: () => { const p = pad(25, 25); p.o(12, 12, 11, 11, IRON[2]); p.o(11, 11, 10, 10, IRON[1]); p.o(12, 12, 9, 9, IRON[3]); p.o(12, 12, 8, 8, IRON[2]); p.o(11, 11, 7, 7, '#7785a0'); p.o(12, 12, 4, 4, IRON[1]); p.o(12, 12, 2, 2, INK); p.r(4, 5, 3, 1, IRON[0]); p.r(3, 7, 2, 1, IRON[0]); p.r(10, 5, 5, 1, '#e9d38c'); p.r(9, 19, 2, 1, '#e9d38c'); p.r(13, 19, 2, 1, '#e9d38c'); p.r(11, 9, 2, 1, '#ffffff'); return edged(p) },
  chalk: () => { const p = pad(24, 19); p.r(3, 6, 14, 11, '#dfe7f2'); p.r(3, 6, 14, 2, '#ffffff'); for (let i = 0; i < 4; i++) p.r(4 + i, 5 - i, 14, 1, i === 3 ? '#ffffff' : '#f4f7fc'); for (let i = 0; i < 4; i++) p.r(17 + i, 6 - i, 1, 11, '#a9b8d0'); p.r(3, 10, 14, 7, '#4a8f9c'); p.r(3, 10, 14, 1, '#7cc4c8'); for (let i = 0; i < 4; i++) p.r(17 + i, 10 - i, 1, 7, '#2f6476'); p.r(6, 12, 8, 3, '#eaf6f2'); p.r(8, 13, 4, 1, '#4a8f9c'); p.r(3, 9, 3, 1, '#b8c6dc'); p.r(12, 9, 4, 2, '#dfe7f2'); p.r(1, 16, 2, 1, '#ffffff'); p.r(21, 16, 2, 1, '#eef2fa'); return edged(p) },
  flute: () => { const p = pad(28, 17); for (const x of [6, 20]) { p.r(x, 9, 3, 6, WOOD[2]); p.r(x - 1, 14, 5, 2, WOOD[1]); p.r(x - 1, 8, 1, 2, WOOD[2]); p.r(x + 3, 8, 1, 2, WOOD[2]) } p.l(1, 9, 25, 4, WOOD[1], 3); p.l(1, 9, 25, 4, WOOD[0], 1); p.l(2, 11, 26, 6, WOOD[2], 1); for (const x of [10, 13, 16, 19]) p.r(x, 9 - Math.round((x * 5) / 25), 1, 1, INK); p.r(4, 8, 2, 4, '#4aa39a'); p.r(22, 4, 2, 4, '#d8455f'); return edged(p) },
  pick: () => { const p = pad(20, 23); for (let j = 0; j < 15; j++) { const n = j < 4 ? 6 + Math.min(j, 3) : 9 - (j - 3) * 0.72; p.r(10 - n, 2 + j, n * 2, 1, '#c2602c') } for (let j = 0; j < 10; j++) p.r(4 + j * 0.45, 3 + j, 5 - j * 0.3, 1, '#ec9a4e'); p.r(5, 3, 4, 1, '#ffd9a0'); p.r(12, 5, 3, 3, '#84351f'); p.r(9, 9, 3, 3, '#84351f'); p.r(13, 10, 2, 2, '#84351f'); p.r(3, 18, 14, 3, WOOD[1]); p.r(3, 18, 14, 1, WOOD[0]); p.r(8, 16, 4, 2, WOOD[2]); return edged(p) },
  /** the boots the laces came off */
  laces: () => { const p = pad(29, 22), boot = (x: number, y: number, c: string[]) => { const q = pad(29, 22); q.r(x, y, 7, 11, c[1]); q.r(x, y, 2, 11, c[2]); q.r(x + 7, y + 6, 6, 5, c[1]); q.r(x + 11, y + 6, 2, 1, ''); q.r(x + 6, y + 5, 3, 2, c[1]); q.r(x + 8, y + 7, 4, 1, c[0]); q.r(x - 1, y - 1, 9, 2, c[0]); q.r(x, y + 11, 13, 2, '#5b3a48'); for (let i = 0; i < 3; i++) q.r(x + 4, y + 2 + i * 2, 3, 1, '#fff3d0'); q.r(x + 7, y + 1, 2, 1, '#fff3d0'); q.r(x + 8, y + 2, 1, 3, '#fff3d0'); edged(q).a.forEach((v, i) => { if (v) p.a[i] = v }) }; boot(14, 4, ['#8a5a4e', '#6d4144', '#4d2c38']); boot(3, 7, ['#e09a5a', '#b56c40', '#83472f']); return p },
  feather: () => { const p = pad(21, 27); p.r(5, 17, 11, 8, '#3a4a86'); p.r(6, 18, 3, 6, '#6f86c8'); p.r(5, 24, 11, 1, '#232c5a'); p.r(7, 15, 7, 2, '#53659f'); for (let j = 0; j < 14; j++) { const n = j < 3 ? j + 1 : j < 9 ? 4 : 13 - j + 1, x = 15 - j * 0.42; p.r(x - n, 1 + j, n, 1, '#5fc6d8'); p.r(x, 1 + j, Math.max(1, n - 1), 1, '#2f8fb4') } for (const j of [5, 8, 11]) p.r(11 - j * 0.42, 1 + j, 2, 1, '#cdf5f4'); p.l(15, 2, 10, 17, '#f4fbff'); return edged(p) },
  star: () => { const p = pad(24, 23); p.r(5, 19, 14, 3, WOOD[1]); p.r(5, 19, 14, 1, WOOD[0]); p.r(10, 16, 4, 3, WOOD[2]); const s = (c: string, k: number, dx = 0) => { for (let j = -8; j <= 8; j++) { const y = 9 + j, n = j < -2 ? (j + 9) * 0.45 : j < 2 ? 9 - Math.abs(j + 1) * 1.6 : 5 - (j - 2) * 0.1; p.r(12 + dx - n * k, y, n * 2 * k, 1, c) } }; s('#f7b83c', 1); s('#ffe27a', 0.66, -1); for (let j = 0; j < 4; j++) p.r(12 - j, 14 + j - 1, j * 2 + 1, 1, ''); p.r(9, 12, 6, 2, '#e58f2a'); p.r(9, 6, 3, 5, '#fffbe0'); p.r(16, 4, 2, 4, ''); p.r(15, 6, 1, 2, '#c97120'); return edged(p) },
  cup: () => { const p = pad(27, 27); p.r(7, 22, 13, 4, '#5b3a56'); p.r(7, 22, 13, 1, '#8c6180'); p.r(10, 23, 7, 2, GOLD[1]); p.r(12, 16, 3, 6, GOLD[2]); p.r(10, 20, 7, 2, GOLD[1]); p.o(4, 7, 3, 4, GOLD[2]); p.o(4, 7, 1, 2, ''); p.o(22, 7, 3, 4, GOLD[3]); p.o(22, 7, 1, 2, ''); for (let j = 0; j < 14; j++) { const n = j < 7 ? 8 : 8 - (j - 6) * 0.85; p.r(13.5 - n, 3 + j, n * 2, 1, GOLD[1]); p.r(13.5 - n, 3 + j, Math.max(1, n * 0.35), 1, GOLD[2]); p.r(13.5 + n * 0.45, 3 + j, n * 0.55, 1, GOLD[2]); p.r(13.5 + n * 0.8, 3 + j, Math.max(1, n * 0.2), 1, GOLD[3]) } p.r(5, 2, 17, 2, GOLD[0]); p.r(9, 5, 2, 7, GOLD[0]); p.r(13, 7, 2, 4, '#d8455f'); p.r(12, 8, 4, 2, '#d8455f'); return edged(p) },
  /** something bright, under glass */
  glint: () => { const p = pad(21, 26); p.o(10, 10, 8, 9, '#7ea6cc'); p.r(2, 10, 17, 11, '#7ea6cc'); p.o(10, 10, 7, 8, '#4c6f9e'); p.r(3, 10, 15, 11, '#4c6f9e'); p.r(1, 21, 19, 3, WOOD[1]); p.r(1, 21, 19, 1, WOOD[0]); p.r(9, 0, 3, 2, GOLD[1]); for (let j = -5; j <= 5; j++) { const n = 5 - Math.abs(j); p.r(10 - n * 0.7, 14 + j, 1 + n * 1.4, 1, j < 0 ? '#fff7c8' : '#ffd45c') } p.r(9, 12, 2, 2, '#ffffff'); p.r(14, 6, 1, 3, '#ffffff'); p.r(13, 7, 3, 1, '#ffffff'); p.r(5, 9, 1, 1, '#ffffff'); p.r(15, 17, 1, 1, '#fff7c8'); p.r(4, 6, 1, 8, '#d3ecff'); p.r(5, 4, 1, 2, '#d3ecff'); return edged(p) },
  map: () => { const p = pad(28, 22); for (let f = 0; f < 4; f++) { const x = 2 + f * 6, d = f % 2; for (let i = 0; i < 6; i++) { const y = 3 + (d ? 2 - i / 3 : i / 3); p.r(x + i, y + 1, 1, 13, d ? '#dcc083' : '#f6e4b0'); p.r(x + i, y + 13, 1, 1, '#b8924f') } } p.l(4, 14, 10, 9, '#6aa66c', 2); p.r(3, 7, 5, 3, '#8cc07e'); p.r(19, 12, 6, 3, '#7fb8d6'); for (const [x, y] of [[8, 13], [11, 11], [14, 11], [17, 9]]) p.r(x, y, 2, 1, '#a34836'); p.l(20, 6, 23, 9, '#d8313f'); p.l(23, 6, 20, 9, '#d8313f'); return edged(p) },
  'town-dewfall': () => { const p = pad(28, 17); p.o(13, 9, 12, 4, '#b7c6dc'); p.o(13, 8, 11, 3, '#f2f6fc'); p.o(13, 8, 8, 2, '#cfd9ea'); for (let j = 0; j < 5; j++) p.r(3 + j * 1.6, 10 + j, 21 - j * 3.2, 1, j < 1 ? '#dfe8f5' : '#8fa3c4'); for (let i = 0; i < 6; i++) p.r(4 + i * 4, 9 + (i > 0 && i < 5 ? 1 : 0), 2, 1, '#4f7fc0'); p.r(10, 7, 3, 1, '#b36a2e'); p.r(15, 8, 2, 1, '#d9973e'); p.l(18, 2, 24, 8, IRON[1], 2); p.r(17, 1, 3, 3, IRON[0]); return edged(p) },
  'town-halt': () => { const p = pad(28, 18); p.o(13, 13, 12, 3, '#6d4030'); p.o(13, 12, 12, 2, '#a86a3e'); p.o(13, 7, 7, 5, '#a86a3e'); p.r(6, 7, 15, 5, '#a86a3e'); p.o(11, 6, 4, 3, '#cf8f56'); p.r(6, 10, 15, 2, '#c93a44'); p.r(6, 10, 5, 1, '#f0747a'); p.r(12, 2, 3, 2, '#7c4a34'); p.r(20, 4, 1, 7, '#5fc6d8'); p.r(21, 3, 2, 5, '#a8eaf0'); p.r(3, 11, 6, 1, '#cf8f56'); return edged(p) },
  'town-gate': () => { const p = pad(21, 26); p.r(4, 21, 13, 3, IRON[3]); p.r(4, 21, 13, 1, IRON[2]); p.r(3, 8, 15, 13, '#4b2438'); p.r(5, 9, 11, 12, '#7c2f34'); p.o(10, 16, 4, 4, '#e8622e'); p.o(10, 17, 3, 3, '#ffb03e'); p.r(9, 15, 3, 4, '#fff0a0'); p.r(10, 10, 1, 4, '#ff8a3c'); p.r(7, 13, 1, 2, '#ff8a3c'); p.r(13, 12, 1, 2, '#ffb03e'); for (const x of [3, 10, 17]) p.r(x, 8, 1, 13, IRON[2]); p.r(2, 6, 17, 2, IRON[1]); p.r(2, 6, 17, 1, IRON[0]); p.r(5, 3, 11, 3, IRON[2]); p.r(8, 1, 5, 2, IRON[1]); return edged(p) },
}
for (const [id, [c, lit, dim, mark]] of Object.entries(HALL)) DRAW[`hall-${id}`] = () => {
  const p = pad(25, 26)
  for (let j = 0; j < 23; j++) { const n = j < 14 ? 10 : 10 - (j - 13) * 1.02; p.r(12.5 - n, 1 + j, n * 2, 1, WOOD[1]); p.r(12.5 - n, 1 + j, 1.5, 1, WOOD[0]); p.r(12.5 + n - 1.5, 1 + j, 1.5, 1, WOOD[2]) }
  p.r(2, 1, 21, 1, WOOD[0])
  for (let j = 0; j < 18; j++) { const n = j < 11 ? 8 : 8 - (j - 10) * 1.02; p.r(12.5 - n, 3 + j, n * 2, 1, c); p.r(12.5 - n, 3 + j, 1, 1, lit); p.r(12.5 + n - 1, 3 + j, 1, 1, dim) }
  p.r(4, 3, 17, 1, lit); mark(p)
  return edged(p)
}

const made = new Map<string, Promise<HTMLCanvasElement | null>>()
const load = (src: string) => new Promise<HTMLImageElement>((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src })
const canvasOf = (w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true })!; g.imageSmoothingEnabled = false; return [c, g] }
const stamp = (p: Pad): HTMLCanvasElement => { const [c, g] = canvasOf(p.w, p.h); p.a.forEach((x, i) => { if (x) { g.fillStyle = x; g.fillRect(i % p.w, Math.floor(i / p.w), 1, 1) } }); return c }
/** Cut to what is drawn, so its last row is what it stands on. */
export function cut(c: HTMLCanvasElement): HTMLCanvasElement {
  const { width: w, height: h } = c, d = c.getContext('2d', { willReadFrequently: true })!.getImageData(0, 0, w, h).data
  let l = w, t = h, r = -1, b = -1
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 90) { l = Math.min(l, x); r = Math.max(r, x); t = Math.min(t, y); b = Math.max(b, y) }
  if (r < 0) return c
  const [o, g] = canvasOf(r - l + 1, b - t + 1); g.drawImage(c, -l, -t); return o
}
/** A picture as it is in its file, cut to its edges. */
export const picture = (src: string): Promise<HTMLCanvasElement | null> => { let p = made.get(src); if (!p) made.set(src, (p = load(src).then((i) => { const [c, g] = canvasOf(i.naturalWidth, i.naturalHeight); g.drawImage(i, 0, 0); return cut(c) }).catch(() => { made.delete(src); return null }))); return p }
/** A badge by itself; one with no picture is an enamel pin. */
export async function badgePin(id: string): Promise<HTMLCanvasElement | null> {
  const b = readBadge(id), art = b && badgeArt(b.league, b.slot)
  if (!b) return null
  if (art) return picture(art)
  const q = pad(15, 15), c = ['#5aa9e8', '#e8705a', '#6cbf6a', '#b07ce0'][(b.slot + b.league) % 4]
  q.o(7, 7, 6, 6, GOLD[2]); q.o(7, 7, 5, 5, GOLD[0]); q.o(7, 7, 4, 4, c); q.r(4, 4, 3, 2, '#ffffff'); if (b.slot % 2) q.r(7, 3, 1, 9, GOLD[1]); else q.r(3, 7, 9, 1, GOLD[1])
  return stamp(edged(q))
}
async function build(id: string, form?: string): Promise<HTMLCanvasElement | null> {
  const b = readBadge(id)
  if (b) {
    // a badge sits in the lid of a small velvet box
    const p = pad(24, 25), i = await badgePin(id)
    p.r(2, 1, 20, 17, '#6b3a52'); p.r(3, 2, 18, 15, '#33264f'); p.r(3, 2, 18, 2, '#231a3c'); p.r(3, 15, 18, 2, '#4a3970')
    p.r(1, 18, 22, 5, '#8a4a5e'); p.r(1, 18, 22, 1, '#c98a8c'); p.r(1, 22, 22, 1, '#5a2d46'); p.r(10, 18, 4, 2, GOLD[1])
    const c = stamp(edged(p))
    if (i) c.getContext('2d')!.drawImage(i, Math.round(12 - i.width / 2), Math.round(9.5 - i.height / 2))
    return cut(c)
  }
  if (id === 'photo' && form) {
    const p = pad(30, 29); p.r(1, 1, 27, 23, GOLD[2]); p.r(1, 1, 27, 1, GOLD[0]); p.r(1, 1, 1, 23, GOLD[1]); p.r(27, 1, 1, 23, GOLD[3]); p.r(3, 3, 23, 19, '#4a4a94'); p.r(3, 3, 23, 6, '#7d6fc0'); p.r(3, 16, 23, 6, '#2f3a6e'); p.r(6, 24, 3, 3, WOOD[2]); p.r(20, 24, 3, 3, WOOD[2])
    const c = stamp(edged(p)), g = c.getContext('2d')!, i = await picture(still(form))
    if (i) {
      const k = Math.min(21 / i.width, 18 / i.height), w = Math.round(i.width * k), h = Math.round(i.height * k), [s, q] = canvasOf(w, h)
      q.imageSmoothingEnabled = true; q.imageSmoothingQuality = 'high'; q.drawImage(i, 0, 0, w, h)
      const d = q.getImageData(0, 0, w, h); for (let n = 3; n < d.data.length; n += 4) d.data[n] = d.data[n] > 110 ? 255 : 0; q.putImageData(d, 0, 0)
      g.drawImage(s, Math.round(14.5 - w / 2), 22 - h)
    }
    return cut(c)
  }
  if (id === 'start') return picture('/sprites/items/poke-ball.png')
  return DRAW[id] ? cut(stamp(DRAW[id]())) : null
}
export const thingArt = (id: string, form?: string): Promise<HTMLCanvasElement | null> => { const key = `${id}|${form ?? ''}`; let p = made.get(key); if (!p) made.set(key, (p = build(id, form))); return p }
export const allDrawn = (): string[] => ['start', ...Object.keys(DRAW)]
