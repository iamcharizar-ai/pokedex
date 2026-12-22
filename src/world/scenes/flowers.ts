// Petalwick Gardens: somebody laid it out in rows and then went away. The glasshouse has a rose through its roof and the bees run the place.
import { mix } from '../../screens/stage.ts'
import { bend, down, limb, line, stamp, track, turn } from './coast.ts'
import { cloud, painted, pads, ridge, sky, type Kit } from './kit.ts'

const GRASS = ['#dcef94', '#b6de78', '#8fca6a', '#6cb364', '#4f9a60', '#3b815c'], HEDGE = ['#1f5a50', '#2f7a55', '#55a358', '#a4d566'] as const, PINK = ['#a94c8c', '#e079b2', '#ffadd2', '#ffe6f1'] as const, ROSE = ['#b8305c', '#f0567c', '#ffa3b4', '#ffe0dc'] as const
/** Each bed's flower: shadow, body, light, heart. */
const KINDS = [['#c03a4c', '#ff6a5c', '#ffb09a', '#ffe08a'], ['#6a4cc0', '#9a78ec', '#cdb6ff', '#f0e6ff'], ['#d9822a', '#ffbe3c', '#ffe88a', '#a8541f'], ['#b9a9c8', '#fff8f2', '#ffffff', '#ffc93a'], ['#c04a94', '#ff86bd', '#ffc9e2', '#fff0a8'], ['#3a62c4', '#6d9cf2', '#b8d6ff', '#fff3b8']] as const
const BLOOM = ['.aba.', 'abcab', 'bcycb', 'abcb.', '.aa..'], DAISY = ['.b.b.', 'bbybb', '.yyy.', 'bbybb', '.b.b.'], BIG = ['..abba..', '.abccba.', 'abcaacba', 'bcayyacb', 'bcayyabb', 'abcaacba', '.abbcba.', '..aaba..'], BEE = [['.ww.', 'ykyk', '.kyk'], ['....', 'ykyk', 'wkyk']]
/** the glasshouse: its middle, half its width, its height */
const glass = (k: Kit) => ({ x: Math.round(k.w * 0.385), a: Math.round(Math.min(k.w * 0.21, k.y * 0.5)), tall: k.y * 0.5, foot: k.y + 2 })
/** the cherry on the right */
const cherry = (k: Kit) => ({ x: k.w * 0.985, foot: down(k, 0.13), s: 26 + k.y * 0.3 })
const hives = (k: Kit) => [[0.74, 0.4, 0], [0.86, 0.43, 1], [0.97, 0.39, 2]].map(([x, f, i]) => [Math.round(k.w * x), Math.round(down(k, f)), i] as const)

function glasshouse(k: Kit): void {
  const { r, raw, rnd, blot, dark } = k, { x, a, tall, foot } = glass(k), base = Math.max(2, tall * 0.1), mid = Math.round(a * 0.44), RIB = '#f4fbee', IRON = '#7fa79c'
  const top = (i: number) => { const e = Math.abs(i); if (e <= mid) return tall * (0.52 + 0.36 * Math.pow(1 - (e / (mid + 0.5)) ** 2, 0.62)); const f = (e - mid) / (a - mid); return tall * (0.3 + 0.24 * Math.sqrt(Math.max(0, 1 - f * f))) }
  const pane = Math.max(4, Math.round(tall / 9)), PANES = [['#aee0e6', '#93d0dc', '#6fb2c8'], ['#bfeaf0', '#9ad8e4', '#74b9d0']], fern = (i: number) => tall * (0.16 + 0.07 * Math.sin(i * 0.5) + 0.05 * Math.sin(i * 1.3 + 2))
  for (let i = -a; i <= a; i++) {
    const h = Math.round(top(i)), dome = Math.abs(i) <= mid, e = dome ? Math.asin(Math.max(-1, Math.min(1, i / (mid + 0.5)))) / 1.571 : (Math.abs(i) - mid) / (a - mid), cell = dome ? Math.floor((e + 1) * 3.5) : Math.floor(e * 4) + (i < 0 ? 20 : 30), last = dome ? Math.floor(((Math.asin(Math.max(-1, Math.min(1, (i - 1) / (mid + 0.5)))) / 1.571) + 1) * 3.5) : Math.floor(((Math.abs(i - 1) - mid) / (a - mid)) * 4) + (i < 0 ? 20 : 30)
    for (let j = 0; j < h; j++) {
      const q = foot - j; if (j < base) { r(x + i, q, 1, 1, j > base - 2 ? '#e8d6cc' : (i + (j % 4 < 2 ? 0 : 3)) % 6 === 0 ? '#8f6a72' : i > a * 0.3 ? '#b08488' : '#cfa49c'); continue }
      const row = Math.floor((j - base) / pane), bar = (j - base) % pane === 0, wall = j < tall * (dome ? 0.52 : 0.3), hash = (cell * 7 + row * 13 + 5) % 11, gone = hash === 3 || hash === 8 && row > 1
      if (j >= h - 1) r(x + i, q, 1, 1, RIB)
      else if (cell !== last || bar) r(x + i, q, 1, 1, i < 0 || bar && i < a * 0.4 ? RIB : IRON)
      else if (gone) r(x + i, q, 1, 1, (i + j) % 5 === 0 ? '#3f8a5c' : '#2c5f5c')
      else { const p = PANES[wall ? 0 : 1], lean = (i + j + a) % (pane + 5); if (dark > 0.45 && wall && hash % 3 === 0) raw(x + i, q, 1, 1, mix('#ffd98a', '#e8a04a', j / tall)); else r(x + i, q, 1, 1, lean < (hash % 4 === 1 ? 2 : 0) ? '#f2ffff' : j < fern(i) ? (i < 0 ? '#5fae8c' : '#478f7c') : i < -a * 0.45 ? p[0] : i < a * 0.4 ? p[1] : p[2]) }
    }
  }
  // the little lantern on top, the doors, green shapes up against the glass
  const t = foot - top(0), s = Math.max(2, tall * 0.055); r(x - s, t - s * 1.6, s * 2 + 1, s * 1.8, '#b4e4e8'); r(x - s, t - s * 1.6, 1, s * 1.8, RIB); r(x, t - s * 1.6, 1, s * 1.8, RIB); r(x + s, t - s * 1.6, 1, s * 1.8, IRON); for (let j = 0; j < s; j++) r(x - s + j - 1, t - s * 1.6 - j, (s - j) * 2 + 3, 1, j ? '#7fa79c' : RIB); r(x, t - s * 3.6, 1, s * 1.4, RIB)
  const dw = Math.max(3, Math.round(a * 0.13)), dh = tall * 0.3; r(x - dw - 1, foot - dh - 1, dw * 2 + 3, dh + 1, RIB); r(x - dw, foot - dh, dw * 2 + 1, dh, '#2c5f5c'); r(x - dw, foot - dh, dw - 1, dh, '#8ccbd8'); r(x - dw + 1, foot - dh + 1, 1, dh * 0.5, '#ffffff')
  // the rose that got out: up the right wing, through the dome, and down the other side
  const crawl = (x0: number, y0: number, mx: number, my: number, x1: number, y1: number, wide: number, n: number) => { for (let i = 0; i < n; i++) { const [X, Y] = bend(x0, y0, mx, my, x1, y1, i / n), z = wide * (0.6 + rnd(60) / 100); blot(X, Y + 1, z + 1, z * 0.8, HEDGE[0]); blot(X, Y, z, z * 0.7, HEDGE[1]); blot(X - 1, Y - z * 0.3, z * 0.6, z * 0.35, HEDGE[2]); r(X - 1, Y - z * 0.6, 2, 1, HEDGE[3]) } for (let i = 0; i < n * 1.5; i++) { const [X, Y] = bend(x0, y0, mx, my, x1, y1, rnd(100) / 100), p = X + rnd(wide * 2.4) - wide * 1.2, q = Y + rnd(wide * 1.6) - wide; r(p, q, 2, 2, ROSE[1]); r(p, q, 1, 1, ROSE[3]); if (i % 3 === 0) { r(p - 1, q, 4, 2, ROSE[1]); r(p, q - 1, 2, 1, ROSE[2]); r(p, q + 2, 2, 1, ROSE[0]) } } }
  const z = Math.max(1.6, tall * 0.055)
  crawl(x + a + 2, foot, x + a * 1.02, foot - tall * 0.5, x + mid * 0.6, foot - tall * 0.76, z, 15); crawl(x + mid * 0.5, foot - tall * 0.78, x + mid * 0.1, foot - tall * 0.98, x + mid * 1.1, foot - tall * 0.98, z * 0.8, 7); crawl(x - a - 1, foot, x - a, foot - tall * 0.24, x - a * 0.72, foot - tall * 0.42, z * 0.9, 8)
}
/** A tree that is all flower. */
function blossom(k: Kit, heads: readonly (readonly [number, number, number])[], c: readonly string[]): void {
  const { blot, r, rnd } = k, puffs: [number, number, number][] = []
  for (const [x, y, s] of heads) for (let i = 0; i < 7; i++) { const q = i * 0.9 + rnd(10) / 20, d = i ? 0.55 : 0; puffs.push([x + Math.cos(q) * s * d * 1.15, y + Math.sin(q) * s * d * 0.75, s * (0.46 + rnd(18) / 100)]) }
  // the low ones first, each made of handfuls: pale where the light falls, deep pink in the shade under the one above
  puffs.sort((a, b) => b[1] - a[1]); const top = Math.min(...puffs.map((p) => p[1])), deep = Math.max(1, puffs[0][1] - top)
  for (const [x, y, s] of puffs) {
    const low = (y - top) / deep; blot(x + 0.6, y + s * 0.2, s, s * 0.78, c[0]); blot(x, y, s * 0.97, s * 0.72, c[1])
    for (let i = 0; i < s * s * 0.42 + 6; i++) {
      const q = rnd(628) / 100, d = Math.sqrt(rnd(1000) / 1000) * 1.02, dx = Math.cos(q) * d, dy = Math.sin(q) * d, lit = -dx * 0.45 - dy - low * 0.42 + rnd(60) / 100, n = lit > 0.86 ? 3 : lit > -0.16 ? 2 : lit > -0.85 ? 1 : 0
      const X = x + dx * s, Y = y + dy * s * 0.74; r(X, Y, 3, 2, c[n]); r(X + 1, Y - 1, 1 + rnd(2), 1, c[Math.min(3, n + (i % 3 ? 0 : 1))]); if (i % 4 === 0 && n) r(X, Y + 2, 2, 1, c[n - 1])
    }
  }
}
function hive(k: Kit, x: number, q: number, i: number, s: number): void {
  const { r } = k, c = [['#fff6e4', '#ffffff', '#cbbcc8'], ['#a9d8ec', '#dcf4fb', '#7aa6c8'], ['#ffd97a', '#fff0b4', '#d99a4a']][i], a = Math.round(s * 0.5), tall = Math.round(s * 1.25)
  k.soft(0.3, () => k.blot(x + 2, q + 1, a + 4, 2, '#1d3a4a')); for (const d of [-1, 1]) r(x + d * (a - 1) - 1, q - 3, 2, 4, '#7a5148')
  for (let j = 0; j < tall; j++) { const m = a + (j % 5 > 2 ? 1 : 0), Y = q - 3 - j; r(x - m, Y, m * 2 + 1, 1, j % 5 === 0 ? c[2] : c[0]); r(x - m, Y, m * 0.6, 1, j % 5 === 0 ? c[0] : c[1]); r(x + m * 0.5, Y, m * 0.5 + 1, 1, c[2]) }
  r(x - 2, q - 5, 5, 2, '#5a3a3c'); r(x - 3, q - 3, 7, 1, '#fff6e4'); for (let j = 0; j < 4; j++) r(x - a - 3 + j, q - 3 - tall - j, a * 2 + 7 - j * 2, 1, j === 3 ? '#ffd2b4' : '#c9715c')
}

export const flowers = painted(6607, (k) => {
  const { w, h, y, r, rnd, one, blot, soft } = k, H = h - y, big = H > 170, LAWN = turn(k, GRASS, '#22b0a0', 0.34)
  sky(k, { noon: ['#5d94e4', '#84b2f0', '#abcbf6', '#cfdff8', '#efe2f1', '#ffe8d8'], dusk: ['#4a4a9c', '#7f5fb0', '#c26fa8', '#f58c94', '#ffb98c', '#ffe3ae'] }, [0.2, 0.34])
  for (const [x, q, s, t] of [[0.56, 0.3, 40, 9], [0.06, 0.62, 44, 10], [0.66, 0.66, 52, 12]] as const) cloud(k, w * x, y * q, s, (t * y) / 100, ['#ffffff', '#f4eef8', '#cfd3ee'])
  ridge(k, (x) => y * (0.15 + Math.sin(x * 0.028 + 2) * 0.05 + Math.sin(x * 0.08) * 0.012), '#a9b9e0', { lit: '#cdd2ee' }); ridge(k, (x) => y * (0.085 + Math.sin(x * 0.045 + 4) * 0.03) + ((x * 5) % 3), '#86b3a4', { lit: '#b7d8ac' })
  // orchards on the slope, already out; clipped yews that nobody clips
  for (let i = 0; i < 26; i++) { const x = rnd(w), s = 3 + rnd(4) + y * 0.012, c = i % 4 ? PINK : ['#a9a0c8', '#e9dcf0', '#ffffff', '#ffffff']; blot(x, y - 4 - rnd(4), s, s * 0.7, c[1]); blot(x - 1, y - 6 - rnd(3), s * 0.7, s * 0.4, c[2]); r(x, y - 3, 1, 4, '#6a4a58') }
  for (const [x, s] of [[0.04, 0.3], [0.135, 0.24], [0.68, 0.2], [0.75, 0.26], [0.83, 0.2]] as const) { const n = y * s; for (let j = 0; j < n; j++) { const a = 1 + Math.sin(Math.min(1, (j / n) * 1.15) * 1.6) * n * 0.15 + ((j * 5) % 3) * 0.5; r(w * x - a, y - n + j, a * 2, 1, HEDGE[1]); r(w * x - a, y - n + j, a * 0.8, 1, HEDGE[2]); r(w * x + a * 0.5, y - n + j, a * 0.5, 1, HEDGE[0]) } }
  // the hedge along the back, square once
  for (let x = 0; x < w; x++) { const a = y * 0.055 + 3 + ((x * 7) % 9 < 2 ? 2 : 0) + (Math.sin(x * 0.4) > 0.75 ? 2 : 0); if (Math.abs(x - track(k, y + 3)[0]) < 4) continue; r(x, y - a + 1, 1, a + 2, HEDGE[1]); r(x, y - a + 1, 1, 2, HEDGE[2]); if ((x * 3) % 5 < 2) r(x, y - a, 1, 1, HEDGE[3]); r(x, y + 1, 1, 2, HEDGE[0]); if (x % 11 === 4) r(x, y - a * 0.5, 2, 2, x % 3 ? '#fff0f4' : ROSE[1]) }
  // lawn, in the stripes it was last mown in
  for (let q = y + 2; q < h; q++) { const f = (q - y) / H, at = Math.pow(f, 0.7) * 4.99, i = Math.floor(at); r(0, q, w, 1, mix(LAWN[i], LAWN[i + 1], Math.round((at - i) * 3) / 3)) }
  for (let q = y + 3; q < h; q++) { const [cx, half] = track(k, q), f = (q - y) / H; for (let n = -3; n < 3; n++) if (n % 2) soft(0.3, () => r(cx + n * half * 0.36, q, half * 0.36, 1, f < 0.5 ? '#f0fab0' : '#a9dc78')) }
  glasshouse(k)
  // ── the beds: they follow the walk, as they were dug, and spill, as they please ──
  const bed = (q: number, side: number, n: number): [number, number, number] => { const f = (q - y) / H, [cx, half] = track(k, q), wide = 2 + f * w * 0.15, gap = 1.6 + f * w * 0.13, x = cx + side * (half + 2 + f * 9 + n * (wide + gap)); return [side < 0 ? x - wide : x, wide, f] }
  // where nothing is planted: gaps along a bed, and the round of lawn the camp's fire stands on
  const bare = (x: number, q: number, n: number, side: number) => { const f = (q - y) / H; return Math.sin(f * 23 + n * 2.6 + side * 1.3) + Math.sin(f * 41 + n) * 0.4 > 0.95 || ((x / w - 0.08) / 0.2) ** 2 + ((f - 0.55) / 0.085) ** 2 < 1 || ((x / w - 0.1) / 0.13) ** 2 + ((f - 0.4) / 0.035) ** 2 < 1 }
  for (let q = y + 4; q < h; q++) for (const s of [-1, 1]) for (let n = 0; n < 5; n++) { const [x, a] = bed(q, s, n), rag = Math.sin(q * 0.7 + n * 3) * (0.5 + ((q - y) / H) * 2); if (x > w || x + a < 0 || bare(x + a / 2, q, n, s)) continue; r(x + rag - 1, q, a + 2, 1, '#3b815c'); r(x + rag, q, a, 1, '#2c6a55') }
  for (let q = y + 5; q < h + 5; ) {
    const f = (q - y) / H, s = f < 0.16 ? 1 : f < 0.5 || !big && f < 0.75 ? 2 : 3
    for (const side of [-1, 1]) for (let n = 0; n < 5; n++) {
      const [x, a] = bed(q, side, n); if (x > w + 4 || x + a < -4 || bare(x + a / 2, q, n, side)) continue
      for (let i = 0; i < Math.max(1, (a / (s * 2.1)) * 0.8); i++) {
        const X = x + rnd(a + 2) - 1 + (rnd(9) === 0 ? rnd(9) - 4 : 0), Y = q + rnd(3) - 1, K = KINDS[(n * 2 + (side > 0 ? 1 : 0) + (Math.sin(f * 9 + n * 2 + side) > 0.86 ? 2 : 0) + (rnd(11) === 0 ? 3 : 0)) % 6], up = 1 + s + rnd(s + 1)
        if (rnd(5) === 0) { r(X, Y - up, 1, up + 1, '#a4d566'); r(X + 1, Y - up + 1, 1, up, '#55a358'); continue }
        r(X + (s >> 1), Y - up, 1, up + 1, '#55a358')
        if (s === 1) { r(X, Y - up, 2, 1, K[1]); if (i % 2) r(X, Y - up - 1, 1, 1, K[2]) }
        else if (s === 2) { r(X, Y - up - 1, 3, 2, K[1]); r(X, Y - up - 2, 2, 1, K[2]); r(X + 1, Y - up + 1, 2, 1, K[0]); if (i % 3 === 0) r(X + 1, Y - up - 1, 1, 1, K[3]) }
        else { r(X - 1, Y - up - 2, 5, 3, K[1]); r(X, Y - up - 3, 3, 1, K[2]); r(X - 1, Y - up - 2, 2, 1, K[2]); r(X, Y - up + 1, 3, 1, K[0]); r(X + 3, Y - up - 1, 1, 2, K[0]); r(X + 1, Y - up - 1, 1, 1, K[3]) }
      }
    }
    q += s === 1 ? 2 : s + 1
  }
  // grass gone to seed in the walks, and daisies where the mower stopped
  for (let i = 0; i < w * 1.3; i++) { const f = 0.05 + (rnd(1000) / 1000) * 0.95, q = down(k, f), x = rnd(w), n = 1 + f * 4; for (let j = 0; j < n; j++) r(x + ((i % 3) - 1) * (j / n) * 1.5, q - j, 1, 1, one(['#dcef94', '#6cb364', '#3b815c'])); }
  for (let i = 0; i < 34; i++) { const f = 0.1 + (rnd(1000) / 1000) * 0.88, q = down(k, f), [cx, half] = track(k, q), x = cx + (rnd(200) / 100 - 1) * half; if (f > 0.45) stamp(r, x, q, DAISY, { b: '#ffffff', y: '#ffc93a' }); else { r(x, q, 2, 1, '#ffffff'); r(x, q, 1, 1, '#ffe08a') } }
  // the arch over the walk, still holding
  { const q = y + 4 + H * 0.012, [cx] = track(k, q), a = 5 + y * 0.055, tall = 8 + y * 0.17; for (const d of [-1, 1]) { r(cx + d * a - 1, q - tall, 2, tall, '#fff6ee'); r(cx + d * a, q - tall, 1, tall, '#b9a9c8'); for (let j = 3; j < tall; j += 4) line(r, cx + d * a - 1, q - j, cx + d * a + 1, q - j - 2, '#ffffff') }
    for (let i = 0; i <= 14; i++) { const e = (i / 14) * Math.PI, X = cx - Math.cos(e) * a, Y = q - tall - Math.sin(e) * a * 0.8, z = 1.6 + y * 0.012 + rnd(2) * 0.6; blot(X, Y + 1, z + 1, z, HEDGE[0]); blot(X, Y, z, z * 0.8, HEDGE[1]); r(X - 1, Y - z * 0.7, 2, 1, HEDGE[3]) }
    for (let i = 0; i < 26; i++) { const e = (rnd(100) / 100) * Math.PI, low = i % 3 === 0, X = low ? cx + (i % 2 ? -1 : 1) * a + rnd(4) - 2 : cx - Math.cos(e) * (a + rnd(4) - 1), Y = low ? q - rnd(tall) : q - tall - Math.sin(e) * a * 0.8 - rnd(3) + 1; r(X, Y, 2, 2, i % 4 ? '#ffc4d8' : ROSE[1]); r(X, Y, 1, 1, '#ffffff') } }
  // the hives, in their old paint
  for (const [x, q, i] of hives(k)) hive(k, x, q, i, 9 + H * 0.022)
  // an urn with more in it than it was made for
  { const x = w * 0.1, q = down(k, 0.41), s = 7 + H * 0.022; soft(0.3, () => blot(x + 2, q + 1, s, 2, '#1d3a4a')); for (let j = 0; j < s * 1.7; j++) { const f = j / (s * 1.7), a = f < 0.18 ? s * 0.55 : f < 0.34 ? s * 0.22 : f < 0.42 ? s * 0.34 : s * (0.25 + Math.sqrt((f - 0.42) / 0.58) * 0.62), Y = q - j; r(x - a, Y, a * 2, 1, '#ddd2d6'); r(x - a, Y, a * 0.7, 1, '#fffaf2'); r(x + a * 0.45, Y, a * 0.55, 1, '#a89bb8') } const t = q - s * 1.7; r(x - s * 0.8, t, s * 1.6, 2, '#fffaf2'); r(x + s * 0.2, t + 1, s * 0.6, 1, '#a89bb8')
    for (let i = 0; i < 9; i++) blot(x - s * 0.8 + (i * s * 1.6) / 8, t - 1 - (i % 3), 3, 2, HEDGE[i % 3]); for (let i = 0; i < 6; i++) for (let j = 0; j < s * (0.15 + (i % 3) * 0.22); j++) r(x - s * 0.75 + i * s * 0.3, t + 2 + j, 1, 1, HEDGE[1 + (j % 2)]); for (let i = 0; i < 9; i++) stamp(r, x - s * 0.9 + rnd(s * 1.8), t + 1 - rnd(s * 0.7), BLOOM, { a: '#8f5ad0', b: '#c39af4', c: '#f0e0ff', y: '#ffe08a' }) }
  // on the left the yew has stopped pretending to be a pillar with a ball on it
  { const s = 24 + y * 0.24, foot = down(k, 0.14), a = s * 0.3, x = a * 0.28, top = foot - s * 1.5; soft(0.28, () => blot(x + 4, foot + 1, a * 1.5, 3, '#1d3a4a'))
    for (let q = Math.round(top); q < foot + 2; q++) { const m = a * (1 + ((q * 7) % 5) * 0.03 + (q > foot - 4 ? 0.12 : 0)); r(x - m, q, m * 2, 1, HEDGE[1]); r(x + m * 0.45, q, m * 0.6, 1, HEDGE[0]); r(x - m, q, m * 0.9, 1, HEDGE[2]) }
    k.blot(x, top + 1, a * 1.25, 3, HEDGE[0]); blossom(k, [[x, top - a * 0.9, a * 1.05]], HEDGE); for (let i = 0; i < s * 3; i++) { const X = x - a + rnd(a * 2.3), q = top + rnd(s * 1.5); r(X, q, 1 + rnd(3), 1, X < x ? HEDGE[3] : one([HEDGE[2], HEDGE[0]])) }
    for (let i = 0; i < 9; i++) limb(k, [x + a * 0.8, top + i * s * 0.16, x + a * 1.2, top + i * s * 0.16 - 4, x + a * (1.3 + rnd(5) / 10), top + i * s * 0.16 + 2], 1.4, 1, [HEDGE[2], HEDGE[3], HEDGE[1]])
    for (let i = 0; i < 16; i++) { const X = x - a * 0.6 + rnd(a * 1.8), q = top - a + rnd(s * 1.6); r(X, q, 3, 2, '#fff0f4'); r(X + 1, q - 1, 1, 1, '#ffffff'); r(X + 1, q + 1, 2, 1, '#e8a9c4') } }
  // and on the right a cherry leans in over everything
  { const C = cherry(k), { x, foot, s } = C, up = (foot - y * 0.27) / (s * 1.78), wood = ['#7a4a58', '#b98084', '#472c44'] as const; soft(0.26, () => blot(x - s * 0.3, foot + 2, s * 0.8, 3, '#1d3a4a'))
    limb(k, [x, foot + 2, x + s * 0.12, foot - s * 0.7 * up, x - s * 0.1, foot - s * 1.3 * up], s * 0.2, s * 0.13, wood); limb(k, [x - s * 0.02, foot - s * 1.1 * up, x - s * 0.2, foot - s * 1.5 * up, x - s * 0.95, foot - s * 1.62 * up], s * 0.1, 2, wood); limb(k, [x, foot - s * 0.8 * up, x - s * 0.2, foot - s * 1.05 * up, x - s * 0.62, foot - s * 1.12 * up], s * 0.06, 1, wood)
    for (let i = 0; i < 7; i++) line(r, x - 2 + rnd(4), foot - s * 0.18 * i, x + 3, foot - s * 0.18 * i, wood[2])
    blossom(k, ([[0.1, 1.9, 0.5], [-0.42, 1.98, 0.46], [-0.95, 1.74, 0.36], [-0.2, 1.55, 0.36], [-0.62, 1.2, 0.2], [0.1, 1.3, 0.26]] as const).map(([a, b, z]) => [x + a * s, foot - b * s * up, z * s * (0.6 + 0.4 * up)] as const), PINK)
    for (let i = 0; i < 70; i++) { const d = rnd(100) / 100, X = x - s * 1.3 + rnd(s * 1.6), q = foot - 2 + d * H * 0.12; r(X, q, 2, 1, i % 3 ? PINK[2] : PINK[3]) } }
  pads(k, turn(k, ['#a9db74', '#8fcb68', '#4f9a60', '#6a5a78'], '#22b0a0', 0.36))
  // up against you: foxgloves on one side, peonies on the other
  const low = k.v.pads ? h - k.v.lay.me.y - k.v.lay.me.ry - 3 : 99
  for (let i = 0; i < w * 1.1; i++) { const x = rnd(w), side = Math.abs(x / w - 0.5) * 2; if (rnd(100) > side * side * 130 - 20) continue; const n = Math.min(x < w * 0.56 ? low : 99, 6 + rnd(8) + side * side * 9), lean = rnd(7) - 3; for (let j = 0; j < n; j++) r(x + lean * (j / n) ** 2, h - j, j < n * 0.5 ? 2 : 1, 1, HEDGE[i % 4 === 0 ? 3 : i % 3]) }
  for (const [x, n, i] of [[0.03, 38, 0], [0.105, 30, 1], [0.175, 21, 0], [0.98, 32, 1]] as const) { const tall = Math.min(x < 0.56 ? low : 99, n), X = w * x, c = i ? ['#fff0f6', '#ffffff', '#d8a8d0'] : ['#d868c8', '#ffb0ea', '#9a3f9c']; r(X, h - tall, 1, tall, '#55a358'); for (let j = 0; j < tall * 0.72; j += 3) { const s = 1 + (j / tall) * 4, d = (j / 3) % 2 ? -1 : 1, q = h - tall + j; r(X + (d < 0 ? -s : 0), q, s + 1, 3, c[0]); r(X + (d < 0 ? -s : 0), q, s, 1, c[1]); r(X + (d < 0 ? -s : 1), q + 2, s, 1, c[2]) } }
  for (const [x, d, i] of [[0.76, 5, 0], [0.86, 13, 1], [0.95, 6, 2], [0.68, 2, 1], [0.22, 3, 2], [0.05, 4, 1], [0.13, 7, 0]] as const) { const K = [KINDS[4], KINDS[3], KINDS[0]][i]; stamp(r, w * x, h - (x < 0.56 ? Math.min(d, low - 9) : d), BIG, { a: K[1], b: K[2], c: K[0], y: K[3] }, big && x > 0.56 ? 2 : 1) }
}, (k, t) => {
  const { w, h, y, r, raw, soft, dark } = k, C = cherry(k)
  // petals: they let go of the cherry and cross the whole garden
  for (let i = 0; i < 34; i++) { const f = ((i * 37 + t * (0.7 + (i % 5) * 0.12)) % 130) / 130, x = C.x + 10 - f * (w * 1.15) * (0.55 + ((i * 29) % 50) / 100) + Math.sin(t * 0.11 + i) * 5, q = y * 0.1 + ((i * 53) % Math.round(y * 0.7)) + f * h * 0.75 + Math.sin(t * 0.16 + i * 2) * 3, flat = (t + i * 3) % 8 < 5; if (x < -2 || q > h) continue; r(x, q, flat ? 2 : 1, 1, i % 3 ? '#ffc4dd' : '#ffffff'); if (flat && i % 4 === 0) r(x, q + 1, 1, 1, '#f08fbc') }
  // bees: out from the hives, round, and home
  for (const [hx, hq, n] of hives(k)) for (let i = 0; i < 3; i++) { const a = t * (0.11 + i * 0.02) + n * 2 + i * 2.1, R = 9 + i * 9, x = hx + Math.sin(a) * R - i * 9, q = hq - 14 - Math.cos(a * 1.7) * (5 + i * 4) - i * 3; if (dark > 0.6 && i) continue; stamp(r, x, q, BEE[(t + i) % 2], { y: '#ffd23c', k: '#3a2838', w: '#ffffff' }) }
  // butterflies, opening and shutting
  for (let i = 0; i < 4; i++) { const x = w * [0.2, 0.5, 0.34, 0.8][i] + Math.sin(t * 0.045 + i * 2) * 20, q = down(k, [0.2, 0.32, 0.6, 0.62][i]) + Math.sin(t * 0.13 + i) * 6, c = ['#fff27a', '#8fd0ff', '#ffffff', '#ff9a6a'][i], open = (t + i * 2) % 5 < 3 ? 2 : 1; r(x - open, q - 1, open, 2, c); r(x + 1, q - 1, open, 2, c); r(x, q - 1, 1, 3, '#4a3450') }
  // the nodding of the beds, where the wind goes over them
  for (let i = 0; i < 18; i++) { const f = 0.08 + ((i * 31) % 90) / 100, q = down(k, f), x = ((i * 67 + t * 1.6) % (w + 40)) - 20; soft(0.28, () => r(x, q, 6 + f * 16, 1, '#fff6d8')) }
  if (dark > 0.4) { const G = glass(k); for (const [a, o] of [[1, 0.07], [0.7, 0.1]] as const) soft(o * dark * (1 + Math.sin(t * 0.3) * 0.12), () => k.blot(G.x, G.foot - G.tall * 0.24, G.a * a * 1.2, G.tall * 0.42 * a, '#ffc86a', true)); for (let i = 0; i < 16; i++) { const a = Math.sin(t * 0.15 + i * 1.7); if (a > 0) raw((i * 43 + Math.sin(t * 0.05 + i) * 8 + w) % w, y + 6 + ((i * 61) % Math.round((h - y) * 0.7)), 1, 1, '#fff3a8') } }
})
