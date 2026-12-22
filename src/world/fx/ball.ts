// A ball thrown, and one of theirs or yours coming out of one. How it ends was settled before the hand was raised (core/battle.ts): `shakes` and `caught` are only played.
import { play } from '../../lib/sfx.ts'
import { clamp, disc, dot, GOLD, hump, inE, lerp, orb, outE, part, puff, ring, rnd, spikes, spray, stamp, type G, type P, type Ramp } from './pen.ts'
import { gone, halo } from './beats.ts'
import { calm, dim, flatOf, settled, type Show, type Snap } from './show.ts'

type Fig = HTMLElement | null
interface Ball { turns: HTMLCanvasElement[]; top: HTMLCanvasElement; low: HTMLCanvasElement; c: Ramp }
const balls = new Map<string, Promise<Ball | null>>()
const N = 16, S = 24, DUST: Ramp = ['#fffaf0', '#efe2c8', '#cdb994', '#9a8464', '#5a4a3a']
const hex = (r: number, g: number, b: number): string => '#' + [r, g, b].map((v) => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('')
/** The ball's own sprite: turned a sixteenth at a time with its pixels kept hard, cut in two at the band, and its colours read from its upper half. */
export function ballOf(id: string): Promise<Ball | null> {
  let b = balls.get(id)
  if (!b) balls.set(id, (b = new Promise((done) => {
    const img = new Image()
    img.onerror = () => { if (id === 'poke-ball') { balls.delete(id); done(null) } else void ballOf('poke-ball').then(done) }
    img.onload = () => { try {
      const c = document.createElement('canvas'); c.width = c.height = S
      const g = c.getContext('2d', { willReadFrequently: true })!; g.imageSmoothingEnabled = false; g.drawImage(img, 0, 0, S, S)
      const d = g.getImageData(0, 0, S, S), sheet = (put: (o: ImageData) => void): HTMLCanvasElement => { const q = document.createElement('canvas'); q.width = q.height = S; const h = q.getContext('2d')!, o = h.createImageData(S, S); put(o); h.putImageData(o, 0, 0); return q }
      const turns = Array.from({ length: N }, (_, i) => { const a = (i / N) * Math.PI * 2, cos = Math.cos(a), sin = Math.sin(a), m = 11.5; return sheet((o) => { for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const u = Math.round(cos * (x - m) + sin * (y - m) + m), v = Math.round(-sin * (x - m) + cos * (y - m) + m); if (u < 0 || v < 0 || u >= S || v >= S) continue; const from = (v * S + u) * 4, to = (y * S + x) * 4; for (let k = 0; k < 4; k++) o.data[to + k] = d.data[from + k] } }) })
      const half = (upper: boolean) => sheet((o) => { for (let i = 0; i < d.data.length; i++) if (Math.floor(i / 4 / S) < 12 === upper) o.data[i] = d.data[i] })
      // its colour: the strongest one on the upper half
      let best = -1, r = 230, gr = 60, bl = 50
      for (let y = 3; y < 11; y++) for (let x = 3; x < 21; x++) { const i = (y * S + x) * 4; if (d.data[i + 3] < 200) continue; const p = d.data[i], q = d.data[i + 1], s = d.data[i + 2], hi = Math.max(p, q, s), v = (hi - Math.min(p, q, s)) * 1.4 + hi * 0.4; if (v > best) { best = v; r = p; gr = q; bl = s } }
      const mixed = (w: number, to: number) => hex(lerp(r, to, w), lerp(gr, to, w), lerp(bl, to, w))
      done({ turns, top: half(true), low: half(false), c: ['#ffffff', mixed(0.66, 255), mixed(0.16, 255), mixed(0.34, 0), hex(r * 0.2 + 12, gr * 0.2 + 8, bl * 0.2 + 26)] })
    } catch { done(null) } }
    img.src = `/sprites/items/${id}.png`
  })))
  return b
}
/** `turn`: whole turns. */
const drawn = (g: G, b: Ball, at: P, turn = 0): void => { g.drawImage(b.turns[((Math.round(turn * N) % N) + N) % N], Math.round(at.x) - 12, Math.round(at.y) - 12) }
/** Open by `o` (0 to 1), light in its mouth. */
const agape = (g: G, b: Ball, at: P, o: number): void => { const x = Math.round(at.x) - 12, y = Math.round(at.y) - 12, up = Math.round(7 * o); g.drawImage(b.low, x, y + Math.round(2 * o)); if (o > 0.05) { disc(g, at.x, at.y - up / 2 + 1, 8, b.c[1], 1 + up * 0.62); disc(g, at.x, at.y - up / 2 + 1, 6, '#ffffff', up * 0.5) } g.drawImage(b.top, x - Math.round(2 * o), y - up) }

/** It turns to light and runs into the ball, the far side of it first; or runs back out. `p`: how much of it is in the ball. */
function stream(g: G, s: Snap, at: P, p: number, c: Ramp): void {
  const every = Math.max(1, Math.ceil(s.dots.length / 900)), far = s.w + s.h
  for (let i = 0; i < s.dots.length; i++) {
    const [x, y] = s.dots[i], px = s.px + x, py = s.py + y, gap = Math.hypot(px - at.x, py - at.y) / far, q = part(p, 0.62 - Math.min(0.62, gap * 0.8) + (rnd(i) * 0.1 - 0.05), 1 - Math.min(0.5, gap * 0.45))
    if (q <= 0) { g.fillStyle = (x + y + Math.floor(p * 40)) % 7 === 0 ? c[1] : c[0]; g.fillRect(px, py, 1, 1); continue }
    if (q >= 1 || i % every) continue
    const e = q * q, a = Math.sin(q * Math.PI) * 13 * (rnd(i + 5) - 0.5) * 2, ex = lerp(px, at.x, e) + a, ey = lerp(py, at.y, e) - Math.abs(a) * 0.4, z = q > 0.8 ? 1 : 2
    g.fillStyle = c[i % 4 === 0 ? 2 : i % 2 ? 1 : 0]; g.fillRect(Math.round(ex), Math.round(ey), z, z)
  }
}

/** The throw. From the first turn of the ball in the air to the moment everybody knows. */
export async function throwIt(s: Show, foe: Fig, id: string, shakes: number, caught: boolean): Promise<void> {
  if (calm() && !s.manual) { play(caught ? 'caught' : 'burst'); if (caught) gone(foe, true); return }
  const ball = await ballOf(id), b = s.snap(foe)
  if (!ball || !b) { if (caught) gone(foe, true); return }
  const c = ball.c, from = { x: -10, y: s.h * 0.86 }, hit = { x: b.mid.x - 4, y: b.t + b.h * 0.34 }, hang = { x: Math.max(16, b.l - 6), y: Math.max(20, b.t - 2) }, rest = { x: b.foot.x, y: b.foot.y - 7 }
  // the arc: up across the whole sky, spinning, and down onto them
  const way = (p: number): P => ({ x: lerp(from.x, hit.x, p), y: lerp(from.y, hit.y, p) - Math.sin(p ** 0.86 * Math.PI) * Math.min(96, s.h * 0.36) })
  play('throw')
  await s.play(560, (g, p) => { for (let i = 1; i < 9; i++) { const q = way(clamp(p - i * 0.024)); disc(g, q.x, q.y, Math.max(1, 6 - i * 0.6), i < 3 ? c[1] : c[2]); if (i > 4) dot(g, q.x, q.y, 2, 2, '#ffffff') } drawn(g, ball, way(p), p * 3.2) })
  // it touches them, springs back and opens
  play('hit-light'); s.stop(50, foe); s.pose(foe, { x: 2 })
  await s.play(200, (g, p) => { const q = outE(p), at = { x: lerp(hit.x, hang.x, q), y: lerp(hit.y, hang.y, q) - 12 * hump(p) }; if (p < 0.6) spikes(g, hit.x, hit.y, 15 * outE(p * 4), 6, 0.3, [c[0], c[1], c[2], c[3], c[4]]); drawn(g, ball, at, 3.2 - q * 0.2 + (1 - q) * 0.1) })
  play('ball-open')
  void s.play(900, (g, p) => dim(g, s.w, s.h, '#0b1030', 0.42 * outE(p * 4) * (1 - part(p, 0.7, 1))), { back: true })
  await s.play(110, (g, p) => { const o = outE(p); s.pose(foe, { flat: 'white' }); spikes(g, hang.x, hang.y, 20 * o, 8, 0.2, c); agape(g, ball, hang, o) })
  play('drawn-in'); s.pose(foe, { hide: true })
  await s.play(480, (g, p, t) => { stream(g, b, hang, p, c); const r = 12 + Math.sin(t / 24) * 2; for (let i = 0; i < 6; i++) { const a = i * 1.047 + t / 90; dot(g, hang.x + Math.cos(a) * r, hang.y + Math.sin(a) * r * 0.8, 2, 2, c[i % 2]) } agape(g, ball, hang, 1) })
  gone(foe, true); s.pose(foe, null)
  play('shut'); s.stop(60)
  await s.play(110, (g, p) => { ring(g, hang.x, hang.y, 26 * outE(p), 3, c[0]); agape(g, ball, hang, 1 - outE(p * 2)) })
  // down, and up a little, and less
  const legs = [[hang, rest, 210, 0], [rest, rest, 210, 19], [rest, rest, 130, 7]] as const
  let turn = 0
  for (const [a, z, ms, high] of legs) {
    const t0 = turn; await s.play(ms, (g, p) => { shadow(g, rest, 1 - (high ? hump(p) * 0.4 : (1 - p) * 0.7)); drawn(g, ball, { x: lerp(a.x, z.x, high ? 1 : outE(p) * 0.5 + p * 0.5), y: high ? z.y - hump(p) * high : lerp(a.y, z.y, inE(p)) }, t0 + (high ? 0 : p * 1)) }); turn = Math.round(turn + (high ? 0 : 1)); play('bounce', high === 19 ? -5 : 0)
    void s.play(260, (g, p) => { for (const k of [-1, 1]) puff(g, rest.x + k * (6 + 11 * outE(p)), rest.y + 7, 4, p, DUST) })
  }
  // and now nobody breathes
  const lie = (g: G, tilt = 0): void => { shadow(g, rest, 1); drawn(g, ball, { x: rest.x + Math.round(tilt * 26), y: rest.y }, tilt) }
  let dark = 0
  /** the dark, with a pool of light left round the ball */
  const pool = (g: G, a: number): void => { dim(g, s.w, s.h, '#0a0e2a', a); g.globalCompositeOperation = 'destination-out'; disc(g, rest.x, rest.y + 6, 40, '#000000', 13); g.globalCompositeOperation = 'source-over'; g.globalAlpha = a * 0.45; ring(g, rest.x, rest.y + 6, 44, 4, '#0a0e2a', 15); g.globalAlpha = 1 }
  const hush = (to: number, ms: number): void => { const a = dark; dark = to; s.keep('hush', (g, _p, t) => pool(g, lerp(a, to, clamp(t / ms))), true) }
  for (let i = 0; i < shakes; i++) {
    hush(0.24 + i * 0.15, 300)
    await s.play(240 + i * 80, (g) => lie(g))
    play('wobble', i * 2)
    const way = i % 2 ? -1 : 1
    await s.play(400, (g, p) => { const a = Math.sin(p * Math.PI * 2) * (1 - p * 0.35) * 0.13 * way; lie(g, a); if (p > 0.1 && p < 0.5) for (let k = 0; k < 3; k++) { const e = -2.2 + k * 0.6; dot(g, rest.x + way * 4 + Math.cos(e) * (15 + p * 8), rest.y + Math.sin(e) * (15 + p * 8), 2, 2, c[1]) } })
  }
  if (caught) {
    hush(0.62, 420); await s.play(430, (g) => lie(g))
    play('caught'); s.stop(70); s.shake(1.4, 160)
    void s.play(1300, (g, p) => { if (p < 0.12) spikes(g, rest.x, rest.y, 17, 8, 0.2, GOLD); for (let i = 0; i < 3; i++) { const q = part(p, 0.03 + i * 0.05, 0.66 + i * 0.05); if (q > 0 && q < 1) stamp(g, 'star', rest.x + (i - 1) * 34 * outE(q), rest.y - Math.sin(q * 2.7) * (34 + (i === 1 ? 15 : 0)), GOLD) } for (let i = 0; i < 16; i++) { const q = part(p, 0.05, 0.5 + rnd(i) * 0.5), a = (i / 16) * 6.283; if (q > 0 && q < 1) dot(g, rest.x + Math.cos(a) * outE(q) * (30 + rnd(i) * 26), rest.y + Math.sin(a) * outE(q) * 24 - 8 * q, q < 0.5 ? 2 : 1, q < 0.5 ? 2 : 1, i % 3 ? GOLD[1] : c[1]) } ring(g, rest.x, rest.y + 5, 48 * outE(part(p, 0, 0.42)), 3 * (1 - part(p, 0, 0.42)), GOLD[0], 14 * outE(part(p, 0, 0.42))) })
    s.keep('hush', (g, _p, t) => pool(g, 0.62 * (1 - clamp(t / 500))), true)
    s.keep('ball', (g, _p, t) => { shadow(g, rest, 1); drawn(g, ball, rest); if (t < 240) { g.globalAlpha = 0.5; disc(g, rest.x, rest.y, 9, '#101530'); g.globalAlpha = 1 } if (t < 120) dot(g, rest.x - 1, rest.y - 1, 3, 3, '#ffffff') })
    await s.wait(760); return
  }
  // it begins to tip once more, and a line of light runs round it
  hush(dark + 0.1, 200)
  await s.play(shakes ? 420 : 240, (g, p, t) => { lie(g, Math.sin(p * 5) * 0.07); if (p > 0.4) { disc(g, rest.x, rest.y, 10, '#ffffff', part(p, 0.4, 1) * 2.4); for (let i = 0; i < 5; i++) { const a = -2.7 + i * 0.57, r = 11 + part(p, 0.4, 1) * 12; dot(g, rest.x + Math.cos(a) * r, rest.y + Math.sin(a) * r, 2, 2, c[(i + Math.floor(t / 40)) % 2]) } } })
  s.drop('hush'); play('burst'); s.stop(60); s.shake(3.6, 320)
  void s.play(680, (g, p) => { if (p < 0.2) spikes(g, rest.x, rest.y, 42 * outE(p * 6), 10, 0.2, c); for (const [half, k] of [[ball.top, -1], [ball.low, 1]] as const) if (p < 0.8) g.drawImage(half, Math.round(rest.x - 12 + k * 56 * outE(p)), Math.round(rest.y - 12 - 46 * hump(p * 0.9) + 26 * p * p)); spray(g, rest.x, rest.y, p, 18, 62, c, { fall: 30, up: 14 }) })
  await s.play(330, (g, p) => stream(g, b, rest, 1 - outE(p), c))
  gone(foe, false)
  await s.move(260, (p) => s.pose(foe, { flat: p < 0.3 ? 'white' : undefined, bright: 1 + 0.9 * (1 - p), y: -9 * hump(p), sy: 1 + 0.07 * hump(p) })); s.pose(foe, null)
}
const shadow = (g: G, at: P, k: number): void => disc(g, at.x, at.y + 9, 10 * k, 'rgba(8,12,34,0.45)', 2.4 * k)

/** Somebody comes out: the ball in from the side, light, their shape in the light, and them. */
export async function comesIn(s: Show, fig: () => Fig, who: 0 | 1, id = 'poke-ball'): Promise<void> {
  const me = fig()
  if (calm() && !s.manual) { play('send'); return }
  gone(me, true)
  const ball = await ballOf(id), found = settled(s, fig), k = s.snap(me), c = ball?.c ?? GOLD
  if (!ball || !k) { gone(fig(), false); return }
  // it flies to about where they will stand; by the time it is there, their picture is
  const from = who === 0 ? { x: -12, y: k.t + 6 } : { x: s.w + 12, y: k.t - 22 }, to = { x: k.foot.x, y: k.foot.y - Math.max(24, k.h * 0.4) }, away = who === 0 ? -1 : 1
  play('throw')
  await s.play(230, (g, p) => { const w = (q: number): P => ({ x: lerp(from.x, to.x, q), y: lerp(from.y, to.y, q) - hump(q) * 26 }); for (let i = 1; i < 6; i++) { const q = w(clamp(p - i * 0.05)); disc(g, q.x, q.y, 5 - i * 0.8, c[i < 3 ? 1 : 2]) } drawn(g, ball, w(p), -away * p * 2) })
  const { el, b: at } = await found
  if (!at) { gone(fig(), false); return }
  if (el !== me) gone(el, true)
  play('send'); s.stop(30)
  void s.play(560, (g, p) => { ring(g, at.foot.x, at.foot.y, (at.w * 0.5 + 26) * outE(p), 4 * (1 - p), c[1], (at.w * 0.14 + 8) * outE(p)) }, { back: true })
  void s.play(520, (g, p) => { if (p < 0.26) spikes(g, to.x, to.y, 34 * outE(p * 5), 10, 0.2, c); spray(g, to.x, to.y, p, 12, 58, c, { art: 'glint' }); if (p < 0.5) agape(g, ball, { x: to.x + away * 50 * outE(p * 2), y: to.y - 26 * outE(p * 2) }, 1 - p) })
  // its shape rises out of the light, a row at a time
  await s.play(230, (g, p) => { const n = Math.round(at.pic.height * outE(p)); halo(g, at, c[2], 1); g.drawImage(flatOf(at, '#ffffff'), 0, at.pic.height - n, at.pic.width, n, at.px, at.py + at.pic.height - n, at.pic.width, n); if (p < 0.5) disc(g, to.x, to.y, 9 * (1 - p * 2), '#ffffff') })
  gone(el, false)
  await s.move(200, (p) => s.pose(el, { flat: p < 0.35 ? 'white' : undefined, bright: 1 + 1.4 * (1 - p), y: -5 * hump(p) })); s.pose(el, null)
}
/** Called back: it goes white, and into the ball it came from. */
export async function goesBack(s: Show, me: Fig, who: 0 | 1, id = 'poke-ball'): Promise<void> {
  const ball = await ballOf(id), b = s.snap(me)
  if (!ball || !b || !b.dots.length || (calm() && !s.manual)) return
  const at = { x: who === 0 ? 6 : s.w - 6, y: b.mid.y - 12 }
  play('drawn-in'); s.pose(me, { hide: true })
  await s.play(260, (g, p) => stream(g, b, at, p, ball.c)); gone(me, true); s.pose(me, null)
}
/** A berry, tossed to it: it lands by its nose and is gone in three bites. */
export async function fedTo(s: Show, foe: Fig, item: string): Promise<void> {
  const b = s.snap(foe), img = new Image()
  play('feed'); img.src = `/sprites/items/${item}.png`
  await img.decode().catch(() => undefined)
  if (!b) return
  const to = { x: b.l - 1, y: b.foot.y - 8 }
  await s.play(360, (g, p) => { const x = lerp(-10, to.x, p), y = lerp(s.h * 0.8, to.y, p) - hump(p) * 60; if (img.naturalWidth) g.drawImage(img, Math.round(x) - 12, Math.round(y) - 12, 24, 24) })
  void s.play(700, (g, p) => { const left = 3 - Math.floor(p * 5); if (left > 0 && img.naturalWidth) g.drawImage(img, 0, 0, img.naturalWidth, (img.naturalHeight * left) / 3, Math.round(to.x) - 12, Math.round(to.y) - 12 + 24 - left * 8, 24, left * 8); for (let i = 0; i < 4; i++) { const q = part(p, 0.4 + i * 0.08, 0.76 + i * 0.08); if (q > 0 && q < 1) stamp(g, 'heart', b.mid.x + (i - 1.5) * 13, b.t + 4 - q * 18, ['#fff0f4', '#ff9dbb', '#f0466f', '#a81848', '#3f0820']) } })
  await s.move(520, (p) => s.pose(foe, { x: -2 * hump(part(p, 0, 0.3)), sy: 1 - 0.06 * Math.abs(Math.sin(p * 9)) })); s.pose(foe, null)
}
export { orb }
