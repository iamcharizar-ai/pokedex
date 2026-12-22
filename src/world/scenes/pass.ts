// Wyrm Pass: the road goes up between the ribs of the first dragon there ever was. Past them there is only cloud, and other summits.
import { painted, pads, sky, stone, type Kit } from './kit.ts'
import { hour, hours, limb, line, mount, own, poly, swell, type Pt } from './high.ts'

/** the ribs, far to near: 1 would stand at your shoulder */
const RIBS = [0.24, 0.33, 0.46, 0.64, 0.9] as const
const mid = (k: Kit) => k.w * 0.47
const tall = (k: Kit) => Math.min(k.y * 1.62, 168)
const foot = (k: Kit, s: number) => k.y + 1 + s * s * Math.min(58, (k.h - k.y) * 0.38)
const rib = (k: Kit, s: number, side: number): Pt[] => {
  const H = tall(k) * s, x = mid(k), f = foot(k, s), a = Math.min(k.w * 0.6, tall(k) * 0.72) * s
  return [[x + side * a * 0.74, f + 2], [x + side * a * 1.02, f - H * 0.3], [x + side * a * 0.98, f - H * 0.62], [x + side * a * 0.62, f - H * 0.88], [x + side * 3 * s, f - H * 0.97]]
}
/** the skull, off by the road where it came to rest: where its corner is and how big */
const skull = (k: Kit) => { const s = Math.min(0.66, (k.h - k.y) * 0.0044); return { s, x: k.w - 104 * s, y: k.y + (k.h - k.y) * 0.62 - 80 * s } }
const crag = (k: Kit) => [k.w * 0.035, k.y - Math.min(38, k.y * 0.42)] as const
const FLAGS = ['#3f7fd8', '#f4efe2', '#d8483c', '#46a25a', '#f0bf3a']
/** two strings of flags: tied to the crag, to the ribs, and to a post by the road */
const strings = (k: Kit): [Pt, Pt, number][] => { const [cx, cy] = crag(k), a = rib(k, RIBS[2], -1)[3], b = rib(k, RIBS[3], 1)[3], c = rib(k, RIBS[2], 1)[3]; return [[[cx + 6, cy - 2], a, 8], [[c[0], c[1]], [b[0] + k.w * 0.2, b[1] + 12], 10]] }
const hang = ([a, b, sag]: [Pt, Pt, number], f: number): Pt => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f + Math.sin(f * Math.PI) * sag]

/** A bank of cloud seen from above: heaps along its top, flat light under them. */
function sea(k: Kit, at: number, c: readonly string[], amp: number, s: number): void {
  for (let x = 0; x < k.w; x++) {
    const e = Math.abs(Math.sin(x * 0.075 + s)) * amp + Math.abs(Math.sin(x * 0.19 + s * 3)) * amp * 0.5, y = Math.round(at - e)
    k.raw(x, y, 1, 40, c[1]); k.raw(x, y, 1, 2 + ((x * 3) % 2), c[0]); if (Math.cos(x * 0.075 + s) * Math.sin(x * 0.075 + s) < -0.12) k.raw(x, y + 3, 1, amp * 0.6, c[2])
  }
  for (let i = 0; i < 20; i++) k.raw(k.rnd(k.w), at + k.rnd(8), 6 + k.rnd(18), 1, c[2])
}
function dragonSkull(k: Kit, X: number, Y: number, s: number, bone: readonly string[], pit: string): void {
  const q = own(k), at = (p: readonly Pt[]): Pt[] => p.map(([a, b]) => [X + a * s, Y + b * s]), c = [bone[1], bone[0], bone[3]] as const
  k.soft(0.35, () => k.blot(X + 56 * s, Y + 80 * s, 62 * s, 7 * s, '#120c26'))
  limb(q, at([[86, 34], [108, 22], [128, 26], [146, 40]]), 5.5 * s, 1, [bone[2], bone[1], bone[3]])
  poly(q, at([[10, 70], [30, 69], [56, 67], [80, 60], [96, 54], [95, 68], [78, 77], [50, 81], [24, 80], [11, 77]]), bone[2]); poly(q, at([[11, 71], [40, 70], [78, 63], [78, 66], [44, 74], [12, 74]]), bone[1]); poly(q, at([[40, 77], [78, 71], [95, 62], [94, 68], [78, 77], [50, 81]]), bone[3])
  for (let i = 0; i < 9; i++) { const x = 14 + i * 6; poly(q, at([[x, 71], [x + 4, 71], [x + 2.4, 63 - (i % 3) * 1.4]]), bone[0]) }
  poly(q, at([[2, 58], [3, 47], [9, 40], [18, 38], [32, 37], [44, 29], [54, 17], [70, 13], [86, 20], [96, 36], [96, 52], [86, 61], [72, 59], [60, 55], [42, 60], [20, 63], [5, 64]]), bone[1])
  poly(q, at([[60, 55], [74, 46], [88, 40], [96, 36], [96, 52], [86, 61], [72, 59]]), bone[2]); poly(q, at([[78, 58], [90, 46], [96, 44], [96, 52], [86, 61]]), bone[3])
  poly(q, at([[5, 58], [22, 56], [44, 53], [60, 50], [60, 55], [42, 60], [20, 63], [5, 64]]), bone[2])
  poly(q, at([[9, 40], [18, 38], [32, 37], [44, 29], [54, 17], [70, 13], [80, 17], [68, 18], [57, 23], [47, 34], [34, 42], [18, 43], [8, 46]]), bone[0])
  q.blot(X + 64 * s, Y + 36 * s, 9.5 * s, 8 * s, bone[3]); q.blot(X + 64.5 * s, Y + 37 * s, 8 * s, 6.6 * s, pit); line(q, X + 53 * s, Y + 27 * s, X + 74 * s, Y + 28 * s, bone[0], Math.max(1, 3 * s))
  q.blot(X + 12 * s, Y + 48 * s, 4 * s, 2.6 * s, pit); q.blot(X + 84 * s, Y + 46 * s, 4 * s, 6 * s, pit)
  for (let i = 0; i < 9; i++) { const x = 6 + i * 6.4, n = i === 1 || i === 4 ? 12 : 7; poly(q, at([[x, 61], [x + 4.4, 61], [x + 2, 62 + n]]), i % 2 ? bone[1] : bone[0]) }
  line(q, X + 30 * s, Y + 45 * s, X + 42 * s, Y + 48 * s, bone[3]); line(q, X + 42 * s, Y + 48 * s, X + 46 * s, Y + 42 * s, bone[3])
  limb(q, at([[72, 17], [92, 2], [116, -8], [142, -6]]), 7 * s, 1, c); for (let i = 0; i < 5; i++) line(q, X + (80 + i * 8) * s, Y + (6 - i * 3.4) * s, X + (84 + i * 8) * s, Y + (13 - i * 3) * s, bone[3])
}
/** Something with wings, flat: from above, or against the light. `f` is how far its wings are up. */
function winged(k: Kit, x: number, y: number, s: number, f: number, c: string, flat = 1): void {
  const P = (p: readonly Pt[]) => poly(k, p.map(([a, b]) => [x + a * s, y + b * s * flat]), c, true)
  P([[-22, -2], [-14, -3], [-4, -3], [10, -1], [30, 3], [10, 3], [-6, 3], [-14, 1]]); P([[-26, -3], [-20, -6], [-14, -3], [-18, 1]]); P([[30, 3], [38, 0], [36, 5]])
  P([[-8, -2], [-2, -14 - f * 14], [12, -26 - f * 16], [10, -14 - f * 8], [18, -12 - f * 6], [12, -7 - f * 3], [10, 0]]); P([[-6, 1], [2, 12 + f * 4], [16, 22 + f * 5], [13, 12 + f * 3], [20, 10 + f * 2], [10, 2]])
}

export const pass = painted(6113, (k) => {
  const { w, h, y, r, raw, rnd, one, blot } = k, near = h - y, q = own(k), M = mid(k)
  sky(k, { noon: ['#1f3068', '#38528f', '#6379b0', '#a09fc2', '#e0c0b6', '#ffe3a6'], dusk: ['#241c50', '#4a2f74', '#8a4483', '#d3627a', '#ff9364', '#ffd183'], night: ['#050716', '#0b112e', '#141f47', '#21305e', '#334a78', '#50709a'] }, [0.33, 0.56])
  // weather standing over the far side, and the light that gets out from under it
  const storm = hours(k, [['#8d93b8', '#e58a86', '#4d6291'], ['#555f91', '#8d4a7c', '#2a3766'], ['#343d70', '#4c2c62', '#18214a']])
  for (const [f, q0, a] of [[0.02, 0.1, 30], [0.22, 0.16, 24], [0.82, 0.08, 34], [1, 0.2, 26], [0.6, 0.02, 30]] as const) { blot(w * f, y * q0 + 5, a, 8, storm[0], true); blot(w * f, y * q0 + 2, a, 8, storm[1], true); blot(w * f + 3, y * q0 - 3, a - 4, 8, storm[2], true); for (let i = 0; i < 5; i++) blot(w * f - a + i * a * 0.5, y * q0 + 4 + (i % 2) * 2, a * 0.26, 4, storm[1], true) }
  for (const [x0, x1, wide] of [[0.2, 0.02, 9], [0.3, 0.2, 5], [0.78, 0.92, 11], [0.68, 0.76, 5]] as const) for (let j = Math.round(y * 0.2); j < y; j++) { const f = j / y; k.soft(0.13, () => raw(w * (x0 + (x1 - x0) * f), j, wide * (0.5 + f), 1, hour(k, '#fff0bc', '#ffc27a', '#a9c4ff'))) }
  // other summits, up through the cloud
  const rock = hours(k, [['#fff1dc', '#ffc49a', '#a3bdec'], ['#d8c3c9', '#df8a8c', '#6d86c2'], ['#7b78a6', '#8a4f86', '#36498a'], ['#5b5a8e', '#603a74', '#263669']]), dim = hours(k, [['#e8d3cd', '#ffb596', '#7f99cf'], ['#c3b2c6', '#d08092', '#5f78b2'], ['#9a94b9', '#a86594', '#43568f'], ['#8580ab', '#8a5488', '#374a80']])
  const T = Math.min(y, 112)
  mount(q, w * 0.3, y, T * 0.5, T * 0.42, dim, 1.3); mount(q, w * 0.66, y, T * 0.6, T * 0.5, dim, 1.3); mount(q, w * 0.98, y + 4, T * 0.8, T * 0.6, dim, 1.3)
  const heap = hours(k, [['#fff6e6', '#ffd9a8', '#a9c3f0'], ['#e3d4d9', '#f29d8e', '#6681bd'], ['#b9b2cf', '#b9678e', '#40558f']])
  sea(k, y - 5, heap, 7, 1.2)
  mount(q, w * 0.12, y + 14, T * 1.02, T * 0.84, rock, 1.5); mount(q, w * 0.86, y + 14, T * 1.1, T * 0.96, rock, 1.5); mount(q, w * 1.02, y + 14, T * 0.7, T * 0.62, rock, 1.5)
  sea(k, y + 3, heap, 9, 3.1)
  // the saddle: rock worn into steps, falling off to cloud on both sides
  const g = hours(k, [['#ffeccb', '#ffcf9a', '#9db4e0'], ['#dcc3b2', '#e79c88', '#7388bd'], ['#c0a5a2', '#c67a86', '#566a9f'], ['#a08b97', '#9a5f82', '#425387'], ['#77688a', '#6b456f', '#2e3c6b']]), N = 8
  const slate = hours(k, [['#cfc6d6', '#f0a690', '#9ab1e0'], ['#9a90b0', '#b36a82', '#6076b0'], ['#6a628c', '#74456f', '#3a4b84'], ['#48426c', '#4a2c58', '#202b58']])
  const snowy = hours(k, [['#ffffff', '#ffe6cf', '#cfe0ff'], ['#cdd3ee', '#dba0b0', '#7f98d2']])
  for (let n = 0; n < N; n++) {
    const f = n / N, at = y + 1 + near * (0.9 * f * (0.45 + f * 0.55)), s = n * 1.7
    swell(k, (x) => at + ((x - M) / w) ** 2 * (26 - f * 34) + Math.round((Math.sin(x * 0.034 + s) * 1.5 + Math.sin(x * 0.09 + s * 2) * 0.6) * (1 + f)) * (1 + f * 0.6), 9 + f * 70, g, h, true)
    for (let i = 0; i < 14 + f * 16; i++) { const x = rnd(w), z = at + 6 + rnd(8 + f * 30), a = 2 + rnd(4 + f * 8); raw(x, z, a, 1, g[rnd(2) ? 3 : 0]); if (i % 4 === 0) { raw(x + a, z + 1, 1, 1 + f * 3, g[4]); raw(x + a + 1, z + 1 + f * 3, 2 + f * 4, 1, g[4]) } }
    // teeth of rock through it at the edges, old snow in the lee of them
    if (n > 0 && n < N - 1) for (const d of n === 1 || n === 6 ? [1] : n === 2 || n === 5 ? [-1] : []) teeth(w * (0.5 + d * 0.5), at + 12 + f * 10, 9 + f * 12, n)
    if (n === 1) bones()
  }
  function teeth(x: number, b: number, s: number, n: number): void {
    blot(x + s * 0.7, b + 1, s * 1.7, s * 0.26, snowy[1], true); blot(x + s * 0.4, b, s * 1.3, s * 0.16, snowy[0], true)
    for (const [d, H, a] of n % 3 ? [[0.75, 1.1, 0.5], [-0.6, 1.5, 0.5], [0.1, 2.3, 0.62]] as const : [[-0.8, 1, 0.55], [0.6, 1.9, 0.6], [-0.1, 1.3, 0.6]] as const) {
      const X = x + d * s, T = H * s, A = a * s, top = X + A * (n % 2 ? 0.3 : -0.2)
      poly(q, [[X - A, b], [X - A * 0.8, b - T * 0.5], [top, b - T], [X + A * 0.6, b - T * 0.55], [X + A, b]], slate[2]); poly(q, [[X - A, b], [X - A * 0.8, b - T * 0.5], [top, b - T], [top + A * 0.1, b - T * 0.6], [X - A * 0.15, b]], slate[1]); poly(q, [[top, b - T], [X + A * 0.6, b - T * 0.55], [X + A, b], [X + A * 0.4, b]], slate[3])
      line(q, X - A * 0.8, b - T * 0.5, top, b - T, slate[0]); if (H > 1.8) { poly(q, [[X - A * 0.66, b - T * 0.62], [top, b - T - 1], [top + A * 0.42, b - T * 0.76], [top - A * 0.1, b - T * 0.7]], snowy[0]); line(q, top, b - T * 0.72, top + A * 0.42, b - T * 0.76, snowy[1]) }
      blot(X - A * 0.5, b, A * 0.5, 1, snowy[0], true)
    }
  }
  function bones(): void {
    const bone = hours(k, [['#fff6e2', '#ffe3b4', '#dbe9ff'], ['#dccdbd', '#e9a58d', '#9db4e0'], ['#a894a0', '#ad6a82', '#6379b0'], ['#6e5f80', '#6b3f6c', '#374a80']])
    // the spine, over your head and away
    for (let s = 0.2; s < 1.2; s *= 1.13) { const x = M, b = foot(k, s) - tall(k) * s * 0.97, a = 9 * s; poly(q, [[x - a * 0.35, b], [x, b - a * 2], [x + a * 0.5, b]], bone[2]); line(q, x, b - a * 1.9, x - a * 0.3, b, bone[0]); q.blot(x, b, a, a * 0.62, bone[3]); q.blot(x - 0.5, b - 0.6 * s, a * 0.86, a * 0.46, bone[1]); q.blot(x - a * 0.3, b - a * 0.26, a * 0.4, a * 0.16, bone[0]) }
    RIBS.forEach((s, i) => { const haze = i < 2; for (const side of [1, -1]) { const way = rib(k, s, side); k.soft(0.3, () => blot(way[0][0] + 5 * s, way[0][1] + 1, 12 * s, 3 * s, '#120c26')); limb(q, way, 5.2 * s, 2.6 * s, haze ? [bone[2], bone[1], bone[3]] : side < 0 ? [bone[1], bone[0], bone[3]] : [bone[2], bone[0], bone[3]]) } })
  }
  // a crag with a nest on it, still warm
  const [cx, cy] = crag(k), c = [g[2], g[0], g[4]] as const
  stone(q, cx - 4, foot(k, 0.5) + 4, 15, foot(k, 0.5) + 4 - cy, c); stone(q, cx + 9, foot(k, 0.56) + 4, 8, 20, c); stone(q, cx - 9, foot(k, 0.7) + 4, 11, 26, c)
  for (let i = 0; i < 34; i++) { const a = rnd(26) - 13; line(k, cx - 3 + a, cy + 1 + rnd(3), cx - 3 + a + rnd(9) - 4, cy - 1 - rnd(4), one(['#6b4a34', '#8f6a44', '#4a3130', '#b48a58'])) }
  for (const [d, e] of [[-6, 0], [4, 0], [-1, -2]] as const) { blot(cx - 3 + d, cy - 4 + e, 3, 4, '#8a93b0'); blot(cx - 3.6 + d, cy - 5 + e, 2, 3, '#e6ecf2'); r(cx - 4 + d, cy - 4 + e, 1, 2, '#c2607a') } for (let i = 0; i < 12; i++) r(cx - 14 + i * 2, cy + (i % 3), 4, 1, i % 2 ? '#8f6a44' : '#6b4a34')
  // the skull
  const S = skull(k), pale = hours(k, [['#fffaea', '#ffeac0', '#dbe9ff'], ['#e2d2c0', '#efb094', '#9db4e0'], ['#b09a9e', '#b8728a', '#6379b0'], ['#6e5d7c', '#6b3f6c', '#374a80']])
  dragonSkull(k, S.x, S.y, S.s, pale, hour(k, '#2c2142', '#3a1c42', '#0d1330'))
  for (let i = 0; i < 16; i++) { const x = S.x - 6 + rnd(80 * S.s + 10), b = S.y + 80 * S.s + rnd(3); line(k, x, b, x + rnd(3) - 1, b - 3 - rnd(5), one(['#8a9a5e', '#5d7450', '#b6b86c'])) }
  // cairns and hard little plants, closest of all
  const pile = (x: number, b: number, n: number, s: number) => { for (let i = 0; i < n; i++) { const a = (n - i) * s, z = b - i * s * 1.5; blot(x + (i % 2) * 1.5, z, a, s, g[4], true); blot(x + (i % 2) * 1.5 - 1, z - 1, a * 0.86, s * 0.7, g[2], true); blot(x + (i % 2) * 1.5 - a * 0.3, z - s * 0.6, a * 0.46, s * 0.3, g[0], true) } }
  pile(10, h - 3, 5, 3); pile(w - 14, h - 1, 3, 3.4)
  for (let i = 0; i < 60; i++) { const x = rnd(w), side = Math.abs(x / w - 0.5) * 2; if (rnd(100) > side * 90) continue; const n = 3 + rnd(6), lean = 2 + rnd(3); line(k, x, h, x + lean, h - n, one(['#8a9a5e', '#5d7450', '#b6b86c', '#4a5a58'])); if (i % 5 === 0) r(x + lean - 1, h - n - 1, 2, 2, '#e8e0ff') }
  for (const s of strings(k)) for (let i = 0; i <= 60; i++) { const [a, b] = hang(s, i / 60); r(a, b, 1, 1, '#4b3a48') }
  pads(q, hours(k, [['#e2c8b2', '#f0ac88', '#8ba2d2'], ['#bfa39f', '#cc8080', '#6379b0'], ['#84708a', '#7f4d76', '#3a4b80'], ['#43375c', '#3f2852', '#1a2347']]) as [string, string, string, string])
}, (k, t) => {
  const { w, h, y, r, raw, dark } = k, near = h - y
  // cloud going by beneath the road
  for (let i = 0; i < 12; i++) { const x = ((i * 47 + t * (0.15 + (i % 3) * 0.08)) % (w + 60)) - 40; k.soft(0.34, () => raw(x, y - 3 + (i % 4) * 2, 18 + (i % 5) * 5, 1, hour(k, '#ffffff', '#ffe0b8', '#b9cdf6'))) }
  // flags, all pulled one way
  strings(k).forEach((s, n) => { const N = 11; for (let i = 1; i < N; i++) { const [a, b] = hang(s, i / N), c = FLAGS[(i + n * 2) % 5], z = Math.sin(t * 0.7 + i * 1.3 + n) ; for (let j = 0; j < 5; j++) r(a + j, b + 1 + Math.round(Math.sin(t * 0.8 + i + j * 0.8) * 0.4 * j * 0.6), 1, 5 - (j > 3 ? 1 : 0) + (z > 0.6 ? 1 : 0), j === 4 ? c : c); r(a, b + 1, 1, 4, '#ffffff50') } })
  // lightning far down in the weather
  const f = t % 97; if (f === 30 || f === 33) k.soft(0.5, () => { for (let i = 0; i < 6; i++) k.blot(w * 0.85 - 12 + i * 5, y * 0.12 + (i % 3) * 3, 6, 3, '#fff3d0', true) })
  if (f === 33) { let x = w * 0.84; for (let j = 0; j < 16; j++) { x += [1, 1, -2, 0, 1, -1, 2][j % 7]; raw(x, y * 0.2 + j * 1.6, 1, 2, '#fffbe6') } }
  // one of them, far off, round the back of the summits; and later its shadow over the road, and you do not look up
  const p = t % 210
  if (p > 6 && p < 90) { const a = (p - 6) / 84; winged(k, w * 1.1 - a * w * 1.25, y * 0.34 + Math.sin(a * 5) * 6, 0.32, Math.sin(t * 0.5), hour(k, '#2a3160', '#3a1f4c', '#04060f')) }
  if (p > 120 && p < 160) { const a = (p - 120) / 40; k.soft(0.3, () => winged(k, w * 1.4 - a * w * 1.9, y + near * (0.24 + a * 0.2), 2.6, Math.sin(t * 0.4) * 0.5, '#150d2c', 0.42)) }
  // dust and dry snow on the wind
  for (let i = 0; i < 34; i++) { const d = ((i * 37) % 100) / 100, x = w - ((i * 53 + t * (2 + d * 3)) % (w + 20)), z = y + 4 + d * (near - 8) + Math.sin(t * 0.2 + i) * 2; k.soft(0.5, () => r(x, z, 2 + d * 5, 1, dark > 0.5 ? '#ffffff' : '#fff4dc')) }
})
