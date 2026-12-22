// What is outside the window of your room, one picture for each look: `still` is painted once and kept, `move` over it four times a second.
import { mix } from '../screens/stage.ts'
import { scatter } from './scenes/kit.ts'
import { sunrise } from './sunrise.ts'
import type { Ctx } from '../screens/stage.ts'

type Put = (x: number, y: number, w: number, h: number, c: string) => void
const brush = (g: Ctx): Put => (x, y, w, h, c) => { if (w > 0 && h > 0) { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))) } }
const disc = (r: Put, x: number, y: number, a: number, b: number, c: string) => { for (let j = -b; j <= b; j++) { const n = Math.round(a * Math.sqrt(1 - (j * j) / ((b + 0.4) * (b + 0.4)))); r(x - n, y + j, n * 2 + 1, 1, c) } }
const bands = (r: Put, w: number, h: number, c: string[]) => { const t = h / c.length; c.forEach((q, i) => { r(0, i * t, w, t + 1, q); if (i) for (let x = i % 2; x < w; x += 4) r(x, i * t - 1, 2, 1, q) }) }
const cloud = (r: Put, x: number, y: number, k: number, c: [string, string]) => { disc(r, x, y, 9 * k, 3 * k, c[1]); disc(r, x - 4 * k, y - 2 * k, 5 * k, 3 * k, c[0]); disc(r, x + 3 * k, y - 3 * k, 5 * k, 3 * k, c[0]); r(x - 9 * k, y, 18 * k, 1, c[1]) }
interface Outside { still?: (r: Put, g: Ctx, w: number, h: number) => void; move: (r: Put, g: Ctx, w: number, h: number, t: number) => void; /** what falls on the floor from it */ light: string }
export const OUTSIDE: Record<string, Outside> = {
  lake: { light: '#ffd578', move: (_, g, w, h, t) => sunrise(g, w, Math.round(h * 1.28), t) },
  blossom: {
    light: '#ffd3cf',
    still: (r, _, w, h) => {
      const n = scatter(41); bands(r, w, h * 0.62, ['#79b8ec', '#95c9f2', '#b5d9f4', '#d5e4f2', '#f3e3ec'])
      cloud(r, w * 0.3, h * 0.22, 1, ['#ffffff', '#e4eaf6']); cloud(r, w * 0.8, h * 0.34, 1.2, ['#ffffff', '#eadff0'])
      for (let x = 0; x < w; x++) { const a = h * 0.5 + Math.sin(x * 0.05 + 2) * 6; r(x, a, 1, h, '#8fb7b4'); r(x, a, 1, 2, '#a9cbc0') }
      for (let x = 0; x < w; x++) { const a = h * 0.62 + Math.sin(x * 0.07) * 4; r(x, a, 1, h, '#6fa968'); r(x, a, 1, 2, '#a7d27c') }
      for (const [x, y, k] of [[w * 0.12, h * 0.58, 7], [w * 0.36, h * 0.6, 5], [w * 0.93, h * 0.6, 8]]) { r(x - 1, y, 2, k * 1.3, '#6a4350'); disc(r, x, y - k * 0.4, k, Math.round(k * 0.75), '#d77fa6'); disc(r, x - 1, y - k * 0.7, k * 0.8, Math.round(k * 0.5), '#f5abc6'); for (let i = 0; i < k * 3; i++) r(x - k + n(k * 2), y - k + n(k), 1, 1, '#ffdbe8') }
      for (let i = 0; i < 80; i++) { const y = h * 0.68 + n(h * 0.32); r(n(w), y, 1 + n(4), 1, n(3) ? '#5a955c' : '#ffc6d9') }
      // a bough across the top of the glass
      for (let x = 0; x < w * 0.72; x++) { const y = 9 + Math.sin(x * 0.09) * 3 - x * 0.05; r(w - x, y, 1, 4 - (x / w) * 3, '#5b3647'); r(w - x, y, 1, 1, '#8a5660') }
      for (let i = 0; i < 26; i++) { const x = w - n(w * 0.75), y = 7 + n(14); disc(r, x, y, 4, 3, '#e58db2'); disc(r, x - 1, y - 1, 3, 2, '#ffc4da'); r(x - 1, y - 1, 2, 1, '#fff0f6') }
    },
    move: (r, _, w, h, t) => { for (let i = 0; i < 16; i++) { const y = (i * 23 + t * (0.6 + (i % 3) * 0.25)) % h; r((i * 37 + t * 0.35 + Math.sin(t * 0.15 + i) * 4 + w) % w, y, i % 3 ? 2 : 1, 1, i % 2 ? '#ffd0e2' : '#fff2f7') } },
  },
  sea: {
    light: '#e6f3c8',
    still: (r, _, w, h) => {
      const n = scatter(17), s = Math.round(h * 0.5); bands(r, w, s, ['#3f93dd', '#5aabe8', '#7cc1f0', '#a3d6f5', '#cfeaf8'])
      cloud(r, w * 0.26, s * 0.55, 1.3, ['#ffffff', '#dcebf8']); cloud(r, w * 0.6, s * 0.32, 0.8, ['#ffffff', '#dcebf8'])
      const c = ['#2f86c6', '#2a78b8', '#2f8dbe', '#3da5c4', '#5cc0c8']; c.forEach((q, i) => r(0, s + ((h - s) * i) / 6, w, h, q)); r(0, s, w, 1, '#a9dcf0')
      for (let x = 0; x < w; x++) { const a = h * 0.86 + Math.sin(x * 0.08) * 3; r(x, a - 2, 1, 2, '#e9fbf6'); r(x, a, 1, h, '#ecd59a'); r(x, a, 1, 1, '#d3b577') }
      for (let i = 0; i < 26; i++) r(n(w), h * 0.92 + n(h * 0.1), 1 + n(2), 1, n(2) ? '#fff0c0' : '#cda968')
      // a headland with a light on it
      for (let x = 0; x < w * 0.3; x++) { const a = 13 * Math.sqrt(1 - (x / (w * 0.3)) ** 2); r(w - x - 1, s + 5 - a, 1, a + 3, '#6f7f86'); r(w - x - 1, s + 5 - a, 1, 3, '#7fb463'); if (x % 5 === 0) r(w - x - 1, s + 9 - a, 1, a - 3, '#55656f') }
      const lx = Math.round(w * 0.88), ly = s - 24; r(lx - 2, ly, 5, 17, '#fdf6ea'); r(lx + 1, ly, 2, 17, '#cfd3de'); r(lx - 2, ly + 4, 5, 3, '#d8455f'); r(lx - 2, ly + 11, 5, 3, '#d8455f'); r(lx - 3, ly - 1, 7, 1, '#3f4660'); r(lx - 1, ly - 4, 3, 3, '#ffe27a'); r(lx - 2, ly - 5, 5, 1, '#c8323f')
    },
    move: (r, _, w, h, t) => {
      const s = Math.round(h * 0.5)
      for (let i = 0; i < 30; i++) { const y = s + 3 + ((i * 11) % Math.round(h * 0.33)); r((i * 41 + (i % 2 ? t : -t) * 0.3 + w * 9) % w, y, 3 + (i % 4), 1, i % 3 ? '#8fd6e2' : '#e6fbf6') }
      const x = ((t * 0.18 + 8) % (w + 20)) - 10; r(x, s + 3, 9, 2, '#7c3f36'); r(x + 4, s - 6, 1, 9, '#4c3040'); for (let j = 0; j < 7; j++) r(x + 5, s - 5 + j, 1 + j * 0.6, 1, '#fff6e0')
      for (let i = 0; i < 3; i++) { const a = (i * 31 + t * 0.4) % w, b = 9 + i * 5 + Math.sin(t * 0.2 + i) * 2, up = (t + i) % 6 < 3 ? -1 : 0; r(a - 2, b + up, 2, 1, '#ffffff'); r(a, b, 1, 1, '#ffffff'); r(a + 1, b + up, 2, 1, '#ffffff') }
    },
  },
  snow: {
    light: '#dbe8ff',
    still: (r, _, w, h) => {
      const n = scatter(29); bands(r, w, h * 0.66, ['#8fa3d8', '#a9b9e4', '#c3cfee', '#dde3f4', '#f6e8ea'])
      const peak = (x: number, top: number, wide: number, c: [string, string, string]) => { for (let i = -wide; i <= wide; i++) { const a = h * 0.66 - (h * 0.66 - top) * (1 - Math.abs(i) / wide) + ((i * 7) % 3); r(x + i, a, 1, h * 0.7 - a, i < 0 ? c[0] : c[2]); const cap = (1 - Math.abs(i) / wide) * 15 + ((i * 5) % 4); if (cap > 4) r(x + i, a, 1, cap, i < 0 ? '#ffffff' : '#d2dcf4') } }
      peak(w * 0.24, h * 0.24, w * 0.34, ['#8b9ac8', '', '#6f7cb0']); peak(w * 0.78, h * 0.32, w * 0.32, ['#8b9ac8', '', '#6f7cb0']); peak(w * 0.52, h * 0.12, w * 0.36, ['#7f8dc2', '', '#5f6ba4'])
      for (let x = 0; x < w; x++) { const a = h * 0.66 + Math.sin(x * 0.06 + 1) * 3; r(x, a, 1, h, '#e8effc'); r(x, a + 7, 1, h, '#d3dff6'); r(x, a, 1, 1, '#ffffff') }
      for (const [x, k] of [[0.06, 17], [0.17, 13], [0.29, 10], [0.7, 11], [0.84, 14], [0.96, 19]]) for (let j = 0; j < k; j++) { const d = Math.floor(j * 0.34 + (j % 4) * 0.5), y = h * 0.74 - k + j; r(w * x - d, y, d * 2 + 1, 1, '#3f6a72'); r(w * x + 1, y, d, 1, '#2f5263'); if (j % 4 < 2) r(w * x - d, y, d + 1, 1, '#f4f8ff') }
      for (let i = 0; i < 40; i++) r(n(w), h * 0.78 + n(h * 0.22), 2 + n(5), 1, n(2) ? '#ffffff' : '#bccdee')
    },
    move: (r, _, w, h, t) => { for (let i = 0; i < 34; i++) r((i * 29 + Math.sin(t * 0.1 + i) * 5 + w) % w, (i * 17 + t * (0.5 + (i % 3) * 0.3)) % h, i % 5 ? 1 : 2, i % 5 ? 1 : 2, '#ffffff') },
  },
  stars: {
    light: '#8fa8ff',
    still: (r, g, w, h) => {
      const n = scatter(73); bands(r, w, h, ['#0b0f33', '#101643', '#172055', '#202c68', '#2c3a7c', '#3a4a8c'])
      for (let x = 0; x < w; x++) { const y = h * 0.42 - x * 0.24 + Math.sin(x * 0.1) * 3; g.globalAlpha = 0.16; r(x, y - 7, 1, 15, '#8f8be8'); r(x, y - 3, 1, 7, '#c4b6ff'); g.globalAlpha = 1; if (n(3) === 0) r(x, y - 8 + n(16), 1, 1, '#e4dcff') }
      for (let i = 0; i < 80; i++) { const x = n(w), y = n(h * 0.7); r(x, y, 1, 1, ['#fff6d8', '#b9c8ff', '#7f90dc'][i % 3]); if (i % 19 === 0) { r(x - 1, y, 3, 1, '#dfe6ff'); r(x, y - 1, 1, 3, '#dfe6ff') } }
      disc(r, w * 0.78, h * 0.2, 7, 7, '#fff3cf'); disc(r, w * 0.78 + 3, h * 0.2 - 2, 6, 6, '#172055')
      for (let x = 0; x < w; x++) { const a = h * 0.74 - Math.abs(Math.sin(x * 0.045 + 0.6)) * 12; r(x, a, 1, h, '#1a2352'); r(x, a, 1, 1, '#4a5aa4') }
      for (let i = 0; i < 22; i++) { const x = i * (w / 21), k = 8 + n(9); for (let j = 0; j < k; j++) { const d = Math.floor(j * 0.3 + (j % 3) / 2); r(x - d, h * 0.9 - k + j, d * 2 + 1, 1, i % 2 ? '#0e1638' : '#141e48') } }
      r(0, h * 0.89, w, h, '#0c1230'); r(w * 0.3, h * 0.84, 7, 5, '#2a2140'); r(w * 0.3 + 2, h * 0.86, 2, 2, '#ffd45c')
    },
    move: (r, g, w, h, t) => {
      for (let x = 0; x < w; x += 2) { const y = h * 0.3 + Math.sin(x * 0.05 + t * 0.05) * 6 + Math.sin(x * 0.13 - t * 0.03) * 3; g.globalAlpha = 0.13 + 0.07 * Math.sin(x * 0.09 + t * 0.08); r(x, y - 11, 2, 16, '#7ff0c0'); r(x, y, 2, 7, '#8fd0ff'); g.globalAlpha = 1 }
      for (let i = 0; i < 9; i++) if ((t + i * 5) % 14 < 4) { const x = (i * 47) % w, y = (i * 19) % (h * 0.5); r(x - 1, y, 3, 1, '#ffffff'); r(x, y - 1, 1, 3, '#ffffff') }
    },
  },
}
/** One look out of a window `w` by `h`, frame `t`. */
const kept = new Map<string, HTMLCanvasElement>()
export function outside(g: Ctx, id: string, w: number, h: number, t: number): void {
  const o = OUTSIDE[id] ?? OUTSIDE.lake
  if (o.still) {
    const key = `${id}/${w}x${h}`; let c = kept.get(key)
    if (!c) { c = document.createElement('canvas'); c.width = w; c.height = h; const q = c.getContext('2d')!; o.still(brush(q), q, w, h); if (kept.size > 12) kept.clear(); kept.set(key, c) }
    ;(g as CanvasRenderingContext2D).drawImage(c, 0, 0)
  }
  o.move(brush(g), g, w, h, t)
}
export { brush, disc, mix, type Put }
