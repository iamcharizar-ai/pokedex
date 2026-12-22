// The brushes for rock, iron and water that the darker places share: a form shaded pixel by pixel from a short palette, laid down in runs.
import type { Kit } from './kit.ts'

/** Smooth hills of number, 0 to 1, the same ones every time: what breaks a flat side into faces. */
export function hills(seed: number): (x: number, y: number) => number {
  const at = (x: number, y: number) => { let n = Math.imul(x + seed * 131, 374761393) ^ Math.imul(y - seed * 57, 668265263); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296 }
  return (x, y) => {
    const a = Math.floor(x), b = Math.floor(y), p = x - a, q = y - b, u = p * p * (3 - 2 * p), v = q * q * (3 - 2 * q)
    return (at(a, b) * (1 - u) + at(a + 1, b) * u) * (1 - v) + (at(a, b + 1) * (1 - u) + at(a + 1, b + 1) * u) * v
  }
}
/** Fill a box by asking each pixel its colour ('' leaves it), one stroke to a run of the same. */
export function fill(k: Kit, x0: number, y0: number, x1: number, y1: number, at: (x: number, y: number) => string, raw = false): void {
  const p = raw ? k.raw : k.r
  x0 = Math.max(0, Math.round(x0)); x1 = Math.min(k.w, Math.round(x1)); y0 = Math.max(0, Math.round(y0)); y1 = Math.min(k.h, Math.round(y1))
  for (let y = y0; y < y1; y++) {
    let from = x0, was = ''
    for (let x = x0; x <= x1; x++) { const c = x < x1 ? at(x, y) : ''; if (c !== was) { if (was) p(from, y, x - from, 1, was); from = x; was = c } }
  }
}
/** The step of a palette, dark to light, that a brightness from 0 to 1 falls on. */
export const step = (of: readonly string[], v: number): string => of[Math.max(0, Math.min(of.length - 1, Math.floor(v * of.length)))]
/** Where the path runs that the screens lay over the ground (camp.ts): its middle and half its width, `d` of the way down to your feet. */
export const way = (k: Kit, d: number): [number, number] => [k.w * (0.56 + Math.sin(d * 4.4 + 0.5) * 0.13 * (1 - d) - d * 0.05), 1.5 + d * d * k.w * 0.36]
/** The ground, shaded in perspective: `at` gets the pixel, how far down it is (0 to 1), and the same point as it lies on the ground
 * (at your feet 10 across is half a phone, and a step of 1 away is some 10 pixels). */
export function land(k: Kit, at: (x: number, y: number, d: number, across: number, away: number) => string): void {
  const tall = k.h - k.y
  fill(k, 0, k.y, k.w, k.h, (x, y) => { const d = (y - k.y) / tall, z = 1 / (d + 0.09); return at(x, y, d, (x - k.w * 0.5) * z * 0.1, Math.log(z) * 10) })
}
/** A line of single pixels, or thicker. */
export function line(k: Kit, x0: number, y0: number, x1: number, y1: number, c: string, thick = 1, raw = false): void {
  const n = Math.max(1, Math.round(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))), p = raw ? k.raw : k.r
  for (let i = 0; i <= n; i++) p(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, thick, thick, c)
}
/** Broken flat stone: which piece of it a point is on (a number from 0 to 1), and how far it is from the crack beside it. */
export function slabs(seed: number): (x: number, y: number) => [id: number, edge: number, dx: number, dy: number] {
  const at = (x: number, y: number, n: number) => { let q = Math.imul(x + seed * 17 + n * 911, 374761393) ^ Math.imul(y + seed * 91, 668265263); q = Math.imul(q ^ (q >>> 13), 1274126177); return ((q ^ (q >>> 16)) >>> 0) / 4294967296 }
  return (x, y) => {
    const a = Math.floor(x), b = Math.floor(y); let one = 9, two = 9, id = 0, dx = 0, dy = 0
    for (let j = b - 1; j <= b + 1; j++) for (let i = a - 1; i <= a + 1; i++) { const p = i + 0.12 + at(i, j, 1) * 0.76 - x, q = j + 0.12 + at(i, j, 2) * 0.76 - y, m = Math.hypot(p, q); if (m < one) { two = one; one = m; id = at(i, j, 3); dx = -p; dy = -q } else if (m < two) two = m }
    return [id, two - one, dx, dy]
  }
}
