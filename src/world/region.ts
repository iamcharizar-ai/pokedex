// The region, painted once on its own pixel grid: a shape in the sea, a ground for every place, what grows there, the roads between them, and
// mist over what you cannot reach yet. Everything here is drawn by these few lines; no tiles are borrowed.
import { brook, landmarks } from './landmarks.ts'
import { rng } from '../../core/economy.ts'
import { PLACE_IDS, ROUTES, type Biome } from '../../core/trips.ts'
import { TOWN_IDS, type TownId } from '../../core/towns.ts'
import { mix, type Ctx } from '../screens/stage.ts'

export const MAP_W = 195, MAP_H = 560
export const AT: Record<Biome, [number, number]> = {
  meadow: [100, 446], flowers: [58, 392], shore: [150, 500], plain: [128, 372], marsh: [40, 482], canyon: [104, 292], cliff: [172, 330], steel: [152, 268], ruins: [28, 324],
  cave: [56, 246], volcano: [116, 206], snow: [52, 158], pass: [122, 104],
}
/** The three towns (core/towns.ts), and the roofs each shows from up here. */
export const TOWN_AT: Record<TownId, [number, number]> = { dewfall: [86, 486], halt: [74, 296], gate: [150, 158] }
export const ROOFS: Record<TownId, [number, number, string][]> = {
  dewfall: [[-13, -9, '#8fa3b8'], [9, -11, '#3f7fe0'], [-6, 3, '#e58ab8'], [14, 2, '#57b05c']], halt: [[-8, -4, '#d8452f'], [10, 0, '#7a4aa8']], gate: [[-9, 0, '#4a4550'], [9, -3, '#e0b040']],
}
const GROUND: Record<Biome, [string, string]> = {
  meadow: ['#6fbf58', '#63b04e'], flowers: ['#86cc74', '#78bf69'], shore: ['#ecd79c', '#dfc888'], plain: ['#c9bf62', '#bcb058'], marsh: ['#66804e', '#5a7346'], canyon: ['#d29a60', '#c38a52'],
  cliff: ['#8fc07a', '#80b06d'], steel: ['#98a1af', '#8a93a2'], ruins: ['#9d97b2', '#8f89a5'], cave: ['#8b7a6b', '#7d6d5f'], volcano: ['#6a5552', '#5c4946'], snow: ['#eaf1fb', '#dbe5f4'], pass: ['#a2a590', '#939782'],
}
const px = (g: Ctx, x: number, y: number, w: number, h: number, c: string) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h) }

/** A canvas made of numbers. The region is a hundred thousand single pixels, and a real canvas takes a call and a colour to read for each one. */
export class Raster implements Ctx {
  data = new Uint8ClampedArray(MAP_W * MAP_H * 4)
  globalAlpha = 1
  private seen = new Map<string, [number, number, number, number]>()
  private c: [number, number, number, number] = [0, 0, 0, 1]
  set fillStyle(v: unknown) {
    const k = v as string
    let c = this.seen.get(k)
    if (!c) {
      if (k[0] === '#') { const h = k.length === 4 ? k.slice(1).split('').map((x) => x + x).join('') : k.slice(1); c = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)).concat(1) as [number, number, number, number] } else { const n = k.match(/[\d.]+/g)!.map(Number); c = [n[0], n[1], n[2], n[3] ?? 1] }
      this.seen.set(k, c)
    }
    this.c = c
  }
  fillRect(x: number, y: number, w: number, h: number): void {
    const [r, g, b, a0] = this.c, a = a0 * this.globalAlpha, d = this.data
    for (let j = Math.max(0, y); j < Math.min(MAP_H, y + h); j++) for (let i = Math.max(0, x); i < Math.min(MAP_W, x + w); i++) {
      const o = (j * MAP_W + i) * 4
      if (a >= 1) { d[o] = r; d[o + 1] = g; d[o + 2] = b } else { d[o] += (r - d[o]) * a; d[o + 1] += (g - d[o + 1]) * a; d[o + 2] += (b - d[o + 2]) * a }
      d[o + 3] = 255
    }
  }
  clearRect(): void { this.data.fill(0) }
}
let painted: { key: string; data: Uint8ClampedArray } | null = null
/** The region for what is open now: painted once, and kept until the mist moves. */
export function regionPixels(open: readonly Biome[], near: readonly Biome[]): Uint8ClampedArray {
  const key = `${open.join()}|${near.join()}`
  if (painted?.key !== key) { const r = new Raster(); paintRegion(r, open, near); painted = { key, data: r.data } }
  return painted.data
}

/** Smooth noise, 0 to 1. */
export function noise(seed: string): (x: number, y: number) => number {
  const r = rng(seed), T = Array.from({ length: 4096 }, () => r())
  const at = (x: number, y: number) => T[(((x & 63) << 6) | (y & 63)) & 4095]
  const s = (t: number) => t * t * (3 - 2 * t)
  return (x, y) => { const X = Math.floor(x), Y = Math.floor(y), u = s(x - X), v = s(y - Y); return (at(X, Y) * (1 - u) + at(X + 1, Y) * u) * (1 - v) + (at(X, Y + 1) * (1 - u) + at(X + 1, Y + 1) * u) * v }
}
/** The land's own shape, the same for the map and for the ground you walk (over/land.ts): how far out to sea a point is (land up to 0.86), whose ground it is, and the line each road takes. */
const n = noise('region'), n2 = noise('warp')
export const SEA = 0.86
export const seaAt = (x: number, y: number): number => { const ex = Math.abs(x - 98) / 98, ey = Math.abs(y - 290) / 270, bay = Math.hypot((x - 196) / 40, (y - 420) / 34) < 1 ? 0.6 : 0; return ex ** 3 + ey ** 7 + bay + (n(x / 17, y / 17) - 0.5) * 0.55 + (n2(x / 6, y / 6) - 0.5) * 0.12 }
/** The nearest place, its border bent by the noise: its number in PLACE_IDS. */
export function ownerAt(x: number, y: number): number {
  const wx = x + (n(x / 11, y / 11) - 0.5) * 34, wy = y + (n2(x / 11, y / 11) - 0.5) * 34
  let best = 0, d = 1e9
  for (let i = 0; i < PLACE_IDS.length; i++) { const at = AT[PLACE_IDS[i]], q = (wx - at[0]) ** 2 + ((wy - at[1]) * 1.05) ** 2; if (q < d) { d = q; best = i } }
  return best
}
/** A road from one place to the next, `t` of the way along. */
export function roadLine(a: Biome, b: Biome): { len: number; at: (t: number) => [number, number] } {
  const [x0, y0] = AT[a], [x1, y1] = AT[b], bow = (rng(`${a}${b}`)() - 0.5) * 22, len = Math.hypot(x1 - x0, y1 - y0)
  return { len, at: (t) => { const k = Math.sin(t * Math.PI) * bow; return [x0 + (x1 - x0) * t - ((y1 - y0) / len) * k, y0 + (y1 - y0) * t + ((x1 - x0) / len) * k] } }
}
/** The footpath into a town, `u` of the way from its square. */
export function townLine(t: TownId, u: number): [number, number] { const [x, y] = TOWN_AT[t], [a, b] = AT[t === 'dewfall' ? 'meadow' : t === 'halt' ? 'canyon' : 'pass'], v = u * u * (3 - 2 * u); return [x + (a - x) * v, y + (b - y) * u] }
const mountain = (g: Ctx, x: number, y: number, s: number, c: string, cap: string | null) => {
  for (let i = 0; i < s; i++) { const h = Math.round(i * 0.8); px(g, x - h, y - s + i, h, 1, mix(c, '#ffffff', 0.14)); px(g, x, y - s + i, h + 1, 1, mix(c, '#101830', 0.28)); if (cap && i < s * 0.36) { px(g, x - h, y - s + i, h, 1, cap); px(g, x, y - s + i, Math.max(1, h), 1, mix(cap, '#5a78b8', 0.3)) } }
  px(g, x - Math.round(s * 0.8), y, Math.round(s * 1.6), 1, mix(c, '#101830', 0.4))
}
const tree = (g: Ctx, x: number, y: number, c: string, pine = false) => {
  px(g, x - 2, y, 5, 1, 'rgba(10,20,40,0.28)')
  if (pine) { for (let i = 0; i < 7; i++) { const h = Math.floor(i / 2); px(g, x - h, y - 8 + i, h * 2 + 1, 1, i % 3 === 2 ? mix(c, '#000000', 0.2) : c) } px(g, x, y - 1, 1, 2, '#5a3d28'); return }
  px(g, x, y - 2, 1, 3, '#6b4a30'); px(g, x - 2, y - 6, 5, 4, c); px(g, x - 1, y - 7, 3, 6, c); px(g, x - 1, y - 7, 2, 2, mix(c, '#ffffff', 0.25)); px(g, x + 1, y - 4, 2, 2, mix(c, '#000000', 0.2))
}
export function house(g: Ctx, x: number, y: number, roof: string): void {
  px(g, x - 7, y, 16, 2, 'rgba(10,20,40,0.3)')
  px(g, x - 6, y - 7, 13, 7, '#f1e6cc'); px(g, x + 3, y - 7, 4, 7, '#d9cba8')
  for (let i = 0; i < 6; i++) { px(g, x - 3 - i, y - 13 + i, 7 + i * 2, 1, i === 0 ? mix(roof, '#ffffff', 0.35) : roof) } px(g, x - 8, y - 7, 17, 1, mix(roof, '#000000', 0.35))
  px(g, x - 1, y - 4, 3, 4, '#6b4326'); px(g, x - 5, y - 5, 2, 2, '#7fc8f0'); px(g, x + 4, y - 5, 2, 2, '#7fc8f0')
}

export function paintRegion(g: Ctx, open: readonly Biome[], near: readonly Biome[]): void {
  const r = rng('grow')
  const blend: Record<string, string> = {}
  const mx = (a: string, b: string, t: number): string => (blend[a + b + t] ??= mix(a, b, t))
  const owner = new Uint8Array(MAP_W * MAP_H).fill(255)
  for (let y = 0; y < MAP_H; y++) for (let x = 0; x < MAP_W; x++) {
    const v = seaAt(x, y)
    if (v > 0.86) {
      const deep = Math.min(1, (v - 0.86) * 2.4), band = Math.floor(deep * 4) / 4
      px(g, x, y, 1, 1, v < 0.9 ? '#a9e4ea' : mx('#4fb3d9', '#1f5f9e', band))
      if (v > 0.98 && (y * 3 + Math.floor(n(x / 9, y / 5) * 9)) % 13 === 0 && (x + y) % 3 !== 0) px(g, x, y, 1, 1, mx('#6cc3e2', '#2b6fae', band))
      continue
    }
    const best = ownerAt(x, y)
    owner[y * MAP_W + x] = best
    const [a, b2] = GROUND[PLACE_IDS[best]]
    px(g, x, y, 1, 1, v > 0.8 ? '#efdca6' : v > 0.77 ? mx('#efdca6', a, 0.6) : n(x / 5, y / 5) > 0.56 ? b2 : a)
  }
  const on = (x: number, y: number): Biome | null => PLACE_IDS[owner[Math.round(y) * MAP_W + Math.round(x)]] ?? null
  const river = brook(g)
  // Footpaths branch off the roads toward the village squares.
  for (const t of TOWN_IDS) {
    const [x,y] = TOWN_AT[t]
    for (let i=0; i<=64; i++) {
      const [rx,ry]=townLine(t,i/64)
      px(g,rx-1,ry,3,2,'#e4c581')
    }
    px(g,x-13,y-4,28,5,'#e4c581')
  }
  // the roads
  for (const a of PLACE_IDS) for (const b of ROUTES[a].to) {
    if (a > b) continue
    const { len, at } = roadLine(a, b)
    for (let i = 0; i <= len; i++) {
      const [x, y] = at(i / len)
      const wet = !on(x, y) || river(x, y)
      if (wet) {
        px(g, x - 2, y - 2, 5, 5, '#81513c')
        px(g, x - 1, y - 1, 3, 3, i % 3 ? '#edb674' : '#bf8149')
      } else { px(g, x - 2, y - 1, 4, 3, 'rgba(92,60,34,0.35)'); px(g, x - 1, y - 1, 3, 2, '#e8cd92') }
    }
  }
  // what grows, top to bottom so nearer things stand in front
  const clear = (x: number, y: number) => PLACE_IDS.every((b) => Math.hypot(x - AT[b][0], (y - AT[b][1]) * 1.3) > 15) && TOWN_IDS.every((t) => ROOFS[t].every(([dx, dy]) => Math.hypot(x - TOWN_AT[t][0] - dx, y - TOWN_AT[t][1] - dy + 5) > 13))
  const things: [number, number, Biome][] = []
  for (let i = 0; i < 1500; i++) { const x = 6 + r() * (MAP_W - 12), y = 14 + r() * (MAP_H - 24), b = on(x, y); if (b && seaAt(x, y) < 0.72 && !river(x,y) && clear(x, y)) things.push([Math.round(x), Math.round(y), b]) }
  const taken = new Set<string>()
  for (const [x, y, b] of things.sort((p, q) => p[1] - q[1])) {
    const big = ['snow', 'pass', 'volcano', 'cave', 'canyon'].includes(b), cell = `${Math.floor(x / (big ? 13 : 7))}:${Math.floor(y / (big ? 9 : 6))}`
    if (taken.has(cell)) continue
    taken.add(cell)
    const z = (x * 7 + y * 13) % 10
    switch (b) {
      case 'meadow': if (z < 5) tree(g, x, y, '#2f8a4a'); else px(g, x, y, 1, 1, '#fff2a0'); break
      case 'flowers': if (z < 3) tree(g, x, y, '#f29ac0'); else { px(g, x, y, 2, 1, ['#ff8ab8', '#fff', '#ffe066'][z % 3]); px(g, x + 1, y + 2, 1, 1, '#d8a0ff') } break
      case 'shore': if (z < 3) { px(g, x, y - 6, 1, 7, '#8a6238'); px(g, x - 3, y - 8, 7, 2, '#3fa05a'); px(g, x - 4, y - 6, 2, 1, '#2f8a4a'); px(g, x + 3, y - 6, 2, 1, '#2f8a4a') } break
      case 'plain': if (z < 2) { px(g, x, y - 11, 1, 12, '#6a7284'); px(g, x - 3, y - 10, 7, 1, '#6a7284'); px(g, x - 2, y - 7, 5, 1, '#6a7284'); px(g, x - 3, y - 11, 1, 1, '#ffe84a') } else px(g, x, y - 1, 1, 2, '#a3963e'); break
      case 'marsh': if (z < 4) { px(g, x - 3, y, 7, 2, '#4a6f7a'); px(g, x - 2, y, 3, 1, '#7fa8ac') } else if (z < 7) { px(g, x, y - 4, 1, 5, '#3f5a36'); px(g, x + 2, y - 3, 1, 4, '#3f5a36'); px(g, x, y - 5, 1, 2, '#8a5a34') } else tree(g, x, y, '#3f6b45', true); break
      case 'canyon': if (z < 6) { px(g, x - 5, y - 6, 11, 7, '#b06c3c'); px(g, x - 5, y - 6, 11, 2, '#e6b47c'); px(g, x + 2, y - 4, 4, 5, '#8f5530'); px(g, x - 5, y - 2, 7, 1, '#c98a55') } break
      case 'cliff': if (z < 4) { px(g, x - 5, y - 5, 10, 6, '#8a93a6'); px(g, x - 5, y - 6, 10, 2, '#a4d48c'); px(g, x + 2, y - 4, 3, 5, '#6d768a') } else tree(g, x, y, '#4f9a5a', true); break
      case 'steel': if (z < 4) { px(g, x - 4, y - 8, 4, 9, '#6b7484'); px(g, x - 4, y - 8, 1, 9, '#aab3c2'); px(g, x + 1, y - 5, 5, 6, '#7a8393'); px(g, x - 3, y - 11, 2, 3, '#d8dde6') } break
      case 'ruins': if (z < 5) { px(g, x, y - 7 + (z % 3), 3, 8 - (z % 3), '#d2cce2'); px(g, x + 2, y - 7 + (z % 3), 1, 8 - (z % 3), '#7f7898'); px(g, x - 1, y, 5, 1, '#7f7898') } break
      case 'cave': mountain(g, x, y, 8 + (z % 5), '#7d6c5e', null); if (z < 4) { px(g, x - 2, y - 3, 4, 4, '#221b2a') } break
      case 'volcano': if (z < 6) mountain(g, x, y, 7 + (z % 4), '#5e4a48', null); else px(g, x, y, 3, 1, '#ff8a2a'); break
      case 'snow': if (z < 4) mountain(g, x, y, 9 + (z % 5), '#8fa0c4', '#ffffff'); else tree(g, x, y, '#6f9ab0', true); break
      case 'pass': mountain(g, x, y, 11 + (z % 6), '#7f8799', '#f4f8ff'); break
    }
  }
  landmarks(g)
  // the mountain the volcano is
  mountain(g, 100, 190, 22, '#5a4442', null); px(g, 96, 168, 9, 3, '#ff7a2a'); px(g, 98, 171, 2, 9, '#ffb04a'); px(g, 102, 171, 1, 6, '#ff8a2a')
  // mist: thick over what no road from an open place leads to, thin over what one does
  for (let y = 0; y < MAP_H; y++) for (let x = 0; x < MAP_W; x++) {
    const b = on(x, y)
    if (!b || open.includes(b)) continue
    const close = near.includes(b), v = n(x / 14 + 7, y / 9)
    if (close) { g.globalAlpha = 0.12 + v * 0.18; px(g, x, y, 1, 1, '#daeaff') } else { g.globalAlpha = v > 0.5 ? 0.82 : 0.68; px(g, x, y, 1, 1, v > 0.62 ? '#dfe8f8' : v > 0.42 ? '#c3d0ea' : '#a9b9da') }
  }
  g.globalAlpha = 1
  // A district border must never cut a roof in half.
  for (const t of TOWN_IDS) for (const [dx, dy, roof] of ROOFS[t]) house(g, TOWN_AT[t][0] + dx, TOWN_AT[t][1] + dy, roof)
}
