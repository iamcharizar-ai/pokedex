// The two great changes in a fight. Both keep to one rule: nothing is ever drawn over the Pokemon. The light gathers behind it, thin lines pass in front of it,
// it turns to a shape of light itself, and the new one is there. `swap` puts the new form in the scene; it happens whether or not anything here is seen.
import { cut, play } from '../../lib/sfx.ts'
import { bolt, clamp, disc, dot, hump, inE, lerp, line, outE, part, poly, puff, rampOf, ring, rnd, spray, stamp, STORM, type G, type P, type Ramp } from './pen.ts'
import { halo, title } from './beats.ts'
import { calm, dim, flatOf, flick, settled, type Show, type Snap } from './show.ts'

type Fig = HTMLElement | null
export interface Rise { s: Show; host: Fig; fig: () => Fig; types: string[]; name: string; swap: () => void }
/** Two colours of light for its two types; one type has gold beside it. */
const two = (types: string[]): [Ramp, Ramp] => [rampOf(types[0]), types[1] && types[1] !== types[0] ? rampOf(types[1]) : ['#fffde8', '#ffe98a', '#ffc63a', '#d18a12', '#4d2f08']]
/** Bands of light turning slowly behind somebody. */
const rays = (g: G, at: P, r0: number, r1: number, turn: number, n: number, a: string, b: string): void => { for (let i = 0; i < n; i++) { const m = (i / n) * 6.283 + turn, h = (6.283 / n) * 0.27; poly(g, [{ x: at.x + Math.cos(m - h * 0.5) * r0, y: at.y + Math.sin(m - h * 0.5) * r0 }, { x: at.x + Math.cos(m - h) * r1, y: at.y + Math.sin(m - h) * r1 }, { x: at.x + Math.cos(m + h) * r1, y: at.y + Math.sin(m + h) * r1 }, { x: at.x + Math.cos(m + h * 0.5) * r0, y: at.y + Math.sin(m + h * 0.5) * r0 }], i % 2 ? a : b) } }
// A moving picture can only be copied at its first frame. So while its shape is being drawn on, or has an edge of light, the copy stands in for it and the
// figure itself is hidden: two frames of it are never seen at once.
/** The copy: in its colours, and white from the feet up to `white` (0 to 1) of its height. `k`: its size, from the feet. */
function stood(g: G, b: Snap, white: number, dx = 0, dy = 0, k = 1): void {
  const w = b.pic.width, h = b.pic.height, x = Math.round(b.foot.x - (b.foot.x - b.px) * k + dx), y = Math.round(b.foot.y - (b.foot.y - b.py) * k + dy), cut = Math.round(h * (1 - clamp(white)))
  if (cut > 0) g.drawImage(b.pic, 0, 0, w, cut, x, y, Math.round(w * k), Math.round(cut * k))
  if (cut < h) g.drawImage(flatOf(b, '#ffffff'), 0, cut, w, h - cut, x, y + Math.round(cut * k), Math.round(w * k), Math.round((h - cut) * k))
}
/** ...with a bright line where the white ends. */
const wiped = (g: G, b: Snap, p: number, edge: string): void => { stood(g, b, 1 - p); const y = Math.floor(b.pic.height * p); g.fillStyle = edge; for (const [x, q] of b.dots) if (q >= y && q < y + 2) g.fillRect(b.px + x, b.py + q, 1, 1) }

/** Mega Evolution: the stone's light answers from the trainer's side and winds up round it, the world goes dark, a held breath, and it is another. */
export async function mega(o: Rise): Promise<void> {
  const { s, host, types, name, swap } = o, me = o.fig(), b = s.snap(me)
  if (!b || (calm() && !s.manual)) { play('mega'); swap(); await s.wait(300); return }
  s.mark('rise', true)
  const [A, B] = two(types), at = { ...b.mid }, hand = { x: Math.max(8, b.l - 18), y: s.h + 6 }, wide = b.w * 0.62 + 10
  play('mega')
  s.keep('mega', (g, _p, t) => {
    dim(g, s.w, s.h, '#0c0a2c', Math.min(0.84, t / 420)); const q = part(t, 300, 1500)
    if (q > 0) { rays(g, at, wide * 0.7, wide * 0.7 + 190 * outE(q), t / 1900, 14, A[4], B[4]); for (let i = 3; i > 0; i--) disc(g, at.x, at.y, (wide * 0.6 + i * 9 + Math.sin(t / 60 + i) * 2) * q, i === 3 ? A[4] : i === 2 ? B[3] : A[3]) }
  }, true)
  // two threads of light climb from the hand and wind round it: behind, and only a thread of them in front
  const thread = (g: G, t: number, front: boolean): void => { for (const [k, c] of [[0, A], [1, B]] as const) { const head = clamp(t / 1150); for (let i = 0; i < 150; i++) { const u = head * 1.06 - i * 0.0062; if (u <= 0 || u > 1) continue; let x: number, y: number, z: number; if (u < 0.3) { const q = u / 0.3; x = lerp(hand.x, b.foot.x - wide * (k ? -1 : 1) * q, q) + Math.sin(q * 5 + k * 3) * 6 * (1 - q); y = lerp(hand.y, b.foot.y + 3, q); z = 1 } else { const q = (u - 0.3) / 0.7, a = q * 13 + k * Math.PI + Math.PI; x = at.x + Math.cos(a) * wide * (1 - q * 0.3); y = lerp(b.foot.y + 3, b.t - 12, q) + Math.sin(a) * 9; z = Math.sin(a) } if (z > 0 !== front) continue; const w = Math.max(1, Math.round(4 - i / 44)); if (front && u > 0.3) { dot(g, x, y, 2, 1, c[1]); if (i < 5) stamp(g, 'glint', x, y, c); continue } dot(g, x - 1, y - 1, w + 2, w + 2, c[4]); dot(g, x, y, w, w, i % 5 < 2 ? '#ffffff' : c[i % 2 ? 1 : 2]) } } }
  void s.play(1640, (g, _p, t) => thread(g, t, false), { back: true }); void s.play(1640, (g, _p, t) => thread(g, t, true))
  // an edge of its two colours grows round it, and white climbs it
  let white = 0, dx = 0, dy = 0, k = 1
  s.pose(me, { hide: true }); s.keep('it', (g) => stood(g, b, white, dx, dy, k))
  void s.play(1500, (g, _p, t) => { const n = Math.round(3 * part(t, 380, 1400)); if (n) { halo(g, b, A[2], n, dx - 1, dy); halo(g, b, B[2], Math.max(1, n - 1), dx + 1, dy - 1); halo(g, b, '#ffffff', 1, dx, dy) } }, { back: true })
  await s.move(1500, (p) => { white = outE(part(p, 0.28, 0.86)); dy = -Math.round(3 * outE(part(p, 0.3, 0.8))); dx = p > 0.62 && flick(p * 1500, 34) ? 1 : 0 })
  // everything it drew in, at once
  play('gather')
  void s.play(400, (g, p) => { for (let i = 0; i < 40; i++) { const a = i * 2.39996, q = part(p, rnd(i) * 0.4, 0.6 + rnd(i) * 0.4), d = (1 - q * q) * (70 + rnd(i + 3) * 70) + wide * 0.4; if (q > 0 && q < 1) line(g, { x: at.x + Math.cos(a) * d, y: at.y + Math.sin(a) * d }, { x: at.x + Math.cos(a) * (d + 9), y: at.y + Math.sin(a) * (d + 9) }, 1 + (i % 2), i % 3 ? A[1] : B[1]) } }, { back: true })
  await s.move(400, (p) => { white = 1; dx = 0; k = 1 - 0.13 * outE(p) })
  s.stop(110); await s.move(20, () => undefined)
  // and it is another
  s.mark('swap', true); s.pose(me, null); swap()
  const { el, b: n0 } = await settled(s, o.fig, b), n = n0 ?? b
  let shown = 0, big = 1.12
  s.keep('it', (g) => (shown > 0 ? wiped(g, n, shown, A[1]) : stood(g, n, 1, 0, 0, big)))
  at.x = n.mid.x; at.y = n.mid.y
  s.keep('mega', (g, _p, t) => { const end = 1 - part(t, 1250, 1700), r = n.w * 0.5; dim(g, s.w, s.h, '#0c0a2c', 0.84 * end); if (end <= 0) return; const L = 60 + 360 * outE(t / 260); rays(g, at, 8, L * (0.4 + 0.6 * end), t / 1500, 14, B[3], B[4]); rays(g, at, 8, L * 0.6 * end, t / 1500 + 0.22, 14, A[2], A[1]); const k = 1 - part(t, 240, 700); if (k > 0) { disc(g, at.x, at.y, (r + 22) * k, A[1]); disc(g, at.x, at.y, (r + 12) * k, '#ffffff') } if (shown < 1) { halo(g, n, A[2], 2); halo(g, n, '#ffffff', 1) } }, true)
  cut('mega'); cut('gather'); play('mega-now'); s.shake(5, 420)
  title(s, host, name, 'Mega Evolution', A, 1650)
  void s.play(1100, (g, p) => { for (let i = 0; i < 3; i++) { const q = part(p, i * 0.08, 0.5 + i * 0.12); if (q > 0 && q < 1) { const r = n.w * 0.68 + 130 * outE(q); ring(g, at.x, at.y, r, 4 * (1 - q) + 1, i % 2 ? B[1] : A[1], r * 0.8) } } for (let i = 0; i < 34; i++) { const q = part(p, 0, 0.5 + rnd(i) * 0.5), a = i * 2.39996, d = n.w * 0.42 + outE(q) * (50 + rnd(i + 2) * 70); if (q <= 0 || q >= 1) continue; const c = i % 2 ? A : B, x = at.x + Math.cos(a) * d, y = at.y + Math.sin(a) * d * 0.86 + q * q * 20; if (i % 3 === 0) stamp(g, 'glint', x, y, c); else { const z = q < 0.5 ? 3 : 2; dot(g, x - 1, y - 1, z + 2, z + 2, c[4]); dot(g, x, y, z, z, c[1]) } } })
  await s.move(220, (p) => { big = 1 + 0.12 * (1 - outE(p)) })
  await s.move(420, (p) => { shown = Math.max(0.01, p) })
  s.mark('swap', false); s.drop('it')
  await s.move(300, (p) => s.pose(el, { y: -5 * hump(p), sy: 1 + 0.05 * hump(p) })); s.pose(el, null)
  await s.wait(840); s.drop('mega'); s.mark('rise', false)
}

/** A cloud of the storm, one of those that hang over a giant. */
const cloud = (g: G, x: number, y: number, r: number, c = STORM): void => { for (const [k, o] of [[4, 2], [3, 0.6]] as const) { disc(g, x - r * 0.8, y + r * 0.2, r * 0.6 + o, c[k], r * 0.4 + o); disc(g, x + r * 0.8, y + r * 0.16, r * 0.66 + o, c[k], r * 0.44 + o); disc(g, x, y - r * 0.1, r * 0.86 + o, c[k], r * 0.6 + o) } disc(g, x - r * 0.2, y - r * 0.24, r * 0.66, c[2], r * 0.36); disc(g, x - r * 0.34, y - r * 0.38, r * 0.36, c[1], r * 0.15); disc(g, x + r * 0.76, y, r * 0.4, c[2], r * 0.2) }
/** Dynamax: the storm comes down to it, and it grows, in three great steps that each shake the ground. */
export async function giant(o: Rise): Promise<void> {
  const { s, host, name, swap } = o, me = o.fig(), b = s.snap(me), c = STORM
  if (!b || (calm() && !s.manual)) { play('giant'); swap(); await s.wait(300); return }
  play('giant'); s.mark('rise', true)
  let tall = b.h, wide = b.w, foot = b.foot
  const storm = (g: G, t: number, end: number): void => { dim(g, s.w, s.h, '#24041f', 0.78 * outE(t / 500) * end); const q = outE(part(t, 100, 900)); for (let i = 0; i < 9; i++) { const a = i * 0.698 + t / 620, r = lerp(s.w * 0.9, wide * 0.5 + 22, q), z = Math.sin(a); if (z > 0.2) continue; cloud(g, foot.x + Math.cos(a) * r, lerp(-16, foot.y - tall - 6, q) + z * 9, 11 + (i % 3) * 4) } if (flick(t, 90) && Math.floor(t / 90) % 5 < 2 && end > 0.5) { const k = Math.floor(t / 90); bolt(g, { x: rnd(k) * s.w, y: -4 }, { x: rnd(k + 1) * s.w, y: s.h * 0.4 }, k, 2, c, 2) } for (let i = 0; i < 26; i++) { const u = (t / 620 + rnd(i)) % 1, x = foot.x + (rnd(i + 4) - 0.5) * (wide + 70); line(g, { x, y: foot.y - u * (tall + 60) }, { x, y: foot.y - u * (tall + 60) - 9 }, 1 + (i % 2), c[1 + (i % 3)]) } }
  s.keep('storm', (g, _p, t) => storm(g, t, 1), true)
  // red light runs up it from the ground
  await s.move(760, (p) => s.pose(me, { bright: 1 + 0.5 * p, x: p > 0.4 && flick(p * 760, 40) ? 1 : 0, flat: p > 0.7 && flick(p * 760, 60) ? 'storm' : undefined }))
  let edge = 1
  void s.play(1700, (g, _p, t) => { ring(g, foot.x, foot.y, wide * 0.6 * edge + 10 + ((t / 9) % 30), 2, c[1], (wide * 0.6 * edge + 10 + ((t / 9) % 30)) * 0.28) }, { back: true })
  // small, and larger, and back, and larger still
  const steps = [1, 1.3, 1.16, 1.55, 1.38, 1.9]
  for (let i = 0; i < 5; i++) {
    const grows = steps[i + 1] > steps[i]
    if (grows) { play('grow', i * 2); s.shake(2 + i, 220); const e = steps[i + 1]; void s.play(380, (g, p) => { for (let j = 0; j < 8; j++) puff(g, foot.x + (j % 2 ? 1 : -1) * (wide * 0.4 * e + 26 * outE(p) * rnd(j + i)), foot.y + 2 - rnd(j) * 7 * p, 6 + i, p + rnd(j + 3) * 0.1, c) }) }
    await s.move(300, (p) => { const k = lerp(steps[i], steps[i + 1], outE(p / 0.57)); edge = k; s.pose(me, { sx: k, sy: k, flat: flick(p * 300, 75) === grows ? 'white' : 'storm' }) })
  }
  s.pose(me, { sx: 1.9, sy: 1.9, flat: 'white' }); s.stop(120); await s.move(40, () => undefined)
  s.mark('swap', true); s.pose(me, null)
  // held for as long as the new picture takes to come: the old shape, at the size it had reached
  s.keep('it', (g) => stood(g, b, 1, 0, 0, 1.9)); swap()
  const { b: n0 } = await settled(s, o.fig, b), n = n0 ?? b
  let shown = 0
  s.keep('it', (g) => (shown > 0 ? wiped(g, n, shown, c[1]) : stood(g, n, 1)))
  tall = n.h; wide = n.w; foot = n.foot
  cut('giant'); play('giant-now'); s.shake(7, 620)
  title(s, host, name, 'Dynamax', c, 1500)
  void s.play(900, (g, p) => { const r = 40 + 330 * outE(p * 1.4); rays(g, n.mid, 10, r * (1 - inE(p)), p, 18, c[2], c[1]); if (shown < 1) { halo(g, n, c[2], 3); halo(g, n, '#ffffff', 1) } }, { back: true })
  void s.play(900, (g, p) => { for (let i = 0; i < 3; i++) { const q = part(p, i * 0.1, 0.56 + i * 0.12); if (q > 0 && q < 1) ring(g, n.foot.x, n.foot.y, n.w * 0.4 + 130 * outE(q), 5 * (1 - q) + 1, c[i % 2], (n.w * 0.4 + 130 * outE(q)) * 0.24) } for (let i = 0; i < 14; i++) puff(g, n.foot.x + (i % 2 ? 1 : -1) * (n.w * 0.3 + 70 * outE(p) * rnd(i)), n.foot.y - rnd(i + 2) * 18 * p, 9, p + rnd(i + 5) * 0.12, c); spray(g, n.mid.x, n.mid.y, p, 16, 110, c, { art: 'shard', fall: 40 }) })
  await s.move(170, () => undefined); await s.move(420, (p) => { shown = Math.max(0.01, p) })
  s.mark('swap', false); s.drop('it')
  await s.wait(700); s.keep('storm-end', (g, _p, t) => storm(g, 2000 + t, 1 - part(t, 0, 420)), true); s.drop('storm'); await s.wait(420); s.drop('storm-end'); s.mark('rise', false)
}
/** Itself again: what it was carrying leaves it upward. */
export async function settles(s: Show, fig: () => Fig, c: Ramp, swap: () => void): Promise<void> {
  const me = fig(), b = s.snap(me)
  play('down')
  if (!b || (calm() && !s.manual)) { swap(); return }
  await s.move(200, (p) => s.pose(me, { flat: flick(p * 200, 50) ? 'white' : undefined, bright: 1 + p })); s.pose(me, { flat: 'white' })
  void s.play(520, (g, p) => { for (let i = 0; i < 26; i++) { const q = part(p, rnd(i) * 0.4, 0.6 + rnd(i) * 0.4); if (q > 0 && q < 1) { const x = b.mid.x + (rnd(i + 3) - 0.5) * b.w, y = b.foot.y - rnd(i + 8) * b.h - q * 46, z = q < 0.5 ? 3 : 2; dot(g, x - 1, y - 1, z + 2, z + 2, c[4]); dot(g, x, y, z, z, c[i % 3]) } } })
  s.mark('swap', true); s.keep('was', (g) => g.drawImage(flatOf(b, '#ffffff'), b.px, b.py)); s.pose(me, null); swap()
  const { el } = await settled(s, fig, b); s.mark('swap', false); s.pose(el, { flat: 'white' }); s.drop('was')
  await s.move(240, (p) => s.pose(el, { flat: p < 0.4 ? 'white' : undefined, bright: 1 + 0.8 * (1 - p) })); s.pose(el, null)
}
