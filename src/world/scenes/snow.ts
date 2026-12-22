// Hushfall Slopes: a waterfall that froze in the middle of falling, a lake to hold it, one lit window, and all the blue there is in white.
import { cloud, painted, pads, sky, type Kit } from './kit.ts'
import { curve, glow, hour, hours, line, mount, own, pine, swell } from './high.ts'

const NEEDLES = ['#1f3d56', '#2c5a68', '#3f7a78'] as const, CAP = ['#fbfcff', '#b4c6f0'] as const
/** the frozen fall: its middle, its lip and its width */
const fall = (k: Kit) => ({ x: Math.round(k.w * 0.47), top: Math.round(k.y - Math.min(k.y * 0.62, 66)), a: Math.min(13, k.y * 0.15) })
const cabin = (k: Kit) => [Math.round(k.w * 0.87), k.y + 3] as const
const LAKE = 0.075
const lake = (k: Kit) => Math.max(9, (k.h - k.y) * LAKE)

export const snow = painted(5211, (k) => {
  const { w, h, y, r, raw, rnd, one, blot } = k, near = h - y
  sky(k, { noon: ['#5f8fd0', '#7fabdf', '#a3c5ea', '#c6d9f0', '#e6e0ee', '#fbe3d6'], dusk: ['#3b3f86', '#6655a2', '#9f69ae', '#dc86a8', '#ffae96', '#ffd9b0'], night: ['#070d2b', '#0b1840', '#102452', '#173262', '#214474', '#305a86'] }, [0.63, 0.2])
  cloud(k, w * 0.26, y * 0.24, 34, 6, ['#fff7f2', '#e3e4f4', '#bccae8']); cloud(k, w * 0.98, y * 0.2, 46, 8, ['#fff7f2', '#e3e4f4', '#bccae8'])
  // the range behind: snow with its left side to a low sun, and blue in every fold
  const T = Math.min(y * 0.86, 100), far = hours(k, [['#fdeee8', '#ffc3a6', '#8fb2e6'], ['#d5dbf3', '#c98fae', '#5f82c4'], ['#9db3e4', '#7f63a4', '#33519a'], ['#8399d2', '#67529a', '#27407f']])
  mount(k, w * 0.16, y + 2, T * 1.7, T * 0.74, far, 1, true); mount(k, w * 0.78, y + 2, T * 2, T * 0.86, far, 1, true); mount(k, w * 1.04, y + 2, T * 1.3, T * 0.6, far, 1, true)
  for (let j = 0; j < 14; j++) k.soft(0.06 + j * 0.02, () => raw(0, y - 14 + j, w, 1, hour(k, '#e9e4f3', '#f0a8a8', '#4a6cb4')))
  // the wall the water came over: dark rock in steps, snow on every one
  const F = fall(k), W = Math.min(w * 0.3, 58)
  for (let x = -W; x <= W; x++) {
    const e = Math.abs(x) / W, step = Math.floor(e * 6 + ((x + 99) % 7) * 0.07), up = F.top - 5 + step * step * 1.5 + ((x * 13 + 990) % 3), q = F.x + x
    if (up >= y) continue
    r(q, up, 1, y - up + 3, x < 0 ? '#5f7099' : '#4c5a88'); r(q, up, 1, 4 + ((x * 7 + 700) % 4), x < W * 0.4 ? '#fbf8ff' : '#c3d0f4'); if (x % 3 === 0) r(q, up + 8 + ((x * 11 + 990) % 9), 1, 7 + ((x * 5 + 500) % 9), x < 0 ? '#7e90b8' : '#5d6c9a')
  }
  for (let i = 0; i < 26; i++) { const x = F.x - W * 0.8 + rnd(W * 1.6), q = F.top + 16 + rnd(Math.max(1, y - F.top - 18)), e = Math.abs(x - F.x) / W; if (q > F.top + e * e * 54 + 4) { r(x, q, 4 + rnd(9), 1, '#eef2ff'); r(x + 1, q + 1, 3 + rnd(6), 1, '#3e4a78') } }
  const frozen = hours(k, [['#dff6ff', '#ffe0d2', '#a4e0f4'], ['#b4e2f6', '#f4b8bc', '#6fb4dc'], ['#8cc6ea', '#c890b8', '#4684be'], ['#c9eefb', '#fbcabf', '#86cdea'], ['#6ba6d8', '#9c74ae', '#31619e'], ['#f7feff', '#fff0e0', '#cdf4ff']])
  // the fall itself, in long columns of ice, thick at the foot
  r(F.x - F.a - 2, F.top + 2, F.a * 2 + 4, y - F.top + 2, '#38507f')
  for (let i = 0; i < F.a * 2; i++) {
    const x = F.x - F.a + i, f = i / (F.a * 2), len = (y + 3 - F.top) * (i % 5 === 3 ? 0.62 + rnd(20) / 100 : 1), c = frozen[(i * 3) % 5]
    raw(x, F.top, 1, len, c); if (f < 0.4) raw(x, F.top, 1, len * 0.4, frozen[5]); for (let j = 0; j < 4; j++) raw(x, F.top + rnd(len), 1, 3 + rnd(8), one([frozen[5], frozen[2], frozen[1]]))
  }
  for (const [d, q] of [[-1, 0.4], [0.35, 0.56], [-0.4, 0.78], [1, 0.7]] as const) { const x = F.x + d * F.a * 0.8, at = F.top + (y - F.top) * q; blot(x, at, F.a * 0.42, 2, frozen[5], true); for (let i = -4; i <= 4; i++) raw(x + i * F.a * 0.09, at + 2, 1, 3 + ((i * i * 5 + 3) % 6), frozen[i % 2 ? 3 : 2]) }
  blot(F.x - 1, F.top - 1, F.a - 1, 2, '#ffffff'); blot(F.x - F.a - 3, F.top, 6, 3, '#ffffff'); blot(F.x + F.a + 2, F.top + 1, 6, 3, '#e6ecff'); for (let i = -F.a - 3; i <= F.a + 3; i++) r(F.x + i, F.top + 1, 1, 1 + ((i * i * 3 + i + 40) % 5), i > 3 ? '#b4c6f0' : '#fbfaff')
  // woods along the far shore, thinning into the white
  for (let i = 0; i < w / 4; i++) { const x = rnd(w), off = Math.abs(x - F.x); if (off < W * 0.62) continue; pine(k, x, y + 2 - rnd(3), 10 + rnd(9), ['#6a86ad', '#7e9cbf', '#8fb0cc'], ['#f2f5ff', '#c3d0f0']) }
  // the lake, swept clean by the wind, holding the light of the sky
  const L = lake(k), ice = hours(k, [['#bcdcf3', '#f0a9a6', '#4f86c0'], ['#a5cdec', '#cf8caa', '#3a6cab'], ['#90bce3', '#a878ae', '#2c5894'], ['#d9eefa', '#ffcfae', '#86c4e4'], ['#7eabd8', '#8f69a8', '#264a86']])
  for (let j = 0; j < L + 6; j++) { const f = j / (L + 6); raw(0, y + j, w, 1, ice[f < 0.2 ? 0 : f < 0.55 ? 1 : 2]); if (j % 2) for (let i = 0; i < 6; i++) raw(rnd(w), y + j, 5 + rnd(16), 1, one([ice[3], ice[0], ice[4]])) }
  k.soft(0.5, () => { for (let i = 0; i < F.a * 2; i += 2) r(F.x - F.a + i, y + 2, 1, L * (0.4 + rnd(40) / 100), '#f4fdff') })
  for (const [x, q, n] of [[0.3, 0.55, 26], [0.56, 0.4, 34], [0.66, 0.75, 22]] as const) { const a = w * x, b = y + L * q; line(k, a, b, a + n, b + 2, '#f4fdff'); line(k, a + n * 0.4, b + 1, a + n * 0.65, b - 2, '#f4fdff'); line(k, a + n * 0.55, b + 1, a + n * 0.8, b + 4, '#e2f4ff') }
  for (let i = 0; i < 5; i++) blot(F.x - F.a - 4 + i * (F.a * 0.62), y + 3, 4 + rnd(4), 2, i % 2 ? frozen[0] : frozen[5], true)
  // a cabin on the other shore, and somebody is in
  const [cx, cy] = cabin(k)
  blot(cx, cy + 5, 26, 6, '#e8ecfd'); blot(cx - 4, cy + 3, 20, 4, '#ffffff')
  r(cx - 9, cy - 8, 18, 10, '#6b4238'); for (let j = 0; j < 5; j++) r(cx - 9, cy - 7 + j * 2, 18, 1, '#8c5a44'); r(cx + 4, cy - 8, 5, 10, '#51303a')
  for (let j = 0; j < 9; j++) { r(cx - 3 - j, cy - 17 + j, 6 + j * 2, 1, j < 7 ? '#fdfbff' : '#b4c6f0'); r(cx + 2 + j * 0.6, cy - 17 + j, 1 + j * 0.4, 1, '#b4c6f0') }
  r(cx + 4, cy - 20, 4, 7, '#7a6070'); r(cx + 3, cy - 21, 6, 2, '#fdfbff')
  pine(k, cx - 17, cy + 5, 26, NEEDLES, CAP); pine(k, cx + 17, cy + 6, 34, NEEDLES, CAP)
  // drift after drift, down to your feet: peach on the crest, blue in the hollow
  const white = hours(k, [['#fffaf4', '#ffe2c4', '#cfe2ff'], ['#f6f2fb', '#ffc8b4', '#94b4ee'], ['#dfe5fa', '#e8a6b4', '#6486cf'], ['#c3d0f4', '#b883b4', '#4463ae'], ['#a9bbeb', '#8f6cac', '#30498f']]), N = 7
  const marks = hours(k, [['#ffffff', '#ffe9d0', '#b6cffa'], ['#cdd8f7', '#c592b8', '#4e6fba'], ['#eef0fd', '#f7b9b4', '#7898de']])
  for (let n = 0; n < N; n++) {
    const f = n / N, at = y + L + near * (0.86 * f * (0.5 + f * 0.5)), amp = 1.6 + f * 7, turn = 0.024 - f * 0.008, s = n * 2.3
    swell(k, (x) => at + Math.sin(x * turn + s) * amp + Math.sin(x * turn * 2.7 + s * 2) * amp * 0.25, 7 + f * 44, white, h, true)
    // the wind's comb marks along it, and a glint here and there
    for (let i = 0; i < 16 + f * 22; i++) { const x = rnd(w), q = at + Math.sin(x * turn + s) * amp + 4 + rnd(8 + f * 34); raw(x, q, 3 + rnd(5 + f * 12), 1, one(marks)) }
    if (n === 1) for (const [p, H] of [[0.05, 30], [0.14, 21], [0.24, 15]] as const) pine(k, w * p, at + 5, H, NEEDLES, CAP)
    if (n === 2) { pine(k, w * 0.97, at + 6, 44, NEEDLES, CAP) }
    if (n === 3) pine(k, w * 0.015, at + 8, Math.min(84, y * 0.95), NEEDLES, CAP, 3)
  }
  // who went by: a hare's three and one, off toward the trees
  for (let i = 0; i < 15; i++) { const f = i / 14, q = h - 8 - f * (near - L - 14), s = 1 + (1 - f) * 2.2, x = w * (0.76 + Math.sin(f * 4.2) * 0.1 + f * 0.05); for (const [a, b] of [[-1.6, 0], [1.6, 0.3], [0, 2]] as const) { raw(x + a * s, q + b * s, s, s * (b > 1 ? 1.1 : 1.6), hour(k, '#8c9fdc', '#85609f', '#2a4185')) } }
  // close by: a stone under its cap, and winter berries, the one red thing for a mile
  for (const [side, n] of [[0, 7], [1, 5]] as const) {
    const bx = side ? w - 6 : 9, by = h - (side ? 3 : 1)
    blot(bx, by, 22, 9, white[4], true); blot(bx - 2, by - 1, 20, 8, white[2], true); blot(bx - 5, by - 3, 14, 4, white[0], true)
    for (let i = 0; i < n; i++) { const e = i / n - 0.4, way = curve([[bx + e * 5, by - 3], [bx + e * 20, by - 15 - rnd(8)], [bx + e * 38, by - 20 - rnd(12)]]); way.forEach(([a, b], j) => { r(a, b, j < way.length / 3 ? 2 : 1, 1, '#4d3350'); if (j % 6 === 5) r(a + (j % 4 ? 1 : -2), b - 1, 2, 1, '#4d3350') }); for (let j = 9; j < way.length; j += 7 + rnd(4)) { const [a, b] = way[j], z = a + (rnd(2) ? 2 : -3); r(z, b, 3, 3, '#a8203c'); r(z, b, 2, 2, '#e8475a'); r(z, b, 1, 1, '#ffc0b4') } const [a, b] = way[way.length - 1]; r(a - 1, b - 1, 3, 1, '#ffffff'); r(way[6][0] - 1, way[6][1] - 1, 3, 1, '#ffffff') }
    blot(bx - 1, by, 17, 9, white[2], true); blot(bx - 2, by - 1, 14, 7, white[1], true); blot(bx - 5, by - 4, 9, 3, white[0], true)
  }
  if (k.dark > 0.3 || k.warm > 0.4) { glow(k, cx - 2, cy + 9, 26, 6, '#ffb45a', 0.1); glow(k, cx - 3, cy - 3, 13, 9, '#ffb45a', 0.1) }
  raw(cx - 6, cy - 5, 4, 4, '#ffd76a'); raw(cx - 6, cy - 5, 2, 2, '#fff3b8'); r(cx - 4, cy - 5, 1, 4, '#6b4238'); r(cx, cy - 5, 3, 7, '#3d2230'); raw(cx + 5, cy - 4, 2, 2, '#f0a04a')
  pads(own(k), hours(k, [['#eef2ff', '#ffdcc8', '#a9c6f6'], ['#d3def9', '#eab4ba', '#7fa0e2'], ['#a7b9ea', '#a878b0', '#4f70bc'], ['#6f83bd', '#6b4f90', '#22397c']]) as [string, string, string, string])
}, (k, t) => {
  const { w, h, y, r, raw, dark } = k, F = fall(k), [cx, cy] = cabin(k)
  // the lights in the north, behind the summits
  if (dark > 0.5) for (const [at, tall, sp, c] of [[0.3, 0.34, 0.05, ['#5affc0', '#38d6b0', '#3a8fd0']], [0.16, 0.3, 0.035, ['#c08aff', '#8a7af0', '#4a6ad8']]] as const) for (let x = 0; x < w; x += 3) {
    const a = Math.sin(x * 0.035 + t * sp) + Math.sin(x * 0.013 - t * sp * 0.6), lit = 0.5 + 0.5 * Math.sin(x * 0.19 + t * 0.11 + at * 9), H = y * tall * (0.55 + lit * 0.45), foot = y * at * 0.72 + a * y * 0.06 + 4
    c.forEach((q, i) => k.soft((dark - 0.3) * (0.62 - i * 0.17) * (0.45 + lit * 0.55), () => raw(x, foot - (H * (i + 1)) / 3, 3, H / 3 + 1, q)))
  }
  // the one sound: a thread of water still going, behind the ice
  for (let j = 0; j < 9; j++) { const q = (j * 9 + t * 3) % Math.max(1, y - F.top); r(F.x + 3 + (j % 2), F.top + q, 1, 4, '#ffffff'); r(F.x + 4 - (j % 2), F.top + q + 3, 1, 2, '#4f8ac6') }
  const e = t % 26; k.soft(0.5, () => { r(F.x - e * 0.6, y + 4, 3 + e * 1.2, 1, '#f4fdff') })
  for (let i = 0; i < 9; i++) { const q = (t * 0.5 + i * 3.4) % 30; k.soft(Math.max(0, 0.55 - q / 60), () => k.blot(cx + 6 + Math.sin((q + i) * 0.24) * 3 + q * 0.3, cy - 22 - q, 1 + q * 0.09, 1 + q * 0.06, '#e8e6f5')) }
  if (t % 23 < 2) raw(cx - 6, cy - 5, 4, 4, '#ffc24a')
  // two depths of falling flakes: dust far off, whole ones near
  for (let i = 0; i < 90; i++) { const s = 0.45 + (i % 4) * 0.14, q = (i * 47 + t * s) % h, x = (i * 71 + Math.sin(t * 0.05 + i) * 5 + t * 0.15 + w) % w; r(x, q, 1, 1, q < y ? '#ffffff' : i % 2 ? '#ffffff' : '#93a8e0') }
  for (let i = 0; i < 26; i++) { const s = 1.3 + (i % 3) * 0.4, q = (i * 83 + t * s) % (h + 6) - 3, x = (i * 59 + Math.sin(t * 0.07 + i * 2) * 9 + t * 0.5 + w) % w; r(x, q, 2, 2, '#ffffff'); r(x + 1, q + 2, 1, 1, '#b4c6f0') }
})
