// Shapes the coast, the cliffs, the marsh and the gardens have in common: lines, limbs, birds, and the ground measured from its line to your feet.
import { mix } from '../../screens/stage.ts'
import type { Brush, Kit } from './kit.ts'

/** a row of the ground: 0 at its line, 1 at your feet */
export const down = (k: Kit, f: number): number => k.y + f * (k.h - k.y)
/** The way the screens wear a path into the ground (camp.ts), so a scene can plant along it: its middle and half its width on row j. */
export function track(k: Kit, j: number): [number, number] {
  const d = Math.max(0, (j - k.y) / (k.h - k.y))
  return [k.w * (0.56 + Math.sin(d * 4.4 + 0.5) * 0.13 * (1 - d) - d * 0.05), 1.5 + d * d * k.w * 0.36]
}
/** Colours leaned toward another one while the sun is low, before the gold goes over them: greens and blues would come out as tea. */
export const turn = <T extends readonly string[]>(k: Kit, of: readonly [...T], to: string, a: number): { [K in keyof T]: string } => of.map((c) => mix(c, to, k.warm * a)) as { [K in keyof T]: string }
/** a line of whole pixels */
export function line(p: Brush, x0: number, y0: number, x1: number, y1: number, c: string, thick = 1): void {
  const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))))
  for (let i = 0; i <= n; i++) p(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, thick, thick, c)
}
/** where a curve pulled toward (mx, my) has got to, at 0 to 1 of its way */
export const bend = (x0: number, y0: number, mx: number, my: number, x1: number, y1: number, f: number): [number, number] => {
  const a = (1 - f) * (1 - f), b = 2 * f * (1 - f), c = f * f
  return [x0 * a + mx * b + x1 * c, y0 * a + my * b + y1 * c]
}
/** A trunk or branch along such a curve, from `a` thick to `b`: body, lit on its upper left, dark on its lower right. */
export function limb(k: Kit, at: readonly [number, number, number, number, number, number], a: number, b: number, c: readonly [string, string, string]): void {
  const [x0, y0, , , x1, y1] = at, n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 1.25), up = Math.abs(y1 - y0) > Math.abs(x1 - x0) * 0.8
  for (let i = 0; i <= n; i++) {
    const f = i / n, [x, y] = bend(...at, f), q = Math.max(1, a + (b - a) * f)
    if (up) { k.r(x - q / 2, y, q, 2, c[0]); if (q > 2) { k.r(x - q / 2, y, q * 0.34, 2, c[1]); k.r(x + q * 0.2, y, q * 0.32, 2, c[2]) } }
    else { k.r(x, y - q / 2, 2, q, c[0]); if (q > 2) { k.r(x, y - q / 2, 2, q * 0.34, c[1]); k.r(x, y + q * 0.2, 2, q * 0.32, c[2]) } }
  }
}
/** a bird on the wing: up, level, down, level */
const WINGS = [[0, 1, 2, 2, 3], [1, 1, 1, 0, 0], [0, 0, -1, -1, -2], [1, 1, 1, 0, 0]]
export function bird(p: Brush, x: number, y: number, s: number, beat: number, c: string, dark: string): void {
  const up = WINGS[((beat % 4) + 4) % 4]; x = Math.round(x); y = Math.round(y)
  for (let i = 1; i <= s; i++) { const q = up[Math.min(4, Math.round((i * 4) / s))]; p(x - i, y - q, 1, 1, i === s ? dark : c); p(x + i, y - q, 1, 1, i === s ? dark : c) }
  p(x, y, 2, 1, c); if (s > 3) p(x, y + 1, 2, 1, dark)
}
/** A small thing drawn as rows of letters, each a colour; a dot is nothing. (x, y) is the middle of its foot; `s` is how big a letter is. */
export function stamp(p: Brush, x: number, y: number, rows: readonly string[], ink: Readonly<Record<string, string>>, s = 1): void {
  const wide = rows[0].length, X = Math.round(x - (wide * s) / 2), Y = Math.round(y - rows.length * s)
  rows.forEach((row, j) => { for (let i = 0; i < wide; ) { const c = row[i]; let n = 1; while (row[i + n] === c) n++; if (ink[c]) p(X + i * s, Y + j * s, n * s, s, ink[c]); i += n } })
}
