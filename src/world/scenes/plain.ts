// Voltreach Plains: ripe grass to the edge of the world, old pylons walking off through it, and weather that never quite arrives.
import { cloud, floor, painted, pads, ridge, sky, type Kit } from './kit.ts'

const TOWERS = [[0.13, 1], [0.385, 0.5], [0.53, 0.28], [0.605, 0.17], [0.65, 0.1]] as const
const tall = (k: Kit) => Math.min(k.y * 1.02, 108)
/** where the cloud with the storm in it stands */
const storm = (k: Kit) => [k.w * 0.7, k.y - 7] as const

function pylon(k: Kit, x: number, foot: number, H: number): void {
  const iron = '#4c4a5e', lit = '#a59a9c', a = H * 0.13, line = H > 40 ? 2 : 1
  for (let j = 0; j < H; j++) {
    const f = j / H, half = f < 0.3 ? a * 0.22 : a * (0.22 + (f - 0.3) * 1.1), q = foot - H + j
    k.r(x - half, q, line, 1, lit); k.r(x + half, q, line, 1, iron)
    if (H > 20) { const z = ((j / (H * 0.12)) % 1) * 2 - 1; k.r(x + z * half, q, 1, 1, iron); k.r(x - z * half, q, 1, 1, iron) }
  }
  for (const [f, s] of [[0.06, 0.6], [0.18, 1], [0.3, 0.75]] as const) {
    const q = foot - H + H * f, m = a * 2.1 * s
    k.r(x - m, q, m * 2, line, iron); if (H > 20) { k.r(x - m, q - 1, m * 2, 1, lit); for (const d of [-1, 1]) for (let i = 0; i < 3; i++) k.r(x + d * m, q + 2 + i * 2, 2, 1, i % 2 ? '#d8ecf0' : '#6f8fa8') }
  }
}
/** The ends of a tower's arms: what the wires hang from. */
const arms = (k: Kit, i: number): [number, number][] => { const [x, s] = TOWERS[i], H = tall(k) * s, foot = k.y + 2 + s * 14; return [[-1, 0.18], [1, 0.18], [-0.75, 0.3], [0.75, 0.3]].map(([d, f]) => [k.w * x + d * H * 0.13 * 2.1, foot - H + H * f + 3 * s]) }

export const plain = painted(4107, (k) => {
  const { w, h, y, r, rnd, one, blot } = k
  sky(k, { noon: ['#2f6fae', '#4b93c6', '#79b9d6', '#aed9dc', '#e2ecc9', '#ffefb0'] }, [0.3, 0.44])
  // one great head of cloud, flat along the top where it has run out of sky
  const [sx, sy] = storm(k), T = Math.min(y * 0.78, 92)
  for (let i = 0; i < 9; i++) blot(sx - 34 + i * 10, sy - T + 4 + (i % 3), 13, 4, '#8fb0c8')
  for (let i = 0; i < 9; i++) blot(sx - 38 + i * 10, sy - T + 2 + (i % 3), 13, 3, '#f7f2df')
  cloud(k, sx, sy, 92, T * 0.52, ['#fff8e2', '#cbdce2', '#7d9bb8']); cloud(k, sx + 6, sy - T * 0.34, 62, T * 0.5, ['#fffcee', '#dbe7e6', '#8daac2']); cloud(k, sx - 26, sy + 1, 54, T * 0.26, ['#f3e8cc', '#a9bfcc', '#6b88a8'])
  for (let i = 0; i < 26; i++) { const x = sx - 40 + rnd(84); r(x, sy + 2, 1, 5 + rnd(6), '#7d9bb860') }
  for (const [x, q, s] of [[0.06, 0.62, 22], [0.44, 0.24, 16]] as const) cloud(k, w * x, y * q, s, 6, ['#fffdf2', '#e4efe8', '#b4cdd8'])
  ridge(k, (x) => 12 + Math.sin(x * 0.03 + 1) * 5 + Math.sin(x * 0.11) * 1.4, '#8fa9a4', { lit: '#b5c5b0' })
  ridge(k, (x) => 6 + Math.sin(x * 0.05 + 3) * 3 + ((x * 7) % 3), '#7d9470', { lit: '#a9b67a' })
  // the far farms: a silo, a barn, windbreaks
  const fx = w * 0.84; r(fx, y - 13, 6, 13, '#d9d3c2'); r(fx, y - 13, 2, 13, '#f7f1dd'); blot(fx + 3, y - 13, 3, 2, '#b85a48'); r(fx + 8, y - 8, 14, 8, '#b5503f'); r(fx + 7, y - 10, 16, 3, '#7a3a3c'); r(fx + 13, y - 5, 4, 5, '#5a2f34')
  for (let x = 0; x < w; x += 4 + rnd(5)) if (Math.abs(x - w * 0.55) > 16 && (x < fx - 5 || x > fx + 22)) { blot(x, y - 2 - rnd(3), 3 + rnd(3), 3, '#54703f'); blot(x - 1, y - 4 - rnd(2), 2 + rnd(2), 1, '#8fa24f') }
  floor(k, '#f0d67c', '#b98a3a', ['#fff0a8', '#a8742f'], 4)
  // the crop in long rows that meet at the horizon, cut through by a darker field
  for (let j = y + 2; j < h; j++) { const f = (j - y) / (h - y); if (f > 0.12 && f < 0.2) r(0, j, w, 1, j % 2 ? '#8fa04a' : '#a4b256'); for (let i = -9; i <= 9; i++) { const x = w * 0.56 + i * (4 + f * w * 0.19); if (x > -2 && x < w + 2) k.soft(0.25, () => r(x, j, 1 + f * 2, 1, '#9a6a2c')) } }
  for (let i = TOWERS.length - 1; i >= 0; i--) { const [x, s] = TOWERS[i]; pylon(k, w * x, y + 2 + s * 14, tall(k) * s) }
  for (let i = 0; i < TOWERS.length - 1; i++) { const a = arms(k, i), b = arms(k, i + 1); a.forEach(([ax, ay], n) => { const [bx, by] = b[n], N = Math.abs(bx - ax); for (let q = 0; q <= N; q++) { const f = q / N; r(ax + (bx - ax) * f, ay + (by - ay) * f + Math.sin(f * Math.PI) * N * 0.1, 1, 1, '#4c4a5e') } }) }
  arms(k, 0).forEach(([ax, ay]) => { for (let x = 0; x < ax; x++) r(x, ay + Math.sin((x / ax) * 1.5 + 1.6) * 5 - 5, 1, 1, '#4c4a5e') })
  // grass by the handful, longer the nearer it stands; poppies and cornflowers in it
  for (let i = 0; i < w * 5; i++) {
    const f = Math.pow(rnd(1000) / 1000, 0.8), x = rnd(w), q = y + 4 + f * (h - y), n = 1 + f * 7
    r(x, q - n, 1, n, one(['#fbe594', '#e6bf5a', '#c8963d', '#a87430'])); if (f > 0.3) r(x, q - n - 1, 1, 2, '#fff3b8')
    if (i % 19 === 0) { const c = i % 38 ? '#e8503f' : '#5f86e0'; r(x + 1, q - n - 1, 2 + (f > 0.6 ? 1 : 0), 2, c); r(x + 1, q - n - 1, 1, 1, i % 38 ? '#ff9a7a' : '#b6ccff') }
  }
  // rolled bales, the nearer the larger, and a fence that has given up
  for (const [fx, fy, s] of [[0.9, 0.3, 9], [0.7, 0.15, 4], [0.06, 0.24, 6]] as const) { const x = w * fx, q = y + (h - y) * fy; k.soft(0.3, () => blot(x + s * 0.5, q + 1, s * 1.5, s * 0.3, '#3a2a18')); r(x - s * 0.2, q - s * 1.6, s * 1.5, s * 1.6, '#c08a35'); r(x - s * 0.2, q - s * 1.6, s * 1.5, s * 0.4, '#f0cf78'); for (let i = 0; i < s; i++) r(x + rnd(s * 1.2), q - rnd(s * 1.5), 2, 1, '#9a6a28'); blot(x - s * 0.2, q - s * 0.8, s * 0.75, s * 0.8, '#e2b65a'); blot(x - s * 0.2, q - s * 0.8, s * 0.5, s * 0.52, '#b98032'); blot(x - s * 0.2, q - s * 0.8, s * 0.25, s * 0.26, '#efcb74') }
  // what is right in front of you: whole ears of it, bent by their own weight, thinner in the middle where you walk
  for (let i = 0; i < w * 0.7; i++) {
    const x = rnd(w), side = Math.abs(x / w - 0.5) * 2; if (rnd(100) > 18 + side * 90) continue
    const n = 12 + rnd(12) + side * 10, lean = rnd(7) - 3, c = one(['#d9a545', '#b9812f', '#8f5f26'])
    for (let j = 0; j < n; j++) r(x + lean * (j / n) ** 2, h - j, 1, 1, c)
    for (let j = 0; j < 7; j++) { const q = h - n - j * 0.8, m = x + lean * (1 + j * 0.08); r(m - (j % 2), q, 2, 1, j % 3 ? '#f3d27a' : '#fff0b0') }
  }
  pads(k, ['#dcc264', '#c9a94e', '#8f7434', '#5f4a2a'])
}, (k, t) => {
  const { w, h, y, r, raw, blot } = k, [sx, sy] = storm(k)
  // the storm lights itself from inside now and then
  const f = t % 71, lit = f === 1 || f === 4 ? 0.8 : f === 2 || f === 5 ? 0.35 : 0
  if (lit) { k.soft(lit, () => { for (let i = 0; i < 16; i++) { const a = sx - 24 + ((i * 11) % 53), b = sy - 5 - ((i * 7) % 27); blot(a, b, 4 + (i % 4), 2 + (i % 3), i % 2 ? '#fff6c8' : '#ffe07a', true) } }); if (lit > 0.5) { let x = sx + 6; for (let q = 0; q < 14; q++) { x += [1, 1, -2, 0, 2, -1, -1][(q + f) % 7]; raw(x, sy - 5 + q, q < 9 ? 2 : 1, 1, '#fffbe0') } } }
  // wind, crossing the field in long pale waves
  for (let i = 0; i < 26; i++) { const d = ((i * 37) % 100) / 100, q = y + 6 + d * (h - y - 8), x = ((i * 53 + t * (1 + d * 3)) % (w + 40)) - 30; k.soft(0.3, () => r(x, q, 7 + d * 22, 1, '#fffbd0')) }
  // a spark walks out along a wire
  const [a, b] = [arms(k, 0)[1], arms(k, 1)[1]], q = (t % 46) / 26; if (q < 1) { const N = Math.abs(b[0] - a[0]), x = a[0] + (b[0] - a[0]) * q, j = a[1] + (b[1] - a[1]) * q + Math.sin(q * Math.PI) * N * 0.1; raw(x - 1, j, 3, 1, '#fff7b0'); raw(x, j - 1, 1, 3, '#ffffff'); k.soft(0.3, () => blot(x, j, 4, 4, '#ffe45a', true)) }
  for (const [ax, ay] of arms(k, 0)) if ((t * 3 + Math.round(ax)) % 17 < 2) { raw(ax, ay, 2, 1, '#ffffff'); raw(ax + ((t % 2) ? -2 : 3), ay + 1, 1, 1, '#ffe45a') }
  for (let i = 0; i < 12; i++) { const x = (i * 41 + t * 1.4) % (w + 8), j = y + 8 + ((i * 29) % Math.max(1, h - y - 14)) + Math.sin(t * 0.2 + i) * 3; raw(x, j, 1, 1, k.dark > 0.5 ? '#ffe98a' : '#fffdf0') }
})
