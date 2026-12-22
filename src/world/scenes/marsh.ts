// Murkmire: black water that keeps the sky in it, trees that drowned standing up, a few planks to walk on, and small lights that are not always flies.
import { mix } from '../../screens/stage.ts'
import { bend, down, limb, line, stamp, track, turn } from './coast.ts'
import { painted, pads, sky, type Kit } from './kit.ts'

const POND = ['#a9c79a', '#5f9f8c', '#2f6f70', '#1c4c58', '#12333f'] as const, TURF = ['#c3dc74', '#7fab56', '#4a7f55', '#2b5c50', '#1b3f42'] as const, WOOD = ['#5b5560', '#a7a08c', '#2a2b3d'] as const
const PAD = ['..bbbb...', '.baaabbc.', 'baaa.bbbc', 'baabb..bc', '.cbbbbcc.', '..cccc...'], LILY = ['..a..', 'a.b.a', 'abybc', '.bcc.'], IRIS = ['.a.a.', 'aabac', '.byc.', '.c.c.', '..g..', '..g..', '.gg..']
/** the far line of the water, and the bank it comes to */
const far = (k: Kit) => k.y - Math.round(k.y * 0.2)
const bank = (k: Kit, x: number) => { const [cx] = track(k, k.y), near = Math.max(0, 1 - Math.abs(x - cx) / (k.w * 0.16)); return k.y + 3 + Math.sin(x * 0.09 + 1) * 1.8 + Math.sin(x * 0.31) * 0.8 - near * near * 6 }
/** Pools in the ground, to each side of the way and not across it: how far inside one a point is, or less than nothing. */
const POOLS = [[-0.02, 0.43, 0.27, 0.085], [1.02, 0.5, 0.34, 0.12], [-0.05, 0.86, 0.33, 0.15], [1.05, 0.87, 0.36, 0.17]] as const
const wet = (k: Kit, x: number, q: number): number => {
  const f = (q - k.y) / (k.h - k.y); let best = -9
  for (const [a, b, m, n] of POOLS) { const dx = (x / k.w - a) / m, dy = (f - b) / n, wob = 1 + Math.sin(x * 0.17 + b * 9) * 0.07 + Math.sin(q * 0.31 + a * 5) * 0.08; best = Math.max(best, wob - Math.sqrt(dx * dx + dy * dy)) }
  return best
}
/** the great tree: where it stands in the water, and how tall */
const giant = (k: Kit) => ({ x: k.w * 0.79, foot: k.y - 1, tall: k.y * 0.86, a: 5 + k.y * 0.075 })
/** the lamp at the end of the planks */
const lamp = (k: Kit) => { const q = down(k, 0.47); return { x: Math.round(k.w * 0.72), y: Math.round(q), top: Math.round(q - 17 - k.y * 0.07) } }

/** Moss hanging from a line of points: strands that thin toward the end. */
function hang(k: Kit, x: number, y: number, n: number, c: readonly string[]): void { for (let j = 0; j < n; j++) { const f = j / n; k.r(x + Math.sin(j * 0.35 + x) * f * 1.4, y + j, f < 0.4 ? 2 : 1, 1, c[f < 0.3 ? 0 : f < 0.7 ? 1 : 2]) } }
/** A bare tree a long way off, all one colour. */
function ghost(k: Kit, x: number, foot: number, tall: number, c: string, lean: number): void {
  const n = Math.round(tall), a = Math.max(1, tall * 0.07)
  for (let j = 0; j < n; j++) { const f = j / n, q = a * (0.5 + 0.5 * f + Math.max(0, f - 0.8) * 5); k.r(x + lean * (1 - f) * tall * 0.2 - q, foot - n + j, q * 2, 1, c) }
  for (const [f, d, m] of [[0.12, 1, 0.3], [0.2, -1, 0.34], [0.36, 1, 0.22], [0.42, -1, 0.16]] as const) { const bx = x + lean * (1 - f) * tall * 0.2, by = foot - n + n * f; for (let i = 0; i < tall * m; i++) { k.r(bx + d * i, by - i * 0.62 + (i > tall * m * 0.6 ? (i - tall * m * 0.6) * 0.5 : 0), 1, tall > 40 ? 2 : 1, c); if (i % 5 === 3) k.r(bx + d * i, by - i * 0.6, 1, tall * 0.1 + ((i * 7) % 5), c) } }
}
/** Flat mist: a few long rows, thick in the middle. */
function mist(k: Kit, x: number, q: number, L: number, c: string, a: number): void { for (const [j, m] of [[-2, 0.4], [-1, 0.75], [0, 1], [1, 0.86], [2, 0.5]] as const) k.soft(a, () => k.r(x + L * (1 - m) * 0.5 + j * 3, q + j, L * m, 1, c)) }

export const marsh = painted(5501, (k) => {
  const { w, h, y, r, raw, rnd, one, blot, soft, dark } = k, H = h - y, sh = far(k), G = giant(k)
  // by night the moon is on one side of everything
  const BARK = dark > 0.6 ? (['#6f6c80', '#dfe6ea', '#2a2b3d'] as const) : WOOD
  // a low sun would turn all this to tea: at dusk the water goes violet and the moss sea-green before the gold is laid on
  const WATER = turn(k, POND, '#5f56d8', 0.42), MOSS = turn(k, TURF, '#22a89a', 0.34), DEEP = turn(k, ['#0c2230', '#2f6f70', '#1f5560', '#17414d'], '#4c40c0', 0.4)
  sky(k, { noon: ['#1d5566', '#2b7479', '#4b9686', '#82b78c', '#bcd48c', '#f0e79a'], dusk: ['#2f2f66', '#54427f', '#8d4f86', '#c9677a', '#ee9a68', '#f7d98a'], night: ['#0a1530', '#0f2342', '#143753', '#1d4f62', '#2f6d70', '#5b9480'] }, [0.4, 0.56])
  for (const [x, q, L] of [[0.1, 0.16, 90], [0.55, 0.1, 80], [0.3, 0.32, 70], [0.75, 0.38, 80], [0, 0.5, 60]] as const) mist(k, w * x - 20, y * q, L, '#e8f0b0', 0.2)
  // the wood behind: three walls of it, each paler than the one in front, with mist lying between them
  const wall = (c: string, hi: number, step: number) => { for (let x = 0; x < w; x++) { const a = hi * (0.62 + Math.sin(x * 0.09 + hi) * 0.2 + Math.sin(x * 0.27) * 0.1 + ((x * 7) % 5) * 0.03); r(x, sh - a, 1, a + 1, c) } for (let x = rnd(step); x < w; x += step + rnd(step)) ghost(k, x, sh, hi * (1.7 + rnd(80) / 100), c, rnd(3) - 1) }
  wall('#8db78e', y * 0.13, 17); mist(k, -10, sh - 5, w * 0.8, '#e3ecb4', 0.55); wall('#4f8f80', y * 0.13, 21); mist(k, w * 0.25, sh - 3, w * 0.9, '#cfe3ae', 0.5); wall('#286263', y * 0.07, 29)
  // the still water: the sky upside down in it, and the wood
  const end = Math.round(y + 7)
  for (let q = sh; q <= end; q++) { const f = (q - sh) / (end - sh), i = Math.min(3, Math.floor(f * 4)); r(0, q, w, 1, mix(WATER[i], WATER[i + 1], Math.round((f * 4 - i) * 3) / 3)) }
  for (let x = 0; x < w; x++) { const a = (y * 0.1) * (0.5 + Math.sin(x * 0.09 + 6) * 0.25 + Math.sin(x * 0.27) * 0.14); r(x, sh, 1, Math.max(1, a), '#286263'); if (x % 3 === 0) r(x, sh + a, 1, 2, '#286263') }
  raw(0, sh, w, 1, mix(mix('#d8ea9c', '#e59a78', k.warm), '#3c7f80', dark)); for (let i = 0; i < 46; i++) { const f = rnd(100) / 100; r(rnd(w), sh + 2 + f * (end - sh - 3), 3 + rnd(5 + f * 14), 1, one(['#7fb79a', '#c9dc94', WATER[4], '#3f8a80'])) }
  // drowned trees between here and there
  ghost(k, w * 0.3, sh + 5, y * 0.44, '#24474f', 1); ghost(k, w * 0.52, sh + 3, y * 0.3, '#2d5a5c', -1); ghost(k, w * 0.08, sh + 8, y * 0.52, '#1c3a46', -1)
  for (const [x, q, n, a] of [[0.3, 5, 0.18, 7], [0.52, 3, 0.1, 5], [0.08, 8, 0.12, 8]] as const) { const m = Math.min(y * n, end - sh - q); for (let j = 0; j < m; j++) { const e = Math.max(1.5, a * (1 - j / 3)); r(w * x - e + ((j * 3) % 3) - 1, sh + q + j, e * 2 - (j % 2), 1, '#16323d') } r(w * x - a - 2, sh + q, a - 1, 1, '#a9c79a'); r(w * x + a - 1, sh + q, 5, 1, '#a9c79a') }
  // the ground: moss on black earth
  const shade = turn(k, ['#93b862', '#73a05a', '#588a57', '#437653', '#33644e', '#285449', '#1f4544'], '#1a9c98', 0.4)
  for (let x = 0; x < w; x++) { const a = Math.round(bank(k, x)); r(x, a, 1, h - a, MOSS[1]) }
  for (let q = y - 3; q < h; q++) { const f = Math.max(0, (q - y) / H), at = Math.pow(f, 0.7) * 6, i = Math.min(5, Math.floor(at)), c = mix(shade[i], shade[i + 1], Math.round((at - i) * 3) / 3); if (q > y + 7) r(0, q, w, 1, c); else for (let x = 0; x < w; x++) if (q >= bank(k, x)) r(x, q, 1, 1, c) }
  for (let x = 0; x < w; x++) { const a = Math.round(bank(k, x)); r(x, a - 1, 1, 1, '#0f2a35'); r(x, a, 1, 1, MOSS[0]); if ((x * 5) % 9 < 4) r(x, a - 1, 1, 1, MOSS[1]) }
  // cushions of moss, lit on top, black under
  for (let i = 0; i < 52; i++) {
    const f = 0.04 + Math.pow(i / 52, 1.1) * 0.94, x = rnd(w), q = down(k, f), a = 3 + rnd(5) + f * 5, b = 1 + f * 2.6, at = Math.min(5, Math.floor(Math.pow(f, 0.7) * 6))
    soft(0.7, () => blot(x + 1.5, q + b * 0.8, a, b, shade[Math.min(6, at + 2)])); blot(x, q, a, b, shade[at]); blot(x - a * 0.2, q - b * 0.45, a * 0.6, b * 0.5, shade[Math.max(0, at - 1)]); for (let n = 0; n < 3; n++) r(x - a * 0.6 + rnd(a), q - b * 0.6 - rnd(2), 1 + rnd(2), 1, at > 3 ? MOSS[1] : MOSS[0])
  }
  // wet places, with a scrap of sky in each
  for (const [x, f, a] of [[0.2, 0.12, 9], [0.44, 0.2, 12], [0.86, 0.17, 10], [0.36, 0.36, 14], [0.5, 0.62, 17], [0.3, 0.74, 15], [0.66, 0.78, 14]] as const) { const X = w * x, q = down(k, f), b = Math.max(1, a * 0.16 + f); blot(X, q - 1, a + 1, b, shade[Math.floor(f * 4)]); blot(X, q, a, b, DEEP[2]); blot(X + 1, q + 1, a * 0.7, b * 0.5, DEEP[1]); r(X - a * 0.5, q - b + 1, a * 0.6, 1, DEEP[0]); r(X - a * 0.1, q, a * 0.55, 1, '#c9dc94') }
  // the pools: a dark lip, then the same black water
  for (let q = y + 4; q < h; q++) for (let x = 0; x < w; x++) {
    const d = wet(k, x, q); if (d < -0.14) continue
    const up = wet(k, x, q - 3) < 0
    if (d < 0) r(x, q, 1, 1, wet(k, x, q + 2) >= 0 ? MOSS[0] : MOSS[3]); else r(x, q, 1, 1, up ? DEEP[0] : d < 0.1 ? DEEP[1] : d < 0.34 ? DEEP[2] : DEEP[3])
  }
  for (let i = 0; i < 190; i++) { const [a, b, m, n] = POOLS[i % 4], x = w * (a + (rnd(200) / 100 - 1) * m), q = down(k, b + (rnd(200) / 100 - 1) * n), L = 3 + rnd(12); if (wet(k, x, q) > 0.12 && wet(k, x + L, q) > 0.1 && wet(k, x, q - 4) > 0) r(x, q, L, 1, one(['#4f9a88', '#8fc39a', '#0f2c39', '#d4e59a'])) }
  // ── the great tree, and itself again in the water under it ──
  const { x: gx, foot: gf, tall, a: ga } = G
  for (let j = 0; j < y * 0.14; j++) { const q = gf + 2 + j; for (let i = -ga * 1.3; i < ga * 1.3; i++) if (q < bank(k, gx + i) - 1 && (j + i) % 5) r(gx + i + Math.sin(j) * 1.2, q, 1, 1, '#152d3a') }
  for (const [d, m, b] of [[-1, 2.5, 3], [1, 2.4, 2], [-1, 1.6, 5], [1, 1.5, 5], [-0.2, 1, 6]] as const) limb(k, [gx + d * ga * 0.5, gf - tall * 0.2, gx + d * ga * 1.1, gf - 3, gx + d * ga * m, gf + b - 1], ga * 0.6, 2, BARK)
  limb(k, [gx, gf, gx - ga * 0.9, gf - tall * 0.42, gx + ga * 0.2, gf - tall * 0.72], ga * 2.1, ga * 1.2, BARK)
  const arms = [[0.1, -0.7, -2.4, -0.86, -5.6, -0.7, 0.5], [0.3, -0.7, 1.6, -0.98, 4.4, -0.92, 0.6], [0, -0.68, -0.8, -0.94, -2.4, -1.06, 0.5], [0.3, -0.66, 1.4, -0.78, 3.6, -0.66, 0.34], [-0.4, -0.5, -1.8, -0.56, -3.2, -0.48, 0.3]] as const
  for (const [x0, y0, mx, my, x1, y1, t] of arms) limb(k, [gx + x0 * ga, gf + y0 * tall, gx + mx * ga, gf + my * tall, gx + x1 * ga, gf + y1 * tall], ga * t * 1.7, 1.4, BARK)
  // ridges of bark, a hollow with somebody's lamp in it, shelves of fungus
  for (let i = 0; i < 26; i++) { const e = rnd(180) / 100 - 0.9, f = rnd(60) / 100, X = gx - Math.sin(f * 2.8) * ga * 0.42 + e * ga * (1 - f * 0.45), q = gf - 2 - f * tall; line(r, X, q, X + 1, q - 3 - rnd(7), i % 3 ? BARK[2] : BARK[1]) }
  { const hx = gx - ga * 0.3, hq = gf - tall * 0.33, s = Math.max(2, ga * 0.42); blot(hx, hq, s + 1, s * 1.7 + 1, BARK[1]); blot(hx, hq, s, s * 1.7, '#141828'); blot(hx + 0.6, hq + s * 0.5, Math.max(1, s * 0.6), s * 0.9, '#7a4a2c'); blot(hx + 0.6, hq + s * 0.8, Math.max(1, s * 0.4), Math.max(1, s * 0.5), '#ffcf62', true) }
  for (const [d, f, n] of [[-0.95, 0.16, 1], [-0.95, 0.24, 0.8], [0.6, 0.45, 0.8], [0.72, 0.52, 0.6], [0.85, 0.12, 0.9]] as const) { const X = gx + d * ga, q = gf - tall * f, s = Math.max(2, ga * 0.4 * n); r(X - s, q, s * 2, 2, '#e8794a'); r(X - s, q - 1, s * 1.6, 1, '#ffc27a'); r(X - s + 1, q + 2, s * 2 - 2, 1, '#8a3f4c') }
  // what grows on it now: rags of moss from every arm, tufts of green where the light reaches
  const RAG = ['#b9c96a', '#7f9f5a', '#4c7558']
  for (const [x0, y0, mx, my, x1, y1] of arms) for (let i = 2; i < 13; i++) { const [X, q] = bend(gx + x0 * ga, gf + y0 * tall, gx + mx * ga, gf + my * tall, gx + x1 * ga, gf + y1 * tall, i / 12.5); if (rnd(6)) hang(k, X, q + 1, tall * (0.05 + rnd(16) / 100), RAG); if (i > 5 && rnd(3)) { blot(X, q - 2, 4 + rnd(4), 2, '#2f6250'); blot(X - 1, q - 3, 3 + rnd(4), 1.4, '#6d9a4e'); r(X - 3, q - 4, 3, 1, '#c4d868') } }
  for (let i = 0; i < 9; i++) { const X = gx + (i - 4) * ga * 0.62 + rnd(3); r(X, gf + 2 + rnd(3), 3 + rnd(6), 1, '#c9dc94') }
  // ── the planks, out over the right-hand pool, and a lamp at the end of them ──
  const L = lamp(k), px = L.x - 5, pw = w - px, pq = L.y, wide = Math.round(6 + H * 0.022)
  for (let x = px + 3; x < w; x += 17) { r(x, pq + wide, 3, H * 0.045 + 3, '#2a2534'); r(x, pq + wide, 1, H * 0.045 + 3, '#7a6250'); r(x - 2, pq + wide + H * 0.045 + 3, 7, 1, '#8fc39a') }
  soft(0.5, () => r(px + 2, pq + wide + 2, pw, 2, '#0c1c28'))
  for (let x = px, n = 0; x < w; n++) { const b = 4 + (n % 3), off = [0, 1, 0, -1, 0, 1][n % 6]; if (n === 5) { x += b; continue } r(x, pq + off, b, wide, ['#8f7350', '#a0825a', '#7f654c'][n % 3]); r(x, pq + off, b, 1, '#d3b27c'); r(x, pq + off, 1, wide, '#c39f6c'); r(x + b - 1, pq + off, 1, wide, '#4a3a40'); r(x, pq + off + wide, b, 2, '#4a3a40'); if (n % 2) r(x + 1, pq + off + 2 + rnd(wide - 3), 2, 1, '#5c4844'); if (n % 4 === 1) r(x, pq + off, b - 1, 2, '#86a84c'); x += b }
  r(L.x, L.top, 2, pq - L.top + 2, '#8f7350'); r(L.x, L.top, 1, pq - L.top + 1, '#d3b27c'); r(L.x - 6, L.top + 1, 9, 2, '#8f7350'); r(L.x - 6, L.top + 1, 9, 1, '#d3b27c'); line(r, L.x - 3, L.top + 5, L.x, L.top + 2, '#5c4844')
  { const x = L.x - 6, q = L.top + 3; r(x, q, 1, 2, '#2a2534'); r(x - 2, q + 2, 5, 1, '#3d4560'); raw(x - 2, q + 3, 5, 5, '#ffc64a'); raw(x - 1, q + 4, 3, 3, '#fff6c0'); r(x - 3, q + 3, 1, 5, '#3d4560'); r(x + 3, q + 3, 1, 5, '#2a2534'); r(x - 2, q + 8, 5, 1, '#2a2534') }
  for (let j = 0; j < 9; j++) { const q = pq + wide + 5 + j * 2; if (wet(k, L.x - 6, q) > 0) raw(L.x - 8 + ((j * 5) % 3), q, 5 - (j >> 1), 1, j % 2 ? '#e8a53c' : '#ffd870') }
  // lilies on both pools and on the far water
  const green = { a: '#a9d060', b: '#5c9c54', c: '#2a5f50' }, deep = { a: '#6fae5c', b: '#3b7d54', c: '#1d4a4a' }, pink = { a: '#ff9fd0', b: '#ffe3f2', c: '#c95a9c', y: '#ffd75a' }
  const spots: [number, number][] = [[0.05, 0.38], [0.15, 0.42], [0.03, 0.47], [0.2, 0.45], [0.79, 0.44], [0.93, 0.42], [0.85, 0.555], [0.95, 0.59], [0.77, 0.54], [0.72, 0.51], [0.07, 0.8], [0.18, 0.88], [0.05, 0.94], [0.86, 0.79], [0.95, 0.86], [0.8, 0.9], [0.9, 0.97], [0.24, 0.96]]
  spots.forEach(([x, f], i) => { const X = w * x, q = down(k, f), s = H > 170 ? 2 : 1; if (wet(k, X, q - 2) < 0.06 || q > pq - 3 && q < pq + wide + 7 && X > px - 6) return; r(X - 4 * s, q, 9 * s, 1, '#0c2230'); stamp(r, X, q, PAD, i % 3 ? deep : green, s); if (i % 3 === 0) stamp(r, X + s, q - 2 * s, LILY, pink, s) })
  for (let i = 0; i < 16; i++) { const x = rnd(w), q = sh + 6 + rnd(Math.max(1, y - sh - 6)); if (q < bank(k, x) - 3 && Math.abs(x - gx) > ga * 2) { r(x, q, 5, 1, '#6fae5c'); r(x + 1, q - 1, 3, 1, '#a9d060'); if (i % 4 === 0) { r(x + 2, q - 2, 2, 1, '#ff9fd0'); r(x + 2, q - 3, 1, 1, '#ffe3f2') } } }
  // rushes round every edge of the water; irises where it is shallow
  const rush = (x: number, q: number, n: number, i: number, c: readonly string[]) => { const lean = (i % 5) - 2; for (let j = 0; j < n; j++) r(x + lean * (j / n) ** 2, q - j, n > 26 && j < n * 0.4 ? 2 : 1, 1, c[j < n * 0.3 ? 0 : j < n * 0.75 ? 1 : 2]); if (i % 3 === 0) { const m = Math.max(3, n * 0.2), X = x + lean; r(X, q - n - m, n > 22 ? 3 : 2, m, '#8a5238'); r(X, q - n - m, 1, m, '#c98a55'); r(X, q - n - m - 2, 1, 2, '#d8cf80') } }
  for (let i = 0; i < 700; i++) { const x = rnd(w), q = y + 6 + rnd(H * 0.92), d = wet(k, x, q); if (d > -0.02 || d < -0.16 || q > pq - 4 && q < pq + wide + 5 && x > px - 8 || rnd(3) === 0 && q > down(k, 0.5)) continue; const f = (q - y) / H; if (i % 9 === 0) stamp(r, x, q + 1, IRIS, { a: '#a87be8', b: '#d9c2ff', c: '#6a45b0', y: '#ffd75a', g: '#4f8a4c' }, H > 170 ? 2 : 1); else rush(x, q, 5 + rnd(6) + f * 14, i, ['#23473d', '#4d7f48', '#a4bf55']) }
  // the ground's own small lights
  for (const [x, f] of [[0.33, 0.22], [0.36, 0.24], [0.68, 0.32], [0.3, 0.6], [0.27, 0.62], [0.09, 0.64], [0.92, 0.67], [0.96, 0.655], [0.87, 0.675], [0.4, 0.09]] as const) { const X = w * x, q = down(k, f), s = f > 0.5 && H > 170 ? 2 : 1; r(X, q - 3 * s, s, 3 * s, '#d8e8d0'); (dark > 0.3 ? raw : r)(X - 2 * s, q - 5 * s, 5 * s, 2 * s, dark > 0.3 ? '#5fe8d8' : '#58c8c0'); (dark > 0.3 ? raw : r)(X - s, q - 6 * s, 3 * s, s, dark > 0.3 ? '#c8fff0' : '#b0f0dc'); if (dark > 0.3) for (const [a, o] of [[9, 0.12], [5, 0.18]]) soft(o * dark, () => blot(X, q - 4 * s, a * s, a * 0.7 * s, '#5fe8d8', true)) }
  for (let i = 0; i < w * 1.3; i++) { const f = 0.03 + (rnd(1000) / 1000) * 0.97, x = rnd(w), q = down(k, f); if (wet(k, x, q) > -0.1) continue; const n = 1 + f * 5, c = f > 0.4 ? one([shade[2], shade[1], shade[6], shade[6]]) : one([MOSS[0], shade[1], shade[4], shade[5]]); for (let j = 0; j < n; j++) r(x + ((i % 3) - 1) * (j / n), q - j, 1, 1, c) }
  // a dead bough over your left shoulder, hung with moss
  limb(k, [-4, y * 0.2, w * 0.12, y * 0.02, w * 0.34, y * 0.16], 5 + y * 0.03, 1.5, ['#3d3f50', '#7f8078', '#1d2033']); limb(k, [w * 0.1, y * 0.08, w * 0.16, y * 0.2, w * 0.2, y * 0.34], 3, 1, ['#3d3f50', '#7f8078', '#1d2033'])
  for (let i = 0; i < 20; i++) { const f = i / 20, [X, q] = bend(-4, y * 0.2, w * 0.12, y * 0.02, w * 0.34, y * 0.16, f); hang(k, X, q + 2, y * (0.08 + rnd(26) / 100) * (1.2 - f), ['#8fa858', '#587f55', '#2f5a50']) }
  pads(k, turn(k, ['#8fae4e', '#7a9c48', '#3f6641', '#1b3440'], '#1a9c98', 0.36))
  // rushes at your feet
  for (let i = 0; i < w * 0.62; i++) { const x = rnd(w), side = Math.abs(x / w - 0.5) * 2; if (rnd(100) > side * side * 125 - 22) continue; const low = k.v.pads && x < w * 0.56 ? h - k.v.lay.me.y - k.v.lay.me.ry - 2 : 99; rush(x, h, Math.min(low - 5 - rnd(4), 12 + rnd(12) + side * side * 22), i, i % 2 ? ['#132b30', '#1f4a40', '#3f7048'] : ['#1f4a40', '#4d7f48', '#a4bf55']) }
}, (k, t) => {
  const { w, h, y, r, raw, soft, dark, warm } = k, H = h - y, sh = far(k), L = lamp(k)
  const glow = mix(mix('#f6f0a8', '#ffc98a', warm), '#a9d8d0', dark)
  // light lying on the far water, breathing
  for (let i = 0; i < 24; i++) { const x = (i * 47 + Math.round(Math.sin(t * 0.05 + i) * 5)) % w, q = sh + 2 + ((i * 13) % Math.max(1, y - sh - 2)); if ((i * 3 + (t >> 2)) % 7 < 4 && q < bank(k, x) - 2 && Math.abs(x - w * 0.79) > 12) soft(0.5, () => raw(x, q, 3 + (i % 5) * 2, 1, glow)) }
  // mist, in flat bands that slide past each other
  for (let i = 0; i < 6; i++) { const L2 = 60 + (i % 3) * 26, x = ((i * 83 + t * (i % 2 ? 0.28 : 0.45)) % (w + L2 + 20)) - L2, q = [sh - 3, sh + 6, y + 8, down(k, 0.3), down(k, 0.56), down(k, 0.78)][i]; mist(k, i % 2 ? w - x - L2 : x, q, L2, dark > 0.5 ? '#c8e4e0' : '#f2f5cc', i < 2 ? 0.34 : 0.16) }
  // something breathing under the pools: a ring, then it is gone
  for (let i = 0; i < 8; i++) { const [a, b, m, n] = POOLS[i % 4], X = w * (a + (i % 2 ? -1 : 1) * m * [0.42, 0.5, 0.56, 0.4, 0.66, 0.72, 0.3, 0.6][i]), q = down(k, b + n * [-0.2, -0.45, 0.1, -0.3, 0.3, 0, -0.5, 0.2][i]), f = (t + i * 13) % 44; if (wet(k, X, q) < 0.15) continue; if (f < 14) { const up = Math.min(3, f >> 2); r(X, q - up, 2, 2, '#d4f0c0'); r(X, q - up, 1, 1, '#ffffff') } else if (f < 26) { const s = (f - 12) * 0.6; soft(0.6, () => { r(X - s, q, 2, 1, '#cfe6b0'); r(X + s, q, 2, 1, '#cfe6b0'); r(X - s * 0.6, q - 1, s * 1.2 + 1, 1, '#cfe6b0'); r(X - s * 0.6, q + 1, s * 1.2 + 1, 1, '#cfe6b0') }) } }
  // the lamp on the planks, and the one in the hollow
  const f = 1 + Math.sin(t * 0.9) * 0.08 + Math.sin(t * 0.37) * 0.08
  for (const [a, o] of [[22, 0.07], [13, 0.12], [7, 0.2]] as const) soft(o * (0.55 + dark * 0.9) * f, () => k.blot(L.x - 6, L.top + 8, a * f, a * 0.85 * f, '#ffc24a', true))
  const G = giant(k); for (const [a, o] of [[9, 0.12], [5, 0.2]] as const) soft(o * (0.6 + dark * 0.8) * f, () => k.blot(G.x - G.a * 0.3, G.foot - G.tall * 0.3, a, a, '#ffb84a', true))
  // flies of light, over the water and the rushes
  for (let i = 0; i < 22; i++) { const x = (i * 41 + Math.sin(t * 0.05 + i * 2) * 9 + w) % w, q = y * 0.72 + ((i * 59) % Math.round(H * 0.75 + y * 0.28)) + Math.cos(t * 0.07 + i * 1.7) * 5, a = Math.sin(t * 0.16 + i * 1.9); if (a < -0.1) continue; const c = i % 4 ? '#f4ff9a' : '#8ffff0'; soft(0.22 + dark * 0.16, () => raw(x - 1, q - 1, 3, 3, c)); raw(x, q, 1, 1, a > 0.5 ? '#ffffe0' : c) }
})
