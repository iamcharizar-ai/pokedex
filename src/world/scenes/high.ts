// Brushes for the high places and the old ones (snow, pass, ruins) and for the insides of the Frontier's halls: shapes with corners,
// tapering limbs, mountains with a lit side, pines under snow.
import { mix } from '../../screens/stage.ts'
import type { Kit } from './kit.ts'

export type Pt = readonly [number, number]
/** A colour with its own idea of dusk and of night, for the things one rule cannot turn (snow, stone in low light): already at the hour, so draw it raw. */
export const hour = (k: Kit, noon: string, dusk: string, night: string): string => mix(mix(noon, dusk, Math.min(1, k.warm)), night, Math.min(1, k.dark * (1 - k.warm * 0.5)))
export const hours = (k: Kit, rows: readonly (readonly [string, string, string])[]): string[] => rows.map((q) => hour(k, q[0], q[1], q[2]))
/** The same brushes for colours already at the hour. */
export const own = (k: Kit): Kit => ({ ...k, r: k.raw, blot: (x, y, a, b, c) => k.blot(x, y, a, b, c, true) })
/** A shape from its corners, filled row by row. */
export function poly(k: Kit, pts: readonly Pt[], c: string, raw = false): void {
  const p = raw ? k.raw : k.r, ys = pts.map((q) => q[1]), top = Math.max(0, Math.ceil(Math.min(...ys))), end = Math.min(k.h, Math.floor(Math.max(...ys)))
  for (let y = top; y <= end; y++) {
    const xs: number[] = []
    for (let i = 0; i < pts.length; i++) { const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % pts.length]; if ((ay <= y && by > y) || (by <= y && ay > y)) xs.push(ax + ((y - ay) / (by - ay)) * (bx - ax)) }
    xs.sort((a, b) => a - b)
    for (let i = 0; i + 1 < xs.length; i += 2) { const a = Math.round(xs[i]), b = Math.round(xs[i + 1]); if (b >= a) p(a, y, b - a + 1, 1, c) }
  }
}
/** A line one or more pixels thick. */
export function line(k: Kit, ax: number, ay: number, bx: number, by: number, c: string, thick = 1, raw = false): void {
  const n = Math.max(1, Math.round(Math.max(Math.abs(bx - ax), Math.abs(by - ay)))), p = raw ? k.raw : k.r
  for (let i = 0; i <= n; i++) p(ax + ((bx - ax) * i) / n, ay + ((by - ay) * i) / n, thick, thick, c)
}
/** Points along a smooth curve through `pts`. */
export function curve(pts: readonly Pt[], step = 1): Pt[] {
  const out: Pt[] = [], at = (i: number) => pts[Math.max(0, Math.min(pts.length - 1, i))]
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)], n = Math.max(1, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) / step))
    for (let j = 0; j < n; j++) { const t = j / n, m = (z: 0 | 1) => 0.5 * (2 * b[z] + (c[z] - a[z]) * t + (2 * a[z] - 5 * b[z] + 4 * c[z] - d[z]) * t * t + (3 * b[z] - a[z] - 3 * c[z] + d[z]) * t * t * t); out.push([m(0), m(1)]) }
  }
  out.push(at(pts.length - 1)); return out
}
/** Something long that tapers: a rib, a horn, a root. `c` is body, lit, dark; `a` and `b` are its half widths at its two ends. */
export function limb(k: Kit, pts: readonly Pt[], a: number, b: number, c: readonly [string, string, string], raw = false): void {
  const way = curve(pts, 1.4), n = way.length, wide = (i: number) => a + ((b - a) * i) / n
  const dab = (x: number, y: number, z: number, q: string) => (z < 0.8 ? (raw ? k.raw : k.r)(x, y, 1, 1, q) : k.blot(x, y, z, z, q, raw))
  way.forEach(([x, y], i) => { const z = wide(i); dab(x + (z > 1.6 ? 1 : 0), y + (z > 1.6 ? 1 : 0), z, c[2]) })
  way.forEach(([x, y], i) => dab(x, y, wide(i) * 0.82, c[0]))
  way.forEach(([x, y], i) => { const z = wide(i); if (z >= 1.4) { if (z < 2.6) (raw ? k.raw : k.r)(x - z * 0.5, y - z * 0.4, 2, 2, c[1]); else dab(x - z * 0.36, y - z * 0.36, z * 0.36, c[1]) } })
}
/** A mountain with its left side to the light. `c` is lit, lit but broken, shade, deep; `rough` how jagged. */
export function mount(k: Kit, x: number, foot: number, wide: number, tall: number, c: readonly string[], rough = 1, raw = false): void {
  const { rnd } = k, r = raw ? k.raw : k.r, each = wide / 2 / tall, spurs: { x: number; way: number; n: number; life: number }[] = []
  let a = 0, b = 0, m = 0, ja = 0, jb = 0, lean = 0
  for (let j = 0; j < tall; j++) {
    const q = foot - tall + j, f = j / tall
    if (j % 5 === 0) { ja = (rnd(200) / 100 - 1) * rough * 0.8; jb = (rnd(200) / 100 - 1) * rough * 0.8; lean = (rnd(200) / 100 - 0.75) * 0.9 }
    a = Math.max(0.3, a + each * (1 + ja)); b = Math.max(0.3, b + each * (1 + jb)); m = Math.max(-a * 0.5, Math.min(b * 0.55, m + lean))
    r(x - a, q, a + m, 1, c[0]); r(x + m, q, b - m + 1, 1, c[2])
    if (j > 3 && j % Math.max(4, Math.round(tall / 11)) === 0) { spurs.push({ x: x + m, way: -0.45 - rnd(60) / 100, n: 1, life: 6 + rnd(tall * 0.35) }); spurs.push({ x: x + m + 1, way: 0.4 + rnd(70) / 100, n: 1, life: 6 + rnd(tall * 0.4) }) }
    for (const s of spurs) {
      if (s.life-- <= 0) continue
      s.x += s.way; s.n = Math.min(2 + f * 5, s.n + 0.22)
      if (s.way < 0) { if (s.x > x - a + 1) r(s.x, q, Math.min(s.n, x + m - s.x), 1, c[1]) } else if (s.x < x + b - 1) { r(s.x, q, Math.min(s.n, x + b - s.x), 1, c[3]); if (j % 3) r(s.x - 1, q, 1, 1, c[1]) }
    }
  }
}
/** A pine: `c` is its needles from deep to lit, `cap` the snow on it, lit and in shade. */
export function pine(k: Kit, x: number, foot: number, tall: number, c: readonly [string, string, string], cap?: readonly [string, string], lean = 0): void {
  const { r, rnd } = k, n = Math.max(3, Math.round(tall / 11)), trunk = Math.max(1, tall / 22)
  r(x - trunk / 2, foot - tall * 0.16, trunk, tall * 0.16, '#4a3550')
  for (let i = n - 1; i >= 0; i--) {
    const f = (i + 1) / n, half = Math.max(1.5, tall * 0.045 + f * tall * 0.23), high = (tall * 0.9) / n, y0 = foot - tall + i * high, x0 = x + lean * (1 - f)
    for (let d = -Math.round(half); d <= half; d++) {
      const e = Math.abs(d) / half, up = y0 + e * e * high * 0.95 + (e > 0.7 ? 1 : 0), low = y0 + high * 1.32 - (((d + 99) * 5 + i * 3) % 4) * tall * 0.012 + e * high * 0.16, deep = low - up
      if (deep <= 0) continue
      r(x0 + d, up, 1, deep, d < -half * 0.2 ? c[1] : c[0]); if (d < 0 && deep > 4) r(x0 + d, up + deep * 0.45, 1, deep * 0.25, c[2])
      if (cap) { const s = deep * (0.4 + (((d + 99) * 7 + i * 5) % 5) * 0.05) * (tall < 24 ? 0.9 : 1); r(x0 + d, up, 1, Math.max(1, s), d < half * 0.25 ? cap[0] : cap[1]); if (s > 3) r(x0 + d, up + s - 1, 1, 1, cap[1]) }
    }
  }
  if (cap && tall > 40) for (let i = 0; i < 5; i++) r(x - 1 + rnd(3), foot - tall - 1 + i, 2, 1, cap[0])
}
/** A swell of ground (a drift, a dune, a bank): its own light runs along the crest and falls away under it. `c` from crest to hollow. */
export function swell(k: Kit, top: (x: number) => number, deep: number, c: readonly string[], end = k.h, raw = false): void {
  const p = raw ? k.raw : k.r
  for (let x = 0; x < k.w; x++) {
    const y = Math.round(top(x)), down = top(x + 3) - top(x - 3), fall = deep * (1 - Math.max(-0.45, Math.min(0.5, down * 0.16)))
    let at = y
    c.forEach((q, i) => {
      const next = i === c.length - 1 ? end : Math.round(y + fall * [0.05, 0.24, 0.5, 0.78, 1.1][i] + ((x * 7 + i * 5) % 3 === 0 ? 1 : 0))
      if (next > at) { p(x, at, 1, next - at, q); if (i && (x + i) % 2) p(x, at - 1, 1, 1, q); at = next }
    })
  }
}
/** The light a lamp throws on the ground, or the air round it: rings, brighter to the middle. */
export function glow(k: Kit, x: number, y: number, a: number, b: number, c: string, strong = 0.12, rings = 4): void {
  for (let i = 0; i < rings; i++) { const f = 1 - i / rings; k.soft(strong, () => k.blot(x, y, a * f, b * f, c, true)) }
}
