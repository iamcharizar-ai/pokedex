// A Mega Stone in three facets, from its own 14-pixel picture (sprites/megastones): which pixel belongs to which facet, and what an unfinished stone looks
// like. Pure but for the picture itself, so tools/stone.test.mjs can hold the split to its promise: three facets, about equal, every pixel in exactly one.
import { SPECIES } from '../../../core/species.ts'

export const ART = 14
/** room round the art for facets that float a little apart */
export const PAD = 3
export const SIDE = ART + PAD * 2
export type Rgba = readonly [number, number, number, number]
/** 14 x 14 colours, row by row; alpha 0 is outside the stone */
export type StoneArt = Rgba[]

/** 0 top, 1 bottom right, 2 bottom left (the altar's wells). The cuts wander a little, as a break in crystal does, and are the same for every stone. */
export function facetAt(x: number, y: number): number {
  const dx = x - (ART - 1) / 2, dy = y - (ART - 1) / 2, r = Math.hypot(dx, dy)
  const cut = [0, 0.22, -0.16, 0.12, -0.24, 0.1, 0.2, -0.1][Math.round(r) % 8]
  // measured clockwise from straight up; the top facet is the third round it
  const a = (Math.atan2(dx, -dy) + cut + Math.PI * 2 + Math.PI / 3) % (Math.PI * 2)
  return Math.floor(a / ((Math.PI * 2) / 3)) % 3
}
/** Which way a facet drifts while the stone is unfinished. */
export const DRIFT: readonly (readonly [number, number])[] = [[0, -1], [1, 1], [-1, 1]]
export const inside = (art: StoneArt, x: number, y: number): boolean => x >= 0 && y >= 0 && x < ART && y < ART && art[y * ART + x][3] > 60
/** The middle of a facet, in art pixels. */
export function centreOf(art: StoneArt, f: number): [number, number] {
  let n = 0, sx = 0, sy = 0
  for (let y = 0; y < ART; y++) for (let x = 0; x < ART; x++) if (inside(art, x, y) && facetAt(x, y) === f) { n++; sx += x; sy += y }
  return n ? [sx / n + 0.5, sy / n + 0.5] : [ART / 2, ART / 2]
}
export const facetPixels = (art: StoneArt, f: number): { x: number; y: number; c: Rgba }[] => {
  const out: { x: number; y: number; c: Rgba }[] = []
  for (let y = 0; y < ART; y++) for (let x = 0; x < ART; x++) if (inside(art, x, y) && facetAt(x, y) === f) out.push({ x, y, c: art[y * ART + x] })
  return out
}

const mix = (a: Rgba, b: readonly number[], t: number): Rgba => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, a[3]]
export const hexRgb = (h: string): [number, number, number] => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]

export interface Look {
  /** the colour of the shard set in each facet, or null while it is empty */
  set: (string | null)[]
  /** the colour each facet is waiting for */
  want: string[]
  /** forged: no seams, one stone */
  whole?: boolean
}
/** Every pixel of the stone as it stands, on a SIDE x SIDE grid. What is set is the finished stone's own art; what is missing is a hollow with the outline of the shard it waits for. */
/** `f` is the facet a pixel belongs to, `cut` whether it lies along a break. */
export interface StonePixel { x: number; y: number; c: Rgba; f: number; cut: boolean }
export function stonePixels(art: StoneArt, look: Look): StonePixel[] {
  const out: StonePixel[] = [], full = look.set.every(Boolean)
  for (let y = 0; y < ART; y++) for (let x = 0; x < ART; x++) {
    if (!inside(art, x, y)) continue
    const f = facetAt(x, y), c = art[y * ART + x], has = look.set[f]
    // set facets sit slightly apart until the third brings them together
    const [dx, dy] = full || look.whole || !has ? [0, 0] : DRIFT[f]
    const near = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([i, j]) => (inside(art, x + i, y + j) ? facetAt(x + i, y + j) : -1))
    const cut = near.some((n) => n >= 0 && n !== f), rim = near.includes(-1)
    if (look.whole) out.push({ x: x + PAD, y: y + PAD, c, f, cut })
    else if (has) out.push({ x: x + PAD + dx, y: y + PAD + dy, f, cut, c: cut ? mix(c, full ? [255, 255, 255] : hexRgb(has), full ? 0.42 : 0.5) : !full && rim ? mix(c, hexRgb(has), 0.32) : c })
    else {
      const w = hexRgb(look.want[f])
      if (cut || rim) out.push({ x: x + PAD, y: y + PAD, f, cut, c: [w[0], w[1], w[2], rim ? 235 : 120] })
      else {
        // Empty sockets are dark cut glass. Reserve the actual stone art for set shards.
        const bevel = x + y < 8 ? .36 : x + y < 13 ? .21 : x > 8 ? .07 : .12
        out.push({ x: x + PAD, y: y + PAD, f, cut, c: mix([17, 13, 37, 245], w, bevel) })
      }
    }
  }
  return out
}

/** A stone with no picture of its own: an orb in its Pokemon's two colours, with the same swirl and light. */
export function drawnOrb(a: string, b: string): StoneArt {
  const A = hexRgb(a), B = hexRgb(b), out: StoneArt = []
  for (let y = 0; y < ART; y++) for (let x = 0; x < ART; x++) {
    const dx = x - 6.5, dy = y - 6.5, r = Math.hypot(dx, dy)
    if (r > 7) { out.push([0, 0, 0, 0]); continue }
    const swirl = Math.abs(dx - Math.sin(dy * 0.55) * 2.2), base = swirl < 1.3 ? B.map((v) => v * 0.55) : dx < 0 ? A : B
    const light = x >= 3 && x <= 4 && y >= 2 && y <= 4 ? 1 : 0, shade = r > 5.8 ? 0.72 : 1 + (4 - (dx + dy)) * 0.02
    out.push([0, 1, 2].map((i) => Math.min(255, light ? 255 : base[i] * shade)).concat(255) as unknown as Rgba)
  }
  return out
}
const loaded = new Map<string, Promise<StoneArt>>()
/** The stone's art, read from its picture once. */
export function stoneArt(mega: string, colourOf: (type: string | undefined) => string, has: (mega: string) => boolean): Promise<StoneArt> {
  let p = loaded.get(mega)
  if (p) return p
  const r = SPECIES[mega.replace(/-mega[xy]?$/, '')], own = () => drawnOrb(colourOf(r?.t), colourOf(r?.t2 ?? r?.t))
  p = has(mega) ? new Promise<StoneArt>((done) => {
    const img = new Image()
    img.onload = () => {
      try {
        const c = document.createElement('canvas')
        c.width = c.height = 24
        const g = c.getContext('2d', { willReadFrequently: true })!
        g.imageSmoothingEnabled = false
        g.drawImage(img, 0, 0, 24, 24)
        const d = g.getImageData(5, 5, ART, ART).data
        done(Array.from({ length: ART * ART }, (_, i) => [d[i * 4], d[i * 4 + 1], d[i * 4 + 2], d[i * 4 + 3]] as Rgba))
      } catch { done(own()) }
    }
    img.onerror = () => done(own())
    img.src = `/sprites/megastones/${mega}.png`
  }) : Promise.resolve(own())
  loaded.set(mega, p)
  return p
}
export function paintStone(g: CanvasRenderingContext2D, art: StoneArt, look: Look): void {
  g.clearRect(0, 0, SIDE, SIDE)
  for (const { x, y, c } of stonePixels(art, look)) { g.fillStyle = `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${c[3] / 255})`; g.fillRect(x, y, 1, 1) }
}
