// What stands where: every tree, rock, house and sign with the row its feet are on, so nearer things are drawn over farther ones. And the whole of a stretch painted at
// once, for looking at it without a page.
import { PLACE_IDS, type Biome } from '../../../core/trips.ts'
import { boulder, bloomTile, bush, cliffFace, grassTile, house, ROCK, signpost, treesOf } from './art.ts'
import { paintGround, SIDE } from './ground.ts'
import { H, Kind, kindAt, land, levelAt, placeAt, TILE, W, WALL } from './land.ts'
import { Pix, blend, grain, hex } from './pix.ts'

/** A picture, where its upper left is in the world, and the row it stands on. */
export interface Thing { p: Pix; x: number; y: number; foot: number }
const kept = new Map<string, Pix>()
const once = (k: string, f: () => Pix): Pix => { let p = kept.get(k); if (!p) kept.set(k, (p = f())); return p }
const wall = (x: number, y: number): boolean => kindAt(x, y) === Kind.wall
const rocky = (x: number, y: number): boolean => wall(x, y) && WALL[placeAt(x, y)] === 'rock'
const wooded = (x: number, y: number): boolean => wall(x, y) && WALL[placeAt(x, y)] === 'tree'

/** Lying flat on tile (x, y), over the ground and under everybody: flowers, tall grass, rock. */
export function flat(x: number, y: number, t = 0): Pix[] {
  const k = kindAt(x, y), b = placeAt(x, y), g = grain(x, y, 1)
  if (k === Kind.bloom) return [once(`bloom${b}${Math.floor(g * 5)}${t % 2}`, () => bloomTile(b, Math.floor(g * 5), t % 2))]
  if (k === Kind.grass) { const lean = [0, 0, 1, 0, 0, -1][(Math.floor(t / 2) + x) % 6]; return [once(`grass${b}${lean}`, () => grassTile(b, lean))] }
  if (rocky(x, y)) return [rockTile(x, y, b)]
  return []
}
/** A tile of rock: the top of its terrace, or the face where the next step down begins below it, with the edge drawn on every side it stands above. */
function rockTile(x: number, y: number, b: Biome): Pix {
  const l = levelAt(x, y), s1 = levelAt(x, y + 1) >= l, s2 = levelAt(x, y + 2) >= l, n = levelAt(x, y - 1) >= l, w = levelAt(x - 1, y) >= l, e = levelAt(x + 1, y) >= l, face = !s1 ? 2 : !s2 ? 1 : 0, r = ROCK[b]!, v = Math.floor(grain(x >> 1, y, 2) * 3), foot = face || n ? 0 : 1
  return once(`rock${b}${l}${face}${n}${w}${e}${x & 7}${face ? v : y & 7}${foot}`, () => {
    const p = new Pix(TILE, TILE), up = Math.min(0.42, (l - 1) * 0.15), top = blend(blend(r.top, r.dark, 0.3), r.lit, up)
    if (face) { const f = once(`face${b}${v}`, () => cliffFace(r, v, b === 'ruins' || b === 'steel')); for (let j = 0; j < TILE; j++) for (let i = 0; i < TILE; i++) p.set(i, j, f.get((x & 1) * TILE + i, (face - 1) * TILE + j)) } else {
      for (let j = 0; j < TILE; j++) for (let i = 0; i < TILE; i++) { const X = (x & 7) * TILE + i, Y = (y & 7) * TILE + j, h = grain(X, Y, 9), g = grain(X >> 3, Y >> 2, 11), crack = g > 0.86 && (Y & 3) === 1 && (X & 7) > 0 && (X & 7) < 6; p.set(i, j, crack ? blend(top, r.deep, 0.5) : g > 0.86 && (Y & 3) === 2 && (X & 7) < 5 ? blend(top, r.lit, 0.5) : h > 0.975 ? blend(top, r.lit, 0.6) : blend(top, h > 0.5 ? r.lit : r.dark, 0.06)) }
    }
    if (!w) p.box(0, 0, 1, TILE, r.line).box(1, 0, 2, TILE, r.lit); if (!e) p.box(TILE - 1, 0, 1, TILE, r.line).box(TILE - 3, 0, 2, TILE, r.dark); if (!n) p.box(0, 0, TILE, 1, r.line).box(!w ? 1 : 0, 1, TILE - (!w ? 1 : 0) - (!e ? 1 : 0), 2, r.lit)
    return p
  })
}
/** Everything that stands with its feet in the rows from y0 up to y1, nearest last. */
export function standing(x0: number, y0: number, x1: number, y1: number): Thing[] {
  const out: Thing[] = [], L = land()
  for (let y = Math.max(0, y0); y < Math.min(H, y1); y++) for (let x = Math.max(0, x0 - 1); x < Math.min(W, x1 + 1); x++) {
    const b = placeAt(x, y)
    if (rocky(x, y)) { const l = levelAt(x, y); if ([[0, 2], [0, 1], [1, 0], [-1, 0], [0, -1]].every(([i, j]) => levelAt(x + i, y + j) === l)) { const g = grain(x, y, 4); if (g > 0.95) out.push({ p: once(`bould${b}`, () => boulder(ROCK[b]!)), x: x * TILE - 1, y: y * TILE - 2, foot: y * TILE + 14 }); else if (g < 0.05 && (b === 'cliff' || b === 'ruins' || b === 'pass')) { const t = treesOf(b)[0]; out.push({ p: t, x: x * TILE - 9, y: y * TILE - 30, foot: y * TILE + 13 }) } } continue }
    if (!wooded(x, y)) continue
    // trees stand two by two; where one has no room there is a bush
    const X = x - (x & 1), Y = y - (y & 1), whole = wooded(X, Y) && wooded(X + 1, Y) && wooded(X, Y + 1) && wooded(X + 1, Y + 1)
    if (whole) { if (x === X && y === Y + 1) { const of = treesOf(b), t = of[Math.floor(grain(X, Y, 6) * of.length)]; out.push({ p: t, x: X * TILE + 16 - (t.w >> 1), y: (Y + 2) * TILE - t.h + 1, foot: (Y + 2) * TILE - 3 }) } } else out.push({ p: once(`bush${b}`, () => bush(b)), x: x * TILE - 1, y: y * TILE - 1, foot: y * TILE + 15 })
  }
  L.houses.forEach((h, i) => { if (h.y >= y0 && h.y < y1 + 5 && h.x > x0 - 4 && h.x < x1 + 4) out.push({ p: once(`house${h.roof}`, () => house(h.roof, i)), x: h.x * TILE + 8 - 41, y: (h.y + 1) * TILE - 75, foot: (h.y + 1) * TILE - 2 }) })
  for (const s of signs()) if (s.y >= y0 && s.y < y1 && s.x >= x0 - 1 && s.x < x1 + 1) out.push({ p: once('sign', signpost), x: s.x * TILE - 1, y: s.y * TILE - 5, foot: s.y * TILE + 13 })
  return out.sort((a, b) => a.foot - b.foot)
}
/** Grass that stirs today: about one tile in forty, and others tomorrow. */
export const stirsOn = (x: number, y: number, day: string): boolean => kindAt(x, y) === Kind.grass && grain(x, y, Number(day.replace(/-/g, '')) % 9973) > 0.975
export interface Sign { x: number; y: number; place: Biome }
let posts: Sign[] | null = null
/** A signpost in every place, beside the road at its middle. */
export function signs(): Sign[] {
  return (posts ??= PLACE_IDS.map((place) => { const [x, y] = land().places[place]; for (let r = 2; r < 9; r++) for (const [i, j] of [[r, -1], [-r, -1], [r, 1], [-r, 1], [1, -r], [-1, -r]]) if ([Kind.ground, Kind.grass, Kind.bloom, Kind.sand].includes(kindAt(x + i, y + j) as never)) return { x: x + i, y: y + j, place }; return { x, y, place } }))
}
export function scene(tx: number, ty: number, w: number, h: number): Pix {
  const p = new Pix(w * TILE, h * TILE), ox = tx * TILE, oy = ty * TILE
  for (let j = Math.floor(oy / SIDE); j * SIDE < oy + p.h; j++) for (let i = Math.floor(ox / SIDE); i * SIDE < ox + p.w; i++) p.put(paintGround(i, j), i * SIDE - ox, j * SIDE - oy)
  for (let y = ty; y < ty + h; y++) for (let x = tx; x < tx + w; x++) for (const f of flat(x, y)) p.put(f, x * TILE - ox, y * TILE - oy)
  for (const t of standing(tx, ty, tx + w, ty + h + 3)) { shadow(p, t, ox, oy); p.put(t.p, t.x - ox, t.y - oy) }
  return p
}
export function shadow(p: Pix, t: Thing, ox: number, oy: number): void { if (t.p.w < 30 || t.p.w > 60) return; const cx = t.x - ox + (t.p.w >> 1), cy = t.foot - oy; for (let j = -4; j <= 4; j++) for (let i = -13; i <= 15; i++) if (((i - 1) / 14) ** 2 + (j / 4.5) ** 2 <= 1) p.dim(cx + i, cy + j, hex('#16304a'), 0.3) }
