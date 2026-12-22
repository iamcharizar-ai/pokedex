// Ember Ridge: a mountain with its fire showing, the river that comes out of it, black sand, and at the end of the path the door of an old forge.
import { mix } from '../../screens/stage.ts'
import { fill, hills, land, line, step } from './deep.ts'
import { painted, pads, sky, type Kit } from './kit.ts'

const ROCK = ['#231a3d', '#33244f', '#483061', '#66406d', '#8d5470', '#bd7168', '#e59a6c'] as const
const SAND = ['#2f2746', '#3a3052', '#473a5e', '#57466a', '#6b5474'] as const
const FIRE = ['#8e1f3a', '#cf3a2c', '#f56a24', '#ffa336', '#ffd75e', '#fff6c2'] as const

/** The mountain: its middle, how tall, and half its width at `f` of the way down. */
const cone = (k: Kit) => { const T = Math.min(k.y * 0.74, 98), s = T / 90, cx = k.w * 0.6; return { T, s, cx, top: k.y - T, half: (f: number) => s * (13 + f * 26 + f ** 2.6 * 84) } }
/** The two streams down its face, as a middle and a half width at `f`; the second leaves the first part way down. */
function streams(k: Kit, f: number): [number, number][] {
  const { cx, half, s } = cone(k), a = cx + half(f) * (-0.08 - f * 0.22 + Math.sin(f * 9) * 0.05), out: [number, number][] = [[a, s * (1.6 + f * 2.2 + Math.sin(f * 23) * 0.5)]]
  if (f > 0.34 && f < 0.88) { const g = (f - 0.34) / 0.54; out.push([a + (k.w * 0.62 - 5 * s - a) * g + s * Math.sin(g * 6) * 5, s * (0.9 + g * 0.9)]) }
  return out
}
/** The river along the mountain's foot: its middle row and half its depth at `x`, from where the stream comes down out to the left. */
const river = (k: Kit, x: number): [number, number] => { const from = streams(k, 1)[0][0] + 9, f = Math.max(0, (from - x) / from); return [k.y - 1 + f * 5 + Math.sin(x * 0.09) * 1.2, x > from ? -1 : 1.2 + Math.min(1, f * 5) * 1.6 + f * 3] }

function columns(k: Kit, x0: number, x1: number, foot: number, tall: (x: number) => number, wide: number): void {
  const { r, rnd } = k
  for (let x = x0; x < x1; x += wide) {
    const n = Math.round(tall(x) + rnd(5) - 2), top = foot - n, low = foot + rnd(3)
    r(x, top, wide, low - top, '#3b2b55'); r(x, top + 1, Math.max(1, wide * 0.36), low - top - 1, '#6f4a72'); r(x + wide - 1, top + 1, 1, low - top - 1, '#1d1636')
    r(x, top + 1, 1, low - top - 1, '#a5667a'); r(x + 1, top - 1, wide - 2, 1, '#e8a57c'); r(x, top, wide - 1, 1, '#b9767c')
    for (let j = top + 5 + rnd(6); j < low - 2; j += 6 + rnd(9)) { r(x, j, wide - 1, 1, '#2a1f45'); r(x + 1, j + 1, 2, 1, '#8b5878') }
  }
}

export const volcano = painted(5120, (k) => {
  const { w, h, y, r, raw, blot, rnd, one, soft, dark } = k, { T, s, cx, top, half } = cone(k), n1 = hills(3), n2 = hills(8)
  sky(k, { noon: ['#3b3568', '#5b4480', '#875488', '#bb6a80', '#e88f70', '#ffc27a'], dusk: ['#241b4c', '#4a2866', '#7f3468', '#bd4757', '#ef7440', '#ffb552'], night: ['#0c0a26', '#171038', '#2a1648', '#471d4c', '#6e2844', '#96383a'] }, [0.17, 0.42])
  // the ash: heads of it leaning away on the wind, lit by the sun above and by the fire below
  const ash = Array.from({ length: 26 }, (_, i) => { const f = i / 25; return { f, x: cx + s * (f ** 1.25 * 74 + (rnd(14) - 7) * (0.3 + f)), y: top - s * (f ** 0.75 * 40 - 5 + (rnd(12) - 6) * f), a: s * (7 + f * 15 + rnd(5)), b: s * (6 + f * 8 + rnd(4)) } }).reverse()
  for (const p of ash) blot(p.x + 1, p.y + 3, p.a + 1, p.b, mix('#8a3a4c', '#3e3262', Math.min(1, p.f * 2.4)))
  for (const p of ash) blot(p.x, p.y, p.a, p.b, mix('#a65a62', '#63508a', Math.min(1, p.f * 2)))
  for (const p of ash) { blot(p.x - p.a * 0.2, p.y - p.b * 0.3, p.a * 0.7, p.b * 0.6, mix('#cf8478', '#8b74a6', Math.min(1, p.f * 2))); blot(p.x - p.a * 0.32, p.y - p.b * 0.52, p.a * 0.42, p.b * 0.3, mix('#f0b390', '#bfa2c0', Math.min(1, p.f * 1.6))) }
  for (const p of ash) if (p.f < 0.42) soft(0.75 - p.f * 1.5, () => { blot(p.x - 1, p.y + p.b * 0.6, p.a * 0.7, p.b * 0.3, '#ff7a34', true); blot(p.x - 2, p.y + p.b * 0.75, p.a * 0.4, p.b * 0.14, '#ffc45c', true) })
  // older cones behind it, gone cold
  const back = (at: number, tall: number, wide: number, c: readonly string[], n: number) => fill(k, 0, y - tall - 6, w, y + 2, (x, q) => { const u = Math.abs(x - at) / wide, up = tall * Math.max(0, 1 - u) ** 1.35 + n1(x * 0.16 + n, 2) * 5; return y - q > up ? '' : step(c, 0.62 - ((x - at) / wide) * 0.6 + (n2((x - at) * 0.2, q * 0.05 + n) - 0.5) * 0.9) })
  back(w * 0.12, T * 0.5, w * 0.34, ['#6a4a80', '#7c5688', '#97668d', '#b87c8d'], 1); back(w * 1.02, T * 0.56, w * 0.32, ['#5c4076', '#6f4c80', '#8a5c86'], 9)
  // the mountain itself, its face folded into gullies that spread from the lip
  fill(k, 0, top - 4, w, y + 2, (x, q) => {
    const f = Math.max(0, (q - top) / T), m = half(f), u = (x - cx) / m
    if (q < top + s * (4 * (1 - Math.abs(u)) + n1(x * 0.4, 5) * 3 - 2)) return ''
    if (Math.abs(u) > 1 + (n1(q * 0.3, u > 0 ? 4 : 7) - 0.5) * 0.12) return ''
    const fold = n1(u * 7 + 20, f * 2.2) * 0.62 + n2(u * 17, f * 5) * 0.3
    return step(ROCK, 0.42 - u * 0.33 + (fold - 0.46) * 1.15 - f * 0.08 + (u < -0.86 ? 0.16 : 0))
  })
  // the lip: bright inside, and the light it throws up
  for (const [a, b, o] of [[30, 16, 0.12], [21, 11, 0.18], [14, 7, 0.26]] as const) soft(o + dark * 0.1, () => blot(cx, top + 2 * s, a * s, b * s, '#ff8038', true))
  blot(cx, top + 3 * s, 11 * s, 2.6 * s, FIRE[1], true); blot(cx - s, top + 3 * s, 9 * s, 1.8 * s, FIRE[3], true); blot(cx - 2 * s, top + 3 * s, 6 * s, s, FIRE[5], true)
  // the streams, and the rock they have warmed on each side
  fill(k, 0, top + 3 * s, w, y + 2, (x, q) => {
    const f = (q - top) / T; let near = 9
    for (const [a, b] of streams(k, f)) near = Math.min(near, Math.abs(x + 0.5 - a) / b)
    if (near < 0.42) return FIRE[4]; if (near < 0.8) return FIRE[3]; if (near < 1.25) return FIRE[2]
    if (near < 1.8) return FIRE[1]; const warm = near + n2(x * 0.5, q * 0.5) * 2.4
    return warm < 3.1 ? '#a03440' : warm < 4.1 ? '#743052' : ''
  }, true)
  // black sand in long low drifts, red where the river lights it
  const sand = SAND.map((c, i) => mix(c, '#e39aa4', dark * (0.08 + i * 0.13))) // after dark the ash still holds some of the light
  land(k, (x, q, d, a, z) => {
    const p = z * 0.5 + n1(a * 0.085, z * 0.08) * 2.4 + n2(a * 0.6, z * 0.5) * 0.16, f = p - Math.floor(p), sharp = n2(a * 0.12 + Math.floor(p) * 7, 4), lit = 1 - (q - y) / (13 + n1(x * 0.07, 3) * 13)
    // each drift: a lit lip, a long face, and the hollow behind the next one
    const deep = f > 0.94 - sharp * 0.06 ? 0.99 : f > 0.72 ? 0.7 : f > 0.4 + sharp * 0.12 ? 0.5 : f > 0.16 ? 0.3 : 0.08, v = 0.52 + (deep - 0.52) * Math.max(0, Math.min(1, (sharp - 0.16) * 3.4))
    if (x < w * 0.6 && lit > 0.2 && v > 0.2) return v > 0.9 ? '#f08a64' : lit > 0.62 ? '#a4506a' : '#7f4a6c'
    if (dark > 0.4 && v > 0.9 && d < 0.4) return '#b86a72'
    return step(sand, v)
  })
  // grit, in handfuls
  for (let i = 0; i < w * 0.9; i++) { const d = rnd(1000) / 1000, x = rnd(w), q = y + 12 + d * (h - y - 12); r(x, q, 1 + d * 2, 1, i % 3 ? '#251e3c' : '#8d7490'); if (i % 9 === 0) r(x + 2, q + 1, 1, 1, '#251e3c') }
  fill(k, 0, y - 8, w * 0.7, y + 18, (x, q) => { const [m, b] = river(k, x); if (b < 0) return ''; const e = Math.abs(q - m) / b, v = n1(x * 0.17, q * 0.9 + 4); return e > 1.5 ? '' : e > 1.12 ? '#6d1f3c' : e > 0.86 ? FIRE[1] : v > 0.72 ? '#a92a34' : v > 0.6 ? FIRE[2] : e > 0.45 ? FIRE[3] : v < 0.3 ? FIRE[5] : FIRE[4] }, true)
  // after dark the river lights the ground on this side of it
  if (dark > 0.4) for (const [n, o] of [[26, 0.1], [16, 0.13], [9, 0.16]] as const) soft(o * dark, () => { for (let x = 0; x < w * 0.6; x += 2) { const [m, b] = river(k, x); raw(x, m + b, 2, (n + (x % 6 ? 0 : 2)) * (1 - x / w), '#ff5a3a') } })
  // the forge: a gate cut in the mountain's foot, its chimney, and the light of a fire nobody has let go out
  const fx = Math.round(w * 0.62), G = Math.max(11, Math.round(19 * s)), W = Math.round(G * 0.8)
  r(fx + W - 2, y - G * 1.75, 6, G * 1.8, '#33264d'); r(fx + W - 2, y - G * 1.75, 2, G * 1.8, '#9a6070'); r(fx + W - 3, y - G * 1.8, 8, 2, '#c98274')
  for (let j = 0; j < G; j++) { const m = W + (j > G - 4 ? 2 : 0) - (j < 3 ? 3 - j : 0); r(fx - m, y - G + j, m * 2, 1, j % 5 === 4 ? '#2b2045' : '#5b3d64'); r(fx - m, y - G + j, 3, 1, '#b9727a'); r(fx + m - 3, y - G + j, 3, 1, '#2b2045'); if (j % 5 !== 4) r(fx - m + 4 + ((j / 5 | 0) % 2) * 4, y - G + j, 1, 1, '#2b2045') }
  r(fx - W - 1, y - G - 1, W * 2 + 2, 2, '#e8a57c'); r(fx - W + 1, y - G - 3, W * 2 - 2, 2, '#8d5470')
  for (let j = 0; j < G * 0.72; j++) { const n = G * 0.72, m = Math.round(W * 0.5 * Math.min(1, Math.sqrt((j + 1) / (n * 0.4)))); raw(fx - m - 1, y - n + j, m * 2 + 2, 1, '#2a1026'); raw(fx - m, y - n + j, m * 2, 1, j < n * 0.4 ? FIRE[2] : j < n * 0.75 ? FIRE[3] : FIRE[4]) }
  raw(fx - 2, y - 3, 5, 1, '#3a1626'); raw(fx - 1, y - 2, 3, 2, '#3a1626'); soft(0.3, () => { blot(fx, y + 3, W + 5, 3, '#ff8a3a', true); blot(fx, y + 5, W + 9, 5, '#ff7a34', true) })
  // basalt, standing in its columns on both sides
  const B = Math.max(0.5, s)
  columns(k, Math.round(w * 0.81), w, y + 7 * B, (x) => B * (16 + (x / w - 0.81) * 190), 6); columns(k, Math.round(w * 0.88), w, y + 14 * B, (x) => B * (6 + (x / w - 0.88) * 150), 7)
  // glass, broken out of the sand in clumps, with the fire on its edges
  const shard = (x: number, q: number, a: number, n: number, lean: number) => { for (let j = 0; j < n; j++) { const f = j / n, m = a * f ** 0.8, o = lean * (1 - f); r(x - m + o, q - n + j, m * 2, 1, '#1e1738'); r(x - m + o, q - n + j, m * 0.9, 1, '#54406f'); r(x - m + o, q - n + j, 1, 1, f < 0.5 ? '#f0a98c' : '#a8708c'); if (f > 0.35) r(x - m * 0.2 + o, q - n + j, m * 0.3, 1, '#352850') } }
  for (const [a, d, z] of [[0.97, 0.3, 0.6], [0.03, 0.44, 0.8], [0.95, 0.58, 1.1], [0.02, 0.74, 1.2]] as const) {
    const x = w * a, q = y + d * (h - y), m = z * Math.min(1, h / 260); soft(0.35, () => blot(x + 3, q, 15 * m, 3 * m, '#120d26'))
    shard(x + 7 * m, q - 2, 4 * m, 13 * m, 5 * m); shard(x - 5 * m, q - 1, 4 * m, 17 * m, -3 * m); shard(x, q, 5 * m, 25 * m, 2 * m); shard(x - 10 * m, q + 1, 3 * m, 8 * m, -4 * m); shard(x + 9 * m, q + 1, 3 * m, 7 * m, 1)
  }
  // cracks in the ground that have not cooled, forked, kept to the sides
  const crack = (x: number, q: number, n: number, turn: number, wide: number) => { for (let i = 0; i < n; i++) { const m = i < 3 || i > n - 5 ? 1 : wide; r(x, q + m, 2, 1, '#1a1430'); raw(x, q - 1, 1, m + 2, '#6d1f3c'); raw(x, q, 1, m, i < 2 || i > n - 4 ? FIRE[1] : i % 7 < 2 ? FIRE[4] : FIRE[2]); x += turn; if (rnd(4) === 0) q += one([1, 1, -1]); if (n > 14 && (i === 7 || i === 15)) crack(x, q + (i === 7 ? 1 : -1), 7, turn, 1) } }
  crack(w, y + (h - y) * 0.42, 24, -1, 1); crack(0, y + (h - y) * 0.58, 26, 1, 2); crack(w, y + (h - y) * 0.76, 30, -1, 2)
  // right in front: the tops of columns, a stair of them in each corner
  const hex = (x: number, q: number, a: number) => {
    r(x - a, q, a * 2, h - q + 2, '#2a2044'); r(x - a, q, 2, h - q + 2, '#8a5474'); r(x - a + 2, q, a * 0.6, h - q + 2, '#4a3560'); r(x + a * 0.5, q, a * 0.5, h - q + 2, '#17112e')
    const b = Math.round(a * 0.42); for (let j = -b; j <= b; j++) { const m = a - Math.max(0, Math.abs(j) - b * 0.2) * 0.9; r(x - m, q + j, m * 2, 1, j === -b ? '#f0b088' : j < 0 ? '#80567c' : '#6a4a72') }
    r(x - a * 0.4, q - 1, a * 0.7, 1, '#a06c84'); r(x - a, q + b, a * 1.6, 1, '#3a2a52')
  }
  const S = Math.min(1, h / 300)
  for (const [x, up, a] of [[3, 58, 10], [20, 40, 9], [1, 33, 11], [34, 22, 9], [15, 14, 11], [47, 7, 8]] as const) hex(x, h - up * S, a)
  for (const [x, up, a] of [[-2, 44, 10], [13, 27, 9], [-3, 21, 12], [26, 9, 9]] as const) hex(w - x, h - up * S, a)
  line(k, 22, h - 2, 24, h - 9 * S, FIRE[2], 1, true)
  pads(k, dark > 0.5 ? ['#bd9bb4', '#a686a2', '#6d5478', '#2c2046'] : ['#7a6078', '#695068', '#463552', '#241a38'])
}, (k, t) => {
  const { w, h, y, raw, soft, blot } = k, { T, top, cx, s } = cone(k)
  // bright scraps of it slide down the streams and along the river
  for (let i = 0; i < 22; i++) { const f = 0.05 + (((i * 0.137 + t * (0.006 + (i % 3) * 0.002)) % 1) * 0.94), of = streams(k, f), [a, b] = of[i % of.length]; raw(a - b * 0.5, top + f * T, Math.max(1, b), 1 + (i % 2), i % 4 ? FIRE[5] : FIRE[2]) }
  for (let i = 0; i < 16; i++) { const span = w * 0.5, x = span - ((i * 17 + t * 0.7) % span), [m, b] = river(k, x); if (b > 0) raw(x, m + ((i % 3) - 1) * b * 0.5, 3 + (i % 4), 1, i % 3 ? FIRE[5] : FIRE[1]) }
  soft(0.1 + 0.07 * Math.sin(t * 0.35), () => { blot(cx, top, 18 * s, 9 * s, '#ffb04a', true); blot(w * 0.62, y - 3, 8 * s, 6 * s, '#ffb04a', true) })
  // it spits now and then
  const p = t % 53; if (p < 16) for (let i = 0; i < 6; i++) { const v = (i - 2.5) * 1.1, a = cx + v * p * 0.9 * s, q = top - (p * (3.1 + (i % 3) * 0.5) - p * p * 0.2) * s; if (q < top + 8) raw(a, q, 1 + (i % 2), 1 + (i % 2), i % 2 ? FIRE[3] : FIRE[4]) }
  // embers, rising from the whole floor and going out
  for (let i = 0; i < 38; i++) { const life = 60 + (i % 5) * 17, a = (t + i * 23) % life, f = a / life, x = (i * 53 + Math.sin((t + i * 9) * 0.12) * 5 + a * 0.25) % w, q = h * (0.42 + ((i * 37) % 60) / 100) - a * (0.7 + (i % 3) * 0.25); soft(1 - f * 0.8, () => { raw(x, q, i % 6 ? 1 : 2, i % 6 ? 1 : 2, f < 0.35 ? FIRE[4] : f < 0.7 ? FIRE[2] : FIRE[1]) }) }
})
