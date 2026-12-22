// Duskwatch Ruins: one wall of a great hall still up, its window still full of colour, and the lamps lit all the way in. Nobody about.
import { cloud, painted, pads, ridge, sky, type Kit } from './kit.ts'
import { curve, glow, hour, hours, line, own, poly, type Pt } from './high.ts'

const mid = (k: Kit) => Math.round(k.w * 0.43)
/** the wall: half its width, its height, and the window in it */
const wall = (k: Kit) => { const H = Math.min(k.y * 0.95, 112), A = Math.min(k.w * 0.4, H * 0.8); return { H, A, R: H * 0.25, wy: k.y - H * 0.63 } }
const STONE = [['#ecc9cc', '#ffc9a4', '#a3aee4'], ['#b593b6', '#cf8a9c', '#6a75b6'], ['#89719f', '#96608c', '#4a5392'], ['#5e4f82', '#643f72', '#30376e'], ['#3a305e', '#3c2850', '#1b2049']] as const
const PANES = ['#ff6f91', '#ffb35a', '#73d4ff', '#b48cff', '#ffe27a', '#ff8fd0']
const near = (k: Kit) => k.h - k.y
/** the lamps: where each stands, and how near it is */
const lamps = (k: Kit): [number, number, number][] => { const m = mid(k), n = near(k); return [[m - k.w * 0.13, k.y + n * 0.05, 0.6], [m + k.w * 0.13, k.y + n * 0.05, 0.6], [m - k.w * 0.24, k.y + n * 0.17, 0.85], [m + k.w * 0.27, k.y + n * 0.17, 0.85], [k.w * 0.075, k.y + n * 0.44, 1.35], [k.w * 0.93, k.y + n * 0.78, 1.7]] }
const face = (k: Kit) => { const s = Math.min(1.05, near(k) * 0.0062); return { s, x: Math.round(k.w * 0.885), y: Math.round(k.y + near(k) * 0.54) } }

function lantern(k: Kit, x: number, b: number, s: number, st: readonly string[]): void {
  const q = own(k), a = 3.2 * s, H = 15 * s
  glow(k, x, b + 1, 24 * s, 6.5 * s, '#ffac52', 0.13); glow(k, x, b - H * 0.62, 15 * s, 14 * s, '#ffb45e', 0.08)
  k.soft(0.4, () => q.blot(x, b, 6 * s, 1.6 * s, '#160f2c'))
  q.r(x - a * 1.3, b - 2 * s, a * 2.6, 2 * s, st[3]); q.r(x - a * 1.3, b - 2 * s, a * 1.4, Math.max(1, s), st[1]); q.r(x - a * 0.4, b - H * 0.38, a * 0.9, H * 0.3, st[2])
  q.r(x - a * 1.2, b - H * 0.42, a * 2.4, 1.5 * s, st[4]); q.r(x - a, b - H * 0.84, a * 2, H * 0.44, '#ff9a3c'); q.r(x - a * 0.7, b - H * 0.76, a * 1.4, H * 0.34, '#ffd36e'); q.r(x - a * 0.3, b - H * 0.66, a * 0.7, H * 0.22, '#fff8d8')
  for (const d of [-1, 1]) q.r(x + d * a - (d > 0 ? 1 : 0), b - H * 0.84, Math.max(1, s * 0.8), H * 0.44, st[4]); q.r(x - a * 1.5, b - H * 0.9, a * 3, 1.4 * s, st[3]); q.r(x - a, b - H, a * 2, 1.8 * s, st[4]); q.r(x - a * 1.5, b - H * 0.9, a * 1.2, 1, st[1]); q.r(x - s * 0.5, b - H * 1.12, Math.max(1, s), 2 * s, st[4])
}
function column(k: Kit, x: number, b: number, s: number, H: number, st: readonly string[], broken: boolean): void {
  const q = own(k), a = 6.4 * s, top = b - H
  k.soft(0.35, () => q.blot(x + 6 * s, b + 1, 15 * s, 3 * s, '#160f2c'))
  for (const [n, u, v] of [[1.55, 0, 3.4], [1.3, 3.2, 2.6]] as const) { q.r(x - a * n, b - (u + v) * s, a * 2 * n, v * s, st[2]); q.r(x - a * n, b - (u + v) * s, a * n * 1.1, Math.max(1, s), st[0]); q.r(x + a * n * 0.4, b - (u + v) * s + 1, a * n * 0.6, v * s - 1, st[3]) }
  for (let i = Math.round(-a); i <= a; i++) {
    const f = (i + a) / (a * 2), lip = broken ? Math.round((Math.sin(i * 0.9 / s) * 2.2 + (i / a) * 5 + ((i * 7 + 70) % 3)) * s) : 0, c = f < 0.12 ? st[1] : f < 0.34 ? st[0] : f < 0.6 ? st[1] : f < 0.82 ? st[2] : st[3]
    q.r(x + i, top + lip, 1, H - 5.6 * s - lip, c); if (Math.abs(i) % Math.max(3, Math.round(3.4 * s)) === 1) q.r(x + i, top + lip + 2, 1, H - 6 * s - lip - 2, st[f < 0.5 ? 2 : 4]); if (broken) q.r(x + i, top + lip, 1, 1, st[0])
  }
  for (let j = 1; j < H / (17 * s); j++) { const y = b - j * 17 * s; if (y > top + 6 * s) { q.r(x - a, y, a * 2, 1, st[3]); q.r(x - a, y + 1, a * 0.9, 1, st[0]) } }
  for (let i = 0; i < 5; i++) { const y = top + 8 * s + k.rnd(H - 16 * s), z = x - a + k.rnd(a * 1.6); line(q, z, y, z + 3 * s, y + 4 * s, st[4]); if (i % 2) line(q, z + 3 * s, y + 4 * s, z + 2 * s, y + 8 * s, st[4]) }
  if (!broken) for (const [n, u, v] of [[1.2, 0, 2.6], [1.55, -3.4, 3.6]] as const) { q.r(x - a * n, top + u * s, a * 2 * n, v * s, st[1]); q.r(x - a * n, top + u * s, a * 2 * n, Math.max(1, s * 0.8), st[0]); q.r(x + a * n * 0.4, top + u * s + 1, a * n * 0.6, v * s - 1, st[3]) }
}
/** Ivy down something: a stem and its leaves, lit from the left. */
function ivy(k: Kit, pts: readonly Pt[], size: number, thick = 3): void {
  for (const [x, y] of curve(pts, 2)) { k.r(x, y, 1, 2, '#2c3b46'); for (let i = 0; i < thick; i++) { const a = x + k.rnd(size * 4) - size * 2, b = y + k.rnd(5) - 2, z = 1 + k.rnd(size); k.r(a, b, z + 1, z, k.one(['#2f5a52', '#3f7a5c', '#24443f'])); if (a <= x) k.r(a, b, Math.max(1, z - 1), 1, k.one(['#86b86a', '#5f9c62'])) } }
}

export const ruins = painted(7127, (k) => {
  const { w, h, y, r, raw, rnd, one, blot } = k, q = own(k), M = mid(k), n = near(k), st = hours(k, STONE), { H, A, R, wy } = wall(k)
  sky(k, { noon: ['#35296b', '#573f92', '#8658a8', '#ba74b0', '#e89aac', '#ffcfa6'], dusk: ['#2a1d52', '#53306f', '#8f457f', '#cf6276', '#fb9068', '#ffd08a'], night: ['#080720', '#110f36', '#1d1a50', '#2c2868', '#41397e', '#5b4d90'] }, null)
  for (let i = 0; i < 30; i++) raw(rnd(w), rnd(y * 0.5), 1, 1, one(['#e9d6ff', '#a68fe0', '#ffe9d0']))
  cloud(k, w * 0.86, y * 0.34, 44, 6, ['#f0a8bc', '#a870ac', '#74509a']); cloud(k, w * 0.05, y * 0.52, 36, 5, ['#f7b4b6', '#b87aae', '#8058a0'])
  // what else is left of the town, going back into the haze
  const far = hours(k, [['#a878ae', '#c26f86', '#3a3678'], ['#c793b8', '#ea9688', '#4d4890'], ['#80609e', '#8f5480', '#2a2860'], ['#9c78ae', '#b36f8c', '#3c3a7a']])
  ridge(q, (x) => 13 + Math.sin(x * 0.028 + 2) * 6 + Math.sin(x * 0.1) * 1.5, far[0], { lit: far[1] })
  for (const [f, a, t] of [[0.9, 7, 44], [0.8, 4, 25], [0.985, 9, 28], [0.03, 8, 34], [0.12, 4, 20]] as const) { const x = w * f, T = Math.min(t, y * 0.6); for (let i = -a; i <= a; i++) { const c = ((i * 5 + 50) % 7) + (i > 0 ? i : 0); raw(x + i, y - T + c, 1, T - c + 2, i < -a * 0.4 ? far[3] : far[2]) } for (let j = 0; j < T / 14; j++) raw(x - 1, y - T + 12 + j * 11, 3, 5, far[1]) }
  // the floor: big tiles running in to the door, some gone and grown over
  const tile = hours(k, [['#a58bb0', '#c98a90', '#555f9e'], ['#8c749f', '#a86c86', '#444d8a'], ['#6c5a88', '#804f78', '#343c74'], ['#c7a7be', '#efb098', '#7480c0'], ['#4a3d68', '#54345c', '#20264f'], ['#3d4a4c', '#5a4a4c', '#1c2c44']])
  for (let j = 0; j < n; j++) raw(0, y + j, w, 1, tile[2])
  let row = 0
  for (let j = 0; j < n; row++) {
    const tall = 2 + j * 0.115, end = Math.min(n, j + tall)
    for (let u = j; u < end; u++) {
      const W = 9 + u * 0.2, from = Math.floor(-M / W) - 1, to = Math.ceil((w - M) / W)
      for (let i = from; i <= to; i++) {
        const e = (i * 37 + row * 61 + i * row * 13 + 7000) % 23, gone = e === 3 || e === 11 && row > 5, x = M + (i + (row % 2) * 0.5) * W, top = u - j < 1, low = u >= end - 1
        if (gone) { raw(x, y + u, W + 1, 1, top ? tile[4] : tile[5]); if (u - j < tall * 0.3) raw(x + 1, y + u, W - 1, 1, tile[4]) }
        else { raw(x, y + u, W + 1, 1, top ? tile[3] : low ? tile[4] : tile[e % 3 === 0 ? 1 : e % 7 === 0 ? 2 : 0]); if (!low) raw(x + 1, y + u, 1, 1, tile[3]) }
        raw(x, y + u, 1, 1, tile[4])
      }
    }
    // cracks across a few, grass up through the ones that are gone
    const W = 9 + j * 0.2
    for (let i = Math.floor(-M / W); i <= (w - M) / W; i++) {
      const e = (i * 37 + row * 61 + i * row * 13 + 7000) % 23, x = M + (i + (row % 2) * 0.5) * W
      if (e === 3 || (e === 11 && row > 5)) for (let z = 0; z < 3 + W * 0.5; z++) { const a = x + 2 + rnd(W - 3), b = y + j + tall * (0.5 + rnd(50) / 100), t = 2 + rnd(2 + tall * 0.5); r(a, b - t, 1, t, one(['#5f8f5c', '#3f6e58', '#93b56a'])); if (z % 5 === 0) r(a - 1, b - t - 1, 2, 2, one(['#f3d8ff', '#ffe3a0'])) }
      else if (e % 6 === 1 && tall > 5) { const c = 0.3 + rnd(40) / 100, d = 0.3 + rnd(40) / 100, u = rnd(2) ? 1 : -1; line(q, x + W * (c - u * 0.22), y + j + 1, x + W * c, y + j + tall * d, tile[4]); line(q, x + W * c, y + j + tall * d, x + W * (c - u * 0.06), y + j + tall - 1, tile[4]); if (rnd(3)) line(q, x + W * c, y + j + tall * d, x + W * (c + u * 0.24), y + j + tall * (d + 0.15), tile[4]) }
    }
    j = Math.ceil(end)
  }
  // the wall
  const at = (p: readonly Pt[]): Pt[] => p.map(([a, b]) => [M + a * A, y + 1 - b * H]), edge = [[-1, 0], [-1, 0.5], [-0.88, 0.52], [-0.86, 0.66], [-0.66, 0.62], [-0.6, 0.78], [-0.46, 0.8], [-0.34, 0.95], [-0.1, 1], [0.04, 0.94], [0.16, 0.98], [0.34, 0.86], [0.44, 0.88], [0.52, 0.6], [0.7, 0.66], [0.76, 0.42], [1, 0.36], [1, 0]] as const
  poly(q, at(edge.map(([a, b]) => [a + 0.05, b] as const)), st[4]); poly(q, at(edge), st[2])
  for (let j = 0, z = 0; j < H; j += 5, z++) for (let x = -A + (z % 2) * 5; x < A; x += 10) { const f = Math.abs(x / A), up = f > 0.76 ? 0.36 : f > 0.5 ? 0.58 : 0.84; if (j / H > up) continue; const e = (x * 7 + j * 11 + 9000) % 13; if (e < 4) raw(M + x, y - j - 4, 9, 4, e < 2 ? st[1] : st[3]); raw(M + x, y - j - 5, 10, 1, st[3]); raw(M + x, y - j - 4, 1, 4, st[3]); if (e % 3 === 0) raw(M + x + 1, y - j - 4, 8, 1, st[1]) }
  edge.slice(1, -2).forEach(([a, b], i) => { const [c, d] = edge[i + 2]; if (d >= b - 0.06) line(q, M + a * A, y - b * H, M + c * A, y - d * H, st[0], 2) })
  for (const d of [-1, 1]) { const x = M + d * A * 0.5; q.r(x - 3, y - H * 0.58, 7, H * 0.58, st[1]); q.r(x - 3, y - H * 0.58, 2, H * 0.58, st[0]); q.r(x + 3, y - H * 0.58, 2, H * 0.58, st[4]); poly(q, [[x - 4, y - H * 0.58], [x, y - H * 0.68], [x + 5, y - H * 0.58]], st[1]) }
  // tall windows either side, with nothing in them but evening
  for (const d of [-0.75, 0.75]) { const x = M + d * A, a = A * 0.11, b = y - H * 0.08, T = H * (d < 0 ? 0.34 : 0.24); q.r(x - a - 2, b - T, a * 2 + 4, T, st[1]); q.blot(x, b - T, a + 2, a * 1.3 + 2, st[0]); q.r(x - a, b - T, a * 2 + 1, T, hour(k, '#f3a6ae', '#ffb27c', '#52488c')); q.blot(x, b - T, a, a * 1.3, hour(k, '#dc8cb0', '#f08a78', '#40387c')); q.r(x, b - T - a, 1, T + a, st[3]); q.r(x - a, b - T * 0.5, a * 2 + 1, 1, st[3]); q.r(x - a - 2, b, a * 2 + 5, 2, st[0]) }
  // the window: a rose, eight petals round an eye, cracked across and one petal out
  q.blot(M, wy, R + 5, R + 5, st[4]); q.blot(M - 1, wy - 1, R + 4, R + 4, st[0]); q.blot(M, wy, R + 2, R + 2, st[3])
  const lead = hour(k, '#38285a', '#3d2044', '#171640'), open = hour(k, '#c884b4', '#d8707e', '#332d6e')
  for (let j = -Math.round(R); j <= R; j++) for (let i = -Math.round(R); i <= R; i++) {
    const d = Math.hypot(i, j) / R; if (d > 1) continue
    const t = ((Math.atan2(j, i) / (Math.PI * 2)) * 8 + 8.5) % 8, s = Math.floor(t), f = t - s, petal = 0.62 + Math.sin(f * Math.PI) * 0.3
    const bar = Math.abs(d - 0.26) < 0.035 || Math.abs(d - petal) < 0.04 || (d > 0.26 && Math.min(f, 1 - f) * d * R < 0.75)
    let c = d < 0.26 ? '#fff0b4' : d < petal ? PANES[s % 5] : PANES[(s + 3) % 6]
    if (!bar && d >= 0.26) c = hour(k, (i + j) % 5 === 0 ? '#fff0d0' : d < petal * 0.72 ? c : c, c, c)
    const out = (s === 6 && d > 0.26 && d < 0.95) || (s === 1 && d > petal), crack = Math.abs(j * 0.8 - i * 0.35 + Math.sin(i * 0.8) * 1.6) < 0.7
    raw(M + i, wy + j, 1, 1, bar ? lead : out ? open : crack ? lead : c)
    if (!bar && !out && !crack && d > petal) k.soft(0.35, () => raw(M + i, wy + j, 1, 1, lead))
    if (!bar && !out && d > 0.3 && d < petal && f < 0.42) k.soft(0.25, () => raw(M + i, wy + j, 1, 1, '#ffffff'))
  }
  glow(k, M, wy, R * 1.9, R * 1.7, '#ffb8c8', 0.05); line(q, M + R * 0.8, wy + R * 0.5, M + R + 9, wy + R + 3, st[4]); line(q, M + R + 9, wy + R + 3, M + R + 7, wy + R + 14, st[4])
  // the way in, steps up to it, and a light already burning inside
  const da = A * 0.17, dh = H * 0.2
  q.r(M - da - 4, y - dh, da * 2 + 8, dh, st[1]); q.blot(M, y - dh, da + 4, da + 4, st[0]); q.blot(M + 1, y - dh + 1, da + 2, da + 3, st[3]); q.r(M - da, y - dh, da * 2 + 1, dh + 1, st[4]); q.blot(M, y - dh, da, da, st[4]); glow(k, M, y - 3, da * 1.1, dh * 0.8, '#ffa64e', 0.18); q.r(M - 1, y - 7, 3, 4, '#ffd36e'); q.r(M, y - 6, 1, 2, '#fff8d8')
  for (let i = 0; i < 4; i++) { const a = da + 6 + i * 4; q.r(M - a, y + i * 2, a * 2, 2, st[2]); q.r(M - a, y + i * 2, a * 2, 1, st[0]) }
  for (let i = 0; i < 26; i++) { const x = M + (rnd(200) / 100 - 1) * A * 1.15; if (Math.abs(x - M) < da + 14) continue; const a = 2 + rnd(5), b = y + 2 + rnd(5); q.blot(x, b, a, a * 0.5, st[3]); q.blot(x - 1, b - 1, a * 0.7, a * 0.35, st[1]) }
  // the window's colours, lying on the floor
  ;[0, 1, 2, 3, 4].forEach((i) => { for (const [e, z] of [[0.13, 0], [0.24, 2], [0.38, 4]] as const) k.soft(0.17, () => blot(M + (i - 2 + (z % 3) * 0.3) * (7 + e * n * 0.12) + e * 22, y + n * e, 4 + e * 18, 2 + e * 8, PANES[(i + z) % 5], true)) })
  // two rows of columns, the ones that stayed up holding a stone over your head
  const col = (s: number, d: number): [number, number, number, number] => [M + d * k.w * (d < 0 ? 0.5 : 0.62) * s * 1.06, y + s * s * Math.min(70, n * 0.44), s * Math.min(1.25, y / 78), Math.min(y * 1.1, 122) * s]
  const [a1, a2] = [col(0.5, -1), col(0.7, -1)]; poly(q, [[a1[0] - 6, a1[1] - a1[3] - 8], [a2[0] - 10, a2[1] - a2[3] - 12], [a2[0] + 12, a2[1] - a2[3] - 12], [a2[0] + 12, a2[1] - a2[3] - 3], [a1[0] + 6, a1[1] - a1[3] - 2]], st[2]); line(q, a1[0] - 6, a1[1] - a1[3] - 8, a2[0] - 10, a2[1] - a2[3] - 12, st[0], 2); q.r(a2[0] - 10, a2[1] - a2[3] - 12, 22, 2, st[0])
  column(k, ...a1, st, false); column(k, ...col(0.48, 1), st, true); column(k, ...a2, st, false)
  { const [x, b, s, T] = col(0.72, 1); column(k, x, b, s, T * 0.62, st, true); ivy(k, [[x - 3, b - T * 0.6], [x + 5, b - T * 0.4], [x - 4, b - T * 0.2], [x + 3, b]], 2, 3) }
  { const [x, b, s, T] = col(0.98, -1); column(k, x + 4, b, s, T * 1.1, st, false); ivy(k, [[x + 6, b - T * 1.1], [x + 13, b - T * 0.8], [x + 2, b - T * 0.52], [x + 12, b - T * 0.24], [x + 6, b]], 2, 4) }
  ivy(k, [[M - A * 0.9, y - H * 0.55], [M - A * 0.96, y - H * 0.3], [M - A * 0.88, y]], 1, 3); ivy(k, [[M - A * 0.3, y - H * 0.94], [M - A * 0.4, y - H * 0.8], [M - A * 0.36, y - H * 0.66]], 1, 3); ivy(k, [[M + A * 0.98, y - H * 0.36], [M + A * 0.86, y - H * 0.2], [M + A * 0.94, y]], 1, 3)
  // the face: it came down off the wall, and it still has its eyes open
  const F = face(k), P = (p: readonly Pt[], c: string) => poly(q, p.map(([a, b]) => [F.x + a * F.s, F.y + b * F.s]), c), B = (a: number, b: number, c: number, d: number, e: string) => q.blot(F.x + a * F.s, F.y + b * F.s, c * F.s, d * F.s, e)
  k.soft(0.4, () => B(4, 1, 30, 5, '#160f2c'))
  P([[-20, 2], [-24, -16], [-23, -40], [-16, -54], [0, -59], [16, -55], [23, -42], [24, -16], [20, 2]], st[2]); P([[-20, 2], [-24, -16], [-23, -40], [-16, -54], [-6, -57], [-10, -40], [-14, -14], [-10, 2]], st[1]); P([[12, 2], [15, -16], [14, -44], [16, -55], [23, -42], [24, -16], [20, 2]], st[3])
  P([[-25, -40], [-17, -56], [0, -62], [17, -57], [25, -41], [18, -44], [0, -48], [-17, -43]], st[1]); P([[-17, -56], [0, -62], [17, -57], [0, -58]], st[0]); for (const [a, b] of [[-15, -48], [-8, -52], [0, -53], [8, -52], [15, -49]]) { B(a, b, 2.4, 2.2, st[3]); B(a - 0.5, b - 0.5, 1.2, 1, st[0]) }
  P([[-20, -36], [-4, -33], [-3, -28], [-19, -26]], st[4]); P([[20, -36], [4, -33], [3, -28], [19, -26]], st[4]); P([[-21, -38], [-4, -36], [-3, -33], [-20, -35]], st[0]); P([[21, -38], [4, -36], [3, -33], [20, -35]], st[1])
  P([[-17, -31], [-6, -31], [-5, -28], [-16, -27]], st[2]); P([[17, -31], [6, -31], [5, -28], [16, -27]], st[2])
  P([[-3, -37], [3, -37], [6, -18], [-6, -18]], st[1]); P([[-3, -37], [0, -37], [-1, -18], [-6, -18]], st[0]); P([[3, -30], [6, -18], [3, -18]], st[3]); P([[-7, -18], [7, -18], [5, -15], [-5, -15]], st[4])
  P([[-10, -10], [0, -12], [10, -10], [8, -7], [-8, -7]], st[1]); P([[-9, -7], [9, -7], [6, -3], [-6, -3]], st[0]); P([[-11, -7.6], [11, -7.6], [10, -6.4], [-10, -6.4]], st[4])
  line(q, F.x + 9 * F.s, F.y - 60 * F.s, F.x + 13 * F.s, F.y - 40 * F.s, st[4]); line(q, F.x + 13 * F.s, F.y - 40 * F.s, F.x + 8 * F.s, F.y - 22 * F.s, st[4]); line(q, F.x + 8 * F.s, F.y - 22 * F.s, F.x + 15 * F.s, F.y - 4 * F.s, st[4])
  ivy(k, [[F.x - 14 * F.s, F.y - 60 * F.s], [F.x - 22 * F.s, F.y - 44 * F.s], [F.x - 21 * F.s, F.y - 26 * F.s]], 1, 3); ivy(k, [[F.x + 4 * F.s, F.y - 62 * F.s], [F.x + 20 * F.s, F.y - 57 * F.s], [F.x + 24 * F.s, F.y - 30 * F.s]], 2, 3)
  for (let i = 0; i < 40; i++) { const x = F.x - 28 * F.s + rnd(60 * F.s), t = 3 + rnd(7); r(x, F.y + 4 - t, 1, t, one(['#5f8f5c', '#3f6e58', '#93b56a'])) }
  for (const [x, b, s] of lamps(k)) lantern(k, x, b, s, st)
  // nearest: a capital that fell this way, and ferns
  { const x = 6, b = h - 1; k.soft(0.35, () => q.blot(x + 6, b, 26, 5, '#160f2c')); poly(q, [[x - 14, b], [x - 16, b - 12], [x + 14, b - 17], [x + 19, b - 4], [x + 15, b]], st[2]); poly(q, [[x - 16, b - 12], [x + 14, b - 17], [x + 12, b - 13], [x - 14, b - 8]], st[0]); poly(q, [[x + 14, b - 17], [x + 19, b - 4], [x + 15, b], [x + 10, b - 13]], st[3]); for (let i = 0; i < 3; i++) { q.blot(x - 6 + i * 7, b - 6 - i, 3, 3, st[4]); q.blot(x - 6.5 + i * 7, b - 6.5 - i, 1.6, 1.6, st[1]) } }
  for (let i = 0; i < 22; i++) { const x = i % 2 ? w - rnd(w * 0.24) : rnd(w * 0.2), t = 8 + rnd(13), lean = rnd(11) - 5; for (let j = 0; j < t; j++) { const z = x + lean * (j / t) ** 2; r(z, h - j, 1, 1, '#3f6e58'); if (j > 2 && j % 2) r(z - (t - j) * 0.24, h - j, (t - j) * 0.48 + 1, 1, one(['#5f8f5c', '#3f6e58', '#86b86a'])) } }
  pads(q, hours(k, [['#c3a2bc', '#e6a394', '#7480c0'], ['#9c82a8', '#bb7b8c', '#535d9c'], ['#6a5788', '#7a4c74', '#363e78'], ['#352b56', '#38244a', '#171c42']]) as [string, string, string, string])
}, (k, t) => {
  const { w, h, y, raw } = k, n = near(k), F = face(k)
  // each lamp breathes on its own
  lamps(k).forEach(([x, b, s], i) => { const f = Math.sin(t * 0.7 + i * 2) + Math.sin(t * 0.31 + i); if (f > 0.4) k.soft(0.1, () => k.blot(x, b - 9 * s, 9 * s, 8 * s, '#ffc878', true)); raw(x - s * 0.4, b - (f > 0 ? 10.4 : 9.8) * s, Math.max(1, s), 3 * s, '#ffffff') })
  // it looks where you are looking, a moment late
  const e = Math.round(Math.sin(Math.floor(t / 26) * 2.1) * 3), shut = t % 90 > 87
  if (!shut) for (const d of [-1, 1]) { const x = F.x + (d * 11 + e) * F.s, b = F.y - 29.4 * F.s; k.soft(0.25, () => k.blot(x, b, 4 * F.s, 2.6 * F.s, '#8ff0ff', true)); raw(x - 1, b - 1, 2, 2, '#c8fbff') }
  // whoever is left, going about with their own lights
  for (let i = 0; i < 6; i++) {
    const a = t * (0.028 + i * 0.004) + i * 2.4, x = w * (0.12 + ((i * 29) % 76) / 100) + Math.sin(a) * w * 0.13, z = y - 14 + ((i * 37) % 60) / 100 * n + Math.sin(a * 1.7) * 8, s = 1.4 + (i % 3) * 0.6, c = i % 2 ? '#8feaff' : '#c6a2ff'
    for (let j = 6; j > 0; j--) { const p = a - j * 0.09; k.soft(0.4 - j * 0.055, () => raw(w * (0.12 + ((i * 29) % 76) / 100) + Math.sin(p) * w * 0.13, y - 14 + ((i * 37) % 60) / 100 * n + Math.sin(p * 1.7) * 8 + j, 2, 2, c)) }
    k.soft(0.12, () => k.blot(x, z, s * 4, s * 4, c, true)); k.soft(0.25, () => k.blot(x, z, s * 2.2, s * 2.2, c, true)); k.blot(x, z, s, s, c, true); raw(x - 0.5, z - 0.5, 2, 2, '#ffffff')
  }
  for (let i = 0; i < 26; i++) { const x = (i * 43 + Math.sin(t * 0.04 + i) * 9 + w) % w, z = y * 0.4 + ((i * 61 - t * 0.35) % (h - y * 0.4) + (h - y * 0.4)) % (h - y * 0.4); k.soft(0.3 + 0.4 * Math.abs(Math.sin(t * 0.1 + i)), () => raw(x, z, 1, 1, i % 3 ? '#ffd9b0' : '#d9c0ff')) }
})
