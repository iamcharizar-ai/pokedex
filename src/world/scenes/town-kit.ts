// What the three towns are built of. Every house stands the same way: its front to you, its right side in shade going back, light from the upper left.
import { mix } from '../../screens/stage.ts'
import { leaves, type Kit } from './kit.ts'

/** A material: lit, body, dim, and the line it is drawn with. */
export type Tones = readonly [string, string, string, string]
export const cool = (c: string, f: number): string => mix(c, '#2b2456', f)
export const sunny = (c: string, f: number): string => mix(c, '#fff2b8', f)
export const lampsOn = (k: Kit): boolean => k.dark > 0.24

/** Light laid over what is there: it brightens, where paint would only grey it. */
export function glow(k: Kit, alpha: number, draw: () => void): void {
  const g = k.g as CanvasRenderingContext2D; g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = alpha * (lampsOn(k) ? 1 : 0.6); draw(); g.restore()
}
/** The front slope of a roof, tile by tile: its eave from x0 to x1, its ridge `rise` above and `dx` to the right. */
export function slope(k: Kit, x0: number, x1: number, eave: number, rise: number, dx: number, c: Tones, row = 4, tile = 6): void {
  const { r, rnd } = k, off = (i: number) => Math.round((dx * i) / rise)
  for (let i = 0; i < rise; i++) r(x0 + off(i), eave - 1 - i, x1 - x0, 1, i % row === 0 ? c[0] : i % row === row - 1 ? c[3] : c[2])
  for (let n = 0; n * row < rise; n++) for (let x = x0 - (n % 2 ? tile / 2 : 0); x < x1; x += tile) {
    const tone = [c[1], c[1], c[1], c[1], mix(c[1], c[0], 0.55), mix(c[1], c[2], 0.6)][rnd(6)], a = Math.max(x0, x), b = Math.min(x1, x + tile - 1)
    for (let q = 1; q < row - 1 && n * row + q < rise; q++) r(a + off(n * row + q), eave - 1 - n * row - q, b - a, 1, tone)
    if (rnd(4) === 0) r(a + off(n * row), eave - 1 - n * row, b - a, 1, sunny(c[0], 0.35))
  }
  r(x0 + dx - 1, eave - rise - 2, x1 - x0 + 2, 1, sunny(c[0], 0.3)); r(x0 + dx - 1, eave - rise - 1, x1 - x0 + 2, 1, c[1]); r(x0 + dx, eave - rise, x1 - x0, 1, c[3])
  r(x0, eave, x1 - x0, 1, c[2]); r(x0, eave + 1, x1 - x0, 1, c[3])
  for (let i = 0; i < rise; i++) { r(x0 + off(i), eave - 1 - i, 1, 1, sunny(c[0], 0.2)); r(x1 + off(i) - 1, eave - 1 - i, 1, 1, c[3]) }
}
/** The side in shade, going back from the front's right corner (x, base); with a rise, the end of a roof that runs across. */
export function flank(k: Kit, x: number, base: number, wall: number, side: number, w: Tones, rise = 0, roof?: Tones): void {
  for (let i = 0; i < side; i++) {
    const up = Math.round(i / 2), half = side / 2, eave = base - wall
    const top = !rise ? eave - up : i <= half ? eave - (rise * i) / half : eave - rise + ((rise - half) * (i - half)) / half
    k.r(x + i, top, 1, base - up - top, i < 1 ? w[3] : w[2])
    for (let j = 6; j < wall; j += 6) if ((i + j) % 9 > 1) k.r(x + i, base - up - j, 1, 1, mix(w[2], w[3], 0.4))
    k.r(x + i, base - up - 2, 1, 2, w[3])
    if (roof) { k.r(x + i, top - 2, 1, 3, roof[2]); k.r(x + i, top + 1, 1, 1, roof[3]) }
  }
}
/** A house with its gable to you: the wall, the point of it, and the right slope of the roof running back. */
export function gable(k: Kit, x: number, base: number, wide: number, wall: number, rise: number, side: number, w: Tones, roof: Tones, over = 3): void {
  const { r } = k, mid = x + wide / 2, eave = base - wall, apex = eave - rise, half = wide / 2 + over, deep = rise + Math.round((over * rise) / (wide / 2)), at = (j: number) => (half * j) / deep
  flank(k, x + wide, base, wall, side, w)
  for (let i = side + 2; i >= 0; i--) for (let j = 0; j <= deep; j++) { const q = (j + 1) % 5; r(mid + at(j) + i, apex + j - Math.round(i / 2), 2, 1, i > side ? roof[3] : q === 0 ? roof[3] : q === 4 ? roof[1] : (i + (j - (j % 5)) * 3) % 6 === 0 ? roof[3] : roof[2]) }
  r(x, eave, wide, wall, w[1])
  for (let j = 0; j < rise; j++) { const q = (wide / 2) * (j / rise); r(mid - q, apex + j, q * 2, 1, w[1]); r(mid - q, apex + j, q * 0.5, 1, w[0]) }
  r(x, eave, Math.round(wide * 0.22), wall, w[0]); r(x + wide - 2, eave, 2, wall, w[2])
  for (let j = 0; j <= deep; j++) { const q = at(j); r(mid - q + 1, apex + j + 3, 3, 1, w[3]); r(mid + q - 4, apex + j + 3, 3, 1, w[3]); r(mid - q - 1, apex + j, 4, 1, roof[0]); r(mid - q - 1, apex + j, 1, 1, sunny(roof[0], 0.4)); r(mid + q - 2, apex + j, 4, 1, roof[1]) ; r(mid - q + 1, apex + j + 1, 2, 1, roof[2]) }
  r(mid - 3, apex - 1, 6, 1, sunny(roof[0], 0.35))
}
/** A plain front: lit down its left side, dim under the eave and at the foot. */
export function face(k: Kit, x: number, base: number, wide: number, wall: number, w: Tones, foot?: Tones): void {
  const { r, rnd } = k, top = base - wall
  r(x, top, wide, wall, w[1]); r(x, top, Math.round(wide * 0.18), wall, w[0]); r(x + wide - 2, top, 2, wall, w[2]); r(x, top, 1, wall, sunny(w[0], 0.4))
  for (let i = 0; i < wide / 5; i++) r(x + 2 + rnd(wide - 7), top + 5 + rnd(wall - 8), 2 + rnd(3), 1, i % 2 ? w[0] : mix(w[1], w[2], 0.5))
  r(x, top, wide, 2, w[3]); r(x, top + 2, wide, 1, w[2])
  if (foot) { r(x, base - 4, wide, 4, foot[1]); r(x, base - 4, wide, 1, foot[0]); for (let i = 0; i < wide; i += 5) r(x + i + (i % 2), base - 3, 1, 3, foot[2]); r(x, base - 1, wide, 1, foot[3]) }
}
/** What a house throws on the ground, to its right and at its feet. */
export function cast(k: Kit, x0: number, x1: number, base: number, side: number, far = 10): void {
  k.soft(0.3, () => { for (let j = 0; j < 4; j++) k.r(x0 + 1 + j, base + j, x1 - x0 + far - j * 2, 1, '#1a1c48'); for (let j = 1; j <= side / 2; j++) k.r(x1 + j * 2, base - j, far - j * 0.4, 1, '#1a1c48') })
}
const GREENS = ['#1f5a3a', '#3f8f3c', '#74bd48'] as const
/** A window. By day it holds the sky, by night the room. */
export function pane(k: Kit, x: number, y: number, w: number, h: number, f: Tones, o: { box?: boolean; shut?: Tones; cross?: boolean } = {}): void {
  const { r, raw, blot, rnd } = k
  if (o.shut) for (const q of [x - 5, x + w + 1]) { r(q, y - 1, 4, h + 2, o.shut[3]); r(q, y - 1, 3, h + 1, o.shut[1]); for (let j = 1; j < h; j += 2) r(q, y + j, 3, 1, o.shut[0]) }
  r(x - 1, y - 1, w + 2, h + 2, f[3])
  if (lampsOn(k)) { raw(x, y, w, h, '#ffbf55'); raw(x, y, w, Math.ceil(h * 0.45), '#ffe08a'); raw(x + Math.floor(w / 2) - 1, y + 1, 3, 2, '#fffbd8'); raw(x, y + h - 1, w, 1, '#e58a3c') }
  else { r(x, y, w, h, '#6fb2d6'); r(x, y, w, Math.ceil(h * 0.35), '#3f78a8'); for (let i = 0; i < h - 1; i++) if (i < w - 2) r(x + i, y + h - 2 - i, 2, 1, '#dff5fb') }
  if (o.cross !== false) { r(x + Math.floor(w / 2), y, 1, h, f[0]); r(x, y + Math.floor(h / 2), w, 1, f[0]) }
  r(x - 1, y - 1, w + 2, 1, f[1]); r(x - 2, y + h + 1, w + 4, 1, f[0])
  if (o.box) { r(x - 2, y + h + 1, w + 4, 3, '#7c4a2c'); r(x - 2, y + h + 1, w + 4, 1, '#c08552'); for (let i = -2; i < w + 2; i++) { r(x + i, y + h - 1 - (i & 1), 1, 2, GREENS[1 + (i & 1)]); if (i % 3 === 0) r(x + i, y + h - 2 + rnd(2), 2, 1, ['#ff6f8f', '#ffd24a', '#fff4f0', '#e84a5f'][rnd(4)]) } }
  if (lampsOn(k)) glow(k, 0.1, () => { blot(x + w / 2, y + h / 2, w * 0.7 + 5, h * 0.7 + 5, '#ffb84a', true); blot(x + w / 2, y + h / 2, w * 0.7 + 2, h * 0.7 + 2, '#ffd88a', true) })
}
/** A door and its step. */
export function doorway(k: Kit, x: number, base: number, w: number, h: number, c: Tones, o: { round?: boolean; glass?: boolean; step?: Tones } = {}): void {
  const { r, raw, blot } = k, s = o.step ?? ['#f2ead8', '#cfc3ac', '#a3957f', '#6d614f']
  const cut = (j: number) => (o.round ? Math.max(0, Math.round(w / 2 - Math.sqrt(Math.max(0, (w / 2) ** 2 - (w / 2 - j - 0.5) ** 2)))) : 0)
  for (let j = 0; j < h; j++) { const q = j < w / 2 ? cut(j) : 0; r(x - 2 + q, base - h - 1 + j, w + 4 - q * 2, 1, c[3]) }
  r(x - 2, base - 2, w + 4, 2, c[3])
  for (let j = 0; j < h; j++) { const q = j < w / 2 ? cut(j) : 0; if (o.glass) { if (lampsOn(k)) raw(x + q, base - h + j, w - q * 2, 1, j < h * 0.5 ? '#ffe596' : '#ffc45e'); else r(x + q, base - h + j, w - q * 2, 1, j < 3 ? '#4a86b4' : '#8cc8e2') } else { r(x + q, base - h + j, w - q * 2, 1, c[1]); r(x + q, base - h + j, 2, 1, c[0]) } }
  if (o.glass) { r(x + Math.floor(w / 2), base - h, 1, h, c[1]); if (!lampsOn(k)) for (let i = 0; i < 6; i++) { r(x + 1 + (i >> 1), base - 5 - i, 1, 1, '#eafaff'); r(x + w / 2 + 2 + (i >> 1), base - 5 - i, 1, 1, '#eafaff') } r(x, base - 1, w, 1, c[2]) }
  else { for (let i = 3; i < w - 1; i += 3) r(x + i, base - h + 3, 1, h - 4, c[2]); r(x + w - 2, base - Math.round(h * 0.45), 1, 2, '#ffe27a') }
  r(x - 3, base, w + 6, 2, s[1]); r(x - 3, base, w + 6, 1, s[0]); r(x - 3, base + 2, w + 6, 1, s[3])
  if (lampsOn(k)) glow(k, 0.16, () => blot(x + w / 2, base + 5, w + 4, 4, '#ffc860', true))
}
/** Posts and braces over plaster. */
export function timber(k: Kit, x: number, base: number, wide: number, wall: number, at: readonly number[], c: Tones): void {
  const { r } = k, top = base - wall
  for (const q of [0, ...at, wide - 2]) { r(x + q, top + 2, 2, wall - 4, c[1]); r(x + q, top + 2, 1, wall - 4, c[0]) }
  r(x, base - 5, wide, 1, c[1]); r(x, top + 2, wide, 2, c[1]); r(x, top + 2, wide, 1, c[0])
}
export function chimney(k: Kit, x: number, top: number, w: number, tall: number, c: Tones): void {
  const { r } = k
  r(x, top, w, tall, c[1]); r(x, top, Math.max(1, Math.round(w * 0.3)), tall, c[0]); r(x + w - 2, top, 2, tall, c[2])
  for (let j = 3; j < tall; j += 3) { r(x, top + j, w, 1, mix(c[1], c[3], 0.35)); r(x + 1 + (j % 2) * 2, top + j - 2, 1, 2, mix(c[1], c[3], 0.35)) }
  r(x - 1, top - 2, w + 2, 3, c[1]); r(x - 1, top - 2, w + 2, 1, c[0]); r(x - 1, top, w + 2, 1, c[3]); r(x + 1, top - 3, w - 2, 1, c[3])
}
/** Smoke going up from (x, y) and thinning; `sway` is the wind. */
export function smoke(k: Kit, x: number, y: number, t: number, c: string, n = 6, big = 1, tall = 30): void {
  for (let i = 0; i < n; i++) { const q = (t * 0.55 + (i * tall) / n) % tall, f = q / tall; k.soft(0.62 * (1 - f), () => { const a = x + Math.sin(q * 0.22 + i) * 1.6 + q * 0.32, s = (1.4 + f * 3.4) * big; k.blot(a, y - q, s, s * 0.7, c); k.blot(a - s * 0.3, y - q - s * 0.3, s * 0.55, s * 0.3, sunny(c, 0.45)) }) }
}
/** Paving wherever `inside` says there is road: six-sided stones that grow as they come nearer, `loose` (0 to 1) how far they have shifted. */
export function cobbles(k: Kit, y0: number, y1: number, inside: (x: number, y: number) => boolean, c: Tones, size: readonly [number, number] = [6, 11], loose = 0.5): void {
  const { r, w } = k, hash = (i: number, j: number) => { const q = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return q - Math.floor(q) }
  let v = 0
  for (let y = Math.round(y0); y < y1; y++) {
    const s = size[0] + (size[1] - size[0]) * ((y - y0) / Math.max(1, y1 - y0)); v += 1 / (s * 0.52)
    let from = 0, was = ''
    const put = (to: number) => { if (was) r(from, y, to - from, 1, was) }
    for (let x = 0; x <= w; x++) {
      let hue = ''
      if (x < w && inside(x, y)) {
        const u = (x - w / 2) / s, row = Math.floor(v); let a = 9, b = 9, id = 0, above = 0
        for (let q = row - 1; q <= row + 1; q++) { const o = Math.abs(q % 2) / 2, n = Math.round(u - o); for (let p = n - 1; p <= n + 1; p++) { const X = p + o + (hash(p, q) - 0.5) * loose, Y = q + 0.5 + (hash(q, p + 40) - 0.5) * loose, d = Math.hypot(u - X, (v - Y) * 0.86); if (d < a) { b = a; a = d; id = hash(p + 9, q - 7); above = v - Y } else if (d < b) b = d } }
        const T = id > 0.82 ? sunny(c[1], 0.3) : id > 0.6 ? c[0] : id < 0.2 ? c[2] : id < 0.36 ? mix(c[1], c[2], 0.5) : c[1]
        hue = (b - a) * s < 1.25 ? c[3] : above < -0.16 && (b - a) * s < 3.4 ? sunny(T, 0.35) : above > 0.2 && (b - a) * s < 2.8 ? mix(T, c[3], 0.4) : T
      }
      if (hue !== was) { put(x); from = x; was = hue }
    }
  }
}
/** A round square: rings of stone about (x, y), each cut to the middle, with a darker course at `band` of the way out. */
export function rings(k: Kit, x: number, y: number, a: number, b: number, c: Tones, trim: Tones, wide = 8): void {
  const { r } = k, n = Math.round(a / wide), hash = (i: number, j: number) => (Math.abs(Math.sin(i * 12.9898 + j * 78.233) * 43758.5453) % 1)
  for (let j = -Math.round(b); j <= b; j++) {
    const v = j / b, half = Math.sqrt(Math.max(0, 1 - v * v)) * a; let from = -Math.round(half), was = ''
    const put = (to: number) => { if (was && to > from) r(x + from, y + j, to - from, 1, was) }
    for (let i = -Math.round(half); i <= half; i++) {
      const u = i / a, d = Math.sqrt(u * u + v * v) * n, ring = Math.floor(d), f = d - ring, slabs = Math.max(6, Math.round((ring + 0.5) * 4.6)), g = ((Math.atan2(v, u) / (Math.PI * 2) + 0.5) * slabs + (ring % 2) / 2), slab = Math.floor(g) % slabs, m = g - Math.floor(g), q = hash(ring, slab), T = ring === n - 1 || ring === n - 4 ? trim : c
      const gap = Math.min(f, 1 - f) * (a / n) * (Math.abs(v) > 0.55 ? b / a : 1) < 0.55 || Math.min(m, 1 - m) * ((ring + 0.5) / n) * a * 6.28 / slabs < 0.5
      const hue = gap ? T[2] : f > 0.72 && v < 0 ? sunny(T[1], 0.3) : f < 0.28 && v > 0 ? sunny(T[1], 0.3) : q > 0.8 ? T[0] : q < 0.22 ? mix(T[1], T[2], 0.45) : q < 0.5 ? mix(T[1], T[0], 0.4) : T[1]
      if (hue !== was) { put(i); from = i; was = hue }
    }
    put(Math.round(half) + 1)
  }
}
/** Tufts, by handfuls, where `inside` lets them grow. */
export function tufts(k: Kit, n: number, y0: number, y1: number, inside: (x: number, y: number) => boolean, c: readonly string[], blooms: readonly string[] = [], one = 6): void {
  const { r, rnd, w } = k
  for (let i = 0; i < n; i++) {
    const x = rnd(w), y = y0 + rnd(y1 - y0); if (!inside(x, y)) continue
    const tall = 2 + Math.round(((y - y0) / (y1 - y0)) * 3)
    for (let j = 0; j < 4; j++) { const a = x + j * 2 + rnd(2), q = y + rnd(3), s = tall - (j % 2); r(a, q - s, 1, s, c[rnd(c.length)]); r(a + (j < 2 ? -1 : 1), q - s, 1, 1, c[0]) }
    if (blooms.length && i % one === 0) { const b = blooms[rnd(blooms.length)]; for (let j = 0; j < 3; j++) { const a = x + rnd(9), q = y - tall - rnd(3) + j; r(a, q + 1, 1, 3, c[c.length - 1]); r(a - 1, q, 3, 1, b); r(a, q - 1, 1, 3, b); r(a, q, 1, 1, '#fff3a8') } }
  }
}
export type Leaf = readonly [string, string, string, string]
export const LEAF: Leaf = ['#1d5641', '#33803f', '#63ad45', '#b4dd66']
export function tree(k: Kit, x: number, y: number, s: number, c: Leaf = LEAF): void {
  k.soft(0.3, () => k.blot(x + s * 0.3, y, s * 0.8, Math.max(2, s * 0.18), '#1a1c48'))
  const a = Math.max(2, Math.round(s * 0.2)); k.r(x - a / 2 - 1, y - s * 0.8, a + 2, s * 0.8, '#4a2d2a'); k.r(x - a / 2, y - s * 0.8, a, s * 0.8 - 1, '#7a4c33'); k.r(x - a / 2, y - s * 0.8, 1, s * 0.8 - 1, '#b67d4b'); k.r(x - a / 2 - 2, y - 1, a + 4, 1, '#4a2d2a')
  leaves(k, x, y - s * 1.15, s * 0.68, s * 0.62, c, 8)
}
export function bush(k: Kit, x: number, y: number, a: number, blooms: readonly string[] = [], c: Leaf = LEAF): void {
  k.soft(0.28, () => k.blot(x + 1, y, a + 1, Math.max(1, a * 0.25), '#1a1c48'))
  leaves(k, x, y - a * 0.5, a * 0.85, a * 0.5, c, 6)
  for (let i = 0; blooms.length && i < a * 0.9; i++) { const q = x - a * 0.9 + k.rnd(a * 1.8), j = y - 1 - k.rnd(a * 0.95), b = blooms[k.rnd(blooms.length)]; k.r(q, j, 2, 2, b); k.r(q, j, 1, 1, '#fff6dc') }
}
export function fence(k: Kit, x0: number, x1: number, y: number, c: Tones, tall = 8): void {
  const { r } = k
  for (const j of [2, 5]) { r(x0, y - tall + j, x1 - x0, 1, c[0]); r(x0, y - tall + j + 1, x1 - x0, 1, c[3]) }
  for (let x = x0; x < x1; x += 5) { r(x, y - tall + 1, 3, tall, c[3]); r(x, y - tall, 2, tall, c[1]); r(x, y - tall, 1, tall, c[0]); r(x, y - tall - 1, 1, 1, c[0]) }
}
/** A lamp on a post, and the ground it lights. */
export function lamp(k: Kit, x: number, y: number, tall: number, c: Tones = ['#8a93a8', '#4c5470', '#363c56', '#22263e']): void {
  const { r, raw, soft, blot } = k, on = lampsOn(k), top = y - tall
  soft(0.3, () => blot(x + 2, y, 4, 1, '#1a1c48'))
  r(x - 1, top + 6, 3, tall - 6, c[3]); r(x - 1, top + 6, 1, tall - 6, c[0]); r(x, top + 6, 1, tall - 6, c[1]); r(x - 2, y - 2, 5, 2, c[1]); r(x - 2, y - 2, 5, 1, c[0])
  r(x - 3, top + 5, 7, 1, c[3]); r(x - 3, top - 1, 7, 1, c[1]); r(x - 2, top - 2, 5, 1, c[0]); r(x, top - 3, 1, 1, c[0])
  if (on) { raw(x - 2, top, 5, 5, '#ffd873'); raw(x - 1, top + 1, 3, 3, '#fffbd8') } else { r(x - 2, top, 5, 5, '#cfe6ee'); r(x - 2, top, 2, 3, '#ffffff') }
  r(x - 3, top, 1, 5, c[3]); r(x + 3, top, 1, 5, c[3])
  if (on) { for (const [a, q] of [[15, 0.07], [10, 0.1], [6, 0.16]] as const) glow(k, q, () => blot(x, top + 2, a, a, '#ffc860', true)); glow(k, 0.15, () => { blot(x, y + 1, 17, 5, '#ffc860', true); blot(x, y + 1, 10, 3, '#ffe08a', true) }) }
}
export function crate(k: Kit, x: number, y: number, s: number): void {
  const { r } = k; k.soft(0.3, () => r(x + 1, y - 1, s + 4, 2, '#1a1c48'))
  r(x, y - s, s, s, '#5a3524'); r(x + 1, y - s + 1, s - 2, s - 2, '#b57c45'); r(x + 1, y - s + 1, s - 2, 1, '#e8b872'); for (let i = 3; i < s - 2; i += 3) r(x + 1, y - s + i, s - 2, 1, '#8a5832'); r(x + 1, y - s + 1, 1, s - 2, '#e8b872'); for (let i = 2; i < s - 2; i++) r(x + i, y - 1 - i, 1, 1, '#e0a862')
}
export function barrel(k: Kit, x: number, y: number, c: Tones = ['#d99a5a', '#a0683a', '#754628', '#40261f']): void {
  const { r } = k; k.soft(0.3, () => k.blot(x + 5, y, 6, 1, '#1a1c48'))
  r(x, y - 9, 8, 9, c[3]); r(x - 1, y - 7, 10, 5, c[3]); r(x + 1, y - 9, 6, 8, c[1]); r(x, y - 7, 8, 5, c[1]); r(x + 1, y - 8, 2, 7, c[0]); r(x + 5, y - 8, 2, 7, c[2]); r(x, y - 7, 8, 1, '#7f8aa0'); r(x, y - 3, 8, 1, '#7f8aa0'); r(x + 1, y - 9, 6, 1, sunny(c[0], 0.4))
}
export interface Look { hair: string; top: string; legs: string; hat?: string; long?: boolean; skin?: string }
/** One of the townsfolk, sixteen high, walking: `t` moves the legs, `way` is which way they face. */
export function person(k: Kit, x: number, y: number, t: number, way: 1 | -1 | 0, p: Look): void {
  const { r } = k, s = way ? t % 4 : 0, up = s % 2 ? 1 : 0, line = '#33263c', skin = p.skin ?? '#f6c79c', q = y - up
  k.soft(0.3, () => k.blot(x, y, 5, 1, '#1a1c48'))
  r(x - 3, q - 4, 3, 4 + (s === 1 ? 0 : up), line); r(x + 1, q - 4, 3, 4 + (s === 3 ? 0 : up), line); r(x - 2, q - 4, 1, 3, p.legs); r(x + 2, q - 4, 1, 3, p.legs)
  r(x - 4, q - 9, 9, 6, line); r(x - 3, q - 9, 7, 5, p.top); r(x - 3, q - 9, 2, 5, sunny(p.top, 0.4)); r(x - 4, q - 6 + (s === 1 ? 1 : 0), 1, 2, skin); r(x + 4, q - 6 + (s === 3 ? 1 : 0), 1, 2, skin)
  r(x - 4, q - 16, 9, 7, line); r(x - 3, q - 17, 7, 9, line); r(x - 3, q - 15, 7, 6, skin); r(x - 3, q - 16, 7, 3, p.hair); r(x - 3, q - 16, 4, 1, sunny(p.hair, 0.35))
  if (p.long) { r(x - 4, q - 14, 1, 6, p.hair); r(x + 4, q - 14, 1, 6, p.hair) }
  if (way) r(way > 0 ? x - 3 : x + 2, q - 14, 2, 3, p.hair)
  r(x - 1 + way, q - 12, 1, 2, line); r(x + 2 + way - (way > 0 ? 1 : 0), q - 12, 1, 2, line)
  if (p.hat) { r(x - 5, q - 15, 11, 1, line); r(x - 4, q - 16, 9, 1, p.hat); r(x - 2, q - 18, 5, 2, p.hat); r(x - 2, q - 18, 3, 1, sunny(p.hat, 0.4)) }
}
/** There and back between two places, with a rest at each end. */
export function stroll(t: number, a: number, b: number, pace: number, late = 0): [number, 1 | -1 | 0] {
  const n = Math.abs(b - a) / pace, rest = 26, q = (t + late) % (2 * (n + rest))
  return q < n ? [a + (b - a) * (q / n), b > a ? 1 : -1] : q < n + rest ? [b, 0] : q < 2 * n + rest ? [b + (a - b) * ((q - n - rest) / n), b > a ? -1 : 1] : [a, 0]
}
export function birds(k: Kit, t: number, n: number, y: number, c: string): void {
  for (let i = 0; i < n; i++) { const x = ((t * 0.9 + i * 13 + (i % 3) * 5) % (k.w + 60)) - 20, q = y + ((i * 7) % 11) + Math.sin(t * 0.12 + i) * 2, f = (t + i * 2) % 6 < 3 ? 1 : 0; k.r(x - 2, q - f, 2, 1, c); k.r(x, q, 1, 1, c); k.r(x + 1, q - f, 2, 1, c) }
}
/** Fire standing at (x, y). */
export function flame(k: Kit, x: number, y: number, s: number, t: number): void {
  const { raw, blot } = k; glow(k, 0.13, () => { blot(x, y - s * 0.6, s * 2.4, s * 2, '#ff9a3c', true); blot(x, y - s * 0.6, s * 1.5, s * 1.3, '#ffc45e', true) })
  // a wide belly drawn up to a tip that leans, and a paler one inside it
  for (const [m, c, d] of [[1, '#f0562a', '#ff8a34'], [0.68, '#ffb03a', '#ffd25a'], [0.38, '#fff0a8', '#fffbe0']] as const) { const n = Math.round(s * 1.7 * m); for (let i = 0; i < n; i++) { const f = i / n, a = s * 0.5 * m * (f < 0.25 ? 0.75 + f : (1 - f) * 1.33), o = Math.sin(t * 0.9 + f * 3) * f * s * 0.28; raw(x - a + o, y - i, Math.max(1, a * 2), 1, f < 0.45 ? c : d) } }
  for (let i = 0; i < 2; i++) { const q = (t + i * 5) % 10; raw(x + Math.sin(q + i * 2) * s * 0.4, y - s * 1.5 - q, 1, 1, '#ffc45e') }
}
/** Something hanging from (x, y) that the wind moves, row by row. */
export function banner(k: Kit, x: number, y: number, w: number, tall: number, t: number, c: Tones, mark?: string): void {
  for (let j = 0; j < tall; j++) { const o = Math.round(Math.sin(t * 0.35 - j * 0.32) * (j / tall) * 1.6); k.r(x + o, y + j, w, 1, c[1]); k.r(x + o, y + j, 1, 1, c[0]); k.r(x + o + w - 1, y + j, 1, 1, c[2]); if (Math.sin(t * 0.35 - j * 0.32 + 1.3) > 0.75) k.r(x + o + 1, y + j, w - 2, 1, mix(c[1], c[0], 0.4)); if (mark && j > tall * 0.3 && j < tall * 0.3 + 5) { const q = 2 - Math.abs(j - Math.round(tall * 0.3) - 3); k.r(x + o + w / 2 - q - 0.5, y + j, q * 2 + 1, 1, mark) } }
  k.r(x - 1, y - 1, w + 2, 1, c[3])
}
/** The round sign of the road: a ball, red over white. */
export function ball(k: Kit, x: number, y: number, s: number): void {
  k.blot(x, y, s + 1, s + 1, '#2a2136'); for (let j = -s; j <= s; j++) { const q = Math.round(Math.sqrt(Math.max(0, (s + 0.3) ** 2 - j * j))); k.r(x - q, y + j, q * 2 + 1, 1, j < 0 ? '#d93a34' : '#f7f4ec'); if (j < 0) k.r(x - q, y + j, q, 1, j < -s / 3 ? '#ff7a64' : '#e64c40'); else k.r(x + q * 0.4, y + j, q * 0.6 + 1, 1, '#cfc8d0') }
  k.r(x - s, y, s * 2 + 1, 1, '#2a2136'); k.r(x - 1, y - 1, 3, 3, '#2a2136'); k.r(x, y, 1, 1, '#ffffff')
}
const GLYPHS: Record<string, string> = { M: '101111101101', A: '010101111101', R: '110101110101', T: '111010010010', G: '011100101011', Y: '101101010010' }
/** Three-by-four letters, for a sign over a shop. */
export function letters(k: Kit, x: number, y: number, s: string, c: string, raw = false): void {
  const p = raw ? k.raw : k.r; [...s].forEach((l, i) => { const m = GLYPHS[l] ?? ''; for (let j = 0; j < m.length; j++) if (m[j] === '1') p(x + i * 4 + (j % 3), y + Math.floor(j / 3), 1, 1, c) })
}
