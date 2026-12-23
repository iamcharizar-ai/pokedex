// The ground you walk: the region's own shape (region.ts) at eight steps to where the map from above has one, worked out tile by tile. Roads you can follow, room to
// either side of them, tall grass in it, and past that a wall of whatever grows or stands there, so there is never an empty patch. Pure, and the same every time.
import { brookLine } from '../landmarks.ts'
import { PLACE_IDS, ROUTES, type Biome } from '../../../core/trips.ts'
import { TOWN_IDS, type TownId } from '../../../core/towns.ts'
import { AT, MAP_H, MAP_W, ROOFS, SEA, TOWN_AT, noise, ownerAt, roadLine, seaAt, townLine } from '../region.ts'

/** Pixels to a tile, and tiles to one of the region's pixels. */
export const TILE = 16, PER = 0.5
export const W = Math.floor(MAP_W * PER), H = Math.floor(MAP_H * PER)
export const Kind = { sea: 0, sand: 1, ground: 2, path: 3, wall: 4, grass: 5, river: 6, bridge: 7, bloom: 8, house: 9 } as const
export type KindId = (typeof Kind)[keyof typeof Kind]
/** What walls a place in: trees, or rock you cannot climb. */
export const WALL: Record<Biome, 'tree' | 'rock'> = { meadow: 'tree', flowers: 'tree', shore: 'tree', plain: 'tree', marsh: 'tree', snow: 'tree', canyon: 'rock', cliff: 'rock', steel: 'rock', ruins: 'rock', cave: 'rock', volcano: 'rock', pass: 'rock' }
export interface House { town: TownId; roof: string; /** the tile its door is on, and the one before it */ x: number; y: number }
export interface Land {
  kind: Uint8Array; owner: Uint8Array
  /** how many terraces up a wall of rock stands: 0 is the ground */
  level: Uint8Array
  places: Record<Biome, [number, number]>; towns: Record<TownId, [number, number]>; houses: House[]
  /** how far a point is from the middle of a road or of the river, in tiles; big when there is none near */
  road: (x: number, y: number) => number; brook: (x: number, y: number) => number
}
const at = (x: number, y: number): number => y * W + x

/** Points along the lines, in tiles, kept in squares of four so the nearest is found at once. */
function near(points: [number, number][]): (x: number, y: number) => number {
  const cell = new Map<number, [number, number][]>(), key = (x: number, y: number) => (Math.floor(y / 4) + 1) * 4096 + Math.floor(x / 4) + 1
  for (const p of points) { const k = key(p[0], p[1]); const c = cell.get(k); if (c) c.push(p); else cell.set(k, [p]) }
  return (x, y) => { let best = 99; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) for (const p of cell.get(key(x + i * 4, y + j * 4)) ?? []) { const d = (p[0] - x) ** 2 + (p[1] - y) ** 2; if (d < best * best) best = Math.sqrt(d) } return best }
}
let made: Land | null = null
export function land(): Land {
  if (made) return made
  const kind = new Uint8Array(W * H), owner = new Uint8Array(W * H), level = new Uint8Array(W * H), n = noise('walk'), g = noise('grass'), f = noise('bloom')
  const tile = ([x, y]: readonly [number, number]): [number, number] => [Math.round(x * PER), Math.round(y * PER)]
  const places = Object.fromEntries(PLACE_IDS.map((b) => [b, tile(AT[b])])) as Record<Biome, [number, number]>, towns = Object.fromEntries(TOWN_IDS.map((t) => [t, tile(TOWN_AT[t])])) as Record<TownId, [number, number]>
  const lines: [number, number][] = []
  for (const a of PLACE_IDS) for (const b of ROUTES[a].to) { if (a > b) continue; const l = roadLine(a, b), m = Math.ceil(l.len * PER * 4); for (let i = 0; i <= m; i++) { const [x, y] = l.at(i / m); lines.push([x * PER, y * PER]) } }
  for (const t of TOWN_IDS) for (let i = 0; i <= 200; i++) { const [x, y] = townLine(t, i / 200); lines.push([x * PER, y * PER]) }
  const road = near(lines), brook = near(brookLine().map(([x, y]) => [x * PER, y * PER]))
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const rx = (x + 0.5) / PER, ry = (y + 0.5) / PER, i = at(x, y), v = seaAt(rx, ry), b = ownerAt(rx, ry), id = PLACE_IDS[b], d = road(x + 0.5, y + 0.5), wet = brook(x + 0.5, y + 0.5) < 1.5
    owner[i] = b
    if (d < 1.05) { kind[i] = v > SEA || wet ? Kind.bridge : Kind.path; continue }
    if (v > SEA) { kind[i] = Kind.sea; continue }
    if (wet) { kind[i] = Kind.river; continue }
    // room beside the road, more of it in the middle of a place and round a town
    const [px, py] = places[id], home = Math.hypot((x - px) / 1.15, y - py), town = Math.min(...TOWN_IDS.map((t) => Math.hypot((x - towns[t][0]) / 1.35, y - towns[t][1])))
    const room = 1.9 + n(x / 5, y / 5) * 4.2
    const open = d < room || home < 6 + n(x / 3, y / 3) * 3 || town < 7
    if (v > 0.79) { kind[i] = Kind.sand; continue }
    if (!open) { kind[i] = Kind.wall; continue }
    kind[i] = town > 7.5 && d > 1.6 && g(x / 3.2, y / 3.2) > 0.56 ? Kind.grass : f(x / 2.3, y / 2.3) > (id === 'flowers' ? 0.5 : id === 'meadow' ? 0.7 : 0.82) ? Kind.bloom : Kind.ground
  }
  const houses: House[] = []
  for (const t of TOWN_IDS) for (const [dx, dy, roof] of ROOFS[t]) {
    const x = Math.round((TOWN_AT[t][0] + dx * 1.15) * PER), y = Math.round((TOWN_AT[t][1] + dy * 1.5) * PER)
    houses.push({ town: t, roof, x, y })
  }
  for (const { x, y } of houses) { for (let j = -2; j <= 0; j++) for (let i = -2; i <= 2; i++) kind[at(x + i, y + j)] = Kind.house; for (let i = -2; i <= 2; i++) if (kind[at(x + i, y + 1)] !== Kind.path) kind[at(x + i, y + 1)] = Kind.ground }
  // a lone step of wall in the open, or of open in a wall, is only noise
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = at(x, y), same = [i - 1, i + 1, i - W, i + W].filter((k) => kind[k] === Kind.wall).length; if (kind[i] === Kind.wall && same < 2) kind[i] = Kind.ground; else if (same === 4 && kind[i] !== Kind.path && kind[i] !== Kind.bridge) kind[i] = Kind.wall }
  // rock rises in steps the deeper in you look, so a mountain is a mountain and not a plain with a rim
  let line: number[] = [], deep = 0
  const seen = new Uint8Array(W * H), rock = (i: number) => kind[i] === Kind.wall && WALL[PLACE_IDS[owner[i]]] === 'rock'
  for (let i = 0; i < W * H; i++) if (!rock(i)) { seen[i] = 1; line.push(i) }
  while (line.length) { const next: number[] = []; deep++; for (const i of line) { const x = i % W; for (const k of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W]) if (k >= 0 && k < W * H && !seen[k]) { seen[k] = 1; next.push(k); const m = deep + n((k % W) / 4 + 30, Math.floor(k / W) / 4) * 3.4 - 1.7; level[k] = m < 4 ? 1 : m < 8.5 ? 2 : m < 14 ? 3 : 4 } } line = next }
  return (made = { kind, owner, level, places, towns, houses, road, brook })
}
export const kindAt = (x: number, y: number): KindId => (x < 0 || y < 0 || x >= W || y >= H ? Kind.sea : (land().kind[at(x, y)] as KindId))
export const levelAt = (x: number, y: number): number => (x < 0 || y < 0 || x >= W || y >= H ? 0 : land().level[at(x, y)])
export const placeAt = (x: number, y: number): Biome => PLACE_IDS[land().owner[at(Math.max(0, Math.min(W - 1, x)), Math.max(0, Math.min(H - 1, y)))]]
const FIRM = new Set<number>([Kind.sand, Kind.ground, Kind.path, Kind.grass, Kind.bridge, Kind.bloom])
/** Ground to stand on, in a place that is open. */
export const firm = (x: number, y: number, open: ReadonlySet<Biome>): boolean => FIRM.has(kindAt(x, y)) && open.has(placeAt(x, y))

/** The way from one tile to another, the first step first; to the nearest tile that can be reached when it cannot. Empty when there is nowhere nearer to go. */
export function wayTo(from: readonly [number, number], to: readonly [number, number], open: ReadonlySet<Biome>, most = 9000): [number, number][] {
  const start = at(from[0], from[1]), came = new Map<number, number>([[start, -1]]), line = [start]
  let best = start, gap = Math.abs(from[0] - to[0]) + Math.abs(from[1] - to[1])
  for (let q = 0; q < line.length && line.length < most; q++) {
    const i = line[q], x = i % W, y = (i - x) / W, d = Math.abs(x - to[0]) + Math.abs(y - to[1])
    if (d < gap) { gap = d; best = i }
    if (d === 0) break
    for (const [u, v] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]] as const) { if (u < 0 || v < 0 || u >= W || v >= H) continue; const k = at(u, v); if (!came.has(k) && firm(u, v, open)) { came.set(k, i); line.push(k) } }
  }
  const out: [number, number][] = []
  for (let i = best; i !== start; i = came.get(i)!) out.unshift([i % W, Math.floor(i / W)])
  return out
}
