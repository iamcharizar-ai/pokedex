// The rest of a turn, as movement: a guard, a blow and what it weighed, healing, what goes up and down, what ails them, falling and coming in.
// Each takes the figure it happens to. None of them knows or decides what it was worth.
import { play, type Sound } from '../../lib/sfx.ts'
import type { Status } from '../../../core/moves.ts'
import { blaze, bolt, clamp, disc, dot, GOLD, GREY, GUARD, hump, inE, lerp, line, MEND, orb, outE, part, poly, puff, rampOf, ring, rnd, spikes, spray, stamp, STORM, type G, type P, type Ramp } from './pen.ts'
import { HEAVY, LIGHT, TRICKS, TYPES, type Shot } from './moves.ts'
import { calm, dim, flatOf, flick, type Show, type Snap } from './show.ts'

type Fig = HTMLElement | null
const DUST: Ramp = ['#fffaf0', '#efe2c8', '#cdb994', '#9a8464', '#5a4a3a']

// ── a move ──
/** Everything a move needs to know about where it goes. `grand`: from a giant. */
export function aimed(s: Show, me: Fig, you: Fig, who: 0 | 1, type: string, grand = false, wide = false): Shot | null {
  const a = s.snap(me), b = s.snap(you), d = who === 0 ? 1 : -1
  if (!a || !b) return null
  const from = { x: a.mid.x + d * a.w * 0.36, y: a.mid.y - d * a.h * (d > 0 ? 0.16 : -0.02) - (d > 0 ? 0 : 4) }
  return { s, me, you, a, b, d, from, to: wide ? { x: b.mid.x + d * 40, y: b.mid.y - d * 20 } : { x: b.mid.x, y: b.mid.y }, z: grand ? 1.28 : Math.min(1.2, 0.86 + s.w / 1300), c: rampOf(type) }
}
/** From the word to the touch. When it is going to miss, they are not there any more. */
export async function cast(x: Shot | null, type: string, heavy: boolean, trick?: string, miss = false): Promise<void> {
  if (!x) return
  if (trick) { const f = TRICKS[trick]; play('trick'); if (f) await f(x); return }
  play((heavy ? `${type}!` : type) as Sound)
  if (miss) void x.s.move(heavy ? HEAVY : LIGHT, (p) => { const q = outE(part(p, 0.55, 0.9)); x.s.pose(x.you, { x: -x.d * 24 * q, y: -6 * hump(q), turn: -x.d * 5 * q }) }).then(() => x.s.move(260, (p) => x.s.pose(x.you, { x: -x.d * 24 * (1 - outE(p)) }))).then(() => x.s.pose(x.you, null))
  await (TYPES[type] ?? TYPES.Normal)[heavy ? 'heavy' : 'light'][0](x)
}
/** What the blow is worth, for the eye: `share` is how much of all its health it took. */
export interface Weight { heavy: boolean; eff: number; crit: boolean; share: number }
export async function lands(x: Shot | null, type: string, w: Weight): Promise<void> {
  if (!x) return
  const { s } = x, strong = w.eff > 1, weak = w.eff < 1
  if (w.eff === 0) { play('miss'); void s.play(420, (g, p) => { ring(g, x.b.mid.x, x.b.mid.y, 12 + 26 * outE(p), 1, GREY[2]) }); await s.move(300, (p) => s.pose(x.you, { bright: 1 - 0.35 * hump(p), x: -x.d * 2 * hump(p) })); s.pose(x.you, null); return }
  play(strong || w.crit ? 'hit-super' : weak ? 'hit-weak' : w.heavy ? 'hit-heavy' : 'hit-light')
  if (weak) { // it skids off them: a dull ring and a few chips
    void s.play(320, (g, p) => { if (p < 0.4) spikes(g, x.to.x, x.to.y, 11 * outE(p * 4) * x.z, 5, 0.5, GREY); ring(g, x.to.x, x.to.y, 18 * outE(p), 2, GREY[2]); spray(g, x.to.x, x.to.y, p, 6, 24, GREY, { art: 'grit', fall: 30 }) })
  } else { s.ahead = w.heavy ? 90 : 60; (TYPES[type] ?? TYPES.Normal)[w.heavy ? 'heavy' : 'light'][1](x); s.ahead = 0 }
  const far = (weak ? 3 : w.heavy ? 13 : 7) * (strong ? 1.35 : 1)
  if (strong || w.crit) { // one frame of a comic: ink, lines running out from where it struck, and them, white
    void s.play(120, (g) => { dim(g, s.w, s.h, x.c[4], 0.86); for (let i = 0; i < 26; i++) { const a = (i / 26) * 6.283 + rnd(i) * 0.16, r = 40 + rnd(i + 3) * 26, e = 300, h = 0.03 + rnd(i + 9) * 0.05; poly(g, [{ x: x.to.x + Math.cos(a) * r, y: x.to.y + Math.sin(a) * r }, { x: x.to.x + Math.cos(a - h) * e, y: x.to.y + Math.sin(a - h) * e }, { x: x.to.x + Math.cos(a + h) * e, y: x.to.y + Math.sin(a + h) * e }], i % 3 ? x.c[1] : x.c[0]) } }, { back: true })
    void s.play(w.heavy ? 560 : 440, (g, p) => { ring(g, x.to.x, x.to.y, 58 * outE(p) * x.z, 5 * (1 - p), GOLD[0]); spray(g, x.to.x, x.to.y, p, 10, 66, GOLD, { art: 'star', seed: 40, fall: 14 }) }, { wait: 60 })
  }
  s.pose(x.you, weak ? { bright: 1.5, x: x.d * 2 } : { flat: 'white', x: x.d * far * 0.3 })
  await s.move(34, () => undefined)
  s.stop(weak ? 0 : strong || w.crit ? 90 : w.heavy ? 80 : 60, x.you)
  if (!weak) s.shake(clamp(0.8 + w.share * 9 + (w.heavy ? 1.2 : 0), 0, 7), w.heavy ? 420 : 260)
  const ms = weak ? 230 : w.heavy ? 380 : 270
  await s.move(ms, (p) => { const q = outE(p * 3.2) * (1 - inE(part(p, 0.32, 1))); s.pose(x.you, { x: x.d * far * q, y: -x.d * far * 0.35 * q, turn: x.d * (w.heavy ? 7 : 3) * q * (weak ? 0.3 : 1), flat: !weak && (p < 0.12 || (w.heavy && p > 0.2 && p < 0.3)) ? 'white' : undefined, bright: 1 + 0.6 * (1 - part(p, 0.12, 0.5)) }) })
  s.pose(x.you, null)
}
export function missed(s: Show, you: Fig, who: 0 | 1): void { const b = s.snap(you); play('miss'); if (b) void s.play(380, (g, p) => { for (let i = 0; i < 3; i++) { const q = part(p, i * 0.1, 0.7 + i * 0.1), y = b.mid.y - 12 + i * 12, d = who === 0 ? 1 : -1; if (q > 0 && q < 1) { line(g, { x: b.mid.x - d * 26 + d * 60 * outE(q), y: y - d * 20 * q }, { x: b.mid.x - d * 26 + d * 60 * inE(q), y: y - d * 20 * inE(q) }, 3, GREY[4]); line(g, { x: b.mid.x - d * 26 + d * 60 * outE(q), y: y - d * 20 * q }, { x: b.mid.x - d * 26 + d * 60 * inE(q), y: y - d * 20 * inE(q) }, 1, GREY[0]) } } }) }

// ── the guard ──
/** A wall of light on the side the blow will come from: plates in a curve, and a gleam that runs along them. */
function shield(g: G, b: Snap, d: number, up: number, t: number, c: Ramp, hot = 0): void {
  if (up <= 0.02) return
  const r = Math.max(b.w, b.h) * 0.5 + 17, at = { x: b.mid.x, y: b.mid.y }, mid = d > 0 ? -0.62 : 2.52, n = 7, half = 1.12 * up, gleam = ((t / 520) % 1.6) * n - 2
  const plate = (i: number, r0: number, r1: number, pad: number): P[] => { const a0 = mid - half + ((i + pad) / n) * half * 2, a1 = mid - half + ((i + 1 - pad) / n) * half * 2, e: P[] = []; for (const [q, a] of [[r0, a0], [r1, a0], [r1 + 2, (a0 + a1) / 2], [r1, a1], [r0, a1], [r0 + 1, (a0 + a1) / 2]]) e.push({ x: at.x + Math.cos(a) * q, y: at.y + Math.sin(a) * q * 0.94 }); return e }
  for (let i = 0; i < n; i++) {
    const thick = 9 + 3 * hump((i + 0.5) / n), lit = hot > 0 || Math.abs(i - gleam) < 0.8
    poly(g, plate(i, r - thick / 2 - 2, r + thick / 2 + 2, 0), c[4]); poly(g, plate(i, r - thick / 2, r + thick / 2, 0.07), lit ? c[0] : c[2]); poly(g, plate(i, r - thick / 2, r - thick / 2 + 3, 0.07), lit ? c[1] : c[3]); poly(g, plate(i, r + thick / 2 - 3, r + thick / 2, 0.07), lit ? c[0] : c[1])
  }
}
export async function guards(s: Show, me: Fig, who: 0 | 1, storm = false): Promise<void> {
  const b = s.snap(me), d = who === 0 ? 1 : -1, c = storm ? STORM : GUARD
  play('guard')
  if (!b) return
  void s.move(420, (p) => s.pose(me, { sy: 1 - 0.07 * hump(p * 0.9), sx: 1 + 0.04 * hump(p * 0.9) })).then(() => s.pose(me, null))
  await s.play(420, (g, p, t) => { shield(g, b, d, outE(part(p, 0, 0.35)), t, c, p > 0.32 && p < 0.55 ? 1 : 0); ring(g, b.foot.x, b.foot.y, (b.w * 0.5 + 12) * outE(p), 3 * (1 - p), c[1], (b.w * 0.14 + 4) * outE(p)) })
  s.keep(`guard${who}`, (g, _p, t) => shield(g, b, d, 1, t, c))
}
/** It holds. Whoever put everything into the blow is thrown back, wide open. `x` is the blow. */
export async function blocks(x: Shot | null, me: Fig, you: Fig, s: Show, who: 0 | 1, heavy: boolean): Promise<void> {
  s.drop(`guard${who}`); play('block')
  const b = s.snap(me), o = s.snap(you), d = who === 0 ? 1 : -1
  if (!b || !o) return
  const r = Math.max(b.w, b.h) * 0.5 + 19, at = { x: b.mid.x + d * r * 0.81, y: b.mid.y - d * r * 0.55 }, c = x?.c ?? GUARD
  void s.play(heavy ? 620 : 420, (g, p, t) => { const end = part(p, 0.4, 0.8); if (end < 1) shield(g, b, d, 1 - inE(end) * 0.3, t, GUARD, p < 0.24 ? 1 : 0); if (p < 0.3) spikes(g, at.x + d * 5, at.y, (heavy ? 32 : 18) * outE(p * 5), 7, 0.4, GUARD); ring(g, at.x, at.y, (heavy ? 54 : 30) * outE(p), 4 * (1 - p), GUARD[0]); spray(g, at.x + d * 6, at.y, p, heavy ? 18 : 9, heavy ? 58 : 34, c, { fall: 34 }); if (heavy) spray(g, at.x, at.y, p, 8, 46, GUARD, { art: 'shard', seed: 30, fall: 30 }) })
  await s.move(34, () => undefined); s.stop(heavy ? 90 : 60)
  s.shake(heavy ? 3.4 : 1.4, 260)
  if (!heavy) { await s.move(240, (p) => s.pose(me, { x: -d * 5 * hump(p) })); s.pose(me, null); return }
  play('open')
  void s.move(300, (p) => s.pose(me, { x: -d * 7 * hump(p) })).then(() => s.pose(me, null))
  // it is flung back, lands off balance, and reels
  void s.play(900, (g, p, t) => { if (p > 0.24) for (let i = 0; i < 3; i++) { const a = t / 130 + i * 2.09; stamp(g, 'star', o.mid.x + d * 14 + Math.cos(a) * 20, o.t - 5 + Math.sin(a) * 5, GOLD) } if (p > 0.22 && p < 0.6) for (let i = 0; i < 4; i++) puff(g, o.foot.x + d * (8 + i * 9), o.foot.y, 5, part(p, 0.22, 0.6), DUST) })
  await s.move(620, (p) => { const q = outE(part(p, 0, 0.36)), back = inE(part(p, 0.7, 1)), away = 22 * q * (1 - back); s.pose(you, { x: d * away, y: -d * away * 0.3 - 12 * hump(part(p, 0, 0.36)), turn: d * 17 * q * (1 - back) + Math.sin(p * 22) * 3 * q * (1 - back), flat: p < 0.08 ? 'white' : undefined }) })
  s.pose(you, null)
}

// ── better and worse ──
export async function mends(s: Show, me: Fig): Promise<void> {
  const b = s.snap(me)
  play('heal')
  if (!b) return
  void s.play(640, (g, p) => { const a = hump(p); for (let i = 0; i < 9; i++) { const u = i / 8 - 0.5, h = (b.h * 1.15 + rnd(i) * 26) * a; dot(g, b.mid.x + u * b.w * 1.2 - 3, b.foot.y - h, 6, h, MEND[i % 2 ? 3 : 2]); dot(g, b.mid.x + u * b.w * 1.2 - 1, b.foot.y - h * 0.9, 2, h * 0.9, MEND[1]) } }, { back: true })
  void s.play(720, (g, p) => { ring(g, b.foot.x, lerp(b.foot.y, b.t, outE(p)), b.w * 0.56 + 6, 2, MEND[1], b.w * 0.15 + 2, 'under'); for (let i = 0; i < 9; i++) { const q = part(p, rnd(i) * 0.4, 0.55 + rnd(i) * 0.45); if (q > 0 && q < 1) stamp(g, 'plus', b.mid.x + (rnd(i + 3) - 0.5) * b.w * 1.2, b.foot.y - q * (b.h + 16), MEND) } })
  await s.move(400, (p) => s.pose(me, { bright: 1 + 0.55 * hump(p), sy: 1 + 0.04 * hump(p) })); s.pose(me, null)
}
const STAT: Ramp[] = [['#fff6e0', '#ffc36b', '#ff7a2e', '#c23a1c', '#4a0f14'], GUARD, ['#fbffe0', '#e2f56a', '#9ccf2a', '#4d8a1a', '#1c3a10']]
export async function shifts(s: Show, me: Fig, by: readonly number[]): Promise<void> {
  const b = s.snap(me), up = by.some((n) => n > 0), which = by.flatMap((n, i) => (n ? [i] : [])), many = Math.max(...by.map(Math.abs)) > 1
  play(up ? 'up' : 'down')
  if (!b || !which.length) return
  const cols = many ? 6 : 4
  void s.play(560, (g, p) => { for (let i = 0; i < cols; i++) for (let j = 0; j < 2; j++) { const q = part(p, j * 0.2 + rnd(i) * 0.16, 0.62 + j * 0.2 + rnd(i) * 0.16), c = STAT[which[i % which.length]]; if (q <= 0 || q >= 1) continue; const x = b.mid.x + ((i + 0.5) / cols - 0.5) * b.w * 1.15, run = b.h * 0.9 + 12, y = up ? b.foot.y - 4 - run * outE(q) : b.t - 6 + run * outE(q); stamp(g, up ? 'up' : 'down', x, y, c); dot(g, x - 1, up ? y + 5 : y - 5 - 8 * (1 - q), 3, 8 * (1 - q), c[2]) } })
  if (up) void s.play(420, (g, p) => ring(g, b.foot.x, b.foot.y, (b.w * 0.5 + 16) * (1 - outE(p) * 0.5), 3, STAT[which[0]][2], (b.w * 0.13 + 6) * (1 - outE(p) * 0.5)), { back: true })
  await s.move(420, (p) => s.pose(me, up ? { sy: 1 + 0.08 * hump(p), sx: 1 - 0.03 * hump(p), bright: 1 + 0.35 * hump(p) } : { sy: 1 - 0.08 * hump(p), sx: 1 + 0.04 * hump(p), bright: 1 - 0.3 * hump(p) })); s.pose(me, null)
}
/** What ails it, as it takes hold (`soft`: as it gnaws, at the end of a turn). */
export async function ails(s: Show, me: Fig, st: Status, soft = false): Promise<void> {
  const b = s.snap(me), ms = soft ? 360 : 520
  play(st)
  if (!b) return
  const F = rampOf('Fire'), E = rampOf('Electric'), V = rampOf('Poison'), Z: Ramp = ['#ffffff', '#cfdcff', '#8fa6e8', '#5266b8', '#1c2350']
  void s.play(ms + 180, (g, p, t) => {
    const gold = (i: number): number => (i * 0.618034 + 0.13) % 1
    if (st === 'burn') { if (!soft) blaze(g, b.foot.x, b.foot.y + 4, b.w * 0.42, b.h * 0.42 * hump(p), t, F, 6); for (let i = 0; i < (soft ? 6 : 9); i++) { const q = part(p, (i / 9) * 0.45, 0.5 + (i / 9) * 0.5); if (q > 0 && q < 1) stamp(g, flick(t + i * 37, 60) ? 'flame' : 'flame2', b.mid.x + (gold(i) - 0.5) * b.w * 1.05, b.foot.y - 4 - q * b.h * 0.85, F) } }
    if (st === 'par') for (let i = 0; i < 5; i++) if (flick(t + i * 47, 55)) { const q = Math.floor(t / 80) + i * 7, x = b.mid.x + (rnd(q) - 0.5) * b.w, y = b.mid.y + (rnd(q + 1) - 0.5) * b.h; bolt(g, { x, y }, { x: x + (rnd(q + 2) - 0.5) * 34, y: y + (rnd(q + 3) - 0.5) * 30 }, q, 1, E) }
    if (st === 'psn') for (let i = 0; i < (soft ? 7 : 12); i++) { const q = part(p, (i / 12) * 0.45, 0.5 + (i / 12) * 0.5), r = 1.5 + 3.4 * q; if (q <= 0 || q >= 1) continue; const x = b.mid.x + (gold(i) - 0.5) * b.w * 1.1, y = b.foot.y - q * b.h; if (q > 0.86) ring(g, x, y, r + 2, 1, V[1]); else { disc(g, x, y, r + 1, V[4]); disc(g, x, y, r, V[2]); dot(g, x - 1, y - 2, 2, 1, V[0]) } }
    if (st === 'slp') for (let i = 0; i < 3; i++) { const q = part(p, i * 0.2, 0.6 + i * 0.2); if (q > 0 && q < 1) stamp(g, 'zed', b.mid.x + 8 + q * 22 + Math.sin(q * 7 + i) * 3, b.t + 6 - q * 26, Z) }
  })
  await s.move(ms, (p) => s.pose(me, st === 'par' ? { x: flick(p * ms, 40) ? 1 : -1, bright: 1 + 0.3 * hump(p) } : st === 'slp' ? { sy: 1 - 0.07 * outE(p), bright: 1 - 0.18 * hump(p) } : { x: Math.round(Math.sin(p * 26) * 2 * (1 - p)), hue: p > 0.06 && p < 0.86 ? (st === 'psn' ? 'sepia(0.75) hue-rotate(232deg) saturate(1.9)' : 'sepia(0.7) hue-rotate(-18deg) saturate(2.4)') : undefined })); s.pose(me, null)
}
export async function shivers(s: Show, me: Fig): Promise<void> { const b = s.snap(me); play('down'); if (b) void s.play(420, (g, p) => { for (let i = 0; i < 3; i++) stamp(g, 'drop', b.mid.x + (i - 1) * 13 + (i - 1) * 9 * p, b.t - 2 - 9 * hump(p) + 6 * p, rampOf('Water')) }); await s.move(360, (p) => s.pose(me, { x: flick(p * 360, 36) ? 1 : -1 })); s.pose(me, null) }
export async function wakes(s: Show, me: Fig): Promise<void> { const b = s.snap(me); play('wake'); if (b) void s.play(360, (g, p) => { for (let i = 0; i < 5; i++) { const a = -2.6 + i * 0.52, r = 12 + 12 * outE(p); line(g, { x: b.mid.x + Math.cos(a) * r, y: b.t + 4 + Math.sin(a) * r }, { x: b.mid.x + Math.cos(a) * (r + 7 * (1 - p)), y: b.t + 4 + Math.sin(a) * (r + 7 * (1 - p)) }, 2, GOLD[i % 2]) } }); await s.move(260, (p) => s.pose(me, { y: -8 * hump(p), sy: 1 + 0.06 * hump(p) })); s.pose(me, null) }
/** It has nothing left: it sinks onto its feet, and a gold ring says it can be caught now. */
export async function wearsOut(s: Show, me: Fig): Promise<void> {
  const b = s.snap(me)
  play('worn')
  if (!b) return
  void s.play(900, (g, p) => { for (let i = 0; i < 2; i++) { const q = part(p, i * 0.24, 0.7 + i * 0.3); if (q > 0 && q < 1) ring(g, b.foot.x, b.foot.y, (b.w * 0.5 + 34) * (1 - outE(q)) + b.w * 0.42, 3, GOLD[i], ((b.w * 0.5 + 34) * (1 - outE(q)) + b.w * 0.42) * 0.28) } for (let i = 0; i < 3; i++) { const q = part(p, i * 0.18, 0.5 + i * 0.18); if (q > 0 && q < 1) stamp(g, 'drop', b.mid.x - 14 + i * 14, b.t + 2 + q * 14, rampOf('Water')) } })
  await s.move(520, (p) => s.pose(me, { sy: 1 - 0.09 * outE(p) + Math.sin(p * 18) * 0.015, bright: 1 - 0.12 * outE(p) })); s.pose(me, null)
}
/** Down through the ground it stood on, a hop of dust, and nobody there. */
export async function falls(s: Show, me: Fig): Promise<void> {
  const b = s.snap(me)
  play('faint')
  if (b) { await s.move(150, (p) => s.pose(me, { flat: flick(p * 150, 40) ? 'white' : undefined, x: flick(p * 150, 30) ? 1 : -1 })); void s.play(620, (g, p) => { for (let i = 0; i < 8; i++) { const k = i % 2 ? 1 : -1; puff(g, b.foot.x + k * (6 + rnd(i) * b.w * 0.6 * outE(p)), b.foot.y - rnd(i + 3) * 8 * p, 7, p + rnd(i + 5) * 0.12, DUST) } ring(g, b.foot.x, b.foot.y, (b.w * 0.5 + 18) * outE(p), 3 * (1 - p), DUST[0], (b.w * 0.14 + 5) * outE(p)) }, { wait: 170 }); await s.move(380, (p) => s.pose(me, { y: (b.h + 4) * inE(p) * 1.02, sink: inE(p) * 1.02, sy: 1 + 0.1 * p })) }
  gone(me, true); s.pose(me, null)
}
/** Off the field: kept so while the next is chosen, and its shadow with it. */
export const gone = (me: Fig, off: boolean): void => { const at = me?.closest<HTMLElement>('.stand'); if (at) at.style.opacity = off ? '0' : '' }

/** The number a blow comes to, thrown up from where it struck. */
export const tally = (s: Show, host: Fig, me: Fig, text: string, cls = ''): void => { const b = s.snap(me); if (!b) return; const big = cls === 'super' ? 1.5 : 1.3; s.ahead = 60; void s.label(host, text, { x: b.mid.x, y: Math.max(18, b.mid.y - 6) }, `fx-num ${cls}`, 860, (p) => ({ x: 0, y: -24 * outE(p * 2.4) - 5 * part(p, 0.7, 1), s: p < 0.1 ? 0.5 + p * 10 * (big - 0.5) : p < 0.24 ? lerp(big, 1, part(p, 0.1, 0.24)) : p > 0.9 ? 1 - part(p, 0.9, 1) * 0.6 : 1 })); s.ahead = 0 }
/** A name, large, over a great moment. */
export const title = (s: Show, host: Fig, text: string, sub: string, c: Ramp, ms = 1500): void => {
  if (!host || calm()) return
  const t = document.createElement('div'); t.className = 'fx-title'; t.style.setProperty('--a', c[2]); t.style.setProperty('--b', c[4]); t.style.setProperty('--h', c[1])
  const a = document.createElement('small'), b = document.createElement('b'); a.textContent = sub; b.textContent = text; t.append(a, b); host.append(t)
  s.onShut(() => t.remove())
  void s.move(ms, (p) => { const q = outE(part(p, 0, 0.14)), z = inE(part(p, 0.9, 1)); t.style.translate = `${Math.round((1 - q) * -60 + z * 60)}% 0`; t.style.opacity = String(Math.round(Math.min(q * 1.4, 1 - z) * 5) / 5) }).then(() => t.remove())
}
/** The shape of it in one colour, thickened by a pixel all round: an edge of light when it lies behind. */
export function halo(g: G, b: Snap, c: string, n: number, dx = 0, dy = 0): void { const f = flatOf(b, c); for (const [x, y] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, -1]]) g.drawImage(f, Math.round(b.px + dx + x * n), Math.round(b.py + dy + y * n)) }
/** The den's wall: panels of storm going up in front of it, or one of them breaking. */
export async function wall(s: Show, foe: Fig, up: boolean, left: number): Promise<void> {
  const b = s.snap(foe)
  if (!b) return
  if (up) { play('guard'); void s.play(760, (g, p) => { for (let i = 0; i < 5; i++) { const q = outE(part(p, i * 0.07, 0.3 + i * 0.07)) * (1 - inE(part(p, 0.72, 1))), x = b.mid.x + (i - 2) * (b.w * 0.24), y = b.foot.y + 5 - Math.abs(i - 2) * 2, h = b.h * 0.42 * q, w = b.w * 0.1; if (h < 2) continue; const f = (o: number): P[] => [{ x: x - w - o, y: y - h * 0.86 - o }, { x, y: y - h - o * 1.5 }, { x: x + w + o, y: y - h * 0.86 - o }, { x: x + w + o, y: y + o }, { x: x - w - o, y: y + o }]; poly(g, f(2), STORM[4]); poly(g, f(1), STORM[0]); poly(g, f(-1), p > 0.3 && p < 0.42 ? STORM[0] : STORM[2]); poly(g, f(-1).map((c, j) => (j === 2 || j === 3 ? { x: x - 1, y: c.y } : c)), STORM[1]) } }); await s.wait(520); return }
  play(left === 0 ? 'burst' : 'block'); void s.play(left === 0 ? 700 : 420, (g, p) => { spray(g, b.mid.x, b.foot.y - b.h * 0.24, p, left === 0 ? 30 : 12, left === 0 ? 84 : 44, STORM, { art: 'shard', fall: 60, up: 14 }); ring(g, b.mid.x, b.foot.y - b.h * 0.24, (left === 0 ? 74 : 34) * outE(p), 4 * (1 - p), STORM[0]) })
  if (left === 0) { s.shake(4, 360); await s.move(420, (p) => s.pose(foe, { x: 9 * hump(p), turn: 5 * Math.sin(p * 9) * (1 - p), flat: p < 0.1 ? 'white' : undefined })); s.pose(foe, null) }
}
export { orb }
