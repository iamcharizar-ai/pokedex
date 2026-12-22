// Saltglass Coast: a bright bay with the tide going in and out of it, a lighthouse on the point, and what the sea left on the sand.
import { mix } from '../../screens/stage.ts'
import { bend, bird, down, limb, line, stamp } from './coast.ts'
import { cloud, painted, pads, sky, type Kit } from './kit.ts'

const SEA = ['#1c6fa6', '#1f8ab8', '#27a6c4', '#3fc0c8', '#6ad6cc', '#9fe8d4'], GLASS = [['#2fb7a4', '#b6fff0'], ['#57a8ea', '#d8f0ff'], ['#8fd36a', '#eaffc8'], ['#f0a04a', '#ffe6b0'], ['#e87fa0', '#ffdbe6']]
/** the line of the open sea, and the edge of the water along the beach */
const far = (k: Kit) => k.y - Math.round(k.y * 0.27)
const tide = (k: Kit, x: number) => k.y + 1 + Math.sin((x / k.w) * 7.5 + 0.6) * 2.4 + Math.sin(x * 0.19) * 0.8
/** the point: where it leaves the water, how high it stands there, and where its foot is */
const TIP = 0.6
const rock = (k: Kit, x: number): number => {
  const f = (x / k.w - TIP) / (1 - TIP); if (f <= 0) return 0
  const step = [0.16, 0.34, 0.4, 0.66, 0.78, 0.9, 0.94, 1, 1][Math.min(8, Math.floor(f * 9))], next = [0.34, 0.4, 0.66, 0.78, 0.9, 0.94, 1, 1, 0.97][Math.min(8, Math.floor(f * 9))], g = (f * 9) % 1
  return k.y * 0.25 * (step + (next - step) * Math.min(1, g * 2.4)) + Math.sin(x * 0.9) * 0.6
}
const foot = (k: Kit, x: number) => { const f = Math.max(0, (x / k.w - TIP) / (1 - TIP)); return far(k) + (k.y - far(k)) * (0.42 + 0.62 * Math.pow(f, 0.7)) }
const tower = (k: Kit) => { const x = k.w * 0.84, H = k.y * 0.42; return { x, H, foot: foot(k, x) - rock(k, x) + 2 } }

/** the palm: its foot and its crown */
const TRUNK = (k: Kit) => [4, down(k, 0.24), k.w * 0.13, k.y * 0.4] as const

function point(k: Kit): void {
  const { w, y, r, rnd } = k, C = ['#f3dcae', '#d8ae82', '#b07f6c', '#7d5a66']
  for (let x = Math.floor(w * TIP); x < w; x++) {
    const a = rock(k, x), b = foot(k, x), top = Math.round(b - a)
    for (let q = top; q <= b; q++) {
      const f = (q - top) / Math.max(1, b - top), face = Math.floor((x + (q - top) * 0.45 + Math.sin(q * 0.8) * 1.4) / 6.5), n = [0, 1, 2, 1, 0, 2, 1][((face % 7) + 7) % 7]
      r(x, q, 1, 1, C[Math.min(3, n + (f > 0.72 ? 1 : 0))])
      if ((q - Math.round(x * 0.12)) % 6 === 0 && (x * 7) % 11 < 7) r(x, q, 1, 1, C[Math.min(3, n + 1)])
    }
    const cap = Math.min(a * 0.5, 3 + ((x * 5) % 7 < 3 ? 2 : 0) + y / 60)
    r(x, top, 1, cap, '#4f9a5e'); r(x, top, 1, Math.max(1, cap * 0.55), '#8fcb5c'); if ((x * 3) % 7 < 3) r(x, top - 1, 1, 1, '#c2e673')
    r(x, b, 1, 1, '#5d4a62'); if ((x * 11) % 9 < 6) r(x, b + 1, 1 + ((x * 3) % 3), 1, '#eafff6')
  }
  // stones that fell off the end of it
  for (const [f, s] of [[-0.03, 5], [-0.075, 3], [-0.12, 2]] as const) { const x = w * (TIP + f), q = foot(k, x) + 1, z = Math.max(1, (s * y) / 85); k.blot(x, q - z * 0.5, z, z * 0.8, C[2]); k.blot(x - 1, q - z * 0.8, z * 0.7, z * 0.5, C[0]); r(x - z - 1, q + z * 0.3, z * 2 + 3, 1, '#eafff6') }
  for (let i = 0; i < 12; i++) { const x = w * (TIP + 0.08) + rnd(w * 0.32); r(x, foot(k, x) - rock(k, x) - 1, 1, 1, i % 2 ? '#ffd9ea' : '#fff3a8') }
}
function lighthouse(k: Kit): void {
  const { r, raw, blot, dark } = k, { x, H, foot: at } = tower(k), wide = H * 0.13, lamp = H * 0.16
  // the keeper's house, in the lee of it
  const cx = x + H * 0.2, cw = H * 0.34, ch = H * 0.19
  r(cx, at - ch + 1, cw, ch, '#fff3da'); r(cx + cw * 0.62, at - ch + 1, cw * 0.4, ch, '#cfc0c4')
  for (let j = 0; j < ch * 0.8; j++) r(cx + ch * 0.4 - j * 0.6 - 1, at - ch * 1.7 + j + 1, cw - ch * 0.8 + j * 1.2 + 2, 1, j < 2 ? '#ff9c74' : '#cf5b48')
  r(cx + cw * 0.72, at - ch * 2, 2, ch * 0.5, '#a5564e'); if (H > 26) { (dark > 0.35 ? raw : r)(cx + cw * 0.2, at - ch * 0.62, 2, 2, dark > 0.35 ? '#ffd56a' : '#4d6f96'); r(cx + cw * 0.45, at - ch * 0.66, 2, ch * 0.7, '#7a4a48') }
  // the tower: five bands, red first, thinner as it goes up
  for (let j = 0; j < H - lamp; j++) {
    const f = j / (H - lamp), half = wide * (0.62 + 0.42 * f), q = at - (H - lamp) + j, red = Math.floor(f * 5) % 2 === 0
    r(x - half, q, half * 2, 1, red ? '#e2483c' : '#fffaf0'); r(x - half, q, half * 0.55, 1, red ? '#ff7f62' : '#ffffff'); r(x + half * 0.4, q, half * 0.6 + 0.5, 1, red ? '#a42f43' : '#c9c6d8')
  }
  if (H > 26) for (const f of [0.3, 0.66]) (dark > 0.35 ? raw : r)(x - 1, at - (H - lamp) * f, 2, 3, dark > 0.35 ? '#ffd56a' : '#46566e')
  r(x - wide * 1.15, at - 1, wide * 2.3, 2, '#8f8798')
  // the gallery, the lamp behind its glass, the cap
  const q = at - H + lamp; r(x - wide * 0.95, q - 1, wide * 1.9, 2, '#3d4560'); r(x - wide * 0.95, q - 1, wide * 0.9, 1, '#8c97b4')
  raw(x - wide * 0.45, q - lamp * 0.72, wide * 0.9, lamp * 0.62, k.dark > 0.2 ? '#fff2a8' : '#bfe8f2'); r(x + wide * 0.45, q - lamp * 0.72, 1, lamp * 0.62, '#3d4560'); r(x - wide * 0.45 - 1, q - lamp * 0.72, 1, lamp * 0.62, '#6f7a98')
  for (let j = 0; j < lamp * 0.55; j++) r(x - 1 - j * (wide / lamp) * 1.1, q - lamp * 1.25 + j, 2 + j * (wide / lamp) * 2.2, 1, j < 2 ? '#ff8a66' : '#c23a40')
  r(x, q - lamp * 1.6, 1, lamp * 0.4, '#3d4560'); blot(x, q - lamp * 1.28, 1, 1, '#ffd98a')
}
/** One leaf of a palm: an arch with fingers hanging from it. */
function frond(k: Kit, x: number, y: number, reach: number, rise: number, fall: number, c: readonly [string, string, string]): void {
  const n = Math.abs(reach), s = Math.sign(reach)
  for (let i = 0; i < n; i++) {
    const f = i / n, q = y - Math.sin(f * 2.2) * rise + f * f * fall, L = Math.sin(Math.min(1, f * 1.25 + 0.12) * Math.PI) ** 0.7 * n * 0.3 * (i % 3 === 2 ? 0.45 : 1)
    k.r(x + s * i, q, 1, L, c[0]); k.r(x + s * i, q, 1, L * 0.55, c[1]); k.r(x + s * i, q - 1, 1, 1 + (f < 0.7 ? 1 : 0), c[2])
  }
}
function palm(k: Kit, x0: number, y0: number, x1: number, y1: number, s: number): void {
  const at = [x0, y0, x0 - s * 0.1, y1 + (y0 - y1) * 0.35, x1, y1] as const
  limb(k, at, s * 0.17, s * 0.09, ['#a8754c', '#e0b076', '#6b4650'])
  for (let f = 0.04; f < 1; f += 3.2 / s) { const [x, y] = bend(...at, f), q = s * (0.17 - 0.08 * f); k.r(x - q / 2, y, q, 1, '#6b4650') }
  const dark = ['#17574f', '#2b8157', '#5fb05a'] as const, lit = ['#1f6f55', '#46a358', '#b4dd62'] as const
  for (const [a, b, c, l] of [[-0.62, 0.05, 0.5, 0], [0.66, 0.06, 0.46, 0], [-0.4, -0.1, 0.62, 0], [0.42, -0.1, 0.6, 0], [-0.74, 0.26, 0.24, 1], [0.8, 0.28, 0.26, 1], [-0.5, 0.42, 0.06, 1], [0.54, 0.44, 0.08, 1], [0.2, 0.5, 0.1, 1]] as const) frond(k, x1, y1, a * s, b * s, c * s, l ? lit : dark)
  for (const [a, b] of [[-3, 3], [2, 4], [-1, 5]]) { k.blot(x1 + a, y1 + b, 2, 2, '#6b4031'); k.r(x1 + a - 1, y1 + b - 1, 1, 1, '#c98a55') }
}
/** A rowing boat pulled up out of reach of the water, leaning on its keel. */
function boat(k: Kit, x: number, y: number, s: number): void {
  const { r } = k, L = s
  k.soft(0.3, () => k.blot(x + 2, y + 1, L * 0.56, L * 0.09, '#4a3350'))
  for (let i = 0; i <= L; i++) {
    const f = i / L, e = f * 2 - 1, rim = -L * 0.3 - Math.pow(Math.abs(e), 2.4) * L * (e < 0 ? 0.2 : 0.12) + f * L * 0.07, keel = -Math.pow(Math.abs(e), 5) * L * 0.27, X = x - L / 2 + i, wall = keel - rim
    r(X, y + rim, 1, wall, '#2f79b5'); r(X, y + rim, 1, wall * 0.34, '#fff6e2'); r(X, y + rim + wall * 0.34, 1, 1, '#e2583f'); r(X, y + rim + wall * 0.56, 1, 1, '#4f9fd3'); r(X, y + rim + wall * 0.76, 1, Math.max(1, wall * 0.26), '#214f86')
    // inside it, behind the near side
    if (Math.abs(e) < 0.88) { const deep = Math.sqrt(1 - (e / 0.88) ** 2) * L * 0.11; r(X, y + rim - deep, 1, deep, '#8a5a3c'); r(X, y + rim - deep, 1, 1, '#ffeec4'); if (i % Math.max(4, Math.round(L * 0.24)) < 2) r(X, y + rim - deep + 1, 1, deep, '#e0b076') }
    r(X, y + rim, 1, 1, '#ffffff')
  }
  line(r, x - L * 0.3, y - L * 0.5, x + L * 0.42, y - L * 0.3, '#d9a566'); line(r, x + L * 0.36, y - L * 0.32, x + L * 0.5, y - L * 0.27, '#f4d08c', 2)
}
const FAN = ['..aba..', '.abaca.', 'abacaba', 'abacabc', '.bacac.', '..acc..', '.dbbcd.'], CONE = ['...a..', '..ab..', '.aabc.', '.dabc.', 'aaabbc', 'dabbbc', '.ddccd'], STAR = ['...a...', '...b...', 'aabbbca', '.abbcc.', '..bbc..', '.ab.bc.', '.a...c.']
const CRAB = [['b.......b', 'ab.w.w.ba', '.b.k.k.b.', '..aaaaa..', '.aabbbbc.', '..bbbcc..', '.c.c.c.c.'], ['.b.....b.', '.ba.w.wab', '..b.k.k.b', '..aaaaa..', '.aabbbbc.', '..bbbcc..', 'c.c...c.c']], SHELLS = [{ a: '#fff4ec', b: '#ffc9bd', c: '#e08a86', d: '#b98a5c' }, { a: '#ffffff', b: '#ffe7bd', c: '#d3a679', d: '#b98a5c' }, { a: '#fff0ff', b: '#e9c4f0', c: '#a77cc0', d: '#b98a5c' }], RED = { a: '#ffab70', b: '#f2643f', c: '#b93c44', w: '#ffffff', k: '#2c2438' }
/** a bit of bottle the sea has been turning over for years */
const gem = (k: Kit, x: number, y: number, s: number, i: number): void => { const [a, b] = GLASS[i % 5]; k.r(x, y + s, s + 2, 1, '#b98a5c'); k.r(x, y, s + 1, s, a); k.r(x, y, Math.max(1, s - 1), 1, b); if (s > 2) k.r(x + 1, y - 1, s - 1, 1, a) }

export const shore = painted(2203, (k) => {
  const { w, h, y, r, rnd, one, blot, soft } = k, sh = far(k), H = h - y
  sky(k, { noon: ['#2a7bd0', '#479be2', '#72bcf0', '#a2def2', '#cdf1ec', '#fdf4d2'], dusk: ['#3f4a97', '#6f5ba8', '#b9659c', '#f07f7c', '#ffb072', '#ffe0a0'] }, [0.24, 0.42])
  for (const [x, q, s, t] of [[0.5, 0.71, 58, 15], [0.02, 0.72, 46, 12], [0.7, 0.69, 30, 8]] as const) cloud(k, w * x, y * q, s, (t * y) / 100)
  for (const [x, q, s] of [[0.52, 0.28, 34], [0.93, 0.2, 26], [0.1, 0.12, 24]] as const) cloud(k, w * x, y * q, s, 6)
  // islands that are only a colour from here
  for (let x = 0; x < w * 0.5; x++) { const a = Math.max(0, Math.sin(x * 0.052 + 0.4) * 5 + Math.sin(x * 0.17) * 1.5 - 1) * (y / 100); if (a > 0.5) { r(x, sh - a, 1, a, '#79b3cf'); r(x, sh - a, 1, 1, '#b2d9dd') } }
  // the sea: dark at its line, green where it is thin, white where it breaks
  const end = y + 6
  for (let q = sh; q <= end; q++) {
    const f = (q - sh) / (end - sh), at = Math.pow(f, 0.82) * 5, i = Math.min(4, Math.floor(at)); r(0, q, w, 1, mix(SEA[i], SEA[i + 1], Math.round((at - i) * 3) / 3))
    for (let n = 0; n < 3 + f * 3; n++) { const x = rnd(w), L = 2 + rnd(5 + f * 16); r(x, q, L, 1, n % 2 ? SEA[Math.max(0, i - 1)] : SEA[Math.min(5, i + 2)]) }
  }
  r(0, sh, w, 1, '#155c91')
  point(k); lighthouse(k)
  // sand, wet where the water has just been
  for (let q = y - 4; q < h; q++) { const f = Math.max(0, (q - y) / H), c = mix('#fbe9b8', '#e6b877', Math.pow(f, 0.8)); if (q > y + 5) r(0, q, w, 1, c); else for (let x = 0; x < w; x++) if (q >= tide(k, x)) r(x, q, 1, 1, c) }
  for (let x = 0; x < w; x++) { const a = tide(k, x), wet = 3 + Math.sin(x * 0.11) * 1.4 + H * 0.012; r(x, a, 1, wet, '#cfae86'); r(x, a, 1, wet * 0.45, '#b9a596'); r(x, a - 1, 1, 1, '#ffffff') }
  // the shapes the wind leaves: low backs one behind another, lit along the top, blue-brown on the lee side
  for (let i = 0; i < 15; i++) {
    const f = 0.12 + Math.pow(i / 15, 1.2) * 0.86, q = down(k, f), x = [0.2, 0.78, 0.5, 0.05, 0.95][i % 5] * w + rnd(24) - 12, L = (20 + rnd(16)) * (0.55 + f * 1.5), tall = 2 + f * 7
    for (let n = 0; n <= L * 2; n++) {
      const e = n / L - 1, u = Math.pow(1 - e * e, 0.8) * tall * (e < 0.25 ? 1 : 1 - (e - 0.25) * 0.5), X = x + e * L, lee = Math.max(0, e + 0.35) * tall * 0.75 * Math.sqrt(1 - e * e)
      soft(0.5, () => r(X, q - u, 1, u + 1, '#fdeec0')); if (u > 0.8) r(X, q - u, 1, 1, '#fff9de'); if (lee > 0.6) { soft(0.6, () => r(X, q - u * 0.45, 1, lee + u * 0.45, '#d9aa74')); if (lee > 2) soft(0.6, () => r(X, q + lee * 0.3, 1, lee * 0.5, '#bd8c6c')) }
    }
    for (let n = 0; n < 3; n++) { const X = x - L * 0.7 + n * L * 0.3; for (let j = 0; j < L * 0.28; j++) if (j % 9 < 7) soft(0.7, () => r(X + j, q + 3 + n * (1 + f * 2) + Math.sin(j * 0.4), 1, 1, '#cf9f6c')) }
  }
  // how far up it came last: a line of weed, shells and glass
  for (let x = 0; x < w; x += 1 + rnd(3)) { const q = tide(k, x) + H * 0.075 + Math.sin(x * 0.07 + 1) * 3 + rnd(2); if ((x * 13) % 17 < 11) { r(x, q, 2 + rnd(3), 1, one(['#5f7a3f', '#7f8d44', '#8a5f45'])); if (rnd(3) === 0) r(x + 1, q - 1, 2, 1, '#a9b659') } else if (rnd(2)) r(x, q, 1, 1, '#ffffff') }
  for (let i = 0; i < 26; i++) { const f = 0.08 + Math.pow(rnd(1000) / 1000, 1.2) * 0.8, x = w * (rnd(2) ? 0.63 + rnd(36) / 100 : rnd(34) / 100), q = down(k, f); gem(k, x, q, 1 + Math.round(f * 2.4), i) }
  for (const [x, f, n] of [[0.29, 0.2, 0], [0.7, 0.24, 1], [0.94, 0.3, 2], [0.24, 0.55, 3], [0.7, 0.62, 4], [0.95, 0.66, 0], [0.08, 0.7, 1], [0.8, 0.83, 3], [0.28, 0.86, 2]] as const) { const s = f > 0.6 && H > 170 ? 2 : 1, q = down(k, f); soft(0.4, () => r(w * x - 3 * s, q - 1, 8 * s, 2, '#a8765c')); stamp(r, w * x, q, n < 2 ? FAN : n === 4 ? STAR : CONE, n === 4 ? RED : SHELLS[n % 3], s) }
  // a branch that crossed the sea to get here
  { const x = w * 0.2, q = down(k, 0.3), L = 17 + H * 0.05; soft(0.35, () => blot(x + 2, q + 3, L, 2, '#8a5c50')); limb(k, [x - L, q + 1, x, q - 5, x + L, q], 5, 3, ['#c4b2a4', '#f6ecdc', '#8b7480']); limb(k, [x + L * 0.2, q - 2, x + L * 0.3, q - 7, x + L * 0.6, q - 9], 3, 1, ['#c4b2a4', '#f6ecdc', '#8b7480']); blot(x - L, q + 1, 1, 2, '#e8cfae') }
  // feet that came out of the water and went up the beach
  for (let i = 0; i < 17; i++) { const f = 0.06 + i * 0.054, x = w * (0.44 - Math.sin(i * 0.3) * 0.1) + (i % 2 ? 1 : -1) * (1 + f * 6), q = down(k, f); r(x, q, 1 + f * 4, 1 + f * 1.6, '#c4926a'); r(x, q + 1 + f * 1.6, 1 + f * 4, 1, '#fff6d2') }
  // a pool the tide forgot, with somebody in it
  const px = w * 0.07, py = down(k, 0.4), a = w * 0.13, b = Math.max(4, H * 0.036)
  blot(px, py + 1, a + 3, b + 2, '#c4926a'); blot(px, py, a + 1, b + 1, '#a78b80'); blot(px, py, a, b, '#1f8ab8'); blot(px + 1, py + 1, a - 3, b - 1, '#3fc0c8'); blot(px + 2, py + 2, a - 8, b - 2.4, '#9fe8d4'); r(px - a * 0.4, py - b + 1, a * 0.7, 1, '#eafff6')
  for (let i = 0; i < 15; i++) { const q = (i / 15) * 6.28, z = 1.5 + rnd(3), X = px + Math.cos(q) * (a + 2), Y = py + Math.sin(q) * (b + 1); blot(X, Y, z, z * 0.7, '#7d5a66'); blot(X - 0.6, Y - 1, z * 0.7, z * 0.4, i % 3 ? '#d8ae82' : '#8fcb5c') }
  for (const [d, e] of [[0, -3], [3, -1], [2, 2], [-2, 2], [-3, -1]]) line(r, px + 9, py, px + 9 + d, py + e, '#ff8a4c'); r(px + 9, py, 1, 1, '#ffe0a0')
  boat(k, w * 0.85, down(k, 0.44), 24 + H * 0.075)
  // what frames it: a palm that has leaned all its life, leaves of another, marram grass, the end of a net
  palm(k, ...TRUNK(k), 24 + y * 0.32)
  { const s = 26 + y * 0.32; for (let i = 0; i < 26; i++) { const x = rnd(22) - 4, n = 5 + rnd(s * 0.24), q = down(k, 0.24) + 3 + rnd(3); for (let j = 0; j < n; j++) r(x + (x - 5) * 0.05 * j, q - j, 1, 1, j > n * 0.6 ? '#b4dd62' : '#3f8a58') } }
  for (const [a2, b2, c2] of [[-0.5, 0.1, 0.62], [-0.3, -0.1, 0.75], [-0.62, 0.3, 0.36]] as const) { const s = 26 + y * 0.28; frond(k, w + 5, y * 0.06, a2 * s, b2 * s, c2 * s, ['#1f6f55', '#46a358', '#b4dd62']) }
  pads(k, ['#fbe6b0', '#f1d392', '#c99663', '#8f6a68'])
  for (let i = 0; i < w * 1.5; i++) {
    const x = rnd(w), side = Math.abs(x / w - 0.5) * 2; if (rnd(100) > side * side * 120 - 14) continue
    const low = k.v.pads && x < w * 0.56 ? h - k.v.lay.me.y - k.v.lay.me.ry - 2 : 99, n = Math.min(low - rnd(4), 7 + rnd(9) + side * side * 17), lean = (x < w / 2 ? 1 : -1) * rnd(7) - 1, c = one(['#5a9a5c', '#8fb85a', '#d9cf7c', '#3f7a5e'])
    for (let j = 0; j < n; j++) r(x + lean * (j / n) ** 2, h - j, j < n * 0.4 ? 2 : 1, 1, c)
    if (i % 5 === 0) for (let j = 0; j < 5; j++) r(x + lean + (j % 2), h - n - j, 1, 1, '#fff1b8')
  }
}, (k, t) => {
  const { w, y, h, r, raw, soft, dark, warm } = k, sh = far(k), sea = y - sh
  const [px, py, qx, qy] = TRUNK(k), thick = (24 + y * 0.32) * 0.09 + 1, lean = (q: number) => { const f = 1 - Math.sqrt(Math.max(0, (q - qy) / (py - qy))); return px + (qx - px) * f * f }
  // clear of the point, and of the palm in front of it all
  const open = (x: number, q: number) => (x < w * (TIP - 0.02) || q > foot(k, x) + 1) && Math.abs(x + 1 - lean(q)) > thick
  // light on the water, under whatever is in the sky
  for (let i = 0; i < 22; i++) { const f = i / 22, q = sh + 1 + f * sea, x = w * 0.24 + (((i * 37 + t * (i % 3 ? 1 : -1)) % 17) - 8) * (0.4 + f * 1.1); if ((i + t) % 5) raw(x, q, 2 + f * 6, 1, dark > 0.55 ? '#cfe0ff' : warm > 0.3 ? '#ffe2a0' : '#fffbe0') }
  // three waves on their way in: a lit back, a white lip, broken where it has fallen over already
  for (let n = 0; n < 3; n++) {
    const d = (n / 3 + 0.12 + t * 0.011) % 1, base = sh + 2 + Math.pow(d, 1.5) * (sea - 1), deep = Math.round(d * 2)
    for (let x = 0; x < w; x += 3) {
      const q = base + Math.sin(x * 0.045 + n * 2) * (0.4 + d * 1.6) + (tide(k, x) - y) * d * d; if (!open(x, q)) continue
      if (Math.sin(x * 0.083 + n * 2.4) + Math.sin(x * 0.031 + n) * 0.7 + Math.sin(x * 0.29) * 0.4 < -0.1 - d * 0.7) continue
      r(x, q, 3, 1, '#ffffff'); if (deep) r(x, q + 1, 3, deep, d > 0.7 ? '#d5f7ea' : '#1f8ab8')
    }
  }
  // the wash: it runs up, thins, and draws back
  const run = (Math.sin(t * 0.09 + 0.8) + 1) * (2 + (h - y) * 0.008)
  for (let x = 0; x < w; x += 2) { const a = tide(k, x) - 1; if (!open(x, a + 2)) continue; const u = run + Math.sin(x * 0.13 + t * 0.03) * 1.2; if (u > 1) r(x, a, 2, u, '#a9ead8'); r(x, a + Math.max(0, u), 2, 1, '#ffffff'); if ((x * 5 + t) % 14 < 3) r(x, a + u * 0.5, 2, 1, '#ffffff') }
  // a sail going about its day
  const sx = ((w * 0.42 + t * 0.12) % (w * 0.72)) - 6, bob = Math.round(Math.sin(t * 0.15)), z = Math.max(5, y * 0.09)
  if (sx < w * (TIP - 0.06)) { for (let j = 0; j < z; j++) { r(sx - j * 0.5, sh + 1 - z + j + bob, j * 0.5, 1, '#ffffff'); r(sx + 1, sh + 1 - z + j + bob, j * 0.34, 1, '#ffd0a8') } r(sx - z * 0.55, sh + 2 + bob, z, 1, '#b5483f'); r(sx - z * 0.4, sh + 3 + bob, z * 0.7, 1, '#e6fbff') }
  for (let i = 0; i < 4; i++) bird(r, ((w * [0.36, 0.44, 0.57, 0.2][i] + t * (0.5 + i * 0.07)) % (w + 30)) - 12, y * [0.55, 0.5, 0.6, 0.66][i] + Math.sin(t * 0.07 + i * 2) * 3, i < 2 ? 4 : 3, Math.floor(t / 3) + i, '#56698f', '#38456b')
  // somebody sideways, with somewhere to be
  { const go = t % 260, x = go < 60 ? go : go < 130 ? 60 : go < 190 ? 190 - go : 0, still = go >= 60 && go < 130 || go >= 190; stamp(r, w * 0.3 + x * 0.5, down(k, 0.44), CRAB[still ? 0 : (t >> 1) % 2], RED) }
  // glass winks where the light finds it
  for (let i = 0; i < 6; i++) if ((t + i * 9) % 31 < 3) { const x = w * [0.12, 0.3, 0.74, 0.9, 0.68, 0.22][i], q = down(k, [0.16, 0.3, 0.2, 0.3, 0.72, 0.8][i]); raw(x - 1, q, 3, 1, '#ffffff'); raw(x, q - 1, 1, 3, '#ffffff') }
  // the lamp comes round
  if (dark > 0.2) {
    const { x, H, foot: at } = tower(k), q = at - H + H * 0.1, turn = Math.cos(t * 0.05 + 2.6), L = Math.abs(turn) * w * 0.95, s = Math.sign(turn)
    for (let i = 2; i < L; i += 3) { const a = 0.34 * dark * (1 - (i / (w * 1.05)) ** 0.8); if (a > 0.02) soft(a, () => raw(x + s * i - (s < 0 ? 3 : 0), q - i * 0.075, 3, 2 + i * 0.15, '#fff0a8')) }
    soft(0.3 * dark, () => k.blot(x, q, 6, 6, '#fff0a8', true)); soft(0.45 * dark, () => k.blot(x, q, 3, 3, '#fffbe0', true))
  }
})
