// A small picture made of numbers, for art worked out pixel by pixel (over/art.ts, over/ground.ts). It knows nothing of the page, so it can be tested and looked at without one.
export type Rgb = number
const known = new Map<string, Rgb>()
/** '#rrggbb' as one number, in the order a canvas keeps it. */
export const hex = (s: string): Rgb => { let c = known.get(s); if (c === undefined) { const n = parseInt(s.slice(1), 16); c = ((255 << 24) | ((n & 255) << 16) | (n & 0xff00) | (n >> 16)) >>> 0; known.set(s, c) } return c }
export const blend = (a: Rgb, b: Rgb, t: number): Rgb => { let o = 0xff000000; for (const s of [0, 8, 16]) o |= Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t) << s; return o >>> 0 }
/** The same number for the same place, 0 to 1: grain that never crawls. */
export const grain = (x: number, y: number, k = 0): number => { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(k, 1274126177); h = Math.imul(h ^ (h >>> 13), 1103515245); return ((h ^ (h >>> 16)) >>> 0) / 4294967296 }
export class Pix {
  w: number; h: number; d: Uint32Array
  constructor(w: number, h: number) { this.w = w; this.h = h; this.d = new Uint32Array(w * h) }
  set(x: number, y: number, c: Rgb): void { if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.d[(y | 0) * this.w + (x | 0)] = c }
  get(x: number, y: number): Rgb { return x >= 0 && y >= 0 && x < this.w && y < this.h ? this.d[y * this.w + x] : 0 }
  box(x: number, y: number, w: number, h: number, c: Rgb): this { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c); return this }
  /** what is under shows through `t` of it */
  dim(x: number, y: number, c: Rgb, t: number): void { const o = this.get(x, y); if (o) this.set(x, y, blend(o, c, t)) }
  put(p: Pix, x: number, y: number): this { for (let j = 0; j < p.h; j++) for (let i = 0; i < p.w; i++) { const c = p.d[j * p.w + i]; if (c) this.set(x + i, y + j, c) } return this }
  /** letters to colours, a row a string; a dot is nothing */
  rows(rows: readonly string[], ink: Record<string, string>, x = 0, y = 0): this { rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) { const c = ink[r[i]]; if (c) this.set(x + i, y + j, hex(c)) } }); return this }
  /** one dark pixel round everything drawn */
  edge(c: Rgb): this { const o = this.d.slice(), at = (x: number, y: number) => (x >= 0 && y >= 0 && x < this.w && y < this.h ? o[y * this.w + x] : 0); for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) if (!at(x, y) && (at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1))) this.set(x, y, c); return this }
  flip(): Pix { const p = new Pix(this.w, this.h); for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) p.d[y * this.w + x] = this.d[y * this.w + this.w - 1 - x]; return p }
}
