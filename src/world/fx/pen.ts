// The brushes of the fight: hard pixels only, no blur and no soft edges. Shapes are filled row by row, small pictures are written out as rows of digits.
// A colour ramp is five steps: hot, light, body, shade, ink. Everything thrown has an ink edge, so it reads on snow as well as in a cave.
export type G = CanvasRenderingContext2D
export type Ramp = readonly [hot: string, light: string, body: string, shade: string, ink: string]
export interface P { x: number; y: number }

export const RAMP: Record<string, Ramp> = {
  Normal: ['#ffffff', '#fdf3d0', '#e3cf9a', '#a58a5e', '#3f3128'], Fire: ['#fffbd0', '#ffd543', '#ff8a1e', '#e0380f', '#5e0d1c'],
  Water: ['#f4ffff', '#a4ebff', '#3fa5f5', '#1f5fd0', '#122a70'], Electric: ['#ffffff', '#fff79a', '#ffd21f', '#e08c00', '#4a2c0a'],
  Grass: ['#f6ffc8', '#b9ef5e', '#55c23c', '#1f8a3e', '#0b3f35'], Ice: ['#ffffff', '#dcfbff', '#8fe3f5', '#46a0dc', '#1c437c'],
  Fighting: ['#fff3dc', '#ffb676', '#ec5530', '#a81f30', '#3f0b22'], Poison: ['#ffe2ff', '#dd8cf2', '#a640d0', '#691a99', '#2a0b48'],
  Ground: ['#fff2c6', '#eec878', '#c08840', '#7e5228', '#362013'], Flying: ['#ffffff', '#dfeaff', '#a9c0f7', '#6d84d8', '#273479'],
  Psychic: ['#fff3fb', '#ffb9df', '#ff62aa', '#c22a8e', '#4d0d50'], Bug: ['#fbffcf', '#d8ee52', '#93b81c', '#567a14', '#1f330e'],
  Rock: ['#f7ecca', '#d2b981', '#9c7d4d', '#64492f', '#281a1b'], Ghost: ['#f1e4ff', '#bb9ef3', '#7a53cd', '#472a8e', '#170d38'],
  Dragon: ['#e4f8ff', '#93bcff', '#6c57f7', '#3f22b8', '#160b52'], Dark: ['#f0e0f2', '#9a85ab', '#564466', '#2d2239', '#0e0916'],
  Steel: ['#ffffff', '#e2ebf6', '#a3b4cc', '#5f7090', '#222d45'], Fairy: ['#ffffff', '#ffe3f2', '#ffa2d2', '#e25cab', '#6c2262'],
}
export const rampOf = (t: string): Ramp => RAMP[t] ?? RAMP.Normal
export const GOLD: Ramp = ['#fffde0', '#ffe66b', '#ffbf1f', '#c97800', '#4d2a05'], MEND: Ramp = ['#f6fff0', '#b7ffb0', '#53e07a', '#1b9c5e', '#0a4038']
export const GUARD: Ramp = ['#ffffff', '#cdf3ff', '#74cdfb', '#2f82d8', '#123a7a'], GREY: Ramp = ['#ffffff', '#dfe3ec', '#a9b0c2', '#6d7690', '#2c334a'], STORM: Ramp = ['#fff0f6', '#ffa3c6', '#f0407f', '#9c1259', '#35062c']

// ── numbers ──
export const clamp = (x: number, a = 0, b = 1): number => Math.min(b, Math.max(a, x))
/** How far through `a` to `b` this moment is, from 0 to 1. */
export const part = (p: number, a: number, b: number): number => clamp((p - a) / (b - a))
export const outE = (p: number): number => 1 - (1 - clamp(p)) ** 3
export const inE = (p: number): number => clamp(p) ** 2.4
export const hump = (p: number): number => Math.sin(clamp(p) * Math.PI)
export const lerp = (a: number, b: number, p: number): number => a + (b - a) * p
export const toward = (a: P, b: P, p: number, high = 0): P => ({ x: lerp(a.x, b.x, p), y: lerp(a.y, b.y, p) - hump(p) * high })
/** The same scattered number every time: 0 to 1. */
export const rnd = (i: number): number => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x) }

// ── shapes ──
export const dot = (g: G, x: number, y: number, w: number, h: number, c: string): void => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))) }
export function disc(g: G, x: number, y: number, a: number, c: string, b = a): void {
  if (a < 0.5 || b < 0.5) { if (a > 0) dot(g, x, y, 1, 1, c); return }
  g.fillStyle = c; x = Math.round(x); y = Math.round(y)
  const n = Math.round(b)
  for (let j = -n; j <= n; j++) { const q = Math.round(a * Math.sqrt(Math.max(0, 1 - (j * j) / ((b + 0.45) * (b + 0.45))))); g.fillRect(x - q, y + j, q * 2 + 1, 1) }
}
/** A hoop `thick` pixels deep; only the upper or lower half of it when asked, so it can go round behind somebody and in front. */
export function ring(g: G, x: number, y: number, a: number, thick: number, c: string, b = a, half: 'all' | 'over' | 'under' = 'all'): void {
  if (a < 1) return
  g.fillStyle = c; x = Math.round(x); y = Math.round(y)
  const n = Math.round(b), ia = a - thick, ib = Math.max(0.1, b - Math.max(1, thick * (b / a)))
  for (let j = half === 'under' ? 0 : -n; j <= (half === 'over' ? -1 : n); j++) {
    const o = Math.round(a * Math.sqrt(Math.max(0, 1 - (j * j) / ((b + 0.45) * (b + 0.45))))), i = Math.abs(j) < ib && ia > 0 ? Math.round(ia * Math.sqrt(1 - (j * j) / (ib * ib))) : -1
    if (i < 0) g.fillRect(x - o, y + j, o * 2 + 1, 1)
    else if (o > i) { g.fillRect(x - o, y + j, o - i, 1); g.fillRect(x + i + 1, y + j, o - i, 1) }
  }
}
export function line(g: G, a: P, b: P, thick: number, c: string): void {
  g.fillStyle = c
  const n = Math.max(1, Math.ceil(Math.max(Math.abs(b.x - a.x), Math.abs(b.y - a.y)))), o = Math.floor(thick / 2), t = Math.max(1, Math.round(thick))
  for (let i = 0; i <= n; i++) g.fillRect(Math.round(lerp(a.x, b.x, i / n)) - o, Math.round(lerp(a.y, b.y, i / n)) - o, t, t)
}
/** Any shape, by its corners. */
export function poly(g: G, pts: readonly P[], c: string): void {
  g.fillStyle = c
  let lo = Infinity, hi = -Infinity
  for (const p of pts) { lo = Math.min(lo, p.y); hi = Math.max(hi, p.y) }
  for (let y = Math.floor(lo); y <= hi; y++) {
    const xs: number[] = [], q = y + 0.5
    for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; if (a.y <= q !== b.y <= q) xs.push(a.x + ((q - a.y) / (b.y - a.y)) * (b.x - a.x)) }
    xs.sort((m, n) => m - n)
    for (let i = 0; i + 1 < xs.length; i += 2) { const l = Math.round(xs[i]), r = Math.round(xs[i + 1]); if (r > l) g.fillRect(l, y, r - l, 1) }
  }
}
/** The spiked star of a blow, edged in ink: `n` long points, the short ones between. */
export function spikes(g: G, x: number, y: number, r: number, n: number, turn: number, c: Ramp, hot = 0.55): void {
  if (r < 2) return
  const star = (k: number): P[] => Array.from({ length: n * 2 }, (_, i) => { const a = (i / (n * 2)) * Math.PI * 2 + turn, d = (i % 2 ? 0.42 : 0.8 + 0.2 * rnd(i + n)) * k; return { x: x + Math.cos(a) * d, y: y + Math.sin(a) * d } })
  poly(g, star(r + 2.5), c[4]); poly(g, star(r), c[2]); poly(g, star(r * 0.78), c[1]); poly(g, star(r * hot), c[0])
}
/** A thrown ball of something: lit from the upper left. */
export function orb(g: G, x: number, y: number, r: number, c: Ramp): void {
  if (r < 1) { dot(g, x, y, 1, 1, c[1]); return }
  disc(g, x, y, r + 1, c[4]); disc(g, x, y, r, c[3]); if (r > 1.6) disc(g, x - r * 0.14, y - r * 0.14, r * 0.82, c[2])
  if (r > 2.4) disc(g, x - r * 0.28, y - r * 0.28, r * 0.52, c[1]); if (r > 3.4) disc(g, x - r * 0.4, y - r * 0.4, r * 0.24, c[0])
}
/** A cut through the air: the head runs on, then the tail catches it up. `p` 0 to 1. */
export function slash(g: G, a: P, b: P, bulge: number, wide: number, p: number, c: Ramp): void {
  const head = outE(part(p, 0, 0.45)), tail = inE(part(p, 0.4, 1)), n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) * 1.15), len = Math.max(1, Math.hypot(b.x - a.x, b.y - a.y)), nx = -(b.y - a.y) / len, ny = (b.x - a.x) / len
  if (head - tail < 0.02) return
  for (const [w, k] of [[wide + 2.4, 4], [wide, 2], [wide * 0.66, 1], [wide * 0.34, 0]] as const) {
    g.fillStyle = c[k]
    for (let i = 0; i <= n; i++) {
      const u = i / n
      if (u < tail || u > head) continue
      const f = (u - tail) / (head - tail), t = w * Math.sin(Math.min(1, f * 1.02) ** 1.5 * Math.PI) ** 0.8, q = Math.max(k === 4 ? 2 : 0, Math.round(t)); if (q < 1) continue
      const o = Math.sin(u * Math.PI) * bulge
      g.fillRect(Math.round(lerp(a.x, b.x, u) + nx * o - q / 2), Math.round(lerp(a.y, b.y, u) + ny * o - q / 2), q, q)
    }
  }
}
/** A stream from a to b, `w` across at the far end, thinner where it starts; it ripples with `t`. */
export function jet(g: G, a: P, b: P, from: number, to: number, w: number, t: number, c: Ramp, wave = 1.6, high = 0): void {
  const len = Math.max(1, Math.hypot(b.x - a.x, b.y - a.y)), nx = -(b.y - a.y) / len, ny = (b.x - a.x) / len, n = Math.ceil(len), step = w > 9 ? 3 : 1
  for (const [k, s] of [[4, 1.16], [3, 1], [2, 0.76], [1, 0.48], [0, 0.24]] as const) for (let i = Math.floor((from * n) / step) * step; i <= to * n; i += step) {
    const u = i / n, r = w * (0.34 + 0.66 * u) * s * (1 + 0.22 * Math.sin(u * 23 - t / 26) + 0.1 * Math.sin(u * 51 - t / 17)) * Math.min(1, (to * n - i) / 7 + 0.5) * 0.5 + (k === 4 ? 1.2 : 0), o = Math.sin(u * 13 - t / 38) * wave * u
    disc(g, lerp(a.x, b.x, u) + nx * o, lerp(a.y, b.y, u) + ny * o - hump(u) * high, Math.max(0.6, high && k === 0 ? r - 1 : r), c[k])
  }
}
/** Fire that stands: tongues of it side by side, each with its own height and sway, on a round foot. */
export function blaze(g: G, x: number, y: number, w: number, h: number, t: number, c: Ramp, n = 7): void {
  if (h < 3) return
  for (const [k, s] of [[4, 1.12], [3, 1], [2, 0.76], [1, 0.5], [0, 0.26]] as const) for (let i = 0; i < n; i++) {
    const u = n > 1 ? i / (n - 1) - 0.5 : 0, bx = x + u * w * 1.6, by = y - Math.abs(u) * Math.abs(u) * w * 0.34 + (k === 4 ? 1.5 : 0), beat = 0.86 + 0.14 * Math.sin(t / 47 + i * 2.3) + 0.07 * Math.sin(t / 23 + i * 1.1), tall = h * (1 - Math.abs(u) * 0.9) * (0.8 + 0.2 * rnd(i + 2)) * beat * (0.3 + 0.7 * s), wide = ((w * 1.6) / n) * 1.3 * s, sway = Math.sin(t / 61 + i * 1.9) * w * 0.09
    const e: P[] = []
    for (const [q, z] of [[0, 0.55], [0.1, 0.92], [0.26, 1], [0.46, 0.84], [0.64, 0.56], [0.82, 0.27], [1, 0]]) e.push({ x: bx - wide * z + sway * q * q * (1 + q), y: by - tall * q })
    for (const [q, z] of [[0.82, 0.2], [0.64, 0.44], [0.46, 0.76], [0.26, 1], [0.1, 0.92], [0, 0.55]]) e.push({ x: bx + wide * z + sway * q * q * (1 + q), y: by - tall * q })
    poly(g, e, c[k])
  }
}
/** Water thrown up: spouts leaning out from one place, long and short, each with a drop that has just left it. `up` 0 to 1. */
export function fount(g: G, x: number, y: number, w: number, h: number, up: number, c: Ramp, n = 7): void {
  if (up <= 0.03) return
  const spout = (i: number, q: number): [x: number, y: number, r: number] => { const u = (i / (n - 1) - 0.5) * 2, long = h * (i % 2 ? 0.62 : 1) * (1 - Math.abs(u) * 0.3) * (0.86 + 0.14 * rnd(i + 5)) * up; return [x + u * w * (0.62 + q * 0.66), y - Math.abs(u) * 2 - q * long + q * q * Math.abs(u) * long * 0.24, (i % 2 ? 6 : 8.4) * (1 - q * 0.86) ** 0.8] }
  for (const [k, s, o] of [[4, 1, 1.6], [3, 1, 0], [2, 0.78, 0], [1, 0.44, 0]] as const) {
    disc(g, x, y, w * 0.72 * s + o, c[k], 6 * s + o)
    for (let i = 0; i < n; i++) for (let j = 0; j <= 20; j++) { const [px, py, r] = spout(i, (j / 20) * 0.86); disc(g, px - (k === 1 ? r * 0.25 : 0), py, r * s + o, c[k]) }
  }
  for (let i = 0; i < n; i++) { const [px, py] = spout(i, 1.04), r = i % 2 ? 2.4 : 3.6; disc(g, px, py, r + 1.4, c[4]); disc(g, px, py, r, c[1]); disc(g, px - 1, py - 1, r * 0.5, c[0]) }
  for (let i = -5; i <= 5; i++) disc(g, x + i * w * 0.16, y + 4 - Math.abs(i) * 0.6, 3.4, c[i % 2 ? 0 : 1], 2)
}
/** A crystal standing at (x, y): a lit face, a dark one, and the edge between. */
export function crystal(g: G, x: number, y: number, w: number, h: number, lean: number, c: Ramp): void {
  if (h < 4) return
  const e = (o: number): P[] => [{ x: x - w * 0.8 - o, y: y + o }, { x: x - w + lean * 0.74 - o, y: y - h * 0.74 }, { x: x + lean, y: y - h - o * 1.6 }, { x: x + w + lean * 0.7 + o, y: y - h * 0.66 }, { x: x + w * 0.8 + o, y: y + o }]
  poly(g, e(1.6), c[4]); poly(g, e(0), c[2]); poly(g, [{ x: x + w * 0.15, y }, { x: x + lean * 0.7 + w * 0.2, y: y - h * 0.62 }, { x: x + lean, y: y - h }, { x: x + w + lean * 0.7, y: y - h * 0.66 }, { x: x + w * 0.8, y }], c[3])
  poly(g, [{ x: x - w * 0.8, y }, { x: x - w + lean * 0.74, y: y - h * 0.74 }, { x: x - w * 0.3 + lean * 0.7, y: y - h * 0.66 }, { x: x - w * 0.35, y }], c[1]); line(g, { x: x - w * 0.62 + lean * 0.3, y: y - h * 0.3 }, { x: x - w * 0.7 + lean * 0.66, y: y - h * 0.62 }, 1, c[0]); dot(g, x + lean - 1, y - h + 1, 2, 2, c[0])
}
/** Lightning: the same crooked road for the same `seed`, and a fork or two off it. */
export function bolt(g: G, a: P, b: P, seed: number, w: number, c: Ramp, forks = 0): void {
  const n = Math.max(3, Math.round(Math.hypot(b.x - a.x, b.y - a.y) / 13)), len = Math.max(1, Math.hypot(b.x - a.x, b.y - a.y)), nx = -(b.y - a.y) / len, ny = (b.x - a.x) / len
  const pts = Array.from({ length: n + 1 }, (_, i) => { const o = i === 0 || i === n ? 0 : (rnd(seed * 31 + i) - 0.5) * 21 * (i % 2 ? 1 : -0.7); return { x: lerp(a.x, b.x, i / n) + nx * o, y: lerp(a.y, b.y, i / n) + ny * o } })
  const legs: [P, P, number][] = pts.slice(1).map((q, i) => [pts[i], q, w])
  for (let f = 0; f < forks; f++) { const i = 1 + Math.floor(rnd(seed + f * 7) * (n - 1)), s = pts[i], v = { x: s.x + (rnd(seed + f * 3) - 0.5) * 46, y: s.y + 10 + rnd(seed + f) * 18 }, m = { x: (s.x + v.x) / 2 + (rnd(f + seed * 5) - 0.5) * 12, y: (s.y + v.y) / 2 }; legs.push([s, m, w * 0.6], [m, v, w * 0.4]) }
  for (const [p, q, t] of legs) line(g, p, q, t + 2, c[4]); for (const [p, q, t] of legs) line(g, p, q, t, c[2]); for (const [p, q, t] of legs) if (t > 1) line(g, p, q, Math.max(1, t * 0.5), c[0])
}

// ── small pictures: digits are steps of the ramp; the ink edge is put round them here ──
const ART = {
  flame: ['....3....', '...33....', '...323...', '..3223.3.', '3.322233.', '332122233', '322112223', '321011223', '.32100123', '..321123.', '...333...'],
  flame2: ['.....3...', '..3.33...', '..33323..', '.3322233.', '.3221223.', '332112233', '321101223', '321001123', '.3210123.', '..32223..', '...333...'],
  spark: ['..1..', '..0..', '10001', '..0..', '..1..'], glint: ['...1...', '...0...', '..101..', '1000001', '..101..', '...0...', '...1...'],
  leaf: ['.....33', '..33223', '.321123', '3211223', '321223.', '32223..', '333....'], leaf2: ['.333...', '3221333', '3211123', '.322223', '..3333.'],
  flake: ['...0...', '.1.0.1.', '..101..', '0000000', '..101..', '.1.0.1.', '...0...'], shard: ['..0..', '.010.', '.011.', '01122', '01122', '.122.', '.112.', '..2..'],
  rock: ['....1111....', '..11111222..', '.1111222222.', '111122222233', '112222222333', '122222333333', '.22223333333', '..333333333.', '....3333....'],
  stone: ['..111..', '.111222', '1122223', '1222233', '.222333', '..333..'], grit: ['.11.', '1223', '2233', '.33.'],
  fist: ['.0011.001.001.', '00111300130013', '01111301130113', '01112301230123', '11122312231223', '33333333333333', '.1110111011122', '01112111211223', '01122112211223', '.1111111122233', '.1222222222233', '..22222222333.', '...33333333...'],
  palm: ['.....11....', '....1112...', '...11112...', '..111112...', '..11112....', '.1111122222', '.1111111112', '..111111122', '...2222222.'],
  drop: ['..1..', '..1..', '.112.', '10122', '11223', '.223.'], heart: ['.11.22.', '1012222', '1112223', '.12223.', '..223..', '...3...'],
  feather: ['......11', '....1100', '..11001.', '.1100112', '11001122', '1101122.', '.12222..', '2.......'], petal: ['.11.', '1012', '1123', '.23.'],
  star: ['....0....', '....0....', '...011...', '000111112', '.0111112.', '..01112..', '..01212..', '.012..12.', '.1.....2.'],
  zed: ['0000000', '0000001', '....001', '...001.', '..001..', '.000000', '1111111'],
  up: ['.....0.....', '....000....', '...00100...', '..0011100..', '.001121100.', '00011211000', '...11211...', '...12221...', '...22222...'], down: ['...22222...', '...12221...', '...11211...', '00011211000', '.001121100.', '..0011100..', '...00100...', '....000....', '.....0.....'],
  moth: ['1.....1', '11...11', '1120211', '.12021.', '..101..', '...0...'], skull: ['.11111.', '1111111', '1441441', '1441441', '1114111', '.11111.', '.14141.'], plus: ['..000..', '..010..', '0001000', '0111110', '0001000', '..010..', '..000..'],
} as const
export type Art = keyof typeof ART
const made = new Map<string, HTMLCanvasElement>()
/** A small picture with its middle at (x, y). `turn`: quarter turns, `flip`: mirrored. */
export function stamp(g: G, art: Art, x: number, y: number, c: Ramp, o: { flip?: boolean; turn?: number; bare?: boolean } = {}): void {
  const turn = (((o.turn ?? 0) % 4) + 4) % 4, key = `${art}${c[2]}${c[4]}${o.flip ? 'f' : ''}${turn}${o.bare ? 'b' : ''}`
  let k = made.get(key)
  if (!k) {
    const rows = ART[art], w = rows[0].length, h = rows.length, cell = (i: number, j: number) => { const q = rows[j]?.[i]; return q && q !== '.' ? q : '' }, W = (turn % 2 ? h : w) + 2, H = (turn % 2 ? w : h) + 2
    k = document.createElement('canvas'); k.width = W; k.height = H
    const q = k.getContext('2d')!
    const at = (i: number, j: number): string => { if (o.flip) i = W - 3 - i; return turn === 0 ? cell(i, j) : turn === 1 ? cell(j, h - 1 - i) : turn === 2 ? cell(w - 1 - i, h - 1 - j) : cell(w - 1 - j, i) }
    for (let j = -1; j < H - 1; j++) for (let i = -1; i < W - 1; i++) { const v = at(i, j), edge = !v && !o.bare && (at(i - 1, j) || at(i + 1, j) || at(i, j - 1) || at(i, j + 1)); if (v || edge) { q.fillStyle = c[v ? Number(v) : 4]; q.fillRect(i + 1, j + 1, 1, 1) } }
    made.set(key, k)
  }
  g.drawImage(k, Math.round(x - k.width / 2), Math.round(y - k.height / 2))
}
/** A puff of dust or smoke that grows and thins out by losing its middle, never by fading. */
export function puff(g: G, x: number, y: number, r: number, p: number, c: Ramp): void {
  if (p >= 1 || p < 0) return
  const a = r * (0.45 + 0.55 * outE(p))
  if (p < 0.5) { disc(g, x, y, a + 1, c[4]); disc(g, x, y, a, c[3]); disc(g, x - 1, y - 1, a * 0.75, c[2]); disc(g, x - a * 0.3, y - a * 0.35, a * 0.35, c[1]) }
  else { const hole = a * part(p, 0.5, 1); ring(g, x, y, a, Math.max(1, (a - hole) * 0.8), c[3]); ring(g, x - 1, y - 1, a * 0.85, Math.max(1, (a - hole) * 0.4), c[1]) }
}
/** Bits thrown out from a point, falling as they go. */
export function spray(g: G, x: number, y: number, p: number, n: number, far: number, c: Ramp, o: { art?: Art; fall?: number; up?: number; seed?: number; big?: number } = {}): void {
  if (p <= 0 || p >= 1) return
  for (let i = 0; i < n; i++) {
    const s = (o.seed ?? 0) + i, a = (i / n) * Math.PI * 2 + rnd(s) * 1.4, d = outE(p) * far * (0.55 + 0.45 * rnd(s + 50)), q = 1 - p, px = x + Math.cos(a) * d, py = y + Math.sin(a) * d * 0.85 - (o.up ?? 0) * outE(p) + (o.fall ?? 0) * p * p
    if (p > 0.55 + 0.45 * rnd(s + 9)) continue
    if (o.art && i % 2 === 0) { stamp(g, o.art, px, py, c, { turn: Math.floor(p * 6 + s), flip: i % 4 === 0 }); continue }
    const z = ((o.big ?? 3) + (i % 3)) * q * 0.55; if (z < 0.7) { dot(g, px, py, 1, 1, c[1]); continue } disc(g, px, py, z + 1, c[4]); disc(g, px, py, z, c[1 + (i % 2)]); if (z > 1.4) dot(g, px - z * 0.5, py - z * 0.5, 1, 1, c[0])
  }
}
