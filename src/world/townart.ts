// The three towns, painted: a street at the hour it is, and the houses on it, each known by its shape. The buttons ask here where the doors are.
import type { Service, TownId } from '../../core/towns.ts'
import { mix, type Ctx } from '../screens/stage.ts'

/** Where each house stands: the middle of its doorstep as shares of the picture, and how large it is drawn. */
export const HOUSES: Record<TownId, [Service, number, number][]> = {
  dewfall: [['lab', 0.24, 0.52], ['mart', 0.73, 0.55], ['nursery', 0.25, 0.86], ['garden', 0.76, 0.88]],
  halt: [['gym', 0.33, 0.62], ['boss', 0.77, 0.7]],
  gate: [['forge', 0.3, 0.68], ['frontier', 0.74, 0.62]],
}
type Px = (x: number, y: number, w: number, h: number, c: string) => void
const LOOK: Record<TownId, { sky: [string, string]; far: string; near: string; road: string; roadHi: string }> = {
  dewfall: { sky: ['#7cc8f0', '#e4f6f4'], far: '#9ccf9a', near: '#79bd62', road: '#e6d3a2', roadHi: '#f2e4be' },
  halt: { sky: ['#f2a870', '#ffe6bd'], far: '#c9835a', near: '#d9a468', road: '#edcf98', roadHi: '#f8e2b6' },
  gate: { sky: ['#4a3a6b', '#e07a4e'], far: '#584258', near: '#6d5a5a', road: '#a08a80', roadHi: '#b8a296' },
}
export function paintTown(g: Ctx, id: TownId, w: number, h: number, t: number, dark: number): void {
  const L = LOOK[id], n = (c: string, k = 0.62) => (dark > 0 ? mix(c, '#161a40', dark * k) : c), line = Math.round(h * 0.34)
  const px: Px = (x, y, a, b, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(a)), Math.max(1, Math.round(b))) }
  for (let y = 0; y < line; y += 3) px(0, y, w, 3, n(mix(L.sky[0], L.sky[1], y / line), 0.8))
  if (dark > 0.5) for (let i = 0; i < 26; i++) if ((t + i * 5) % 40 > 3) px((i * 41) % w, (i * 23) % Math.max(1, line - 8), 1, 1, '#fff6d8')
  for (let i = 0; i < 3; i++) { const x = ((i * 61 + t * 0.12) % (w + 30)) - 20, y = 6 + i * 9; px(x, y + 2, 20, 4, n('#ffffff', 0.7)); px(x + 4, y, 10, 3, n('#ffffff', 0.7)) }
  // what stands behind the town: hills, mesas, or the mountain with the fire in it
  for (let x = 0; x < w; x++) {
    const y = id === 'dewfall' ? 13 + Math.sin(x * 0.05) * 7 + Math.sin(x * 0.13 + 1) * 3 : id === 'halt' ? (Math.sin(x * 0.045 + 1) > 0.15 ? 24 : 9) + (x % 23 < 3 ? -2 : 0) : Math.max(8, 40 - Math.abs(x - w * 0.56) * 0.75) + Math.sin(x * 0.4) * 1.5
    px(x, line - y, 1, y, n(L.far)); if (id === 'halt') { px(x, line - y + 5, 1, 2, n('#b26f4b')); px(x, line - y + 12, 1, 1, n('#dda079')) }
  }
  if (id === 'gate') { px(w * 0.56 - 5, line - 41, 11, 3, '#ff9a4a'); px(w * 0.56 - 3, line - 40, 7, 4, '#ffd36a'); for (let i = 0; i < 6; i++) { const q = (t * 0.6 + i * 6) % 34; g.globalAlpha = Math.max(0, 0.6 - q / 60); px(w * 0.56 - 3 + Math.sin(q * 0.3 + i) * 4 + q * 0.3, line - 44 - q, 4 + q * 0.2, 3, '#8b7a92'); g.globalAlpha = 1 } }
  for (let y = line; y < h; y += 2) px(0, y, w, 2, n(mix(L.near, mix(L.near, '#000000', 0.12), (y - line) / (h - line))))
  // the street comes down through it and widens as it does
  for (let y = line; y < h; y++) { const k = (y - line) / (h - line), m = w * 0.5 + Math.sin(k * 3.4) * w * 0.05, r = 5 + k * w * 0.17; px(m - r, y, r * 2, 1, n(y % 5 ? L.road : L.roadHi)); px(m - r - 1, y, 1, 1, n(mix(L.road, '#000000', 0.25))); px(m + r, y, 1, 1, n(mix(L.road, '#000000', 0.25))) }
  for (let i = 0; i < 40; i++) { const x = (i * 59) % w, y = line + 4 + ((i * 37) % Math.max(1, Math.round(h - line - 6))); if (Math.abs(x - w * 0.5) < w * 0.2) continue; if (id === 'dewfall') { px(x, y, 1, 2, n('#5da14c')); if (i % 4 === 0) { px(x + 2, y, 2, 1, n('#ff9fc0')); px(x + 2, y + 1, 1, 1, n('#fff0a0')) } } else { px(x, y, 3, 1, n(id === 'halt' ? '#c48b52' : '#5b4a4c')); if (i % 6 === 0) px(x, y - 1, 2, 1, n('#8a7a72')) } }
  for (const [s, x, y] of [...HOUSES[id]].sort((a, b) => a[2] - b[2])) {
    const p: Px = (dx, dy, a, b, c) => px(w * x + dx, h * y + dy, a, b, c.endsWith('!') ? c.slice(0, -1) : n(c, 0.5)), glow = dark > 0.35 ? '#ffd873!' : '#bfe6f5'
    g.globalAlpha = 0.18; px(w * x - 22, h * y - 1, 45, 4, '#000000'); g.globalAlpha = 1
    HOUSE[s](p, glow, t)
  }
  // lamps down the street
  for (const [x, y] of [[0.4, 0.46], [0.63, 0.74]] as const) { const a = w * x, b = h * y; px(a, b - 17, 1, 18, n('#4a4a58')); px(a - 2, b - 20, 5, 4, dark > 0.35 ? '#ffe9a0' : n('#dfe7ee')); if (dark > 0.35) for (let r = 12; r > 3; r -= 3) { g.globalAlpha = 0.07 * dark; for (let j = -r; j < r; j += 2) { const q = Math.sqrt(1 - (j / r) ** 2) * r; px(a - q, b - 18 + j, q * 2, 2, '#ffdf8a') } g.globalAlpha = 1 } }
}
/** A roof with a slope: `rows` lines, each a little narrower. */
const roof = (p: Px, y: number, half: number, rows: number, step: number, c: string): void => { for (let i = 0; i < rows; i++) { const r = half - i * step; p(-r, y - i, r * 2 + 1, 1, i % 3 === 2 ? mix(c, '#000000', 0.13) : c); p(-r, y - i, 2, 1, mix(c, '#ffffff', 0.35)) } p(-half, y + 1, half * 2 + 1, 1, mix(c, '#000000', 0.4)) }
const door = (p: Px, x: number, c: string): void => { p(x - 1, -11, 9, 11, mix(c, '#000000', 0.35)); p(x, -10, 7, 10, c); p(x + 5, -5, 1, 1, '#ffe27a') }
const HOUSE: Record<Service, (p: Px, glow: string, t: number) => void> = {
  mart: (p, glow) => { p(-19, -20, 39, 20, '#f3f6fb'); p(-19, -5, 39, 5, '#c9d4e4'); roof(p, -21, 22, 9, 1, '#2f74d8'); p(-7, -34, 15, 8, '#ffffff'); p(-5, -32, 11, 4, '#2f74d8'); for (let i = 0; i < 5; i++) p(-18 + i * 4, -15, 3, 7, i % 2 ? glow : '#dff3fb'); p(-18, -17, 19, 2, '#e8493a'); p(-14, -17, 4, 2, '#ffffff'); p(-6, -17, 4, 2, '#ffffff'); door(p, 8, '#5aa7e8') },
  lab: (p, glow, t) => { p(-20, -18, 41, 18, '#e8edf0'); p(-20, -3, 41, 3, '#aab6bf'); roof(p, -19, 21, 4, 1, '#7d8f9e'); for (let i = 0; i < 8; i++) { const r = Math.sqrt(1 - ((i + 0.5) / 8) ** 2) * 9; p(-10 - r, -23 - i, r * 2, 1, '#9fc9d8') } p(-11, -31, 3, 6, '#5e7683'); p(-4, -34, 2, 6, '#5e7683'); p(12, -34, 1, 12, '#6b7c88'); p(9, -36, 7, 3, '#dfe8ee'); if (t % 12 < 6) p(12, -38, 2, 2, '#ff5a4a!'); p(-16, -13, 7, 6, glow); p(-6, -13, 7, 6, glow); p(-13, -13, 1, 6, '#8fa1ad'); p(-3, -13, 1, 6, '#8fa1ad'); door(p, 8, '#7a8c99') },
  nursery: (p, glow) => { p(-18, -17, 37, 17, '#fff0dc'); p(-18, -17, 37, 2, '#e8c9a0'); roof(p, -18, 21, 12, 1.4, '#e8799f'); p(9, -34, 5, 9, '#c98a72'); p(-4, -27, 9, 7, '#fff8ec'); p(-2, -26, 5, 5, '#8fd0a0'); p(-1, -25, 2, 2, '#e9f7dd'); p(-15, -12, 7, 6, glow); p(-15, -6, 7, 2, '#7bbd5c'); p(-14, -7, 1, 1, '#ff7a9a'); p(-11, -7, 1, 1, '#ffd35a'); door(p, -2, '#b86a4a'); p(9, -12, 7, 6, glow); p(9, -6, 7, 2, '#7bbd5c'); p(12, -7, 1, 1, '#ff7a9a') },
  garden: (p, glow) => { for (let i = 0; i < 12; i++) { const r = 16 - Math.max(0, i - 5) * 2; p(-r, -4 - i * 1.6, r * 2 + 1, 2, i % 3 ? '#cdeee6' : '#a7d8cf') } p(-16, -22, 1, 20, '#5fa08e'); p(16, -22, 1, 20, '#5fa08e'); p(0, -23, 1, 20, '#5fa08e'); p(-16, -12, 33, 1, '#5fa08e'); for (let i = 0; i < 6; i++) { p(-14 + i * 5, -8, 3, 5, '#4f9a4a'); p(-13 + i * 5, -9, 1, 1, ['#ff5a5a', '#5a8bff', '#ffcf4a'][i % 3]) } p(-20, -3, 41, 4, '#9a6a3f'); p(-20, -3, 41, 1, '#c18b57'); p(2, -10, 7, 10, '#3f7a68'); p(3, -9, 5, 6, glow) },
  gym: (p, glow, t) => { p(-26, -24, 53, 24, '#e9dcc0'); p(-26, -4, 53, 4, '#b49a72'); for (const x of [-26, -14, 11, 23]) { p(x, -24, 4, 24, '#c9b58d'); p(x, -24, 1, 24, '#f5ead2') } roof(p, -25, 29, 8, 1.6, '#c9412f'); p(-12, -45, 25, 13, '#f0c95a'); p(-10, -43, 21, 9, '#8f2a1d'); p(-3, -42, 7, 7, '#ffffff'); p(-3, -39, 7, 1, '#1d1d28'); p(-1, -40, 3, 3, '#1d1d28'); p(-3, -42, 7, 3, '#e8493a'); p(-7, -17, 15, 17, '#5a2018'); p(-5, -15, 11, 15, glow); p(0, -15, 1, 15, '#5a2018'); for (const x of [-22, 19]) { p(x, -34, 1, 12, '#6b4a2a'); p(x + 1, -34, 7 - (t >> 2) % 2, 4, '#e8493a') } },
  boss: (p, glow, t) => { for (let i = 0; i < 17; i++) { const r = Math.sqrt(1 - ((i + 0.5) / 17) ** 2) * 22; p(-r, -1 - i * 1.5, r * 2, 2, i % 4 === 3 ? '#6f5a80' : '#7e688f'); p(-r, -1 - i * 1.5, 3, 2, '#a18bb3') } for (let i = 0; i < 9; i++) { const r = Math.sqrt(1 - ((i + 0.5) / 9) ** 2) * 11; p(-r, -1 - i * 1.6, r * 2, 2, '#150d20!') } for (let i = 0; i < 5; i++) { const q = (t + i * 7) % 26; p(-7 + i * 3 + Math.sin(q * 0.4) * 2, -6 - q, 2, 2, q < 15 ? '#ff5aa0!' : '#8a3a70!') } void glow },
  forge: (p, glow, t) => { p(-24, -20, 49, 20, '#6a6470'); for (let y = -19; y < 0; y += 4) for (let x = -23 + ((y & 4) ? 3 : 0); x < 22; x += 8) p(x, y, 6, 3, '#7c7684'); roof(p, -21, 26, 7, 1.2, '#3a3642'); p(11, -46, 10, 20, '#55505c'); p(10, -47, 12, 3, '#8a8492'); for (let i = 0; i < 5; i++) { const q = (t * 0.7 + i * 6) % 28; p(14 + Math.sin(q * 0.3) * 2 + q * 0.2, -50 - q, 4, 3, q < 7 ? '#ffb04a!' : '#a39cab') } p(-14, -15, 19, 15, '#2a1a18'); const f = t % 3; p(-12, -8 - f, 15, 8 + f, '#ff7a2a!'); p(-9, -6 - f, 9, 6 + f, '#ffc44a!'); p(-6, -4, 4, 4, '#fff0b0!'); p(9, -10, 8, 3, '#b8b2c2'); p(11, -7, 4, 7, '#8a8492'); void glow },
  frontier: (p, glow, t) => { for (const x of [-24, 18]) { p(x, -40, 8, 40, '#d8cfe8'); p(x, -40, 2, 40, '#f3ecff'); p(x - 1, -42, 10, 3, '#f0c95a'); p(x + 2, -47, 4, 5, '#ffe9a0!'); p(x - 1, -4, 10, 4, '#a99cc0') } p(-18, -36, 37, 7, '#5c4a8f'); p(-18, -36, 37, 1, '#8f7bc8'); for (let i = 0; i < 7; i++) p(-15 + i * 5, -34, 2, 2, i <= (t >> 2) % 8 ? '#ffd86a!' : '#8f7bc8'); p(-14, -27, 29, 27, '#7fc8ea'); for (let y = -12; y < 0; y += 2) p(-14 + (12 + y) * 0.4, y, 28 - (12 + y) * 0.8, 1, '#4a9fd8'); p(-6, -20, 13, 8, '#6dbb68'); p(-2, -26, 4, 7, '#b9bfe0'); p(4, -22, 5, 4, '#4fc3b4'); void glow },
}
