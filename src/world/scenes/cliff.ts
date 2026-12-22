// Skylark Cliffs: chalk standing in a floor of cloud, turf on top of it, a bridge of rope to the next one, and wind over everything.
import { mix } from '../../screens/stage.ts'
import { bird, down, limb, line, stamp, turn } from './coast.ts'
import { painted, pads, sky, type Kit } from './kit.ts'

const CHALK = ['#fffdf0', '#e6e6ea', '#b7c0dc', '#8490bd'] as const, GREEN = ['#d8ee7c', '#9bd05e', '#5aa75e', '#357a63'] as const, CLOTH = ['#ff6a4d', '#ffd24a', '#5cc8f0', '#ffffff', '#c98af0']
/** the brink: the row the turf ends at */
const brink = (k: Kit, x: number) => k.y + Math.round(Math.sin(x * 0.05 + 2) * 1.6 + Math.sin(x * 0.21) * 0.8)
/** The great stack across the gap: middle, half its width at the top, its top, and the two ends of the bridge. */
const stack = (k: Kit) => { const x = k.w * 0.72, a = k.w * 0.145, top = k.y - Math.min(k.y * 0.38, 38); return { x, a, top, from: [k.w * 0.24, k.y - 1] as const, to: [x - a + 3, top + 1] as const } }
/** the deck of the bridge at 0 to 1 of the way over */
const deck = (k: Kit, f: number): [number, number] => { const { from: a, to: b } = stack(k); return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f + Math.sin(f * Math.PI) * k.y * 0.1] }
/** the mast on it, and the sock that tells you what the wind is doing */
const mast = (k: Kit) => { const S = stack(k); return { x: Math.round(S.x - S.a * 0.42), top: Math.round(S.top - k.y * 0.3), foot: S.top + 1 } }
/** Where the turf stops on your right, and there is only air: a row, or past the bottom. */
const lip = (k: Kit, x: number) => { const f = (x / k.w - 0.74) / 0.26; return f <= 0 ? k.h + 9 : down(k, 1.01 - 0.37 * Math.pow(f, 0.75)) + Math.sin(x * 0.45) * 1.3 }

/** A stack of chalk: flat faces lit from the left, a cap of turf, its foot lost in cloud. */
function chalk(k: Kit, x: number, a: number, top: number, foot: number, c: readonly string[], g: readonly string[], seed: number): void {
  for (let i = -Math.ceil(a * 1.25); i <= a * 1.25; i++) {
    const e = i / a, start = top + (Math.abs(e) > 0.86 ? (Math.abs(e) - 0.86) * a * 1.1 : 0) + Math.sin((i + seed) * 0.7) * 0.7, X = x + i
    if (Math.abs(e) > 1) { if (Math.abs(e) > 1.12) continue }
    for (let q = Math.round(start); q <= foot; q++) {
      const f = (q - top) / (foot - top), inset = 1 - 0.2 * Math.sin(Math.min(1, f * 1.6) * Math.PI) - (Math.floor(f * 5 + seed) % 2) * 0.05; if (Math.abs(e) > inset) continue
      const face = Math.floor((i + seed * 3 + Math.sin(q * 0.35 + seed) * 1.7) / (a * 0.27)), tone = e < -0.45 ? 0 : e < 0.12 ? (((face % 3) + 3) % 3 === 0 ? 0 : 1) : e < 0.55 ? (face % 2 ? 1 : 2) : 2 + (e > 0.78 ? 1 : 0)
      k.r(X, q, 1, 1, c[Math.min(3, tone + ((q + Math.round(i * 0.25) + seed) % 9 === 0 ? 1 : 0))])
    }
    const cap = 2 + a * 0.09 + ((Math.round(X) * 5) % 7 < 3 ? a * 0.07 : 0); k.r(X, start, 1, cap, g[2]); k.r(X, start, 1, Math.max(1, cap * 0.5), e < 0.5 ? g[1] : g[2]); if ((i * 3 + 90) % 5 < 3) k.r(X, start - 1, 1, 1, g[0])
  }
}
/** Cloud seen from above: heaps shoulder to shoulder, lit on their crowns. */
function heaps(k: Kit, at: number, size: number, c: readonly [string, string, string], step: number): void {
  const n: [number, number, number][] = []; for (let x = -size; x < k.w + size; x += step + k.rnd(step)) n.push([x, at + k.rnd(size * 0.5) - size * 0.2, size * (0.7 + k.rnd(60) / 100)])
  for (const [x, q, s] of n) { k.blot(x, q + 1, s, s * 0.52, c[2]); k.r(x - s, q, s * 2, size * 1.4, c[2]) }
  for (const [x, q, s] of n) k.blot(x - s * 0.08, q, s * 0.92, s * 0.42, c[1])
  for (const [x, q, s] of n) k.blot(x - s * 0.2, q - s * 0.14, s * 0.62, s * 0.24, c[0])
}
function bridge(k: Kit): void {
  const { r } = k, { from, to } = stack(k), n = Math.ceil(to[0] - from[0]), rail = Math.max(4, k.y * 0.085)
  for (let i = 0; i <= n; i++) {
    const f = i / n, [x, q] = deck(k, f), up = rail * (1 - 0.12 * Math.sin(f * Math.PI))
    r(x, q - up - 1, 1, 1, '#8a6246'); if (i % 5 === 0) { r(x, q - up, 1, up, '#a8825c'); }
    if (i % 3 < 2) { r(x, q, 1, 2, '#c98f58'); r(x, q, 1, 1, '#ffdca0') } else r(x, q + 1, 1, 1, '#5b4152')
    r(x, q - up + 1, 1, 1, '#f0cf98')
  }
  for (const [p, s] of [[from, 1.15], [to, 0.95]] as const) for (const d of [-2, 2]) { const tall = rail * 1.5 * s; r(p[0] + d - 1, p[1] - tall, 2, tall + 3, '#7d5545'); r(p[0] + d - 1, p[1] - tall, 1, tall + 2, '#d8a06a'); r(p[0] + d - 1, p[1] - tall - 1, 2, 1, '#ffdca0') }
}
/** A thorn that has grown the only way the wind lets it. */
function thorn(k: Kit): void {
  const { w, y, r, rnd, blot } = k, s = 30 + y * 0.28, x = 5, foot = down(k, 0.2), tx = x + s * 0.62, ty = foot - s * 1.5, wood = ['#7a5a58', '#c39a7c', '#43344e'] as const
  limb(k, [x, foot + 3, x - s * 0.12, foot - s * 0.8, x + s * 0.24, foot - s * 1.2], s * 0.17, s * 0.1, wood)
  limb(k, [x + s * 0.24, foot - s * 1.2, x + s * 0.44, foot - s * 1.42, tx + s * 0.3, ty - s * 0.04], s * 0.1, 2, wood); limb(k, [x + s * 0.02, foot - s * 0.86, x + s * 0.2, foot - s * 1.04, x + s * 0.66, foot - s * 1.08], s * 0.06, 1, wood)
  for (const d of [-1, 1]) limb(k, [x, foot, x + d * 5, foot + 1, x + d * s * 0.24, foot + 5], 4, 1, wood)
  // the crown, combed flat: tongues of leaf that all run downwind
  const L = ['#235a57', '#2f7d5f', '#5cae5c', '#c4e36c'], tongues: [number, number, number][] = []
  for (let i = 0; i < 17; i++) tongues.push([x + s * 0.02 + rnd(s * 0.42), ty + (i / 17) * s * 0.44 - s * 0.16 + rnd(3), s * (0.52 + rnd(46) / 100)])
  for (const [o, c, m] of [[3, 0, 1.06], [0, 1, 1], [-2, 2, 0.82]] as const) for (const [a, b, n] of tongues) for (let i = 0; i < n * m; i++) { const f = i / (n * m), t = Math.sin(Math.min(1, f * 1.7 + 0.3) * Math.PI * 0.62) * (1 - f ** 3) * s * 0.105; r(a + i, b + o - t - f * s * 0.13, 1, c === 2 ? t : t * 2, L[c]) }
  for (let i = 0; i < 60; i++) { const [a, b, n] = tongues[rnd(17)], f = rnd(90) / 100; r(a + n * f, b - s * 0.07 - f * s * 0.13 - rnd(3), 2 + rnd(4), 1, L[3]) }
  for (let i = 0; i < 46; i++) { const [a, b, n] = tongues[rnd(17)], f = 0.06 + rnd(70) / 100; r(a + n * f, b - s * 0.05 - f * s * 0.13 - rnd(4), 1 + rnd(2), 1, i % 3 ? '#fff3f8' : '#ffc4dc') }
  if (w) k.soft(0.28, () => blot(x + s * 0.4, foot + 5, s * 0.7, 3, '#1d3550'))
}
const THRIFT = ['.aba.', 'abaac', '.aac.', '..g..', '.gg..'], LARK = ['.kk...', 'bbkk..', '.bbbkk', '..wwbk', '...y..']

export const cliff = painted(3319, (k) => {
  const { w, h, y, r, rnd, one, blot, soft } = k, H = h - y, S = stack(k), TURF = turn(k, GREEN, '#22b0a0', 0.34)
  sky(k, { noon: ['#1f55b8', '#2f74d4', '#4c97e6', '#7dbcf2', '#b4defa', '#e4f5fb'], dusk: ['#34337f', '#5d469c', '#a3569c', '#e76f86', '#ffa46c', '#ffd890'] }, [0.42, 0.3])
  // high cloud, pulled out thin
  for (const [x, q, n] of [[0.62, 0.12, 60], [0.08, 0.24, 46], [0.7, 0.36, 50], [0.3, 0.46, 34]] as const) for (let j = 0; j < 5; j++) { const L = n * (1 - Math.abs(j - 1.6) * 0.26), X = w * x + j * 5 - (j * j) * 1.4; for (let i = 0; i < L; i++) { const f = i / L; r(X + i, y * q + j - Math.sin(f * 2.4) * 3, 1, f < 0.75 && j < 3 ? 2 : 1, j > 2 ? '#c2e0f6' : '#ffffff') } }
  // the cloud floor, back to front, with chalk standing up out of it
  const base = y * 0.74; r(0, base - 1, w, y - base + 8, '#cfe3f6')
  for (let x = 0; x < w; x++) { const a = 1 + Math.sin(x * 0.07) * 1.4 + Math.sin(x * 0.23) * 0.8; r(x, base - a, 1, a + 2, '#c2ddf2'); r(x, base - a, 1, 1, '#ffffff') }
  const blue = ['#c9def0', '#b1cbe8', '#97b3da', '#7f9ccb'], pale = ['#c3dfc0', '#a5cfb4', '#86b6ae']
  chalk(k, w * 0.36, w * 0.022, y * 0.58, y * 0.8, blue, pale, 3); chalk(k, w * 0.43, w * 0.036, y * 0.5, y * 0.82, blue, pale, 5); chalk(k, w * 0.97, w * 0.05, y * 0.48, y * 0.82, blue, pale, 2)
  heaps(k, y * 0.82, 7 + y * 0.03, ['#fbfdff', '#dfecf9', '#b4cfec'], 11)
  const mid = ['#f4f6f4', '#d9e0ec', '#b0bfdf', '#8b9cca'], green = ['#cbe58c', '#92c878', '#63a579']
  chalk(k, w * 0.12, w * 0.062, y * 0.6, y * 0.95, mid, green, 7); chalk(k, w * 0.28, w * 0.03, y * 0.72, y * 0.94, mid, green, 4)
  heaps(k, y * 0.93, 8 + y * 0.04, ['#ffffff', '#e2eefb', '#b2cdec'], 14)
  // the one the bridge goes to, and what somebody built on it
  chalk(k, S.x, S.a, S.top, y + 5, CHALK, TURF, 1)
  { const X = S.x + S.a * 0.02, s = Math.max(7, y * 0.13), q = S.top + 1
    r(X, q - s * 0.8, s * 1.5, s * 0.8, '#fff4dc'); r(X + s * 0.95, q - s * 0.8, s * 0.55, s * 0.8, '#cbbfd0'); for (let j = 0; j < s * 0.75; j++) { const a = j * 0.95; r(X + s * 0.75 - a - 1, q - s * 1.5 + j, a * 2 + 2, 1, '#3f86b8'); r(X + s * 0.75 - a - 1, q - s * 1.5 + j, a + 1, 1, '#76c0e0') }
    r(X + s * 0.55, q - s * 0.5, Math.max(2, s * 0.28), s * 0.5, '#7b4c48'); (k.dark > 0.35 ? k.raw : r)(X + s * 1.1, q - s * 0.55, 2, 2, k.dark > 0.35 ? '#ffd56a' : '#56708f'); r(X + s * 1.2, q - s * 1.75, 2, s * 0.6, '#a9677a')
    const M = mast(k); line(r, M.x, M.top + 4, M.x - S.a * 0.42, q, '#8c93b5'); line(r, M.x, M.top + 4, M.x + S.a * 0.38, q, '#8c93b5'); r(M.x, M.top, 1, q - M.top, '#fffaf0'); r(M.x + 1, M.top, 1, q - M.top, '#7f7898'); r(M.x - 1, M.top - 1, 4, 1, '#5d6690')
    for (let i = 0; i < 6; i++) blot(S.x + S.a * (0.7 - rnd(150) / 100), q - 1, 2, 1, TURF[i % 2 ? 2 : 1]) }
  bridge(k)
  heaps(k, y + 2, 7 + y * 0.03, ['#ffffff', '#e6f1fc', '#b9d2ef'], 16)
  // turf to the edge of everything
  for (let x = 0; x < w; x++) { const a = brink(k, x); r(x, a, 1, h - a, TURF[1]) }
  const sheen = turn(k, ['#c9e673', '#a9d863', '#8bc85c', '#6fb75b', '#57a45c', '#459260', '#388262'], '#22b0a0', 0.36)
  for (let q = y + 1; q < h; q++) { const f = (q - y) / H, at = Math.pow(f, 0.75) * 6, i = Math.floor(at), c = mix(sheen[i], sheen[Math.min(6, i + 1)], Math.round((at - i) * 3) / 3); for (let x = 0; x < w; x += w) r(x, q, w, 1, c) }
  for (let x = 0; x < w; x++) { const a = brink(k, x); r(x, y - 1, 1, a - y + 1, '#f0f8fe'); r(x, a, 1, 2, TURF[0]); r(x, a - 1 - ((x * 7) % 5 < 2 ? 1 : 0), 1, 2, '#ecf79a'); r(x, a + 2, 1, 1, TURF[1]) }
  // the wind has combed it: long bows of light and shade, all one way
  for (let i = 0; i < 54; i++) { const f = 0.05 + (i / 54) * 0.95, q = down(k, f), x = rnd(w * 1.2) - w * 0.2, L = 14 + rnd(20) + f * 34, lit = i % 2; for (let n = 0; n < L; n++) { const e = n / L, t = Math.sin(e * Math.PI) * (1 + f * 4.4); soft(0.42, () => r(x + n, q - Math.sin(e * 2.2) * (2 + f * 7), 1, t, lit ? '#dcf08a' : '#2f7a66')) } }
  // the way through: chalk under worn turf, from your feet round to the bridge
  const way = (f: number): [number, number] => [S.from[0] + 1 + (w * 0.52 - S.from[0]) * Math.pow(f, 0.8) + Math.sin(f * 5.2) * w * 0.1 * (0.25 + f), 2 + Math.pow(f, 1.4) * w * 0.17]
  for (let q = brink(k, S.from[0]); q < h; q++) {
    const f = (q - y) / H, [x, a] = way(Math.max(0, f)), rag = [0, 1, 0, -1, 1, 0, -1][(q * 5) % 7] * (0.5 + f), L = x - a + rag, W = a * 2
    r(L - 1, q, W + 3, 1, '#4b9160'); r(L, q, W, 1, '#e9dfb8'); r(L, q, 1 + f * 3, 1, '#bfa988'); r(L + W * 0.2, q, W * 0.45, 1, '#fbf5d8'); if (q % 4 === 0) r(L + rnd(W), q, 1 + f * 5, 1, '#cdbb96')
    if (rnd(4) === 0) r(L - 1, q - 1, 1 + rnd(2 + f * 7), 2, '#8bc85c'); if (rnd(4) === 0) { const n = 1 + rnd(2 + f * 7); r(L + W - n + 1, q - 1, n + 1, 2, '#5aa75e') }
  }
  // chalk coming through like bone, a cairn, and pinks in cushions round it
  const slab = (x: number, f: number, s: number) => { const q = down(k, f); soft(0.3, () => blot(x + s * 0.2, q + 1, s * 1.25, s * 0.28, '#1d3550')); for (let j = 0; j < s * 0.8; j++) { const e = j / (s * 0.8), a = s * (0.5 + 0.5 * Math.pow(e, 0.5)) + ((j * 5) % 3) * 0.5, Y = q - s * 0.8 + j; r(x - a, Y, a * 2, 1, CHALK[1]); r(x - a, Y, a * (0.9 - e * 0.5), 1, CHALK[0]); r(x + a * (0.35 + e * 0.1), Y, a * 0.6, 1, CHALK[2]) } r(x - s * 0.1, q - s * 0.5, 1, s * 0.4, CHALK[2]); r(x - s, q, s * 2, 1, '#4b9160'); for (let i = 0; i < s; i++) r(x - s + rnd(s * 2), q - rnd(3), 1, 2, i % 2 ? '#8bc85c' : '#c9e673') }
  for (const [x, f, s] of [[0.86, 0.09, 5], [0.95, 0.38, 9], [0.79, 0.41, 5], [0.05, 0.5, 7], [0.19, 0.42, 4], [0.05, 0.84, 11]] as const) slab(w * x, f, s * (0.7 + H / 700))
  { const x = w * 0.6, q = down(k, 0.14); soft(0.3, () => blot(x + 3, q + 1, 8, 1, '#1d3550')); for (const [a, b, n] of [[-6, 0, 12], [-4, -3, 9], [-5, -6, 9], [-2, -9, 5], [-1, -11, 3]] as const) { r(x + a, q + b - 2, n, 3, CHALK[1]); r(x + a, q + b - 2, n - 2, 1, CHALK[0]); r(x + a + n * 0.6, q + b - 1, n * 0.4, 2, CHALK[2]); r(x + a + 1, q + b, n - 1, 1, CHALK[3]) } }
  for (let i = 0; i < 30; i++) {
    const f = 0.05 + Math.pow(rnd(1000) / 1000, 1.1) * 0.92, x = rnd(w), q = down(k, f), [a, b] = way(f); if (Math.abs(x - a) < b + 7 || Math.abs(x / w - 0.5) < 0.12 && f > 0.4) continue
    const s = f > 0.55 && H > 170 ? 2 : 1; for (let n = 0; n < 3 + rnd(4); n++) stamp(r, x + (n % 3) * 4 * s - 4 * s + rnd(3), q + rnd(4), THRIFT, one([{ a: '#ff9ccb', b: '#ffe0f0', c: '#d35c9c', g: '#2f7a5c' }, { a: '#ffb8d8', b: '#ffffff', c: '#e074ac', g: '#2f7a5c' }]), s)
  }
  for (let i = 0; i < w * 1.8; i++) { const f = Math.pow(rnd(1000) / 1000, 0.85), x = rnd(w), q = down(k, 0.03 + f * 0.97), [a, b] = way(f), n = 1 + f * 5; if (Math.abs(x - a) < b + 2) continue; const c = one(['#dcf08a', '#b9df6a', '#3c8760', '#2f7a66']); for (let j = 0; j < n; j++) r(x + (j * j) / (n + 1), q - j, 1, 1, c); if (i % 21 === 0) r(x, q - n, 2, 1, one(['#fff3a8', '#ffffff', '#ffd24a'])) }
  for (const [x, f] of [[0.7, 0.2], [0.3, 0.3]] as const) stamp(r, w * x, down(k, f), LARK, { k: '#6d4a44', b: '#c48f5e', w: '#fff0d0', y: '#e8a53c' })
  thorn(k)
  // on your right the ground simply stops: a lip of turf, a chalk face under it, and cloud a long way down
  for (let x = Math.floor(w * 0.74); x < w; x++) { const a = Math.round(lip(k, x)); if (a < h) r(x, a, 1, h - a, '#8fb2e0') }
  { const n: [number, number, number][] = []; for (let i = 0; i < 26; i++) n.push([w * (0.78 + rnd(26) / 100), down(k, 0.8) + (i / 26) * H * 0.26, 6 + rnd(7)]); for (const [dx, dy, m, c] of [[0, 2, 1, '#8fb2e0'], [0, 0, 0.92, '#b7d1f0'], [-1, -1.5, 0.55, '#e4f0fc']] as const) for (const [a, b, s] of n) for (let j = -Math.round(s * 0.5 * m); j <= s * 0.5 * m; j++) { const q = s * m * Math.sqrt(Math.max(0, 1 - (j / (s * 0.5 * m + 0.4)) ** 2)), Y = Math.round(b + dy + j); for (let X = Math.max(Math.floor(w * 0.74), Math.round(a + dx - q)); X <= Math.min(w - 1, a + dx + q); X++) if (Y > lip(k, X) + 4) r(X, Y, 1, 1, c) } }
  for (let x = Math.floor(w * 0.74); x < w; x++) {
    const a = Math.round(lip(k, x)), deep = H * 0.12 * (0.8 + 0.2 * Math.sin(x * 0.31)) + 4; if (a >= h) continue
    for (let q = a; q < Math.min(h, a + deep); q++) { const face = Math.floor((x + (q - a) * 0.3) / 5), n = [0, 1, 0, 2, 1][face % 5], u = (q - a) / deep; r(x, q, 1, 1, u > 0.86 ? '#5f79b8' : CHALK[Math.min(3, n + (u > 0.5 ? 1 : 0) + (u > 0.72 ? 1 : 0) + ((q + face * 3) % 7 === 0 ? 1 : 0))]) }
    r(x, a - 2, 1, 1, TURF[0]); r(x, a - 1, 1, 1, TURF[1]); r(x, a, 1, 2 + ((x * 5) % 7 < 3 ? 2 : 0), TURF[2]); if ((x * 3) % 5 < 2) r(x, a + 2, 1, 2, TURF[3])
  }
  pads(k, turn(k, ['#b4dc68', '#97cb60', '#4b9160', '#7a86ae'], '#22b0a0', 0.36))
  // the lip you are standing on: tall grass, all of it lying over
  for (let i = 0; i < w * 1.6; i++) {
    const x = rnd(w), side = Math.abs(x / w - 0.5) * 2; if (rnd(100) > side * side * 110 - 6 || x > w * 0.72) continue
    const low = k.v.pads && x < w * 0.56 ? h - k.v.lay.me.y - k.v.lay.me.ry - 2 : 99, n = Math.min(low - rnd(4), 6 + rnd(8) + side * side * 15), lean = 4 + rnd(6) + n * 0.3, c = one(['#2f7a66', '#4b9b62', '#8bc85c', '#235a57'])
    for (let j = 0; j < n; j++) r(x + lean * (j / n) ** 2 - 4, h - j, j < n * 0.4 ? 2 : 1, 1, c); if (i % 4 === 0) for (let j = 0; j < 5; j++) r(x + lean - 4 + j, h - n + (j > 2 ? 1 : 0), 1, 1, '#f1f7b0')
  }
}, (k, t) => {
  const { w, y, h, r, raw, soft } = k, M = mast(k)
  // scraps of cloud passing below the bridge
  for (let i = 0; i < 4; i++) { const x = ((i * 67 + t * (0.35 + i * 0.12)) % (w + 60)) - 40, q = y * (0.86 + i * 0.045); if (q < y - 2) soft(0.75, () => { k.blot(x, q, 13 + i * 3, 2, '#ffffff'); k.blot(x + 9, q - 2, 8, 2, '#ffffff'); k.blot(x + 20, q + 1, 9, 1, '#ffffff') }) }
  // pennants along the ropes of the bridge
  const rail = Math.max(4, y * 0.085)
  for (let i = 1; i < 8; i++) { const [x, q] = deck(k, i / 8), at = q - rail; for (let j = 0; j < 4; j++) r(x + j, at + Math.round(Math.sin(t * 0.9 + i + j * 0.8) * (j / 3)), 1, 4 - j, CLOTH[i % 5]) }
  // the sock: full of wind, and never still
  const L = 14 + y * 0.13, wide = 5 + y * 0.03
  for (let j = 0; j < L; j++) { const f = j / L, a = wide * (1 - f * 0.5), q = M.top + Math.sin(j * 0.32 - t * 0.7) * f * 2.6 + f * f * 4, c = Math.floor(f * 5) % 2; r(M.x + 2 + j, q, 1, a, c ? '#fffaf0' : '#ff7a3c'); r(M.x + 2 + j, q, 1, 1, c ? '#ffffff' : '#ffb27a'); r(M.x + 2 + j, q + a - 1, 1, 1, c ? '#c9c4dc' : '#c24a3a') }
  // wind you can see: long lines that end in a curl
  for (let i = 0; i < 6; i++) {
    const x = ((i * 71 + t * (4 + (i % 3))) % (w + 150)) - 90, q = [0.3, 0.55, 0.72, 0, 0, 0][i] * y || y + (h - y) * [0.12, 0.34, 0.6][i - 3], n = 34 + i * 6
    soft(0.62, () => { for (let j = 0; j < n; j += 3) raw(x + j, q + Math.round(Math.sin(j * 0.06 + i) * 2), j > 6 ? 3 : 2, 1, k.dark > 0.5 ? '#8fa8e0' : '#ffffff'); const e = x + n, z = q + Math.round(Math.sin(n * 0.06 + i) * 2); for (const [a, b] of [[0, 0], [1, -1], [2, -2], [2, -3], [1, -4], [0, -4], [-1, -3], [-1, -2]]) raw(e + a, z + b, 1, 1, k.dark > 0.5 ? '#8fa8e0' : '#ffffff') })
  }
  for (let i = 0; i < 5; i++) bird(r, w - (((i * 47 + t * (0.6 + i * 0.09)) % (w + 40)) - 16), y * [0.48, 0.36, 0.58, 0.68, 0.42][i] + Math.sin(t * 0.08 + i * 2) * 3, i < 2 ? 5 : 3, Math.floor(t / (i < 2 ? 4 : 3)) + i, '#4d5f92', '#2e3a66')
  // after dark somebody hangs a lamp at each end of the bridge
  if (k.dark > 0.3) { const S = stack(k), f = 1 + Math.sin(t * 0.8) * 0.08; for (const [x, q] of [S.from, S.to]) { const X = x + 3, Y = q - rail * 1.4; for (const [a, o] of [[13, 0.1], [7, 0.18], [3, 0.3]] as const) soft(o * k.dark * f, () => k.blot(X, Y + 1, a, a * 0.85, '#ffc24a', true)); raw(X - 1, Y, 3, 3, '#ffd870'); raw(X, Y + 1, 1, 1, '#fffbe0') } }
  // seed and petals going by
  for (let i = 0; i < 14; i++) { const x = ((i * 59 + t * (2.4 + (i % 4) * 0.5)) % (w + 10)) - 5, q = y * 0.6 + ((i * 43) % (h - y * 0.6)) + Math.sin(t * 0.2 + i) * 4; r(x, q, i % 3 ? 1 : 2, 1, i % 2 ? '#ffffff' : '#ffb8d8') }
})
