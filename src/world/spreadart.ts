// A cloth laid out on the grass by the camp, for whatever the day has brought (Collect.tsx).
import { painted, type Painter } from './scenes/kit.ts'

const LINEN = ['#fff6e2', '#f7e8c9', '#e9d3a8', '#cfb081'] as const, RED = ['#f0897c', '#d9534c', '#a93440'] as const
/** How far in from the side the cloth begins at a height: it lies away from you, so its far edge is the shorter. */
const inset = (y: number, top: number, foot: number): number => Math.round(9 - ((y - top) / (foot - top)) * 6 + Math.sin(y * 0.11) * 0.8)
export const CLOTH_TOP = 25, CLOTH_FOOT = 40
export const spread: Painter = painted(818, (k) => {
  const { w, h, r, rnd, one, blot, soft } = k, top = CLOTH_TOP, foot = h - CLOTH_FOOT
  // the meadow, seen from above
  for (let y = 0; y < h; y++) r(0, y, w, 1, y % 14 < 7 ? '#6cbb58' : '#66b453')
  for (let i = 0; i < w * h * 0.018; i++) { const x = rnd(w), y = rnd(h), c = one(['#7fcb62', '#579f4b', '#8ed56c']); r(x, y, 1, 2, c); r(x + 2, y + 1, 1, 2, c) }
  for (let i = 0; i < 34; i++) { const x = rnd(w), y = rnd(2) ? rnd(top + 4) : foot + rnd(CLOTH_FOOT), c = one(['#ffffff', '#ffe27a', '#ffb7cf', '#c9b8ff']); r(x - 1, y, 3, 1, c); r(x, y - 1, 1, 3, c); r(x, y, 1, 1, '#f0a83c') }
  // its shadow, and the cloth: linen in the middle, a band of checks round it
  soft(0.28, () => { for (let y = top; y < foot + 3; y++) { const a = inset(y, top, foot); r(a + 2, y + 2, w - a * 2, 1, '#143a24') } })
  const n = 9, band = n * 2
  for (let y = top; y < foot; y++) {
    const a = inset(y, top, foot), b = w - a, up = Math.min(y - top, foot - 1 - y)
    r(a, y, b - a, 1, LINEN[1]); if (y % 3 === 0) soft(0.35, () => r(a, y, b - a, 1, LINEN[0])); if (y % 3 === 1) for (let x = a + (y % 2); x < b; x += 4) soft(0.5, () => r(x, y, 1, 1, LINEN[2]))
    for (let x = a; x < b; x++) {
      const side = Math.min(x - a, b - 1 - x), d = Math.min(side, up)
      if (d >= band) continue
      const u = Math.floor((x - w / 2 + 900) / n) % 2, v = Math.floor((y - top) / n) % 2
      if (u + v) r(x, y, 1, 1, u + v === 2 ? RED[1] : (x + y) % 2 ? RED[0] : '#f6aa9c')
      if (d === band - 1) r(x, y, 1, 1, RED[2])
    }
    r(a, y, 1, 1, LINEN[3]); r(b - 1, y, 1, 1, LINEN[3])
  }
  // folds from when it was carried, and the fringe
  for (const f of [0.34, 0.67]) { soft(0.16, () => r(w * f, top, 1, foot - top, '#7a4a30')); soft(0.4, () => r(w * f + 1, top, 1, foot - top, '#ffffff')) }
  for (const f of [0.33, 0.66]) { const y = Math.round(top + (foot - top) * f); soft(0.14, () => r(6, y, w - 12, 1, '#7a4a30')); soft(0.35, () => r(6, y + 1, w - 12, 1, '#ffffff')) }
  for (let x = inset(foot, top, foot) + 1; x < w - 4; x += 3) r(x, foot, 1, 3, LINEN[2]); for (let x = 10; x < w - 10; x += 3) r(x, top - 2, 1, 2, LINEN[2])
  // stones on its corners, against the wind
  for (const [x, y] of [[13, top + 3], [w - 13, top + 3], [8, foot - 4], [w - 8, foot - 4]]) { soft(0.3, () => blot(x + 1, y + 3, 6, 2, '#3a1c18')); blot(x, y, 5, 4, '#7d8796'); blot(x - 1, y - 1, 4, 2, '#a9b3c0'); r(x - 3, y - 2, 3, 1, '#d6dde6') }
}, (k, t) => {
  // a butterfly over the grass, and a breath of wind along the hem
  const { w, r, h, dark } = k
  if (dark < 0.5) { const x = (t * 0.7) % (w + 30) - 15, y = 12 + Math.sin(t * 0.21) * 5, up = t % 4 < 2; r(x, y, 1, 2, '#3a2a4a'); r(x - (up ? 2 : 3), y - 1, up ? 2 : 3, 2, '#ffd35c'); r(x + 1, y - 1, up ? 2 : 3, 2, '#ffb13d') }
  for (let x = 6; x < w - 5; x += 3) if (Math.sin(x * 0.09 - t * 0.25) > 0.75) r(x, h - CLOTH_FOOT + 2, 1, 2, '#fff6e2')
})
