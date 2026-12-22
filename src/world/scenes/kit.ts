// The brushes every painted place shares, on the scene's own pixel grid. A place is two functions: `build` paints everything that stands
// still, once, and it is kept; `move` paints the few things that move, over it, eight times a second.
//
// Colours are written as they look at noon. `r` turns each to the hour (blue and dim at night, gold at dusk), so one painting serves the
// whole day. `raw` is for what makes its own light: the sky, windows, embers, stars.
import { mix, type Ctx, type Spot } from '../../screens/stage.ts'
import type { View } from '../Place.tsx'

export type Brush = (x: number, y: number, w: number, h: number, c: string) => void
export interface Kit {
  g: Ctx; w: number; h: number
  /** the line the ground begins at */
  y: number
  /** 0 noon to 1 night, and 0 to 1 of dawn or dusk */
  dark: number; warm: number
  v: View
  /** a block of colour, turned to the hour; and one that is not */
  r: Brush; raw: Brush
  /** an ellipse, by rows: middle and half sizes */
  blot: (x: number, y: number, a: number, b: number, c: string, raw?: boolean) => void
  /** a whole number from 0 up to but not n; the same ones every time a scene is built */
  rnd: (n: number) => number
  one: <T>(of: readonly T[]) => T
  /** draw with this much of the colour below showing through */
  soft: (alpha: number, draw: () => void) => void
}

const parts = new Map<string, [number, number, number, number]>()
function read(c: string): [number, number, number, number] {
  let p = parts.get(c)
  if (p) return p
  if (c[0] === '#') { const h = c.length < 6 ? [...c.slice(1)].map((x) => x + x).join('') : c.slice(1); p = [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16), h.length > 6 ? parseInt(h.slice(6, 8), 16) / 255 : 1] }
  else { const n = c.match(/[\d.]+/g)!.map(Number); p = [n[0], n[1], n[2], n[3] ?? 1] }
  parts.set(c, p)
  return p
}
/** A noon colour at this hour: night takes the red out first, dusk lays gold over the light parts. */
export function toned(c: string, dark: number, warm: number): string {
  let [r, g, b, a] = read(c)
  const grey = r * 0.3 + g * 0.59 + b * 0.11, dull = dark * 0.22
  r += (grey - r) * dull; g += (grey - g) * dull; b += (grey - b) * dull
  r *= 1 - dark * 0.76; g *= 1 - dark * 0.67; b *= 1 - dark * 0.42
  g += dark * 4; b += dark * 22
  r += warm * (22 + r * 0.06); g *= 1 - warm * 0.09; b *= 1 - warm * 0.26
  const n = (x: number) => Math.max(0, Math.min(255, Math.round(x)))
  return a < 1 ? `rgba(${n(r)},${n(g)},${n(b)},${a.toFixed(3)})` : `rgb(${n(r)},${n(g)},${n(b)})`
}

/** Numbers that look scattered and are the same every time. */
export function scatter(seed: number): (n: number) => number {
  let s = (seed % 2147483646) + 1
  return (n) => { s = (s * 16807) % 2147483647; return Math.floor((s / 2147483647) * Math.max(1, n)) }
}
export function kitFor(g: Ctx, v: View, seed: number): Kit {
  const { dark, warm = 0 } = v, seen = new Map<string, string>()
  const raw: Brush = (x, y, w, h, c) => { if (w <= 0 || h <= 0) return; g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))) }
  const r: Brush = (x, y, w, h, c) => { let q = seen.get(c); if (!q) seen.set(c, (q = toned(c, dark, warm))); raw(x, y, w, h, q) }
  const rnd = scatter(seed)
  return {
    g, v, w: v.w, h: v.h, y: v.lay.horizon, dark, warm, r, raw, rnd, one: (of) => of[rnd(of.length)],
    blot: (x, y, a, b, c, bright) => { const p = bright ? raw : r; b = Math.max(1, Math.round(b)); for (let j = -b; j <= b; j++) { const q = Math.round(a * Math.sqrt(Math.max(0, 1 - (j * j) / ((b + 0.4) * (b + 0.4))))); p(Math.round(x) - q, Math.round(y) + j, q * 2 + 1, 1, c) } },
    soft: (alpha, draw) => { const was = g.globalAlpha; g.globalAlpha = alpha; draw(); g.globalAlpha = was },
  }
}
export type Painter = (g: Ctx, v: View, t: number) => void
/** A place from its two halves. The still half is painted again only when its size or the hour has changed. */
export function painted(seed: number, build: (k: Kit) => void, move?: (k: Kit, t: number) => void): Painter {
  let kept: HTMLCanvasElement | undefined, key = ''
  return (g, v, t) => {
    const p = v.pads ? [v.lay.foe, v.lay.me].map((s) => `${s.x},${s.y},${s.rx}`).join() : '', k = [v.w, v.h, v.lay.horizon, Math.round(v.dark * 12), Math.round((v.warm ?? 0) * 8), p].join('/')
    if (!kept || k !== key) {
      kept = document.createElement('canvas'); kept.width = v.w; kept.height = v.h
      build(kitFor(kept.getContext('2d')!, v, seed)); key = k
    }
    ;(g as CanvasRenderingContext2D).drawImage(kept, 0, 0)
    move?.(kitFor(g, v, seed + 7), t)
  }
}

// ── things more than one place is made of ───────────────────────────────────
export interface SkyLook { noon: readonly string[]; dusk?: readonly string[]; night?: readonly string[] }
const DUSK = ['#3d4a8c', '#6a5a9e', '#a8659a', '#e07b82', '#ffab74', '#ffdc9a'], NIGHT = ['#0b1030', '#121a45', '#1b2659', '#28366f', '#3a4a86', '#5a6399']
/** The sky in bands, broken where they meet, its sun or moon at (sx, sy) as shares of the sky, and stars. */
export function sky(k: Kit, look: SkyLook, sun: [number, number] | null = [0.74, 0.5]): void {
  const { w, y, raw, blot, dark, warm, rnd } = k, dusk = look.dusk ?? DUSK, night = look.night ?? NIGHT, n = look.noon.length
  const at = (i: number, of: readonly string[]) => { const f = (i / Math.max(1, n - 1)) * (of.length - 1), a = Math.floor(f); return mix(of[a], of[Math.min(of.length - 1, a + 1)], f - a) }
  const band = look.noon.map((c, i) => mix(mix(c, at(i, dusk), warm * 0.85), at(i, night), dark))
  const tall = (y + 2) / n
  band.forEach((c, i) => {
    raw(0, i * tall, w, tall + 1, c)
    if (i) for (let x = 0; x < w; x += 2) { raw(x + (i % 2), i * tall - 1, 1, 1, c); if (x % 6 === 0) raw(x, i * tall - 3, 3, 1, c) }
  })
  if (dark > 0.4) for (let i = 0; i < 70; i++) { const x = rnd(w), q = rnd(Math.max(1, Math.round(y * 0.8))); raw(x, q, 1, 1, ['#fff6d8', '#b9c8ff', '#8b9be0'][i % 3]); if (i % 23 === 0) { raw(x - 1, q, 3, 1, '#dfe6ff'); raw(x, q - 1, 1, 3, '#dfe6ff') } }
  if (sun) {
    const x = Math.round(w * sun[0]), q = Math.round(y * sun[1]), moon = dark > 0.55
    for (const [d, a] of [[22, 0.1], [16, 0.16], [12, 0.24]] as const) k.soft(a, () => blot(x, q, d, d, moon ? '#a9c4ff' : warm > 0.3 ? '#ffb46a' : '#fff3c0', true))
    blot(x, q, 8, 8, moon ? '#e9f0ff' : warm > 0.3 ? '#ffd48a' : '#fff6cf', true); blot(x - 1, q - 1, 6, 6, moon ? '#ffffff' : '#fffdf0', true)
    if (moon) { blot(x + 3, q + 1, 2, 2, '#c5d2f2', true); blot(x - 3, q + 3, 1, 1, '#c5d2f2', true); blot(x - 2, q - 3, 1, 1, '#d3def8', true) }
  }
}
/** A heap of cloud standing on (x, y), lit from above. `c` is top, body, under. */
export function cloud(k: Kit, x: number, y: number, wide: number, tall: number, c: readonly [string, string, string] = ['#ffffff', '#e6f3fb', '#b9d6ea']): void {
  const n = Math.max(4, Math.round(wide / 5)), puffs: [number, number, number, number][] = []
  for (let i = 0; i < n; i++) { const f = i / (n - 1), up = Math.sin(f * Math.PI) ** 0.7; puffs.push([x - wide / 2 + f * wide, y - up * tall * (0.45 + k.rnd(40) / 100), 4 + up * wide * 0.13 + k.rnd(3), 3 + up * tall * 0.34 + k.rnd(2)]) }
  for (const [a, b, p, q] of puffs) k.blot(a, b + 2, p, q, c[2])
  for (const [a, b, p, q] of puffs) k.blot(a, b, p, Math.max(1, q - 1), c[1])
  for (const [a, b, p, q] of puffs) k.blot(a - 1, b - q * 0.35, p * 0.72, Math.max(1, q * 0.5), c[0])
  k.r(x - wide / 2 - 3, y + 1, wide + 6, 2, c[2]); k.r(x - wide / 2 + 4, y + 3, wide * 0.6, 1, c[2])
}
/** Land against the sky, column by column: `top(x)` is how far above the ground line it stands. */
export function ridge(k: Kit, top: (x: number) => number, c: string, more: { lit?: string; cap?: string; capAt?: number } = {}): void {
  let last = top(-1)
  for (let x = 0; x < k.w; x++) {
    const a = top(x), at = Math.round(k.y - a)
    k.r(x, at, 1, k.y - at + 2, c)
    if (more.lit && a >= last) k.r(x, at, 1, 1 + ((x * 7) % 3), more.lit)
    if (more.cap && a > (more.capAt ?? 0)) k.r(x, at, 1, Math.min(a - (more.capAt ?? 0), 3 + ((x * 13) % 6)), more.cap)
    last = a
  }
}
/** The ground from its line to your feet, row by row, with broken light on it. */
export function floor(k: Kit, far: string, near: string, flecks: readonly [string, string], each = 5): void {
  for (let j = k.y - 1; j < k.h; j++) {
    const f = Math.max(0, (j - k.y) / (k.h - k.y)), c = mix(far, near, f)
    k.r(0, j, k.w, 1, c)
    for (let i = 0; i < each; i++) k.soft(0.22, () => k.r(k.rnd(k.w), j, 3 + k.rnd(8 + f * 22), 1, k.one(flecks)))
  }
}
/** A round-headed bush, or the crown of a tree: `c` from deepest to lit. */
export function leaves(k: Kit, x: number, y: number, a: number, b: number, c: readonly [string, string, string, string], thick = 7): void {
  const { rnd, blot } = k, heads = Array.from({ length: thick }, (_, i) => { const q = (i / thick) * Math.PI * 2; return [x + Math.cos(q) * a * 0.55 + rnd(3), y + Math.sin(q) * b * 0.5, a * 0.5 + rnd(3), b * 0.48 + rnd(2)] as const })
  for (const [p, q, m, n] of heads) blot(p, q + 2, m + 1, n + 1, c[0])
  for (const [p, q, m, n] of heads) blot(p, q, m, n, c[1])
  for (const [p, q, m, n] of heads) if (q <= y + 1) blot(p - 1, q - n * 0.3, m * 0.75, n * 0.55, c[2])
  for (let i = 0; i < a * 1.6; i++) { const q = rnd(628) / 100, d = rnd(90) / 100; const p = x + Math.cos(q) * a * d, m = y + Math.sin(q) * b * d; k.r(p, m, 1 + rnd(2), 1, m < y ? c[3] : c[0]) }
}
/** A standing stone, faceted: lit on its left shoulder, dark on its right. `c` is body, lit, dark. */
export function stone(k: Kit, x: number, y: number, a: number, tall: number, c: readonly [string, string, string]): void {
  k.soft(0.25, () => k.blot(x + 2, y, a + 3, Math.max(1, a * 0.24), '#101428'))
  for (let j = 0; j < tall; j++) {
    const f = j / tall, half = a * Math.pow(f, 0.42) * (0.94 + ((j * 7) % 5) / 40), q = y - tall + j
    k.r(x - half, q, half * 2, 1, c[0]); k.r(x - half, q, Math.max(1, half * (0.75 - f * 0.4)), 1, c[1]); k.r(x + half * (0.25 + f * 0.25), q, half * (0.75 - f * 0.25), 1, c[2])
  }
  for (let i = 0; i < a / 3; i++) { const q = y - 2 - k.rnd(tall * 0.6); k.r(x - a * 0.4 + k.rnd(a), q, 2 + k.rnd(3), 1, k.one(c)) }
}
/** Somewhere to stand in a battle: an ellipse with a rim, its shadow under it. `c` is top, inner, rim, under. */
export function pad(k: Kit, s: Spot, c: readonly [string, string, string, string]): void {
  const { x, y, rx, ry } = s
  k.soft(0.3, () => k.blot(x + 1, y + 4, rx + 3, ry + 1, '#0b1024'))
  k.blot(x, y + 3, rx, ry, c[3]); k.blot(x, y + 1, rx, ry, c[2]); k.blot(x, y, rx - 1, ry - 1, c[0]); k.blot(x, y + 1, rx - 5, Math.max(1, ry - 3), c[1])
  for (let i = 0; i < rx; i++) { const q = k.rnd(628) / 100, d = 0.3 + k.rnd(55) / 100; k.r(x + Math.cos(q) * rx * d, y + Math.sin(q) * ry * d, 1 + k.rnd(3), 1, i % 2 ? c[0] : c[2]) }
}
/** Both of a battle's, when there is a battle. Call it last in `build`. */
export const pads = (k: Kit, c: readonly [string, string, string, string]): void => { if (k.v.pads) { pad(k, k.v.lay.foe, c); pad(k, k.v.lay.me, c) } }
