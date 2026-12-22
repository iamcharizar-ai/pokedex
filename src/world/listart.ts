// The rooms that were lists, painted: the hall of the ten leaders, the road a day goes down, the observatory where rumours are kept, first light over the
// camp, and the Professor's bench. Each on its own pixel grid, with the brushes the places use. They hold nothing: what is lit comes from the game.
import type { TripSource } from '../../core/trips.ts'
import { mix } from '../screens/stage.ts'
import type { View } from './Place.tsx'
import { cloud, leaves, painted, stone, type Kit, type Painter } from './scenes/kit.ts'

/** A room drawn at one hour, whatever the clock says. */
export const roomView = (w: number, h: number, horizon: number): View => { const s = { x: w >> 1, y: h, rx: 1, ry: 1 }; return { w, h, k: 3, dark: 0, warm: 0, lay: { w, h, horizon: Math.round(horizon), foe: s, me: s } } }
const bands = (k: Kit, top: number, foot: number, c: readonly string[]) => { const tall = (foot - top) / c.length; c.forEach((x, i) => { k.r(0, top + i * tall, k.w, tall + 1, x); if (i) for (let q = 0; q < k.w; q += 2) { k.r(q + (i % 2), top + i * tall - 1, 1, 1, x); if (q % 6 === 0) k.r(q, top + i * tall - 3, 3, 1, x) } }) }
const along = (f: number, c: readonly string[]) => { const a = Math.max(0, Math.min(0.999, f)) * (c.length - 1), i = Math.floor(a); return mix(c[i], c[i + 1], a - i) }

// ── the hall of the ten ──
/** One floor of the hall: papered wall, a picture rail, a lamp for each picture (lit or not), oak below, boards to walk on. */
export function hallFloor(at: readonly number[], lit: readonly boolean[], seed: number): Painter {
  return painted(900 + seed, (k) => {
    const { w, h, r, rnd, soft } = k, oak = h - 21, board = h - 7
    for (let y = 0; y < oak; y++) r(0, y, w, 1, along(y / oak, ['#4a1a30', '#6a2438', '#7c2c3e', '#702638']))
    // the paper: a leaf and its stalk, over and over, a shade off the wall
    for (let y = 8, n = 0; y < oak; y += 9, n++) for (let x = n % 2 ? 1 : 8; x < w; x += 14) { r(x + 2, y, 1, 5, '#8c3a48'); r(x + 1, y + 1, 3, 1, '#8c3a48'); r(x, y + 2, 5, 1, '#94414c'); r(x + 1, y + 3, 1, 1, '#5a1f33'); r(x + 3, y + 3, 1, 1, '#5a1f33') }
    // the beam over it, carved
    r(0, 0, w, 6, '#5b3423'); r(0, 0, w, 1, '#8a5838'); r(0, 4, w, 1, '#c08a4a'); r(0, 5, w, 1, '#2c1420'); for (let x = 2; x < w; x += 6) { r(x, 1, 3, 2, '#7a4a30'); r(x, 1, 3, 1, '#a06a40') }
    soft(0.35, () => r(0, 6, w, 3, '#1c0b1c'))
    // oak to the height of a chair, and the floor
    r(0, oak, w, 15, '#5a3324'); r(0, oak, w, 1, '#d39a55'); r(0, oak + 1, w, 1, '#8a5838'); for (let x = -4; x < w; x += 17) { r(x, oak + 3, 15, 9, '#4a281e'); r(x, oak + 3, 15, 1, '#2c1420'); r(x + 1, oak + 4, 13, 7, '#6a3e2a'); r(x + 1, oak + 4, 13, 1, '#8a5838'); r(x + 13, oak + 4, 1, 7, '#4a281e') }
    r(0, board, w, 7, '#7a4a2c'); r(0, board, w, 1, '#b07a44'); for (let x = rnd(9); x < w; x += 13 + rnd(8)) r(x, board + 1, 1, 6, '#4a281e'); r(0, board + 3, w, 1, '#643a25')
    // a pillar at each side
    for (const x of [0, w - 4]) { r(x, 5, 4, board - 5, '#6a3e2a'); r(x, 5, 1, board - 5, '#a06a40'); r(x + 3, 5, 1, board - 5, '#3a1c1c'); r(x + 1, 5, 1, board - 5, '#7f4e32') }
    at.forEach((f, i) => {
      const x = Math.round(w * f), on = lit[i]
      if (on) for (let j = 0; j < oak - 12; j++) { const q = 9 + j * 0.42; soft(0.2 - (j / oak) * 0.12, () => r(x - q, 12 + j, q * 2, 1, '#ffb866')); soft(0.12 - (j / oak) * 0.08, () => r(x - q * 0.7, 12 + j, q * 1.4, 1, '#ffe0a0')) }
      if (on) soft(0.2, () => k.blot(x, board + 3, 24, 3, '#ffcf7a'))
      r(x, 6, 1, 4, '#c08a4a'); r(x - 7, 9, 15, 2, on ? '#e8b454' : '#8a5c30'); r(x - 7, 9, 15, 1, on ? '#ffe7a6' : '#a87a44'); r(x - 6, 11, 13, 1, on ? '#fff6c8' : '#3a1c1c')
    })
  }, (k, t) => {
    // dust in the light of a lamp
    at.forEach((f, i) => { if (!lit[i]) return; for (let n = 0; n < 5; n++) { const y = 14 + ((n * 23 + t * 0.35) % (k.h - 42)), x = k.w * f + Math.sin(n * 2.1 + t * 0.05) * (5 + y * 0.2); k.soft(0.55, () => k.raw(x, y, 1, 1, '#ffe9b0')) } })
  })
}
/** What stands behind each of them in the picture: their own country, in a few broad strokes. */
const COUNTRY: Record<string, [string[], (k: Kit) => void]> = {
  canyon: [['#f0b46a', '#f7d08a', '#fbe3ac'], (k) => { for (const [x, a, t] of [[0.1, 17, 30], [0.88, 20, 24], [0.6, 9, 15]]) { const X = k.w * x, q = k.h * 0.74; k.r(X - a, q - t, a * 2, t + 9, '#b5603f'); k.r(X - a, q - t, a * 2, 3, '#dc8a55'); k.r(X - a, q - t + 9, a * 2, 2, '#8c4538'); k.r(X + a * 0.4, q - t + 3, a * 0.6, t, '#8c4538') } k.r(0, k.h * 0.74, k.w, k.h, '#c9814a'); k.r(0, k.h * 0.74, k.w, 1, '#eeb070') }],
  shore: [['#5cb8dc', '#8fd8e6', '#d3f2e4'], (k) => { const q = k.h * 0.52; k.r(0, q, k.w, k.h, '#2f86b8'); for (let i = 0; i < 9; i++) for (let x = (i * 7) % 11 - 6; x < k.w; x += 13 + i) k.r(x, q + 1 + i * 3, 5 + i, 1, i % 2 ? '#7fd0e4' : '#1f6a9c'); k.blot(k.w * 0.82, q - 1, 9, 4, '#3f7f7a'); k.r(k.w * 0.8, q - 14, 2, 11, '#f4ead0'); k.r(k.w * 0.8 - 1, q - 16, 4, 3, '#d8503f') }],
  plain: [['#3a4f86', '#6f7fae', '#d9c88a'], (k) => { const q = k.h * 0.7; cloud(k, k.w * 0.72, k.h * 0.3, 40, 14, ['#c9cfe0', '#8890b4', '#565f8c']); for (const [x, y] of [[0, 0], [2, 4], [-1, 8], [3, 12], [1, 16]]) k.r(k.w * 0.8 + x, k.h * 0.34 + y, 2, 5, '#fff2a0'); k.r(0, q, k.w, k.h, '#c79a45'); for (let x = 0; x < k.w; x += 2) k.r(x, q - 1 - ((x * 7) % 4), 1, 5, '#f0d078') }],
  flowers: [['#f7b8c8', '#fbd6cf', '#fdf0d2'], (k) => { for (const [x, y, a] of [[0.08, 0.36, 13], [0.92, 0.3, 15], [0.76, 0.46, 9]]) leaves(k, k.w * x, k.h * y, a, a * 0.8, ['#b34a78', '#e07aa0', '#f7a8c0', '#ffdbe4']); k.r(0, k.h * 0.68, k.w, k.h, '#7fb35c'); for (let i = 0; i < 26; i++) k.r(k.rnd(k.w), k.h * 0.68 + k.rnd(k.h * 0.3), 2, 2, k.one(['#fff', '#ffd23f', '#ff8fb8'])) }],
  marsh: [['#2f3a5c', '#5a5a86', '#9c86a4'], (k) => { k.blot(k.w * 0.8, k.h * 0.2, 8, 8, '#f4ecc8'); k.blot(k.w * 0.8 + 3, k.h * 0.2 - 2, 7, 7, '#454a74'); k.r(0, k.h * 0.66, k.w, k.h, '#33505a'); for (let i = 0; i < 4; i++) k.r(k.rnd(k.w), k.h * 0.7 + i * 4, 18, 1, '#7fa09a'); for (let i = 0; i < 16; i++) { const x = k.rnd(k.w), t = 12 + k.rnd(16); k.r(x, k.h * 0.72 - t, 1, t + 6, '#1f3440'); k.r(x - 1, k.h * 0.72 - t - 2, 2, 5, '#6a4a3a') } }],
  ruins: [['#3b2a66', '#6d4a92', '#c087b0'], (k) => { for (const [x, t] of [[0.08, 40], [0.26, 26], [0.76, 34], [0.94, 46]]) { const X = k.w * x, q = k.h * 0.78; k.r(X - 4, q - t, 8, t, '#8f86b4'); k.r(X - 4, q - t, 2, t, '#c9bedc'); k.r(X + 2, q - t, 2, t, '#5f5688'); k.r(X - 6, q - t, 12, 3, '#b0a5cc') } k.r(0, k.h * 0.78, k.w, k.h, '#5a4c80') }],
  volcano: [['#5a2338', '#a83c3c', '#f08a4a'], (k) => { const X = k.w * 0.72, q = k.h * 0.76; for (let j = 0; j < 34; j++) k.r(X - 5 - j * 0.9, q - 34 + j, 10 + j * 1.8, 1, j < 3 ? '#ffd060' : j % 7 ? '#3a2430' : '#54323a'); for (let j = 0; j < 26; j++) k.r(X + Math.sin(j * 0.4) * 3 + j * 0.12, q - 33 + j, 2, 1, j < 12 ? '#ffc04a' : '#ff7a3a'); k.r(0, q, k.w, k.h, '#2f1e2a') }],
  steel: [['#6f7f92', '#9aa8b0', '#cfd4c8'], (k) => { for (const [x, a, t] of [[0.08, 8, 44], [0.3, 6, 28], [0.72, 7, 36], [0.93, 9, 52]]) { const X = k.w * x, q = k.h * 0.82; k.r(X - a, q - t, a * 2, t, '#4d5a6c'); k.r(X - a, q - t, 2, t, '#8493a4'); for (let y = q - t + 4; y < q - 3; y += 5) for (let i = -a + 3; i < a - 1; i += 4) k.r(X + i, y, 2, 2, (i + y) % 3 < 1 ? '#ffd87a' : '#37424f') } k.r(0, k.h * 0.82, k.w, k.h, '#3a4552') }],
  snow: [['#6fa0d8', '#a9cdec', '#e4f2fa'], (k) => { for (const [x, t] of [[0.2, 34], [0.78, 44], [0.5, 22]]) for (let j = 0; j < t; j++) { const q = k.h * 0.74 - t + j; k.r(k.w * x - j * 0.7, q, j * 0.7, 1, j < t * 0.5 + (j % 3) ? '#ffffff' : '#c6dcf0'); k.r(k.w * x, q, j * 0.7, 1, j < t * 0.4 + (j % 4) ? '#c6dcf0' : '#7fa4cc') } k.r(0, k.h * 0.74, k.w, k.h, '#eef6fc'); k.r(0, k.h * 0.8, k.w, 1, '#c6dcf0') }],
  meadow: [['#6fc0ea', '#aee0f2', '#eaf6dc'], (k) => { cloud(k, k.w * 0.22, k.h * 0.3, 30, 9, ['#ffffff', '#e6f3fb', '#b9d6ea']); for (let x = 0; x < k.w; x++) { const a = 9 + Math.sin(x * 0.09) * 5; k.r(x, k.h * 0.7 - a, 1, a + 2, '#7fb58a') } k.r(0, k.h * 0.7, k.w, k.h, '#6fb552'); leaves(k, k.w * 0.92, k.h * 0.5, 11, 10, ['#2c6a44', '#4a9a4e', '#7cc65c', '#c8ee8a']) }],
  cave: [['#1c1838', '#2c2852', '#46406e'], (k) => { for (let i = 0; i < 9; i++) { const x = k.rnd(k.w), t = 8 + k.rnd(16); for (let j = 0; j < t; j++) k.r(x - (t - j) * 0.14, j, (t - j) * 0.28 + 1, 1, '#15122c') } k.r(0, k.h * 0.78, k.w, k.h, '#2a2648'); for (const [x, t] of [[0.12, 16], [0.2, 10], [0.86, 19]]) for (let j = 0; j < t; j++) k.r(k.w * x - j * 0.2, k.h * 0.8 - t + j, j * 0.4 + 1, 1, j % 4 ? '#7fd8f0' : '#dffaff') }],
  pass: [['#51628c', '#8a93b0', '#c9c3b8'], (k) => { for (const [x, t] of [[0.22, 40], [0.8, 48], [0.55, 24]]) for (let j = 0; j < t; j++) { const q = k.h * 0.8 - t + j; k.r(k.w * x - j * 0.55, q, j * 0.55, 1, j < 9 ? '#f4f6fa' : '#8b8a88'); k.r(k.w * x, q, j * 0.55, 1, j < 7 ? '#c6cfe0' : '#5d6078') } k.r(0, k.h * 0.8, k.w, k.h, '#77765f') }],
  cliff: [['#f2a65a', '#f7c880', '#fce8b8'], (k) => { k.blot(k.w * 0.74, k.h * 0.3, 13, 13, '#fff0b8'); k.blot(k.w * 0.74, k.h * 0.3, 11, 11, '#fffbe0'); for (let i = 0; i < 4; i++) cloud(k, k.w * (0.04 + i * 0.32), k.h * (0.72 + (i % 2) * 0.05), 40, 11, ['#fff7e4', '#f6cfa4', '#d99a86']); k.r(0, k.h * 0.8, k.w, k.h, '#d99a86') }],
}
export const country = (place: string): Painter => painted(place.length * 77, (k) => {
  const [sky, draw] = COUNTRY[place] ?? COUNTRY.cliff; bands(k, 0, k.h * 0.8, sky.flatMap((c, i) => (i < sky.length - 1 ? [c, mix(c, sky[i + 1], 0.5)] : [c]))); draw(k)
  // brushwork, and the dark of old varnish at the edges
  for (let i = 0; i < k.w * 2; i++) k.soft(0.1, () => k.r(k.rnd(k.w), k.rnd(k.h), 3 + k.rnd(5), 1, i % 2 ? '#ffffff' : '#2a1420'))
  for (let i = 0; i < 5; i++) k.soft(0.09, () => { k.r(0, 0, k.w, 5 - i, '#1c0b1c'); k.r(0, k.h - 5 + i, k.w, 5, '#1c0b1c'); k.r(0, 0, 5 - i, k.h, '#1c0b1c'); k.r(k.w - 5 + i, 0, 5, k.h, '#1c0b1c') })
})

// ── the road of a day ──
export const DAY_SKY = 44, DAY_STEP = 22
/** Where each thing stands, its foot, on a road `w` wide: by turns at the left and at the right. */
export const dayStops = (n: number, w: number): [number, number][] => Array.from({ length: n }, (_, i) => [Math.round(w * (i % 2 ? 0.76 : 0.24)), DAY_SKY + 21 + i * DAY_STEP])
export const dayTall = (n: number): number => DAY_SKY + 21 + (n - 1) * DAY_STEP + 24
const GROUND = ['#a8d47c', '#8cc866', '#7dbb58', '#a3b553', '#c79a58', '#a86f70', '#6d5188', '#3f4280', '#2a3068', '#212858']
type Tone = (c: string) => string
/** Each kind of work, as the place on the road it is done at. `c` turns its colours grey when it has not been. */
const PLACE: Record<TripSource, (k: Kit, x: number, y: number, c: Tone, on: boolean) => void> = {
  arbor: (k, x, y, c, on) => {
    k.r(x - 2, y - 9, 4, 9, c('#7a4a30')); k.r(x - 2, y - 9, 1, 9, c('#b07a4a')); k.r(x - 4, y - 1, 8, 1, c('#5a3324'))
    leaves(k, x, y - 13, 12, 7, [c('#2c6a44'), c('#4a9a4e'), c('#7cc65c'), c('#c8ee8a')])
    if (on) for (const [a, b] of [[-9, -12], [-4, -17], [3, -14], [8, -11], [0, -9], [6, -18]]) { k.r(x + a, y + b, 3, 3, '#f0a030'); k.r(x + a, y + b, 1, 1, '#fff0a8') }
    k.r(x + 6, y - 3, 9, 1, c('#c98d55')); k.r(x + 7, y - 2, 1, 3, c('#7a4a30')); k.r(x + 13, y - 2, 1, 3, c('#7a4a30'))
  },
  steps: (k, x, y, c, on) => {
    // a milestone with a boot cut in it, and a flag when there is something to show
    stone(k, x - 2, y, 9, 15, [c('#a9a698'), c('#dcd8c4'), c('#6f6e72')]); for (const [a, b, w, h] of [[-6, -11, 3, 6], [-6, -6, 7, 2], [-6, -4, 8, 1]]) k.r(x + a, y + b, w, h, c('#4d4a56'))
    k.r(x + 9, y - 21, 1, 21, c('#7a4a30')); k.r(x + 9, y - 21, 1, 21, c('#a06a40')); if (on) { k.r(x + 10, y - 21, 8, 6, '#e8503f'); k.r(x + 10, y - 21, 8, 1, '#ff9a7a'); k.r(x + 16, y - 19, 2, 2, '#a8d47c') } else k.r(x + 10, y - 13, 2, 6, c('#9a6a5a'))
    for (const a of [-12, 4]) { k.r(x + a, y - 1, 3, 1, c('#5d9a4a')); k.r(x + a + 1, y - 3, 1, 3, c('#7cc05a')) }
  },
  code: (k, x, y, c, on) => {
    // a tall hut with one great window, and an aerial
    k.r(x - 9, y - 14, 18, 14, c('#5a6a9c')); k.r(x - 9, y - 14, 3, 14, c('#8597c8')); k.r(x + 6, y - 14, 3, 14, c('#3a4675')); k.r(x - 11, y - 17, 22, 3, c('#2f3a66')); k.r(x - 11, y - 17, 22, 1, c('#6f80b8'))
    k.r(x + 5, y - 25, 1, 8, c('#c9d2e4')); k.r(x + 3, y - 23, 5, 1, c('#c9d2e4')); k.r(x + 4, y - 26, 3, 2, on ? '#ff6b5c' : c('#8a90a8'))
    k.r(x - 6, y - 12, 11, 8, c('#20284c')); if (on) { k.r(x - 5, y - 11, 9, 6, '#1f6a7c'); for (const [a, b, w] of [[-4, -10, 4], [-4, -8, 6], [-2, -6, 3], [1, -10, 2]]) k.r(x + a, y + b, w, 1, '#9ffbe0') }
    k.r(x - 1, y - 3, 4, 3, c('#2f3a66'))
  },
  fitness: (k, x, y, c, on) => {
    k.r(x - 12, y - 11, 24, 11, c('#c9553f')); k.r(x - 12, y - 11, 4, 11, c('#ec8a66')); k.r(x + 8, y - 11, 4, 11, c('#8c3036')); k.r(x - 14, y - 14, 28, 3, c('#f0dcb8')); k.r(x - 14, y - 12, 28, 1, c('#b08a6a'))
    // the bar over the door, loaded
    k.r(x - 9, y - 18, 19, 1, c('#d8dee8')); for (const [a, s] of [[-9, 1], [7, 1]] as const) { k.r(x + a, y - 21, 3, 7, c('#39405a')); k.r(x + a, y - 21, s, 7, c('#8b95b0')) } for (const a of [-11, 10]) k.r(x + a, y - 20, 2, 5, c('#5a6480'))
    k.r(x - 3, y - 8, 7, 8, on ? '#ffdf8a' : c('#5a2430')); k.r(x - 3, y - 8, 7, 1, c('#5a2430')); if (on) { k.r(x, y - 8, 1, 8, '#c9553f'); k.r(x - 10, y - 8, 4, 3, '#ffdf8a'); k.r(x + 6, y - 8, 4, 3, '#ffdf8a') } else for (const a of [-10, 6]) k.r(x + a, y - 8, 4, 3, c('#5a2430'))
  },
  chores: (k, x, y, c, on) => {
    // a cottage with its washing out
    k.r(x - 10, y - 10, 17, 10, c('#f0dcb4')); k.r(x + 4, y - 10, 3, 10, c('#c0a078')); for (let j = 0; j < 9; j++) { k.r(x - 2 - j * 1.25, y - 19 + j, 2 + j * 2.5, 1, c(j % 3 ? '#b8503f' : '#dc7a55')) }
    k.r(x + 2, y - 21, 3, 6, c('#8a6a5a')); k.r(x - 8, y - 7, 4, 4, on ? '#ffe08a' : c('#6a6480')); k.r(x - 6, y - 7, 1, 4, c('#7a4a30')); k.r(x - 1, y - 7, 4, 7, c('#7a4a30')); k.r(x + 1, y - 4, 1, 1, c('#ffe08a'))
    k.r(x + 15, y - 11, 1, 11, c('#7a4a30')); k.r(x + 7, y - 9, 8, 1, c('#e8e0d0')); for (const [a, q] of [[8, '#7fc4e8'], [12, '#f7d070']] as const) k.r(x + a, y - 8, 3, on ? 5 : 1, c(q))
  },
  guitar: (k, x, y, c, on) => {
    // a fire, a log, and a guitar against it
    k.blot(x - 4, y - 1, 9, 2, c('#2a2440')); for (const a of [-10, -6, -2, 1]) { k.r(x + a, y - 2, 3, 3, c('#8a8698')); k.r(x + a, y - 2, 3, 1, c('#b8b4c4')) } k.r(x - 8, y - 4, 9, 2, c('#6a3e2a')); if (on) for (const [w, h, q] of [[8, 5, '#e8503f'], [6, 8, '#ff9a3a'], [3, 6, '#ffe27a']] as const) for (let j = 0; j < h; j++) k.r(x - 4 - (w / 2) * (1 - j / h), y - 4 - j, w * (1 - j / h) + 1, 1, q)
    k.r(x + 5, y - 3, 13, 4, c('#7a4a30')); k.r(x + 5, y - 3, 13, 1, c('#b07a4a')); k.blot(x + 10, y - 6, 4, 3, c('#d98a3a')); k.blot(x + 11, y - 10, 3, 2, c('#d98a3a')); k.r(x + 7, y - 8, 2, 4, c('#ffc070')); k.r(x + 10, y - 8, 2, 2, c('#3a1c1c')); for (let j = 0; j < 9; j++) k.r(x + 12 + j * 0.45, y - 12 - j, 2, 1, c('#5a3324')); k.r(x + 15, y - 22, 4, 3, c('#3a1c1c'))
  },
}
/** The road from first light to the stars, with a place on it for each kind of work, lit when it was done. */
export function dayRoad(stops: readonly { id: TripSource; on: boolean }[]): Painter {
  const mid = (k: Kit, y: number) => k.w * (0.5 + Math.sin(((y - DAY_SKY) / DAY_STEP) * Math.PI * 0.5 - 0.7) * 0.035)
  const ground = (k: Kit, y: number) => along((y - DAY_SKY) / (k.h - DAY_SKY), GROUND)
  const paved = (k: Kit, y: number) => { const f = (y - DAY_SKY) / (k.h - DAY_SKY); return mix(ground(k, y), along(f, ['#fff4cc', '#ffeebb', '#f7d9b0', '#c9b2dc', '#9d9ade']), 0.64 - f * 0.3) }
  return painted(311, (k) => {
    const { w, h, r, rnd, one, blot, soft } = k, sky = DAY_SKY, at = dayStops(stops.length, w)
    bands(k, 0, sky, ['#4a5aa8', '#7a74b8', '#b987b4', '#f0a594', '#ffcb8c', '#ffeab0'])
    for (const [d, a] of [[19, 0.14], [14, 0.2], [10, 0.3]]) soft(a, () => blot(w * 0.5, sky - 5, d, d, '#fff0b0')); blot(w * 0.5, sky - 5, 7, 7, '#fff6cf'); blot(w * 0.5 - 1, sky - 6, 5, 5, '#ffffff')
    cloud(k, w * 0.13, sky - 15, 26, 6, ['#ffe9d2', '#f4b6a8', '#c98aae']); cloud(k, w * 0.9, sky - 20, 30, 7, ['#ffe2cc', '#eaa6a8', '#b880ac'])
    for (let x = 0; x < w; x++) { const a = 8 + Math.sin(x * 0.07 + 2) * 4 + Math.sin(x * 0.19) * 1.5; r(x, sky - a, 1, a + 1, '#b98fae'); r(x, sky - a, 1, 1, '#ffd3ae'); const b = 3 + Math.sin(x * 0.11) * 2; r(x, sky - b, 1, b + 2, '#7fa884'); r(x, sky - b, 1, 1, '#d6dc9a') }
    for (let y = sky; y < h; y++) { r(0, y, w, 1, ground(k, y)); if (y % 2) soft(0.3, () => r(rnd(w), y, 4 + rnd(12), 1, mix(ground(k, y), one(['#ffffff', '#1a2050']), 0.22))) }
    // the road, worn pale, broken at its edges; and a path off it to each door
    for (let y = sky + 1; y < h; y++) { const f = (y - sky) / (h - sky), m = mid(k, y), a = 2 + Math.sqrt(f) * 6 - Math.max(0, f - 0.9) * 40, c = paved(k, y); if (a < 1) break; r(m - a - 1, y, a * 2 + 2, 1, mix(ground(k, y), '#2a2050', 0.25)); r(m - a + (rnd(2)), y, a * 2 - rnd(2), 1, c); if (y % 3 === 0) r(m - a + rnd(a * 2), y, 2, 1, mix(c, '#5a4060', 0.25)) }
    at.forEach(([x, y]) => { const m = mid(k, y), d = Math.sign(x - m), c = mix(ground(k, y), paved(k, y), 0.7); for (let q = 0; q < Math.abs(x - m) - 4; q++) r(m + d * q, y + 1 + Math.round(Math.sin(q * 0.2)), 1, 2, c) })
    // tufts and flowers by day, less and less of either
    for (let i = 0; i < w * 1.6; i++) { const x = rnd(w), y = sky + 5 + rnd(h - sky - 8), g = ground(k, y); if (Math.abs(x - mid(k, y)) < 11) continue; r(x, y - 2, 1, 2, mix(g, '#123018', 0.3)); r(x + 1, y - 3, 1, 3, mix(g, '#ffffff', 0.26)); if (i % 6 === 0 && y < sky + (h - sky) * 0.5) { r(x - 2, y - 2, 2, 2, one(['#fff', '#ffd23f', '#ff8fb8'])) } }
    for (const [x, f] of [[0.03, 0.1], [0.98, 0.04], [0.5, 0.97], [0.97, 0.86], [0.02, 0.72]]) { const y = sky + (h - sky) * f, g = ground(k, y); if (Math.abs(x - 0.5) > 0.2) leaves(k, w * x, y, 7, 5, [mix(g, '#0c1e30', 0.55), mix(g, '#123a30', 0.4), mix(g, '#ffffff', 0.08), mix(g, '#ffffff', 0.35)]) }
    stops.forEach(({ id, on }, i) => { const [x, y] = at[i], g = ground(k, y), late = Math.max(0, ((y - sky) / (h - sky) - 0.55) * 0.7), c: Tone = (q) => (on ? mix(q, '#2a2a68', late * 0.7) : mix(mix(q, '#5b6484', 0.55), g, 0.22)); soft(0.28, () => blot(x + 1, y, 14, 2, '#161a3c')); if (on && y > sky + (h - sky) * 0.45) soft(0.16, () => blot(x, y - 5, 21, 13, '#ffd27a')); PLACE[id](k, x, y, c, on) })
  }, (k, t) => {
    const { w, h, raw, soft } = k, sky = DAY_SKY, at = dayStops(stops.length, w)
    for (let i = 0; i < 3; i++) { const x = ((t * 0.5 + i * 11) % (w + 30)) - 10, y = 17 + i * 3 + Math.sin(t * 0.2 + i) * 2; raw(x - 2, y - ((t + i) % 4 < 2 ? 1 : 0), 2, 1, '#4a3a6c'); raw(x + 1, y - ((t + i) % 4 < 2 ? 1 : 0), 2, 1, '#4a3a6c'); raw(x, y, 1, 1, '#4a3a6c') }
    // what is alight, and the smoke off it
    stops.forEach(({ id, on }, i) => {
      if (!on) return; const [x, y] = at[i]
      if (id === 'guitar') { const f = t % 3; raw(x - 5 + f, y - 13 - f, 2, 3, '#ffb84a'); raw(x - 4, y - 8, 2, 4, '#fff0a8'); for (let n = 0; n < 2; n++) { const q = (t * 0.5 + n * 9) % 18; soft(1 - q / 18, () => { raw(x + 17 + Math.sin(q * 0.5) * 2 + n * 2, y - 20 - q * 0.6, 1, 4, '#fff0a8'); raw(x + 15 + Math.sin(q * 0.5) * 2 + n * 2, y - 17 - q * 0.6, 2, 2, '#fff0a8') }) } }
      if (id === 'chores') for (let n = 0; n < 4; n++) { const q = (t * 0.35 + n * 5) % 20; soft(0.5 * (1 - q / 20), () => raw(x + 2 + Math.sin(q * 0.4) * 2, y - 22 - q * 0.5, 3, 2, '#f4ecf4')) }
      if (id === 'code' && t % 9 < 5) raw(x - 1 + (t % 4), y - 8, 1, 1, '#ffffff')
      if (id === 'arbor') { const q = (t * 0.6 + 4) % 26; soft(0.9, () => raw(x + 6 + Math.sin(q * 0.4) * 3, y - 10 + q * 0.4, 2, 1, '#e8f7a0')) }
      if (id === 'fitness' && t % 7 < 4) raw(x - 9 + (t % 7) * 3, y - 18, 3, 1, '#ffffff')
      if (id === 'steps') raw(x + 18, y - 20 + (t % 4 < 2 ? 0 : 1), 1, 3, '#e8503f')
    })
    // fireflies where the night has come
    for (let i = 0; i < 12; i++) { const y = sky + (h - sky) * (0.66 + ((i * 29) % 33) / 100); if ((t + i * 7) % 26 < 16) raw((i * 31 + Math.sin(t * 0.07 + i) * 5 + w) % w, y + Math.sin(t * 0.1 + i * 2) * 3, 1, 1, '#f6ff9a') }
  })
}

// ── the observatory ──
/** The old dome over the ruins, open to the moon; a stand of brass rings in the middle, for whatever is being asked about. `tint` is the light it gives. */
export function observatory(tint: string): Painter {
  const cy = (k: Kit) => k.h - 6 - Math.round(Math.min(56, k.h * 0.44))
  return painted(1717, (k) => {
    const { w, h, r, rnd, one, blot, soft } = k, sill = h - 6, H = h / 0.56, left = Math.round(w * 0.1)
    bands(k, 0, sill, ['#110e2e', '#171440', '#201b56', '#30286f', '#4a3988', '#71509c', '#a269a8', '#d58fae'])
    // the river of stars across it, then the bright ones
    for (let i = 0; i < 520; i++) { const f = rnd(1000) / 1000, x = f * w * 1.1 - 4, y = sill * (0.62 - f * 0.5) + (rnd(100) + rnd(100) - 100) * 0.16 * (H / 260); soft(0.5, () => r(x, y, 1 + rnd(2), 1, one(['#5a4aa0', '#7a68bc', '#4a5ab0', '#a992d8']))) }
    for (let i = 0; i < 110; i++) { const x = rnd(w), y = rnd(sill * 0.8); r(x, y, 1, 1, one(['#fff6d8', '#b9c8ff', '#e4d4ff'])); if (i % 21 === 0) { r(x - 1, y, 3, 1, '#dfe6ff'); r(x, y - 1, 1, 3, '#dfe6ff') } }
    const mx = w * 0.75, my = Math.max(38, h * 0.36)
    for (const [d, a] of [[27, 0.1], [21, 0.14], [16, 0.2]]) soft(a, () => blot(mx, my, d, d, '#d8d0ff')); blot(mx, my, 12, 12, '#f1dcc0'); blot(mx - 1, my - 1, 11, 11, '#fff6d8'); for (const [a, b, s] of [[4, -4, 3], [-4, 3, 2], [5, 4, 2], [-5, -5, 1], [0, 7, 1]]) { blot(mx + a, my + b, s, s, '#e4cfb4'); blot(mx + a + 1, my + b + 1, Math.max(1, s - 1), Math.max(1, s - 1), '#efdfc4') }
    // the country out there: ridges, and what is left of the pillars
    for (let x = 0; x < w; x++) { const a = 20 + Math.sin(x * 0.05) * 6 + Math.sin(x * 0.17) * 2; r(x, sill - a, 1, a, '#6a4f94'); r(x, sill - a, 1, 1, '#c08cb4'); const b = 11 + Math.sin(x * 0.08 + 2) * 4 + ((x * 7) % 3) * 0.6; r(x, sill - b, 1, b, '#3f3270') }
    for (const [x, t] of [[0.2, 22], [0.27, 15], [0.33, 25], [0.7, 18], [0.78, 27]]) { const X = w * x; r(X, sill - t, 4, t, '#2a2156'); r(X, sill - t, 1, t, '#8b6cae'); r(X - 1, sill - t, 6, 2, '#4a3a7c') }
    // the dome itself: ribs of dark iron, a rim of stone, the opening between
    for (let y = 0; y < sill; y++) { const f = y / sill, a = left * (1 + Math.max(0, 0.34 - f) ** 2 * 26); for (const [x0, d] of [[0, 1], [w, -1]] as const) { const e = x0 + d * a; r(Math.min(x0, e), y, a, 1, (y + 2) % 11 ? '#1b1740' : '#0f0c28'); r(e - (d > 0 ? 3 : 0), y, 3, 1, '#3a3270'); r(e - (d > 0 ? 1 : 0), y, 1, 1, '#9584c8') } if (y % 11 === 0) for (let x = 0; x < w; x += 9) if (x < a - 4 || x > w - a + 4) r(x + (y % 2) * 4, y, 1, 11, '#0f0c28') }
    // the telescope, looking at the moon over everybody's head
    { const x0 = w * 0.03, y0 = sill - 2, x1 = w * 0.21, y1 = sill - H * 0.17, N = 54; for (let i = 0; i <= N; i++) { const f = i / N, x = x0 + (x1 - x0) * f, y = y0 + (y1 - y0) * f - 7, a = f > 0.9 ? 7 : f > 0.55 ? 5.5 : 4; const ring = Math.abs(f - 0.55) < 0.03 || f > 0.95 || Math.abs(f - 0.2) < 0.03; r(x - a, y - 1, a * 2, 2, ring ? '#ffe09a' : '#b07a3c'); r(x - a, y - 1, a * 0.8, 2, ring ? '#fff4c8' : '#eebd66'); r(x + a * 0.5, y - 1, a * 0.5, 2, ring ? '#b07a3c' : '#6a4230') } r(x0 + 9, y0 - 14, 3, 16, '#2a2156'); r(x0 + 4, y0 - 3, 14, 4, '#3a3270'); r(x0 + 4, y0 - 3, 14, 1, '#8b7cc4') }
    // the sill, and the dark room below it where the story is told
    r(0, sill, w, 5, '#4a4088'); r(0, sill, w, 1, '#c0a8dc'); r(0, sill + 4, w, 1, '#0d0a24'); for (let x = 5; x < w; x += 19) r(x, sill + 1, 1, 3, '#2f2866')
    // the stand: a foot, a stem, and three rings round nothing
    const x = Math.round(w / 2), y = cy(k), R = 25, foot = sill + 1
    soft(0.4, () => blot(x, foot + 1, 17, 2, '#0a0820')); r(x - 12, foot - 3, 25, 4, '#8a5c30'); r(x - 12, foot - 3, 25, 1, '#ffe09a'); r(x - 8, foot - 6, 17, 3, '#b07a3c'); r(x - 8, foot - 6, 17, 1, '#eebd66'); r(x - 2, y + R, 5, foot - 6 - y - R, '#b07a3c'); r(x - 2, y + R, 1, foot - 6 - y - R, '#ffe09a'); r(x + 2, y + R, 1, foot - 6 - y - R, '#6a4230'); r(x - 4, y + R + 4, 9, 2, '#eebd66')
    for (let i = 0; i < 260; i++) { const q = (i / 260) * Math.PI * 2, X = Math.cos(q), Y = Math.sin(q); r(x + X * R, y + Y * R, 2, 2, X + Y < -0.3 ? '#ffe9ae' : X + Y > 0.7 ? '#7a4c30' : '#c9924a') }
    for (let i = 0; i < 260; i++) { const q = (i / 260) * Math.PI * 2, X = Math.cos(q) * R, Y = Math.sin(q) * R * 0.3; if (Y < 0) r(x + X * 0.94 - Y * 0.5, y + X * 0.34 + Y, 1, 1, '#8a5c38') }
  }, (k, t) => {
    const { w, h, raw, blot, soft } = k, x = Math.round(w / 2), y = cy(k), sill = h - 6, R = 25, p = 1 + Math.sin(t * 0.18) * 0.12
    // the light of the thing, on the rings and along the sill
    for (const [d, a] of [[23, 0.1], [18, 0.13], [14, 0.17]]) soft(a * p, () => blot(x, y, d, d, tint, true))
    soft(0.3 * p, () => raw(x - 30, sill, 61, 1, tint))
    for (let i = 0; i < 130; i++) { const q = (i / 130) * Math.PI, X = Math.cos(q) * R, Y = Math.sin(q) * R * 0.3; raw(x + X * 0.94 - Y * 0.5, y + X * 0.34 + Y, 2, 1, i % 26 === Math.floor(t / 2) % 26 ? '#ffffff' : X < 0 ? '#ffe09a' : '#b07a3c') }
    for (let i = 0; i < 9; i++) { const q = (t * 0.4 + i * 7) % 40; soft(Math.max(0, 0.9 - q / 40), () => raw(x + Math.sin(i * 2.4 + q * 0.06) * (12 + i), y + 18 - q, 1, 1, tint)) }
    for (let i = 0; i < 14; i++) if ((t + i * 11) % 41 < 5) { const a = w * 0.16 + ((i * 47) % Math.round(w * 0.68)), b = 8 + ((i * 31) % Math.round(h * 0.46)); raw(a - 1, b, 3, 1, '#fffce7'); raw(a, b - 1, 1, 3, '#fffce7') }
    const m = t % 160; if (m < 9) for (let i = 0; i < 6; i++) soft(1 - i / 6, () => raw(w * 0.22 + (m * 5 - i * 2), h * 0.14 + (m * 2 - i * 0.8), 2, 1, '#ffffff'))
  })
}

// ── first light ──
/** How far down the picture first light falls: on a short phone the words need more of it. */
const dawnAt = (h: number) => (h < 185 ? 0.82 : 1)
/** The camp with the sun just over the hill: tent, fire, dew. The middle is left for whoever comes to say good morning. */
export const dawn: Painter = painted(606, (k) => {
  const { w, h, r, rnd, one, blot, soft } = k, H = h * dawnAt(h), y = Math.round(H * 0.4), sx = w * 0.5
  bands(k, 0, y, ['#33407e', '#4f4f94', '#7f64a8', '#bb78a6', '#ee9490', '#ffb87c', '#ffdc92'])
  for (let i = 0; i < 26; i++) r(rnd(w), rnd(y * 0.35), 1, 1, i % 3 ? '#aab4ec' : '#fff')
  for (const [d, a] of [[34, 0.12], [26, 0.18], [20, 0.26]]) soft(a, () => blot(sx, y - 8, d, d, '#fff0b0')); blot(sx, y - 8, 14, 14, '#ffeaa0'); blot(sx, y - 8, 12, 12, '#fff8d8')
  for (const [x, q, a] of [[0.16, 0.5, 34], [0.86, 0.36, 40], [0.7, 0.72, 24], [0.05, 0.78, 26]]) cloud(k, w * x, y * q, a, 7, ['#ffe6c8', '#f7ab98', '#b87aa6'])
  for (let x = 0; x < w; x++) { const a = 15 + Math.sin(x * 0.045 + 0.6) * 8 + Math.sin(x * 0.13) * 2; r(x, y - a, 1, a + 2, '#a97ca8'); r(x, y - a, 1, 1, '#ffcaa0'); const b = 6 + Math.sin(x * 0.07 + 3) * 4 + ((x * 5) % 3) * 0.5; r(x, y - b, 1, b + 2, '#5e7a86'); r(x, y - b, 1, 1, '#c9c08e') }
  // the lake, with the sun lying on it
  const bank = Math.round(y + H * 0.07); for (let q = y; q < bank; q++) { r(0, q, w, 1, along((q - y) / (bank - y), ['#f2a88c', '#b98ab0', '#6f86b8'])); const a = 5 + rnd(10); r(sx - a, q, a * 2, 1, q % 2 ? '#fff0b8' : '#ffd890'); for (let i = 0; i < 4; i++) r(rnd(w), q, 4 + rnd(8), 1, one(['#ffd0a8', '#8a90c4'])) }
  for (let x = 0; x < w; x++) { const e = bank + Math.sin(x * 0.07) * 2; r(x, e, 1, h - e, '#7fae5c'); r(x, e, 1, 2, '#d8dc84') }
  for (let q = bank + 4; q < h; q++) { r(0, q, w, 1, along((q - bank) / (h - bank), ['#8fbc62', '#6ca457', '#48805a', '#2f5f58', '#234a54', '#1c3c4c'])); for (let i = 0; i < 5; i++) soft(0.26, () => r(rnd(w), q, 3 + rnd(11), 1, one(['#ffe9a0', '#173a48']))) }
  // low sun through it: long pale strips toward you
  for (let i = 0; i < 9; i++) { const d = (i - 4) * 0.17; for (let q = 0; q < h * 0.26; q++) soft(0.13 * (1 - q / (h * 0.26)), () => r(sx + d * (30 + q * 1.9), bank + 4 + q, 3 + q * 0.12, 1, '#fff2a8')) }
  // pines at both edges, the tent, the ring of stones
  for (const [x, a, s] of [[0.02, 46, 2], [0.13, 30, 1], [0.98, 52, 2], [0.88, 33, 1]] as const) { const X = w * x, foot = bank + 5 + s * 4; r(X - 1, foot - 5, 3, 6, '#4a3040'); for (let j = 0; j < a; j++) { const q = (j % 9) * 0.55 + j * 0.2; r(X - q, foot - a - 2 + j, q * 2 + 1, 1, j % 9 > 6 ? '#1f4a4c' : '#2f6656'); r(x < 0.5 ? X : X - q, foot - a - 2 + j, q * 0.7, 1, j % 9 > 5 ? '#4f8a5e' : '#9cb86a') } }
  const tx = w * 0.13, ty = Math.round(H * 0.525); soft(0.3, () => blot(tx + 2, ty + 1, 21, 3, '#173a48')); for (let j = 0; j < 24; j++) { const a = j * 0.78 + 1; r(tx - a, ty - 24 + j, a * 2, 1, '#c9533f'); r(tx - a, ty - 24 + j, a * 0.5, 1, '#8c3040'); r(tx + a * 0.55, ty - 24 + j, a * 0.45, 1, '#f08a5a'); if (j > 7) r(tx - (j - 7) * 0.36, ty - 24 + j, (j - 7) * 0.72, 1, '#3a2040') } r(tx - 1, ty - 27, 2, 4, '#7a4a30'); r(tx - 19, ty, 38, 1, '#6a2a38')
  const fx = w * 0.85, fy = Math.round(H * 0.53); soft(0.3, () => blot(fx, fy + 1, 12, 2, '#173a48')); for (let i = 0; i < 9; i++) { const q = (i / 9) * Math.PI * 2; r(fx + Math.cos(q) * 9 - 1, fy + Math.sin(q) * 2 - 1, 4, 3, '#8f8ca0'); r(fx + Math.cos(q) * 9 - 1, fy + Math.sin(q) * 2 - 1, 4, 1, '#ffd8b0') } r(fx - 6, fy - 3, 12, 2, '#5a3340'); r(fx - 4, fy - 5, 9, 2, '#7a4a40')
  // wet grass in handfuls, larger the nearer it is, and kept off the middle where the words go; flowers still shut
  for (let i = 0; i < w * 0.95; i++) {
    const f = Math.pow(rnd(1000) / 1000, 0.8), x = rnd(w), q = bank + 9 + f * (h - bank), side = Math.abs(x / w - 0.5) * 2; if (rnd(100) > (f < 0.3 ? 40 + side * 60 : side * side * 110)) continue
    const n = 2 + f * 6, c = f > 0.5 ? ['#1a3f4a', '#2f6656', '#4f8a5e'] : ['#4a8a50', '#7fb35c', '#c8dc84']
    for (let j = -2; j <= 2; j++) { const t = n - Math.abs(j) * (0.6 + f); for (let y = 0; y < t; y++) r(x + j * (1 + f) + (j * y) / 7, q - y, 1, 1, c[y > t - 2 ? 2 : y > t * 0.4 ? 1 : 0]) }
    if (i % 7 === 0 && f < 0.3) { r(x - 1, q - n - 2, 3, 2, one(['#ffb0c8', '#fff0a8', '#e8dcff'])); r(x - 1, q - n - 2, 1, 1, '#ffffff') } else if (i % 5 === 0) r(x, q - n, 1, 1, '#fff8d8')
  }
}, (k, t) => {
  const { w, h, raw, soft } = k, H = h * dawnAt(h), y = Math.round(H * 0.4), sx = w * 0.5
  // its rays go round, slowly
  for (let n = 0; n < 8; n++) { const q = Math.PI + ((n + 0.5) / 8) * Math.PI + Math.sin(t * 0.03) * 0.08; for (let j = 0; j < 13; j++) { const d = 19 + j * 3.4; soft(0.28 * (1 - j / 13), () => raw(sx + Math.cos(q) * d - 1, y - 8 + Math.sin(q) * d, 3 + j * 0.3, 3, '#fff2b0')) } }
  for (let i = 0; i < 9; i++) if ((t + i * 3) % 7 < 4) raw(sx - 12 + ((i * 7) % 25), y + 2 + ((i * 5) % Math.max(1, Math.round(h * 0.06))), 4, 1, '#ffffff')
  const fx = w * 0.85, fy = H * 0.53; if (t % 5 < 3) raw(fx - 2 + (t % 3), fy - 4, 2, 1, '#ff9a4a'); raw(fx + 1, fy - 3, 1, 1, '#ffd36a'); for (let n = 0; n < 6; n++) { const q = (t * 0.4 + n * 6) % 36; soft(0.42 * (1 - q / 36), () => raw(fx - 1 + Math.sin(q * 0.25 + n) * 3 + q * 0.12, fy - 7 - q * 1.1, 3 + q * 0.06, 2, '#fbe6e0')) }
  for (let i = 0; i < 4; i++) { const x = ((t * 0.7 + i * 9) % (w + 40)) - 12, q = h * 0.17 + i * 4 - (i % 2) * 7, up = (t + i * 2) % 6 < 3 ? 1 : 0; raw(x - 2, q - up, 2, 1, '#4a3a6c'); raw(x + 1, q - up, 2, 1, '#4a3a6c'); raw(x, q, 1, 1, '#4a3a6c') }
  for (let i = 0; i < 10; i++) if ((t * 2 + i * 13) % 47 < 6) { const x = (i * 37) % w, q = h * 0.6 + ((i * 53) % Math.round(h * 0.36)); raw(x - 1, q, 3, 1, '#fffbe0'); raw(x, q - 1, 1, 3, '#fffbe0') }
})

// ── the Professor's bench ──
/** Three glass bells on a steel bench; the first has its lamp on. */
export const bells: Painter = painted(424, (k) => {
  const { w, h, r, blot, soft } = k, top = h - 9
  for (let y = 0; y < h; y++) r(0, y, w, 1, along(y / h, ['#2a4650', '#30525c', '#284650']))
  for (let x = 6; x < w; x += 12) soft(0.3, () => r(x, 0, 1, top, '#1c343e')); for (let y = 7; y < top; y += 11) soft(0.3, () => r(0, y, w, 1, '#1c343e'))
  r(0, top, w, 9, '#7d949c'); r(0, top, w, 1, '#d6e6e6'); r(0, top + 3, w, 1, '#5c7079'); r(0, top + 4, w, 5, '#3c5059')
  for (let i = 0; i < 3; i++) {
    const x = Math.round(w * ((i + 0.5) / 3)), a = 14, on = i === 0, t = 30
    if (on) { for (let j = 0; j < top; j++) soft(0.12, () => r(x - 5 - j * 0.36, j, 10 + j * 0.72, 1, '#fff0b0')); r(x - 5, 0, 11, 2, '#ffe7a6'); r(x - 4, 2, 9, 1, '#fffbe0') } else { r(x - 5, 0, 11, 2, '#4a5f68') }
    soft(0.35, () => blot(x, top + 1, 17, 1, '#16282f')); r(x - 16, top - 3, 33, 3, on ? '#d9a441' : '#5c7079'); r(x - 16, top - 3, 33, 1, on ? '#ffe7a6' : '#93a9b4')
    for (let j = 0; j < t; j++) { const f = j < 13 ? Math.sqrt(1 - ((13 - j) / 13) ** 2) : 1, q = a * f, Y = top - 3 - t + j; soft(on ? 0.2 : 0.12, () => r(x - q, Y, q * 2 + 1, 1, '#dffbff')); r(x - q, Y, 1, 1, on ? '#f4ffff' : '#9fbcc4'); r(x + q, Y, 1, 1, on ? '#a9d6dc' : '#6f8d97') }
    r(x - 3, top - 4 - t, 7, 1, on ? '#f4ffff' : '#9fbcc4'); r(x - 1, top - 7 - t, 3, 3, on ? '#d9a441' : '#6f8d97'); for (let j = 0; j < 13; j++) soft(on ? 0.7 : 0.35, () => r(x - a + 3 + (j < 4 ? 3 - j : 0) * 0.8, top - t + 3 + j, 2, 1, '#ffffff'))
  }
})
