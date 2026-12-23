// The ground itself, painted a square of tiles at a time: water with its foam, sand, a colour for every place, the roads worn into them, the river, the planks over it.
import { PLACE_IDS, type Biome } from '../../../core/trips.ts'
import { SEA, noise, ownerAt, seaAt } from '../region.ts'
import { ROCK } from './art.ts'
import { land, PER, TILE } from './land.ts'
import { Pix, blend, grain, hex, type Rgb } from './pix.ts'

/** Base, its second tone, a dark fleck, a light one. */
const GROUND: Record<Biome, readonly [string, string, string, string]> = {
  meadow: ['#84d86a', '#76cc60', '#5fb457', '#a5ea80'], flowers: ['#92df80', '#84d374', '#68b966', '#b9f09a'], shore: ['#f2dfa0', '#e8d18d', '#cfb472', '#fff0c2'], plain: ['#d3d06c', '#c6c25f', '#a9a34f', '#e8e48c'], marsh: ['#7f9f62', '#728f59', '#587548', '#9bb878'],
  canyon: ['#e6b375', '#d9a266', '#b9824d', '#f6cd96'], cliff: ['#9bd684', '#8cc977', '#6fae66', '#bdea9f'], steel: ['#a9b1bf', '#9ba4b3', '#7f8899', '#c6cedb'], ruins: ['#a9a0c0', '#9b91b4', '#7e7499', '#c5bdda'], cave: ['#a08e7b', '#92806e', '#776656', '#bba994'],
  volcano: ['#7c625d', '#6e5550', '#54403f', '#967a71'], snow: ['#f4f8ff', '#e6eefa', '#c6d5ec', '#ffffff'], pass: ['#adb29b', '#9fa58f', '#82897a', '#c8ccb6'],
}
const PATH: Partial<Record<Biome, readonly [string, string, string]>> = { snow: ['#dfe3ea', '#cdd3de', '#aab5c8'], volcano: ['#a58c78', '#967c69', '#6b554c'], steel: ['#cfd3da', '#bfc4cd', '#8b93a3'], cave: ['#cdb797', '#bda686', '#86715b'], ruins: ['#d3c9d8', '#c4b9cc', '#8c80a0'], shore: ['#f7e9bd', '#ecdba9', '#c7a868'] }
const DIRT = ['#f0d79a', '#e6c986', '#b98f55'] as const
const tone = (l: readonly string[]): Rgb[] => l.map(hex), G = PLACE_IDS.map((b) => tone(GROUND[b])), P = PLACE_IDS.map((b) => tone(PATH[b] ?? DIRT))
const FOAM = hex('#ffffff'), SHALLOW = hex('#8fe3ea'), WATER = hex('#4fb8e4'), WAVE = hex('#83d3f2'), DEEP = hex('#3a97d4'), ABYSS = hex('#2f7fc0'), WET = hex('#d9bd7a'), SAND = tone(GROUND.shore), BANK = hex('#5b8f4d'), PLANK = tone(['#d99c5f', '#c4844b', '#8f5735', '#4f3029', '#f2c186'])
export const SQUARE = 12, SIDE = SQUARE * TILE
const wide = noise('wide'), rag = noise('rag')
/** One square of ground. The fields are read every four pixels and drawn out between. */
export function paintGround(cx: number, cy: number): Pix {
  const L = land(), p = new Pix(SIDE, SIDE), S = 4, m = SIDE / S + 1, sea = new Float32Array(m * m), road = new Float32Array(m * m), brook = new Float32Array(m * m)
  for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) { const x = (cx * SIDE + i * S) / TILE, y = (cy * SIDE + j * S) / TILE; sea[j * m + i] = seaAt(x / PER, y / PER); road[j * m + i] = L.road(x, y); brook[j * m + i] = L.brook(x, y) }
  const read = (f: Float32Array, x: number, y: number): number => { const i = x >> 2, j = y >> 2, u = (x & 3) / 4, v = (y & 3) / 4, a = j * m + i; return (f[a] * (1 - u) + f[a + 1] * u) * (1 - v) + (f[a + m] * (1 - u) + f[a + m + 1] * u) * v }
  for (let y = 0; y < SIDE; y++) for (let x = 0; x < SIDE; x++) {
    const X = cx * SIDE + x, Y = cy * SIDE + y, v = read(sea, x, y), d = read(road, x, y) + (rag(X / 5, Y / 5) - 0.5) * 0.36, w = read(brook, x, y) + (rag(X / 7 + 9, Y / 7) - 0.5) * 0.3
    let c: Rgb
    if (v > SEA - 0.004) {
      const q = v - SEA, wave = (Y + Math.round(Math.sin(X / 9) * 1.6) + (Math.floor(X / 22) % 2) * 6) % 12 === 0 && (X + Math.floor(Y / 12) * 9) % 22 < 12
      c = q < 0.004 ? FOAM : q < 0.026 ? SHALLOW : q < 0.09 ? (wave ? SHALLOW : WATER) : q < 0.22 ? (wave ? WAVE : DEEP) : wave ? DEEP : ABYSS
      if (q >= 0.026 && q < 0.032 && (X + Y) % 2) c = SHALLOW
    } else if (w < 1.5) {
      const wave = (Y + (Math.floor(X / 14) % 2) * 5) % 10 === 0 && (X + Y) % 14 < 7; c = w > 1.36 ? FOAM : w > 1.18 ? SHALLOW : wave ? WAVE : w > 0.6 ? WATER : DEEP
    } else {
      const sandy = v > 0.785 + (rag(X / 6, Y / 6) - 0.5) * 0.02, o = ownerAt((X / TILE) / PER, (Y / TILE) / PER), g = sandy ? SAND : G[o], h = grain(X, Y), patch = wide(X / 26, Y / 26) > 0.52
      c = patch ? g[1] : g[0]
      // short tufts and grit, on a loose grid so they never clump
      const ti = X >> 3, tj = Y >> 3, tg = grain(ti, tj, 3), tx = (X & 7) - (1 + Math.floor(tg * 397) % 4), ty = (Y & 7) - (2 + Math.floor(tg * 211) % 4)
      if (tg > 0.7) { if ((ty === 0 && (tx === 0 || tx === 3)) || (ty === 1 && (tx === 1 || tx === 2))) c = g[2]; else if (ty === 0 && (tx === 1 || tx === 2) && tg > 0.86) c = g[3] } else if (h > 0.992) c = g[3]
      if (v > SEA - 0.03) c = blend(c, WET, v > SEA - 0.013 ? 0.85 : 0.4)
      if (w < 1.72) c = sandy ? WET : BANK
    }
    const over = v > SEA - 0.02 || w < 1.55
    if (over && d < 1.12) { // planks, laid across the way you walk
      const [ax, ay] = [L.road(X / TILE + 0.4, Y / TILE), L.road(X / TILE, Y / TILE + 0.4)], flat = Math.abs(ax - read(road, x, y)) < Math.abs(ay - read(road, x, y)), k = (flat ? X : Y) % 6
      c = d > 0.98 ? PLANK[3] : d > 0.82 ? PLANK[k === 5 ? 2 : 4] : k === 5 ? PLANK[3] : k === 0 ? PLANK[4] : grain(flat ? X >> 3 : X, flat ? Y : Y >> 3, 5) > 0.82 ? PLANK[1] : PLANK[0]
    } else if (!over && d < 1.12) {
      const q = P[ownerAt((X / TILE) / PER, (Y / TILE) / PER)], h = grain(X >> 1, Y >> 1, 7)
      c = d > 1.0 ? q[2] : d > 0.86 ? q[1] : h > 0.965 ? q[2] : h > 0.93 ? q[1] : wide(X / 9, Y / 9) > 0.63 ? q[1] : q[0]
    }
    p.d[y * SIDE + x] = c
  }
  return p
}
export const rockOf = (b: Biome) => ROCK[b]
