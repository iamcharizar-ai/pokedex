// The inside of the Pike and the Pyramid, painted: a hall with three doors and what comes from under them, and stairs going down through sandstone.
import { ARENA_WAY, type Hint } from '../../core/halls.ts'
import { mix, type Ctx } from '../screens/stage.ts'

const box = (g: Ctx) => (x: number, y: number, w: number, h: number, c: string) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))) }
const HINT_C: Record<Hint, string> = { light: '#ffc766', steps: '#4b3a63', draught: '#9fd8ee', glint: '#fff3a8' }

export function paintPike(g: Ctx, w: number, h: number, t: number, round: number, way: number | null, hints: readonly Hint[] | null): void {
  const p = box(g), floor = h * 0.84, wall = mix('#6a4596', '#33204f', round / 7)
  for (let y = 0; y < floor; y += 4) p(0, y, w, 4, mix(mix(wall, '#1a1030', 0.45), wall, y / floor))
  // scales up the wall: it is the inside of a snake
  for (let y = 4; y < floor - 4; y += 8) for (let x = (y / 8) % 2 ? 0 : 6; x < w; x += 12) { p(x, y, 8, 1, mix(wall, '#ffffff', 0.13)); p(x + 1, y + 1, 6, 1, mix(wall, '#ffffff', 0.07)); p(x + 3, y + 4, 2, 1, mix(wall, '#000000', 0.2)) }
  for (let x = -6; x < w; x += 22) { p(x, 0, 5, floor, mix(wall, '#e8d38a', 0.35)); p(x, 0, 1, floor, mix(wall, '#fff3c4', 0.5)) }
  p(0, floor, w, h - floor, '#2a1c3f'); for (let i = 0; i < w; i += 10) p(i, floor + 3 + (i % 20 ? 4 : 0), 7, 1, '#3f2c5c'); p(0, floor, w, 1, '#8c6bb8')
  if (!hints) {
    // the last hall: one great mouth
    const m = w * 0.5, r = Math.min(w * 0.36, h * 0.52); for (let i = 0; i < r; i++) { const k = Math.sqrt(1 - (i / r) ** 2) * r * 0.9; p(m - k, floor - i, k * 2, 1, i > r - 3 ? '#b690dd' : '#160c24') }
    for (const s of [-1, 1]) for (let i = 0; i < 9; i++) p(m + s * r * 0.45 - 2 + i * 0.25, floor - r * 0.86 + i, 5 - i * 0.5, 1, '#fff'); return
  }
  hints.forEach((hint, i) => {
    const x = w * ARENA_WAY[i], dw = w * 0.29, top = h * 0.36, on = way === i, c = HINT_C[hint]
    // an arch, and in it two leaves with a snake's face where they meet
    const m = x + dw / 2, r = dw / 2 - 2, spring = top + r * 0.62, arch = (y: number) => (y >= spring ? r : Math.sqrt(Math.max(0, 1 - ((spring - y) / (r * 0.62)) ** 2)) * r)
    for (let y = Math.round(top); y < floor; y++) { const a = arch(y); p(m - a - 2, y - 1, a * 2 + 4, 2, on ? '#ffe27a' : '#d9c071') }
    for (let y = Math.round(top) + 2; y < floor; y++) { const a = arch(y) - 1; if (a < 1) continue; p(m - a, y, a * 2, 1, '#2b1b45'); for (let q = 0; q * 6 < a - 1; q++) for (const s of [-1, 1]) { const x0 = s < 0 ? m - 1 - q * 6 - Math.min(5, a - 1 - q * 6) : m + 1 + q * 6; p(x0, y, Math.min(5, a - 1 - q * 6), 1, (y - Math.round(top)) % 9 === 0 ? '#46306b' : q % 2 ? '#5f4390' : '#6d4ea6') } }
    for (const f of [0.34, 0.86]) { const y = top + (floor - top) * f, a = arch(y) - 1; p(m - a, y, a * 2, 2, '#c9a34a'); p(m - a, y, a * 2, 1, '#f0d27a') }
    const fy = top + (floor - top) * 0.56; p(m - 6, fy - 5, 12, 8, '#c9a34a'); p(m - 4, fy + 3, 8, 3, '#a9812e'); p(m - 6, fy - 5, 12, 1, '#f0d27a'); p(m - 4, fy - 2, 2, 2, on ? '#ff5a3a' : '#3a2350'); p(m + 2, fy - 2, 2, 2, on ? '#ff5a3a' : '#3a2350'); p(m - 1, fy + 6, 2, 3, '#c9a34a')
    // what is true of it, seen under the door
    const f = (n: number) => 0.55 + 0.45 * Math.sin(t * 0.5 + n)
    if (hint === 'light') { g.globalAlpha = 0.35 + 0.25 * f(i); for (let j = 0; j < 7; j++) p(x - j, floor + j, dw + j * 2, 1, c); g.globalAlpha = 1; p(x, floor - 2, dw, 2, c) }
    if (hint === 'steps') { const s = (t >> 2) % 6; for (let j = 0; j < 3; j++) { g.globalAlpha = j === s % 3 ? 0.95 : 0.35; p(x + 4 + j * (dw / 3.4), floor + 4 + (j % 2) * 4, 4, 2, '#1a0f2b'); p(x + 5 + j * (dw / 3.4), floor + 2 + (j % 2) * 4, 1, 1, '#1a0f2b') } g.globalAlpha = 1; p(x, floor - 2, dw, 2, '#0d0716'); p(x + ((t >> 1) % Math.max(1, Math.round(dw - 6))), floor - 2, 6, 2, '#6d5490') }
    if (hint === 'draught') for (let j = 0; j < 5; j++) { const q = (t * 2 + j * 13) % 34; g.globalAlpha = Math.max(0, 1 - q / 34); p(x + (j * dw) / 5 + q * 0.3, floor - 4 + (j % 3) * 4 - q * 0.2, 7, 1, c) }
    if (hint === 'glint') for (let j = 0; j < 4; j++) { const q = (t + j * 5) % 16; if (q < 5) { const a = x + 4 + ((j * 17) % Math.max(1, dw - 8)), b = floor - 3 + (j % 3) * 4; p(a, b - 2, 1, 5, c); p(a - 2, b, 5, 1, c) } }
    g.globalAlpha = 1
  })
}

export function paintPyramid(g: Ctx, w: number, h: number, t: number, round: number, way: number | null, last: boolean): void {
  const p = box(g), floor = h * 0.84, k = round / 7, stone = mix('#d9ae62', '#6b4a35', k)
  for (let y = 0; y < floor; y += 7) for (let x = (Math.floor(y / 7) % 2 ? -9 : 0); x < w; x += 18) { const s = mix(stone, '#2a1a10', 0.12 + ((x * 7 + y * 3) % 11) / 60); p(x, y, 18, 7, mix(s, '#000000', 0.22)); p(x, y, 17, 6, s); p(x, y, 17, 1, mix(s, '#fff0c0', 0.22)) }
  // a band of signs: a floor's own, one more lit on each
  for (let i = 0; i < 7; i++) { const x = w / 2 - 45 + i * 13, on = i <= round; p(x, 8, 9, 9, on ? '#f1c85c' : mix(stone, '#000000', 0.4)); p(x + 2 + (i % 3), 10, 2, 5, '#5a3a17'); p(x + 2, 10 + (i % 4), 5, 1, '#5a3a17') }
  p(0, floor, w, h - floor, mix('#e6c481', '#58402c', k)); for (let i = 0; i < w; i += 9) p(i, floor + 3 + ((i * 5) % 9), 4, 1, mix('#c9a25a', '#40301f', k))
  const torch = (x: number, y: number) => { const f = t % 4; p(x, y, 2, 7, '#5a3a17'); p(x - 1, y - 4 - (f % 2), 4, 4 + (f % 2), '#ff8a2a'); p(x, y - 3, 2, 3, '#ffe27a'); for (let i = 0; i < 4; i++) { g.globalAlpha = 0.07; const r = 12 - i * 3; for (let j = -r; j < r; j += 2) { const q = Math.sqrt(1 - (j / r) ** 2) * r; p(x + 1 - q, y - 2 + j, q * 2, 2, '#ffc56a') } } g.globalAlpha = 1 }
  if (last) { const m = w / 2, r = Math.min(w * 0.34, h * 0.5); for (let i = 0; i < r; i += 2) p(m - r * 0.62 - (r - i) * 0.12, floor - i, r * 1.24 + (r - i) * 0.24, 2, '#1d120a'); p(m - r * 0.8, floor - r - 4, r * 1.6, 4, '#f1c85c'); torch(m - r * 0.95, floor - r * 0.6); torch(m + r * 0.92, floor - r * 0.6); return }
  for (let i = 0; i < 3; i++) {
    const x = w * ARENA_WAY[i], dw = w * 0.29, top = h * 0.38, on = way === i, deep = ['#8a6237', '#4a3220', '#0f0905'][i]
    p(x - 3, top - 5, dw + 6, 5, on ? '#ffe9a0' : '#f1c85c'); p(x - 2, top, dw + 4, floor - top, on ? '#ffe9a0' : mix(stone, '#fff0c0', 0.3)); p(x, top, dw, floor - top, deep)
    // stairs going down into it, as far as the light goes
    const seen = [8, 5, 2][i]; for (let j = 0; j < seen; j++) { const y = floor - 3 - j * 4, inset = j * 1.6; if (y > top + 3) { p(x + inset, y, dw - inset * 2, 3, mix(deep, '#f0c883', 0.6 - j * 0.07)); p(x + inset, y, dw - inset * 2, 1, mix(deep, '#fff0c0', 0.75 - j * 0.08)) } }
    if (i === 0) { torch(x + 5, top + 16); torch(x + dw - 7, top + 16) }
    if (i === 1) torch(x + dw / 2 - 1, top + 12)
    if (i === 2 && t % 40 < 34) { const e = t % 80 < 40 ? 0 : 5; p(x + dw / 2 - 5 + e, top + 15, 2, 2, '#ffcf4a'); p(x + dw / 2 + 1 + e, top + 15, 2, 2, '#ffcf4a') }
    // something hidden glints now and then
    if (i > 0 && (t + i * 9) % 22 < 4) { const a = x + dw * 0.7, b = floor - 8; p(a, b - 2, 1, 5, '#fff7c9'); p(a - 2, b, 5, 1, '#fff7c9') }
  }
}
