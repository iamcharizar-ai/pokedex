// The Pike and the Pyramid where you choose: three doors and what comes from under them, and three ways down through the stone. The rooms are
// scenes/halls.ts's own, seen closer; only what the way chosen lights up is painted each frame.
import { ARENA_WAY, type Hint } from '../../core/halls.ts'
import { mix, type Ctx } from '../screens/stage.ts'
import { painted, type Kit, type Painter } from './scenes/kit.ts'
import { blocks, flame, goldRib, PIKE, pikeDoor, SAND, scales, sign } from './scenes/halls.ts'
import { glow, line, poly } from './scenes/high.ts'

const HINT_C: Record<Hint, string> = { light: '#ffc766', steps: '#1a0f2b', draught: '#9fd8ee', glint: '#fff3a8' }
/** Where the floor starts, and the doors in it: as the buttons over them are laid out (Halls.tsx). */
const FOOT = 0.84, WIDE = 0.29
const door = (k: Kit, i: number) => ({ x: k.w * (ARENA_WAY[i] + WIDE / 2), a: (k.w * WIDE) / 2 - 4, top: k.h * 0.37 })
/** The way chosen now, for the half that moves. */
let chosen: number | null = null
const kept = new Map<string, Painter>()
function show(key: string, make: () => Painter, g: Ctx, w: number, h: number, t: number): void {
  let p = kept.get(key)
  if (!p) kept.set(key, (p = make()))
  const s = { x: 0, y: 0, rx: 1, ry: 1 }
  p(g, { w, h, k: 3, dark: 0, warm: 0, lay: { w, h, horizon: Math.round(h * FOOT), foe: s, me: s } }, t)
}

// ── the Pike ────────────────────────────────────────────────────────────────
const pikeRoom = (round: number, hints: readonly Hint[] | null): Painter => painted(411 + round, (k) => {
  const { w, h, y, r, blot } = k, dim = 0.06 + round * 0.055, g = PIKE.gold, m = w / 2
  scales(k, y + 1, 8, dim, -h * 0.05)
  r(0, 0, w, 3, g[2]); r(0, 0, w, 1, g[0]); r(0, 3, w, 2, '#160c28')
  // its belly, plate after plate, to where you stand
  for (let q = y, n = 0; q < h; n++) { const T = 3 + n * 1.5; for (let x = 0; x < w; x += 2) { const e = (x / w - 0.5) * 2, z = q + (1 - e * e) * T * 0.5; r(x, z, 2, T + 2, Math.abs(e) > 0.86 ? '#6a4e8c' : n % 2 ? '#a58878' : '#b89a86'); r(x, z, 2, 1, Math.abs(e) > 0.86 ? '#8a6cb0' : '#ecd9b0'); r(x, z + T - 1, 2, 2, '#4a3462') } q += Math.round(T) }
  r(0, y - 1, w, 2, '#160c28')
  if (!hints) {
    // the last hall: its own mouth, open, with somebody stood in it
    const R = Math.min(w * 0.4, h * 0.5), top = y - R * 1.28
    for (let q = Math.round(top); q <= y; q++) { const f = (q - top) / (y - top), a = R * Math.sqrt(Math.max(0, Math.min(1, 1 - (1 - Math.min(1, f * 1.35)) ** 2))); r(m - a - 6, q, a * 2 + 12, 1, g[2]); r(m - a - 6, q, a, 1, f < 0.12 ? g[0] : g[1]); r(m + a + 3, q, 3, 1, g[3]); r(m - a - 2, q, a * 2 + 4, 1, '#8a2f56'); r(m - a - 1, q, 2, 1, '#e0708a'); r(m - a, q, a * 2, 1, mix('#4a1838', '#12081c', Math.min(1, f * 1.5))) }
    for (const s of [0.72, 0.5, 0.3]) k.soft(0.25, () => blot(m, y - R * 0.34, R * s, R * s * 0.8, '#7a2f6a'))
    glow(k, m, y - R * 0.3, R * 0.6, R * 0.55, '#7affb0', 0.05)
    for (const s of [-1, 1]) { for (let i = 0; i < R * 0.52; i++) { const e = i / (R * 0.52), a = (1 - e ** 1.5) * R * 0.1; r(m + s * R * 0.5 - a - s * e * 3, top + R * 0.14 + i, a * 2, 1, '#e8dcc6'); r(m + s * R * 0.5 - a - s * e * 3, top + R * 0.14 + i, a, 1, '#ffffff'); r(m + s * R * 0.5 + a * 0.5 - s * e * 3, top + R * 0.14 + i, a * 0.5, 1, '#a893b0') } const x = m + s * R * 0.62, q = top - R * 0.02; poly(k, [[x - s * R * 0.24, q + R * 0.06], [x, q - R * 0.16], [x + s * R * 0.24, q - R * 0.12], [x + s * R * 0.12, q + R * 0.08]], g[1]); blot(x, q - R * 0.03, R * 0.1, R * 0.07, '#ff5a3a', true); k.raw(x - 1, q - R * 0.09, 2, R * 0.12, '#1a0f30') }
    for (const f of [0.045, 0.955]) { goldRib(k, w * f, 0, y, 3); const x = w * f + (f < 0.5 ? 8 : -8), q = h * 0.32; glow(k, x, q - 4, 14, 14, '#6affa0', 0.07); r(x - 5, q, 10, 2, g[0]); r(x - 4, q + 2, 8, 2, g[2]); r(x - 2, q + 4, 4, 2, g[3]) }
    return
  }
  for (const f of [0.012, 0.345, 0.655, 0.988]) goldRib(k, w * f, 0, y, 2.5)
  hints.forEach((hint, i) => {
    const d = door(k, i); pikeDoor(k, d.x, d.top, y, d.a, '#3a2350')
    // what is true of it, seen under the door
    r(d.x - d.a, y - 2, d.a * 2, 2, hint === 'light' ? HINT_C.light : '#0d0716')
    if (hint === 'light') for (let j = 0; j < 9; j++) k.soft(0.34 - j * 0.033, () => k.raw(d.x - d.a - j * 0.8, y + j, d.a * 2 + j * 1.6, 1, HINT_C.light))
  })
}, (k, t) => {
  const { h, y, r, raw } = k
  if (!hints) { for (const f of [0.045, 0.955]) flame(k, k.w * f + (f < 0.5 ? 8 : -8), h * 0.32, 1.2, t, ['#1f9a5a', '#4fe08a', '#d6ffb8']); return }
  hints.forEach((hint, i) => {
    const d = door(k, i), s = d.a / 26, c = HINT_C[hint], q = d.top + (y - d.top) * 0.58, left = d.x - d.a, wide = d.a * 2
    if (chosen === i) {
      k.soft(0.26 + 0.06 * Math.sin(t * 0.4), () => { k.blot(d.x, y + 4, d.a * 1.35, 5, '#ffe27a', true); k.blot(d.x, y + 3, d.a * 0.9, 3, '#fff6c4', true) })
      for (let j = Math.round(d.top) + 1; j < y; j++) { const low = d.a * 0.62, z = j >= d.top + low ? d.a : Math.sqrt(Math.max(0, 1 - ((d.top + low - j) / low) ** 2)) * d.a; raw(d.x - z - 3, j, 2, 1, '#fff6c4'); raw(d.x + z + 2, j, 2, 1, '#ffe27a') }
      for (const e of [-1, 1]) raw(d.x + e * 5 * s - 1.5 * s, q - 3 * s, Math.max(2, 3.4 * s), Math.max(2, 2.6 * s), '#ff5a3a')
    }
    if (hint === 'light') { const f = Math.sin(t * 0.5 + i); if (f > 0) k.soft(0.16 * f, () => raw(left - 3, y, wide + 6, 5, c)) }
    if (hint === 'steps') { r(left + ((t >> 1) % Math.max(1, Math.round(wide - 7))), y - 2, 6, 2, '#6d5490'); for (let j = 0; j < 3; j++) k.soft(j === (t >> 2) % 3 ? 0.95 : 0.45, () => { r(left + 3 + (j * wide) / 3.2, y + 4 + (j % 2) * 4, 5, 2, c); r(left + 4 + (j * wide) / 3.2, y + 2 + (j % 2) * 4, 3, 1, c) }) }
    if (hint === 'draught') for (let j = 0; j < 5; j++) { const e = (t * 2 + j * 13) % 34; k.soft(Math.max(0, 1 - e / 34), () => { raw(left + (j * wide) / 5 + e * 0.3, y + 1 + (j % 3) * 4 - e * 0.2, 7, 1, c); raw(left + (j * wide) / 5 + e * 0.3 + 6, y + (j % 3) * 4 - e * 0.2, 2, 1, c) }) }
    if (hint === 'glint') for (let j = 0; j < 4; j++) { const e = (t + j * 5) % 16; if (e < 5) { const a = left + 4 + ((j * 17) % Math.max(1, Math.round(wide - 8))), b = y + 2 + (j % 3) * 4; raw(a, b - 2, 1, 5, c); raw(a - 2, b, 5, 1, c); raw(a, b, 1, 1, '#ffffff') } }
  })
})
export function paintPike(g: Ctx, w: number, h: number, t: number, round: number, way: number | null, hints: readonly Hint[] | null): void { chosen = way; show(`pike${round}${hints?.join() ?? ''}`, () => pikeRoom(round, hints), g, w, h, t) }

// ── the Pyramid ─────────────────────────────────────────────────────────────
/** the torches of each way: two, one, none. That is what choosing is. */
const lit = (k: Kit, last: boolean): [number, number, number][] => { if (last) return [[k.w * 0.1, k.h * 0.42, 1.2], [k.w * 0.9, k.h * 0.42, 1.2]]; const [a, b] = [door(k, 0), door(k, 1)]; return [[a.x - a.a - 1, k.h * 0.5, 0.8], [a.x + a.a + 1, k.h * 0.5, 0.8], [b.x + b.a + 1, k.h * 0.5, 0.8]] }
const pyramidRoom = (round: number, last: boolean): Painter => painted(431 + round, (k) => {
  const { w, h, y, r, blot, rnd } = k, dim = 0.02 + round * 0.055, T = (c: string, f = 0) => mix(c, '#1a0f1c', Math.min(1, dim * 1.2 + f)), L = lit(k, last), m = w / 2
  blocks(k, y + 1, 22, 9, dim, L, false)
  // a sign for every floor, lit as far as you have come
  r(0, 5, w, 13, T('#1f4a6a')); r(0, 4, w, 1, T(SAND[0])); r(0, 18, w, 1, T(SAND[0])); for (let i = 0; i < 7; i++) { const on = i <= round; sign(k, m - 45 + i * 14, 9, i * 3 + 1, on ? '#ffd86a' : T('#5f8fa0'), on ? '#8a5a1c' : T('#143448')) }
  for (let q = y; q < h; q++) r(0, q, w, 1, T(q - y < 2 ? SAND[4] : SAND[2], 0.06)); for (let q = y + 2, n = 0; q < h; n++) { const D = 4 + n * 3; r(0, q, w, 1, T(SAND[4], 0.05)); r(0, q + 1, w, 1, T(SAND[1], 0.08)); for (let i = -4; i <= 4; i++) { const x = m + (i + (n % 2) * 0.5) * (17 + n * 4); r(x, q, 1, D, T(SAND[4], 0.05)) } q += D }
  for (const [f, a] of [[0.05, 17], [0.62, 13], [0.97, 20]] as const) { blot(w * f, h - 3, a, 4, T(SAND[1])); blot(w * f - 2, h - 5, a * 0.7, 2, T(SAND[0])) }
  const steps = (x: number, a: number, top: number, seen: number, dark: number): void => {
    const H = y - top, N = 9
    r(x - a - 4, top - 5, a * 2 + 9, 5, T(SAND[1], dark)); r(x - a - 4, top - 5, a * 2 + 9, 1, T(SAND[0], dark)); r(x - a - 4, top - 1, a * 2 + 9, 1, T(SAND[4], dark)); r(x - a - 3, top, 3, H, T(SAND[1], dark)); r(x - a - 3, top, 1, H, T(SAND[0], dark)); r(x + a + 1, top, 3, H, T(SAND[3], dark)); r(x - a, top, a * 2 + 1, H + 1, '#0c0710')
    // passage after passage, each a step further down, as far as the light goes
    for (let i = 0; i < N; i++) { const f = i / N, z = a * (1 - f * 0.62), q0 = top + H * f * 0.36, q1 = y - H * f * 0.44, c = (s: string) => mix(T(s), '#0c0710', Math.min(1, i / (seen * 1.15))); if (i > seen) break; r(x - z, q0, z * 2 + 1, q1 - q0, c(SAND[3])); r(x - z, q0, z * 0.24, q1 - q0, c(SAND[4])); r(x + z * 0.78, q0, z * 0.24, q1 - q0, c(SAND[2])); r(x - z, q1 - 4, z * 2 + 1, 4, c(SAND[2])); r(x - z, q1 - 4, z * 2 + 1, 1, c(SAND[0])); r(x - z, q0, z * 2 + 1, 1, c(SAND[4])) }
    const e = 0.72; if (seen < N) { const z = a * (1 - (seen / N) * 0.62); k.soft(e, () => r(x - z * 0.9, top + H * (seen / N) * 0.36, z * 1.8, H * (1 - (seen / N) * 0.8), '#0c0710')) }
  }
  if (last) {
    const a = Math.min(w * 0.28, h * 0.32), top = h * 0.3; steps(m, a, top, 5, 0); blot(m, top - 6, 6, 5, '#e8553a'); blot(m - 1, top - 8, 3, 2, '#ffb07a')
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) poly(k, [[m + s * 7, top - 8 + i * 2], [m + s * (a + 6 - i * 6), top - 11 + i * 3], [m + s * (a + 2 - i * 6), top - 8 + i * 3], [m + s * 7, top - 6 + i * 2]], T(i % 2 ? '#2f7a8c' : '#ffd86a'))
  } else [0, 1, 2].forEach((i) => { const d = door(k, i); steps(d.x, d.a - 2, d.top + 2, [9, 5, 1.6][i], [0, 0.08, 0.2][i]); if (i === 2) for (let n = 0; n < 4; n++) line(k, d.x - d.a + 2 + rnd(8), d.top - 4, d.x - d.a + 6 + rnd(20), d.top - 1, T(SAND[4], 0.2)) })
  for (const [x, q, s] of L) { glow(k, x, q - 3, 24 * s, 24 * s, '#ff9a3c', 0.06); r(x - 1.5 * s, q, 3 * s, 9 * s, SAND[4]); r(x - 4 * s, q, 8 * s, 2, '#ffd86a'); r(x - 3 * s, q + 2, 6 * s, 2, '#8a5a24') }
}, (k, t) => {
  const { y, h, raw } = k
  if (chosen !== null && !last) { const d = door(k, chosen), a = d.a - 2, top = d.top - 3; k.soft(0.12 + 0.04 * Math.sin(t * 0.4), () => k.blot(d.x, y + 4, a * 1.7, 6, '#ffe27a', true)); raw(d.x - a - 4, top, a * 2 + 9, 2, '#fff6c4'); raw(d.x - a - 4, top, 2, y - top, '#fff6c4'); raw(d.x + a + 3, top, 2, y - top, '#ffe27a') }
  for (const [x, q, s] of lit(k, last)) flame(k, x, q - 1, s, t)
  if (last) return
  // in the dark one, somebody opens their eyes
  const d = door(k, 2); if (t % 40 < 34) { const e = t % 80 < 40 ? -4 : 3, q = d.top + (y - d.top) * 0.4; raw(d.x - 3 + e, q, 2, 2, '#ffcf4a'); raw(d.x + 3 + e, q, 2, 2, '#ffcf4a') }
  // and something down there shines, now and then
  for (const i of [1, 2]) if ((t + i * 9) % 22 < 4) { const z = door(k, i), a = z.x + z.a * 0.4, b = y - 6; raw(a, b - 2, 1, 5, '#fff7c9'); raw(a - 2, b, 5, 1, '#fff7c9') }
  for (let i = 0; i < 10; i++) { const x = (i * 37 + t * 0.3) % k.w, q = (i * 41 - t * 0.25 + 9999) % h; k.soft(0.45, () => raw(x, q, 1, 1, '#ffd89a')) }
})
export function paintPyramid(g: Ctx, w: number, h: number, t: number, round: number, way: number | null, last: boolean): void { chosen = way; show(`pyramid${round}${last}`, () => pyramidRoom(round, last), g, w, h, t) }
