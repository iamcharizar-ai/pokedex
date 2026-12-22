// The workshop's moving parts: one loop that keeps the lamps, the altar's water, the air, a shard in the hand or on its way to its facet, and the forging. It
// owns time and light; Workshop.tsx owns what is true. Nothing here changes the game: a facet is in the ledger before its shard has left the tray, so closing
// the app in the middle of any of this loses only the rest of the show.
//
// Everything that shines (sparks, rings, rays, ribbons, the white of the forging) is drawn behind the Pokemon: nothing ever covers it. The altar's light and the
// order of the forging are those of screens/forge/, seen from the side.
import { AltarGlow, CALM, loadAltarMaps, type GlowState } from '../../screens/forge/glow.ts'
import { glowAt, RESTING, settle } from '../../screens/forge/choreo.ts'
import { Particles, type Pt } from '../../screens/forge/fx.ts'
import { shakeAt } from '../../screens/forge/director.ts'
import { GENTLE_LENGTH, LENGTH } from '../../screens/forge/machine.ts'
import { isComet, shardHex, shardRgb } from '../../screens/forge/look.ts'
import { forgeSound, hush } from '../../screens/forge/sound.ts'
import { play } from '../../lib/sfx.ts'
import { lampLight } from './chamber.ts'
import { DRIFT, facetPixels, SIDE, stonePixels, type StoneArt } from './stone.ts'

const clamp = (x: number, a = 0, b = 1): number => Math.min(b, Math.max(a, x))
const out = (p: number): number => 1 - Math.pow(1 - clamp(p), 3)
const inOut = (p: number): number => { const x = clamp(p); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2 }
const mixPt = (a: Pt, b: Pt, t: number): Pt => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t })
/** A knock dying away: 1 at once, swinging, still after about `len` seconds. */
const spring = (t: number, len = 0.5, turns = 2.5): number => (t < 0 || t > len ? 0 : Math.cos((t / len) * Math.PI * 2 * turns) * Math.pow(1 - t / len, 2))
/** A light that comes up in an instant and goes slowly. */
const flare = (t: number, up = 0.05, down = 0.4): number => (t < 0 ? 0 : t < up ? t / up : clamp(1 - (t - up) / down))

/** What drifts in the air, by the stone's first type: a direction, a shape and a pace, so a fire stone and a water stone do not feel alike. */
interface Air { rise: number; sway: number; size: number; n: number; how: 'dot' | 'ring' | 'shard' | 'spark' }
const AIR: Record<string, Air> = {
  Fire: { rise: 34, sway: 10, size: 3, n: 16, how: 'dot' }, Water: { rise: 20, sway: 16, size: 6, n: 10, how: 'ring' }, Ice: { rise: -16, sway: 12, size: 4, n: 14, how: 'shard' },
  Electric: { rise: 6, sway: 60, size: 3, n: 14, how: 'spark' }, Grass: { rise: -14, sway: 22, size: 4, n: 12, how: 'shard' }, Bug: { rise: 8, sway: 34, size: 3, n: 12, how: 'dot' },
  Psychic: { rise: 9, sway: 26, size: 6, n: 10, how: 'shard' }, Fairy: { rise: 11, sway: 20, size: 3, n: 14, how: 'spark' }, Ghost: { rise: 13, sway: 30, size: 7, n: 8, how: 'ring' },
  Dragon: { rise: 24, sway: 30, size: 3, n: 14, how: 'spark' }, Rock: { rise: -9, sway: 4, size: 3, n: 10, how: 'dot' }, Ground: { rise: -7, sway: 8, size: 3, n: 14, how: 'dot' }, Steel: { rise: 26, sway: 14, size: 3, n: 12, how: 'spark' },
}
const PLAIN: Air = { rise: 10, sway: 16, size: 3, n: 12, how: 'dot' }
/** Screen pixels to one of the room's own. */
const GRID = 3
/** The side a shard is brought round to before it goes in: never from above, where the Pokemon is. */
const SIDE_OF: readonly Pt[] = [{ x: 0.98, y: 0.16 }, { x: 0.82, y: 0.57 }, { x: -0.82, y: 0.57 }]
/** The moments of setting a shard, in seconds. Between HIT and GO everything holds its breath. */
const LIFT = 0.44, TURN = 0.6, HELD = 1.02, ROUND = 1.34, BACK = 1.44, HIT = 1.54, GO = 1.65, SET = 2.15, END = 2.6, APART = 2.36, SLAM = 2.62, CLAP = 2.7, CLEAR = 2.81, LAST = 3.6
/** And of the forging, on its own clock: the Key Stone goes home, the silence, the light. */
const KEYED = 0.42, STILL = 4.8, BANG = 5.2

export interface Parts {
  /** the whole screen, which the shard in the hand crosses; the room; and what the camera moves */
  outer: HTMLElement; root: HTMLElement; cam: HTMLElement
  /** the lamps, the altar's light, everything that shines behind the Pokemon, and the pixels in flight in front of it */
  lamps: HTMLCanvasElement; glow: HTMLCanvasElement; sparks: HTMLCanvasElement; air: HTMLCanvasElement
  /** three marks on the altar's wells and one on its middle: where they come out on the screen, once it lies flat */
  wells: (HTMLElement | null)[]; centre: HTMLElement
  stone: HTMLElement; mon: HTMLElement | null; mega: HTMLElement | null
  key: HTMLElement; beam: HTMLElement; dark: HTMLElement; bloom: HTMLElement; shard: HTMLElement
}
/** A shard and its facet: which, what the whole recipe asks for, and the stone's art at the size it is on the screen. */
interface Piece { f: number; kind: string; want: string[]; art: StoneArt; px: number }
type Landing = Piece & { k: 'land'; t0: number; from: Pt; /** let go of from the hand: it is up already */ held: boolean; last: boolean; before: (string | null)[]; fired: Set<string>; landed: () => void; done: () => void }
type Leaving = Piece & { k: 'take'; t0: number; to: Pt; fired: Set<string>; done: () => void }
type Holding = Piece & { k: 'hold'; at: Pt; to: Pt; slot: Pt; tilt: number; near: boolean; t0: number; back: number | null }
type Forging = { k: 'forge'; t0: number; gentle: boolean; kinds: string[]; fired: Set<string>; bolt: number; done: () => void }

export class Show {
  private p: Parts
  private glow: AltarGlow | null = null
  private fx: Particles
  private g: CanvasRenderingContext2D
  private s: CanvasRenderingContext2D
  private raf = 0
  private prev = 0
  private lastGlow = 0
  private lastLamp = 0
  private act: Landing | Leaving | Holding | Forging | null = null
  private kinds: (string | null)[] = [null, null, null]
  private fill = [0, 0, 0]
  private motes: { x: number; y: number; p: number; s: number }[] = []
  private kindOfAir: Air = PLAIN
  private hue = '#ffb35a'
  private level = 0
  private gone = false
  readonly reduced: boolean
  constructor(parts: Parts, reduced: boolean) {
    this.p = parts
    this.reduced = reduced
    this.fx = new Particles(parts.sparks)
    this.g = parts.air.getContext('2d')!
    this.s = parts.sparks.getContext('2d')!
    this.resize()
    loadAltarMaps().then(({ meta, images }) => { if (this.gone) return; try { this.glow = new AltarGlow(parts.glow, meta, images); this.light() } catch { /* no WebGL: the wells are lit by the stylesheet */ } }).catch(() => undefined)
    this.kick()
  }
  destroy(): void { this.gone = true; cancelAnimationFrame(this.raf); this.raf = 0; this.glow?.destroy(); this.glow = null; hush() }
  resize(): void {
    const w = this.p.root.clientWidth, h = this.p.root.clientHeight, d = Math.min(2, devicePixelRatio || 1)
    this.p.air.width = Math.round(w * d); this.p.air.height = Math.round(h * d)
    // what shines is drawn on the room's own grid, so a ring is made of the same squares as the wall behind it
    for (const c of [this.p.sparks, this.p.lamps]) { c.width = Math.ceil(w / GRID); c.height = Math.ceil(h / GRID) }
    this.g.setTransform(d, 0, 0, d, 0, 0)
    this.g.imageSmoothingEnabled = false
    this.lastLamp = 0
    this.lamps(0)
    this.glow?.resize()
    this.kick()
  }
  get busy(): boolean { return this.act !== null }
  /** Which stone is on the pedestal: what is set in it, how bright that makes the room, and the air its type brings. */
  stone(kinds: (string | null)[], type: string, hue: string, level: number): void {
    this.kinds = [...kinds]
    if (!this.act) this.fill = kinds.map((k) => (k ? 1 : 0))
    this.kindOfAir = AIR[type] ?? PLAIN
    if (this.hue !== hue || !this.motes.length) this.motes = Array.from({ length: this.kindOfAir.n }, () => ({ x: Math.random(), y: Math.random(), p: Math.random() * 6.3, s: 0.5 + Math.random() }))
    this.hue = hue
    this.level = level
    this.lastLamp = 0
    this.lamps(this.reduced ? 0 : this.prev / 1000)
    this.light()
    this.kick()
  }

  // ── where things are: in the room's own pixels, however near the camera has come ──
  private at(el: HTMLElement | null): Pt { const r = this.p.cam.getBoundingClientRect(), k = r.width / (this.p.cam.offsetWidth || 1) || 1, b = (el ?? this.p.cam).getBoundingClientRect(); return { x: (b.left - r.left + b.width / 2) / k, y: (b.top - r.top + b.height / 2) / k } }
  private client(x: number, y: number): Pt { const r = this.p.cam.getBoundingClientRect(), k = r.width / (this.p.cam.offsetWidth || 1) || 1; return { x: (x - r.left) / k, y: (y - r.top) / k } }
  /** The shard is over everything, so it is placed on the screen, not in the room. */
  private carry(at: Pt, scale: number, turn: number, wide: number, opacity: number, glow: string): void {
    const o = this.p.outer.getBoundingClientRect(), r = this.p.cam.getBoundingClientRect(), k = r.width / (this.p.cam.offsetWidth || 1) || 1, s = this.p.shard.style
    s.opacity = String(opacity)
    s.transform = `translate(${r.left - o.left + at.x * k}px, ${r.top - o.top + at.y * k}px) translate(-50%, -50%) rotate(${turn}deg) scale(${scale * k * wide}, ${scale * k})`
    s.filter = glow
  }
  /** The camera: how near, and a knock. It looks at the stone and the Pokemon together, and comes just near enough while it shakes to hide the room's edge. */
  private look(z: number, x = 0, y = 0): void {
    const c = this.p.cam.style
    if (z === 1 && !x && !y) { c.transform = ''; return }
    c.transformOrigin = `50% ${Math.round(this.p.stone.offsetTop * 0.64)}px`
    c.transform = `translate(${x}px, ${y}px) scale(${Math.max(z, 1 + (Math.abs(x) + Math.abs(y)) / 130)})`
  }

  private light(extra: Partial<GlowState> = {}): void {
    const k = this.kinds
    this.glow?.set({ ...CALM, fill: [this.fill[0], this.fill[1], this.fill[2]], colour: [shardRgb(k[0]), shardRgb(k[1]), shardRgb(k[2])], prism: [isComet(k[0]), isComet(k[1]), isComet(k[2])], wells: [RESTING * this.fill[0], RESTING * this.fill[1], RESTING * this.fill[2], 0], time: this.prev / 1000, ...extra })
  }
  /** The two lamps, eight times a second. */
  private lamps(t: number, level = this.level): void { const c = this.p.lamps, g = c.getContext('2d'); if (g) { g.clearRect(0, 0, c.width, c.height); lampLight(g, c.width, c.height, Math.floor(t * 8) / 8, level, this.hue) } }
  private kick(): void { if (!this.raf && !this.gone) this.raf = requestAnimationFrame(this.frame) }
  private frame = (now: number): void => {
    this.raf = 0
    if (this.gone) return
    const dt = clamp((now - (this.prev || now)) / 1000, 0, 0.05)
    this.prev = now
    const w = this.p.root.clientWidth, h = this.p.root.clientHeight
    this.g.clearRect(0, 0, w, h)
    this.fx.draw(dt, 1 / GRID)
    this.s.save(); this.s.setTransform(1 / GRID, 0, 0, 1 / GRID, 0, 0); this.s.globalCompositeOperation = 'source-over'; this.s.shadowBlur = 0
    if (!this.reduced) { this.breathe(dt, w, h, now / 1000); if (now - this.lastLamp > 125) { this.lastLamp = now; this.lamps(now / 1000) } }
    const a = this.act
    if (a) this.p.root.dataset.act = a.k // from the first frame the show draws the stone, and not a moment before
    if (a?.k === 'land') this.land(a, now); else if (a?.k === 'take') this.leave(a, now); else if (a?.k === 'hold') this.carrying(a, now, dt); else if (a?.k === 'forge') this.forge(a, now, w)
    else if (!this.reduced && now - this.lastGlow > 60 && this.fill.some((f) => f > 0)) { this.lastGlow = now; this.light() }
    this.s.restore(); this.s.globalAlpha = 1
    if (!this.reduced || this.act || this.fx.alive) this.kick()
  }
  /** What hangs in the air. */
  private breathe(dt: number, w: number, h: number, t: number): void {
    const a = this.kindOfAir, g = this.s
    for (const m of this.motes) {
      m.y -= (a.rise * m.s * dt) / h
      if (m.y < 0) m.y += 1
      if (m.y > 1) m.y -= 1
      const x = m.x * w + Math.sin(t * (0.5 + m.s * 0.5) + m.p) * a.sway, y = m.y * h, s = a.size * (0.7 + m.s * 0.5)
      g.globalAlpha = clamp(Math.sin(m.y * Math.PI) * 0.9) * (0.4 + 0.15 * this.level) * (a.how === 'spark' ? 0.35 + 0.65 * Math.abs(Math.sin(t * 5 * m.s + m.p)) : 0.85)
      g.fillStyle = g.strokeStyle = this.hue
      if (a.how === 'ring') { g.lineWidth = GRID; g.beginPath(); g.arc(x, y, s, 0, 6.3); g.stroke() }
      else if (a.how === 'shard') { const k = Math.cos(t * m.s + m.p); g.beginPath(); g.moveTo(x, y - s); g.lineTo(x + s * 0.7 * k, y); g.lineTo(x, y + s); g.lineTo(x - s * 0.7 * k, y); g.fill() }
      else g.fillRect(Math.round(x / GRID) * GRID, Math.round(y / GRID) * GRID, GRID, GRID)
    }
    g.globalAlpha = 1
  }

  // ── the stone while it is worked on, facet by facet ──
  private home(o: Piece): { centre: Pt; parts: ReturnType<typeof facetPixels>; at: Pt } {
    const parts = facetPixels(o.art, o.f), centre = { x: parts.reduce((n, p) => n + p.x, 0) / parts.length + 0.5, y: parts.reduce((n, p) => n + p.y, 0) / parts.length + 0.5 }, S = this.at(this.p.stone), [dx, dy] = DRIFT[o.f]
    return { centre, parts, at: { x: S.x + (centre.x + dx - 7) * o.px, y: S.y + (centre.y + dy - 7) * o.px } }
  }
  /** Drawn here instead of by its own canvas, so each facet can move and shine by itself. `gap`: how far a full stone still stands apart; `run`: light along the breaks, 0 to 1. */
  private drawStone(o: Piece, set: (string | null)[], want: string[], m: { off?: Pt; gap?: number; push?: number[]; lit?: number[]; ring?: number; run?: number; from?: Pt; size?: number }): void {
    const g = this.g, S = this.at(this.p.stone), full = set.every(Boolean), size = o.px * (m.size ?? 1), cx = S.x + (m.off?.x ?? 0), cy = S.y + (m.off?.y ?? 0)
    for (const p of stonePixels(o.art, { set: set.map((k) => (k ? shardHex(k) : null)), want: want.map(shardHex) })) {
      const has = set[p.f], push = (m.push?.[p.f] ?? 0) + (full ? m.gap ?? 0 : 0), [dx, dy] = DRIFT[p.f], x = cx + (p.x + 0.5 - SIDE / 2 + dx * push) * size, y = cy + (p.y + 0.5 - SIDE / 2 + dy * push) * size
      let [r, gr, b] = p.c, a = p.c[3] / 255
      const lit = has ? m.lit?.[p.f] ?? 0 : 0
      if (lit > 0) { const c = shardRgb(has), k = Math.min(1, lit * 1.4), w = clamp(lit * 1.6 - 0.6); [r, gr, b] = [r, gr, b].map((v, i) => { const own = Math.min(255, v * (1 - k * 0.45) + c[i] * 255 * k * 0.8 + 40 * k); return own + (255 - own) * w }) }
      if (!has && p.f === o.f && m.ring) { const c = shardRgb(o.kind), k = m.ring * (p.cut || a < 0.95 || p.c[0] + p.c[1] + p.c[2] > 300 ? 1 : 0.3); [r, gr, b] = [r, gr, b].map((v, i) => v + (Math.min(255, c[i] * 255 + 60) - v) * k); a = Math.max(a, k) }
      if (m.run !== undefined && has && p.cut && m.from) { const k = clamp(1 - Math.abs(Math.hypot(x - m.from.x, y - m.from.y) / (size * 13) - m.run * 1.35) / 0.2); [r, gr, b] = [r, gr, b].map((v) => v + (255 - v) * k) }
      g.globalAlpha = a; g.fillStyle = `rgb(${r | 0},${gr | 0},${b | 0})`; g.fillRect(x - size / 2, y - size / 2, size + 0.5, size + 0.5)
    }
    g.globalAlpha = 1
  }
  /** The very piece that is missing, in crystal of its shard's colour. `hot`: how white; `cool`: how far it has become the stone; `gleam`: a light passing over it. */
  private drawPiece(o: Piece, at: Pt, size: number, m: { wide?: number; hot?: number; gleam?: number; alpha?: number; ghost?: Pt }): void {
    const { parts, centre } = this.home(o), g = this.g, px = o.px * size, wide = m.wide ?? 1, rgb = shardRgb(o.kind).map((v) => v * 255), has = new Set(parts.map((p) => p.y * 100 + p.x)), comet = isComet(o.kind)
    if (m.ghost) for (let k = 4; k >= 1; k--) { g.globalAlpha = 0.34 / k; g.fillStyle = shardHex(o.kind); for (const p of parts) g.fillRect(at.x + (p.x + 0.5 - centre.x) * px + m.ghost.x * k - px / 2, at.y + (p.y + 0.5 - centre.y) * px + m.ghost.y * k - px / 2, px, px) }
    for (const p of parts) {
      const top = !has.has((p.y - 1) * 100 + p.x) || !has.has(p.y * 100 + p.x - 1), low = !has.has((p.y + 1) * 100 + p.x) || !has.has(p.y * 100 + p.x + 1), u = p.x - centre.x + 0.5, v = p.y - centre.y + 0.5
      const gleam = m.gleam === undefined ? 0 : clamp(1 - Math.abs((u + v) / 11 + 0.5 - m.gleam) / 0.16), hot = Math.max(m.hot ?? 0, gleam * 0.9)
      // cut like glass, in planes: a pale table up and to the left, its own colour, a deep side that leans to blue, a glint where the light comes in
      const plane = u + v * 1.4 < -2.4 ? 3 : u - v * 0.7 > 1.6 ? 1 : u * 0.6 + v > 2 ? 0 : 2, step = Math.max(0, Math.min(4, plane + (top ? 1 : low ? -1 : 0))), glint = top && plane === 3 && (p.x + p.y) % 3 === 0
      const c = rgb.map((own, i) => { const base = comet ? 135 + 110 * Math.sin((u - v) * 0.5 + i * 2.1) : own, shade = [22, 8, 58][i], glass = step === 0 ? base * 0.34 + shade * 0.66 : step === 1 ? base * 0.68 + shade * 0.32 : step === 2 ? base : step === 3 ? base * 0.66 + 255 * 0.34 : base * 0.3 + 255 * 0.7; return (glint ? 255 : glass) + (255 - glass) * (glint ? 0 : hot) })
      g.globalAlpha = m.alpha ?? 1; g.fillStyle = `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`; g.fillRect(at.x + (p.x + 0.5 - centre.x) * px * wide - (px * wide) / 2, at.y + (p.y + 0.5 - centre.y) * px - px / 2, px * wide + 0.6, px + 0.6)
    }
    g.globalAlpha = 1
  }
  private hop(mon: HTMLElement | null, y: number, squash = 0, bright = 1): void { if (mon) { mon.style.transform = y || squash ? `translateY(${y}px) scale(${1 + squash * 0.5}, ${1 - squash})` : ''; mon.style.filter = bright !== 1 ? `brightness(${bright})` : '' } }

  // ── in the hand ──
  /** Picked up from the tray: it follows the finger, a little above it, and the place it is for lights up. */
  hold(o: Piece & { slot: HTMLElement; x: number; y: number }): void {
    if (this.act) return
    const slot = this.at(o.slot)
    this.act = { ...o, k: 'hold', slot, at: { ...slot }, to: this.client(o.x, o.y - 44), tilt: 0, near: false, t0: performance.now(), back: null } as Holding
    forgeSound.lift()
    this.kick()
  }
  move(x: number, y: number): void { if (this.act?.k === 'hold' && this.act.back === null) this.act.to = this.client(x, y - 44) }
  /** Let go of. True when it was near enough to its place to go in; otherwise it goes back to the tray by itself. `no`: it may not. */
  drop(no = false): boolean {
    const a = this.act
    if (a?.k !== 'hold') return false
    if (a.near && !no) return true
    a.back = performance.now(); a.to = { ...a.at }
    return false
  }
  private carrying(a: Holding, now: number, dt: number): void {
    const t = (now - a.t0) / 1000, H = this.home(a)
    if (a.back !== null) {
      const q = clamp((now - a.back) / 260), at = mixPt(a.to, a.slot, inOut(q))
      this.p.dark.style.opacity = String(0.5 * (1 - q))
      this.drawStone(a, this.kinds, a.want, {})
      this.carry(at, 3.6 - 1.6 * q, a.tilt * (1 - q), 1, 1, '')
      if (q >= 1) { this.over(); play('click') }
      return
    }
    const was = a.at.x, near = Math.hypot(a.to.x - H.at.x, a.to.y - H.at.y) < a.px * 11
    if (near && !a.near) play('tap')
    a.near = near
    // it hangs back a little behind the finger, and leans into the way it is going; near its place it is drawn in
    a.at = mixPt(a.at, near ? mixPt(a.to, H.at, 0.34) : a.to, 1 - Math.pow(0.000004, dt))
    a.tilt += (clamp((a.at.x - was) * 5, -32, 32) - a.tilt) * clamp(dt * 12)
    this.p.dark.style.opacity = String(0.5 * clamp(t / 0.25))
    const beat = 0.5 + 0.5 * Math.sin(t * (near ? 13 : 6)), open = near ? 0.35 : 0
    this.drawStone(a, this.kinds, a.want, { ring: near ? 0.75 + 0.25 * beat : 0.35 + 0.35 * beat, push: [open, open, open] })
    this.carry(a.at, 2 + (near ? 2.6 : 1.8) * out(t / 0.2), a.tilt, 1, 1, `drop-shadow(0 6px 0 #0008) brightness(${near ? 1.35 : 1.1})`)
  }
  private over(): void {
    this.act = null
    delete this.p.root.dataset.act
    this.p.shard.style.opacity = '0'; this.p.dark.style.opacity = ''; this.p.bloom.style.opacity = ''; this.p.stone.style.translate = ''
    this.hop(this.p.mon, 0); this.look(1)
  }

  // ── a shard finds its facet ──
  /**
   * It comes up out of the tray and turns, and is the very piece that is missing; it is brought round to its own side, drawn back, and driven home. Then nothing moves
   * for a tenth of a second. Then the knock runs through the stone: light along every break, each facet already set answering in its own colour, the Pokemon with
   * them, and the room a step brighter. `landed` is when the picture under it takes over; the third also brings the three together.
   */
  land24(o: Piece & { from: HTMLElement; last: boolean; landed: () => void; done: () => void }): void {
    const hand = this.act?.k === 'hold' ? this.act : null, before = [...this.kinds]
    before[o.f] = null
    this.kinds[o.f] = o.kind
    if (this.reduced) {
      if (hand) this.over()
      this.fill[o.f] = 1
      this.light()
      forgeSound.snap(o.f)
      o.landed()
      window.setTimeout(() => { if (!this.gone) o.done() }, 350)
      return
    }
    if (!hand) forgeSound.lift()
    this.act = { ...o, k: 'land', t0: performance.now() - (hand ? LIFT * 1000 : 0), from: hand ? { ...hand.at } : this.at(o.from), held: Boolean(hand), before, fired: new Set() } as Landing
    this.kick()
  }
  private land(a: Landing, now: number): void {
    // carried there by hand, it has been looked at already
    const past = Math.max(0, now - a.t0) / 1000, t = a.held && past > TURN + 0.18 ? past + 0.26 : past, { dark, mon, bloom } = this.p, w = this.p.root.clientWidth, h = this.p.root.clientHeight, hue = shardHex(a.kind), H = this.home(a), S = this.at(this.p.stone), px = a.px
    const once = (k: string, from: number): boolean => { if (t < from || a.fired.has(k)) return false; a.fired.add(k); return true }
    const dir = SIDE_OF[a.f], half = px * 6, hero = a.held ? a.from : { x: clamp(S.x + Math.sign(dir.x) * px * 14, half, w - half), y: Math.min(h - px * 6.5, S.y + px * (a.f ? 6.5 : 4)) }
    const side = { x: clamp(H.at.x + dir.x * px * 8, half, w - half), y: Math.min(h - half * 0.7, H.at.y + dir.y * px * 8) }, back = { x: clamp(side.x + dir.x * px * 2.2, half * 0.8, w - half * 0.8), y: Math.min(h - half * 0.7, side.y + dir.y * px * 2.2) }
    const after = [...a.before]; after[a.f] = a.kind
    dark.style.opacity = String(0.72 * clamp(t / 0.35) * (1 - clamp((t - (a.last ? CLEAR + 0.1 : SET)) / 0.4)))

    if (t < HIT) {
      // the stone makes room, and leans away as the piece is drawn back
      const make = 0.5 * inOut((t - 0.2) / 0.6), lean = inOut((t - ROUND) / (BACK - ROUND)) * px * 0.7, beat = 0.5 + 0.5 * Math.sin(t * 9)
      this.drawStone(a, a.before, a.want, { push: [make, make, make], ring: (0.4 + 0.5 * beat) * clamp(t / 0.25), off: { x: -dir.x * lean, y: -dir.y * lean } })
      if (t < TURN) {
        const up = out(t / LIFT), flip = clamp((t - LIFT) / (TURN - LIFT)), at = a.held ? a.from : { x: a.from.x + (hero.x - a.from.x) * inOut(t / LIFT), y: a.from.y + (hero.y - a.from.y) * up }
        if (flip < 0.5) this.carry(at, a.held ? 4.6 : 2 + (px * 0.72 - 0.2) * up, a.held ? 0 : (1 - up) * -200, 1 - flip * 2, 1, `drop-shadow(0 0 ${2 + 3 * up}px ${hue}) brightness(${1 + 0.5 * up + flip})`)
        else { this.p.shard.style.opacity = '0'; this.drawPiece(a, at, 1.5, { wide: flip * 2 - 1, hot: 0.9 }) }
      } else {
        this.p.shard.style.opacity = '0'
        if (once('turn', TURN)) { forgeSound.pull(a.f); this.fx.spark(hero.x, hero.y, 18, hue, 150, 0.5); this.fx.ring(hero.x, hero.y, px * 3, px * 9, hue, 0.4, 5) }
        const round = inOut((t - HELD) / (ROUND - HELD)), draw = out((t - ROUND) / (BACK - ROUND)), go = clamp((t - BACK) / (HIT - BACK)), strike = go * go * go
        const bob = Math.sin((t - TURN) * 7) * 3 * (1 - round), swing = Math.sin(round * Math.PI) * px * 2.5, near = mixPt(hero, side, round)
        const at = mixPt(mixPt({ x: near.x, y: near.y + bob + (dir.y < 0 ? 0 : swing) }, back, draw), H.at, strike), size = (1.5 - 0.25 * round) + (0.1 * draw) - (0.35 * strike)
        this.drawPiece(a, at, size, { hot: Math.max(0.9 * (1 - (t - TURN) / 0.22), strike * 0.8), gleam: (t - TURN - 0.1) / 0.34, ghost: go > 0.1 ? { x: (back.x - H.at.x) * 0.075, y: (back.y - H.at.y) * 0.075 } : undefined })
      }
      // the Pokemon watches it come, and gathers itself
      this.hop(mon, 0, 0.05 * inOut((t - HELD) / (BACK - HELD)))
      this.look(1 + 0.12 * inOut(t / 0.9) + 0.03 * out((t - ROUND) / 0.1))
      return
    }
    if (once('hit', HIT)) { forgeSound.snap(after.filter(Boolean).length - 1); play('forge') }
    if (t < GO) {
      // the blow: it is in, white, and nothing moves
      this.drawStone(a, after, a.want, { gap: 1, lit: [0, 1, 2].map((i) => (i === a.f ? 1.4 : 0.12)), off: { x: -dir.x * px * 0.9, y: -dir.y * px * 0.9 } })
      bloom.style.background = hue; bloom.style.opacity = '0.55'
      this.hop(mon, 0, 0.07)
      this.look(1.2)
      return
    }
    const s = t - GO
    if (once('go', GO)) { forgeSound.trickle(); this.fx.spark(H.at.x, H.at.y, 34, hue, 260, 0.6); this.fx.spark(H.at.x, H.at.y, 12, '#ffffff', 190, 0.4); this.fx.ring(H.at.x, H.at.y, px * 2, px * 15, hue, 0.5, 8); this.fx.ring(H.at.x, H.at.y, px * 2, px * 9, '#ffffff', 0.32, 5) }
    // each facet already there answers in turn, in its own colour, and jumps in its seat
    const others = [0, 1, 2].filter((i) => i !== a.f && after[i]), when = (i: number) => (i === a.f ? 0 : 0.14 + others.indexOf(i) * 0.17), knock = shakeAt(s, 70)
    others.forEach((i) => { if (once(`answer${i}`, GO + when(i))) { play('resonance', others.indexOf(i) * 4); const at = this.home({ ...a, f: i }).at; this.fx.spark(at.x, at.y, 10, shardHex(after[i]), 130, 0.4) } })
    if (t < (a.last ? APART : END)) {
      this.drawStone(a, after, a.want, {
        gap: 1, run: clamp(s / 0.55), from: H.at, push: [0, 1, 2].map((i) => (i === a.f ? 0 : 0.9 * flare(s - when(i), 0.04, 0.3))), off: { x: -dir.x * px * 0.9 * spring(s, 0.5), y: -dir.y * px * 0.9 * spring(s, 0.5) },
        lit: [0, 1, 2].map((i) => (i === a.f ? 1.3 * clamp(1 - s / 0.5) : flare(s - when(i), 0.05, 0.36))),
      })
    }
    this.fill[a.f] = settle(clamp(s / 1.0), 3)
    this.light()
    const leap = clamp((s - 0.1) / 0.42)
    if (!a.last || t < APART) {
      bloom.style.opacity = String(0.55 * Math.pow(1 - clamp(s / 0.45), 2))
      this.hop(mon, leap < 1 ? -Math.sin(leap * Math.PI) * Math.min(15, h * 0.04) : 0, leap >= 1 ? 0.06 * clamp(1 - (s - 0.52) / 0.16) : leap <= 0 ? 0.07 : 0, 1 + 0.45 * flare(s - 0.08, 0.06, 0.4))
      this.look(1.2 - 0.12 * out(s / 0.3) - (a.last ? 0 : 0.08 * inOut((t - SET) / 0.42)), knock.x * 0.7, knock.y * 0.7)
    }
    if (once('set', SET)) a.landed()
    if (a.last && t >= APART) this.join(a, t, after, S, once)
    if (t >= (a.last ? LAST : END)) { this.fill[a.f] = 1; this.over(); this.light(); a.done() }
  }
  /** The third is in: they draw apart once more, and shut. One stone. */
  private join(a: Landing, t: number, after: (string | null)[], S: Pt, once: (k: string, from: number) => boolean): void {
    const { bloom, mon } = this.p, px = a.px, apart = inOut((t - APART) / (SLAM - APART)), shut = clamp((t - SLAM) / (CLAP - SLAM)), s = t - CLEAR, knock = shakeAt(s, 90)
    if (once('apart', APART)) forgeSound.pulse(2)
    if (t < CLAP) {
      this.drawStone(a, after, a.want, { gap: (1 + 1.5 * apart) * (1 - shut * shut), lit: [0, 1, 2].map(() => 0.35 * apart + 0.65 * shut) })
      this.hop(mon, 0, 0.07 * apart); this.look(1.08 + 0.05 * apart)
      return
    }
    if (once('clap', CLAP)) { play('hit'); bloom.style.background = '#fff3d4' }
    if (t < CLEAR) { bloom.style.opacity = '0.92'; this.drawStone(a, after, a.want, { gap: 0, lit: [1.4, 1.4, 1.4], size: 0.92 }); this.look(1.22); return }
    if (once('one', CLEAR)) {
      forgeSound.float()
      this.fx.ring(S.x, S.y, px * 5, px * 26, '#ffffff', 0.7, 9); this.fx.ring(S.x, S.y, px * 4, px * 18, shardHex(a.kind), 0.55, 6)
      for (let i = 0; i < 3; i++) { this.fx.spark(S.x, S.y, 18, shardHex(after[i]), 300, 0.8); this.fx.bolt(this.at(this.p.wells[i]), S, shardHex(after[i]), 0.4, 5) }
    }
    const leap = clamp((s - 0.08) / 0.46)
    bloom.style.opacity = String(0.92 * Math.pow(1 - clamp(s / 0.42), 2))
    this.drawStone(a, after, a.want, { gap: 0, lit: [0, 1, 2].map((i) => 1.2 * clamp(1 - s / 0.6) + 0.5 * flare(s - 0.3 - i * 0.1, 0.05, 0.25)), run: clamp(s / 0.6), from: S, size: 1 + 0.2 * spring(s, 0.55, 1.5) })
    this.hop(mon, leap < 1 ? -Math.sin(leap * Math.PI) * Math.min(24, this.p.root.clientHeight * 0.055) : 0, leap >= 1 ? 0.09 * clamp(1 - (s - 0.54) / 0.18) : 0, 1 + 0.6 * flare(s, 0.05, 0.5))
    this.look(1.22 - 0.12 * out(s / 0.25) - 0.1 * inOut((s - 0.25) / 0.5), knock.x, knock.y)
  }

  // ── and is taken back ──
  /** Out by the way it went in, a shard again, and into its place in the tray. The stone keeps the hollow. */
  take24(o: Piece & { to: HTMLElement; done: () => void }): void {
    this.kinds[o.f] = null
    if (this.reduced) { this.fill[o.f] = 0; this.light(); play('click'); window.setTimeout(() => { if (!this.gone) o.done() }, 60); return }
    forgeSound.lift()
    this.act = { ...o, k: 'take', t0: performance.now(), to: this.at(o.to), fired: new Set() } as Leaving
    this.kick()
  }
  private leave(a: Leaving, now: number): void {
    const t = (now - a.t0) / 1000, H = this.home(a), dir = SIDE_OF[a.f], px = a.px, w = this.p.root.clientWidth, hue = shardHex(a.kind)
    const once = (k: string, from: number): boolean => { if (t < from || a.fired.has(k)) return false; a.fired.add(k); return true }
    const OUT = 0.16, TURNED = 0.5, FALL = 0.62, HOME = 0.95, free = out((t - OUT) / (TURNED - OUT)), side = { x: clamp(H.at.x + dir.x * px * 8, px * 5, w - px * 5), y: H.at.y + Math.max(0.3, dir.y) * px * 8 }, at = mixPt(H.at, side, free)
    this.p.dark.style.opacity = String(0.45 * clamp(t / 0.15) * (1 - clamp((t - FALL) / 0.3)))
    this.drawStone(a, this.kinds, a.want, { push: [0, 1, 2].map(() => 0.5 * flare(t - OUT, 0.05, 0.3)), off: { x: -dir.x * px * 0.6 * spring(t - OUT, 0.4), y: 0 } })
    if (once('out', OUT)) { play('throw'); this.fx.spark(H.at.x, H.at.y, 12, hue, 120, 0.4) }
    this.fill[a.f] = 1 - inOut(t / 0.7)
    this.kinds[a.f] = a.kind; this.light(); this.kinds[a.f] = null // the colour runs out of the altar as the piece leaves
    if (t < TURNED) this.drawPiece(a, t < OUT ? { x: H.at.x + Math.sin(t * 90) * 1.5, y: H.at.y } : at, 1 + 0.35 * free, { hot: 0.5 * flare(t - OUT, 0.04, 0.25) })
    else if (t < FALL) { const flip = (t - TURNED) / (FALL - TURNED); if (flip < 0.5) this.drawPiece(a, at, 1.35, { wide: 1 - flip * 2, hot: 0.6 }); else this.carry(at, px * 0.6, 0, flip * 2 - 1, 1, `drop-shadow(0 0 4px ${hue}) brightness(1.4)`) }
    else { const q = clamp((t - FALL) / (HOME - FALL)); this.carry({ x: side.x + (a.to.x - side.x) * q, y: side.y + (a.to.y - side.y) * q * q - Math.sin(q * Math.PI) * 14 }, px * 0.6 + (2 - px * 0.6) * q, q * 180, 1, 1, '') }
    this.hop(this.p.mon, 0, 0.05 * flare(t - OUT, 0.1, 0.5))
    if (t >= HOME) { this.fill[a.f] = 0; this.over(); this.light(); play('click'); a.done() }
  }

  // ── the forging ──
  /** From the Key Stone going in: the order of events is the altar's own (choreo.ts), and the light it pours runs up into the stone and round its Pokemon. */
  start(kinds: string[], done: () => void): void {
    this.kinds = [...kinds]
    this.act = { k: 'forge', t0: performance.now(), gentle: this.reduced, kinds, fired: new Set(), bolt: 0, done }
    this.kick()
  }
  /** To the end of it, now. */
  skip(): void { if (this.act?.k === 'forge') this.end(this.act) }
  private end(a: Forging): void {
    hush()
    this.fill = [0, 0, 0]
    this.fx.clear()
    this.glow?.set({ ...CALM })
    const p = this.p
    // what comes after is on the screen before the light's hold on it is let go, or the old form shows for a frame
    this.act = null
    a.done()
    this.over()
    for (const el of [p.stone, p.mon, p.mega, p.key, p.beam, p.dark, p.bloom]) if (el) for (const k of ['opacity', 'translate', 'scale', 'filter', 'transform', 'height'] as const) if (!(k === 'opacity' && el === p.mon)) el.style[k] = ''
    this.kick()
  }
  private forge(a: Forging, now: number, w: number): void {
    const t = Math.max(0, now - a.t0) / 1000, u = t * (a.gentle ? LENGTH / GENTLE_LENGTH : 1), big = !a.gentle, p = this.p, g = this.s
    const gs = glowAt(t, { colour: [shardRgb(a.kinds[0]), shardRgb(a.kinds[1]), shardRgb(a.kinds[2])], prism: [isComet(a.kinds[0]), isComet(a.kinds[1]), isComet(a.kinds[2])] }, a.gentle)
    if (!gs) { this.end(a); return }
    this.glow?.set(gs)
    const once = (k: string, from: number): boolean => { if (u < from || a.fired.has(k)) return false; a.fired.add(k); return true }
    const C = this.at(p.centre), S = this.at(p.stone), who = p.mon ?? p.mega, tall = (who?.offsetHeight ?? 160) * 0.9, M = { x: w / 2, y: (p.mon?.parentElement?.offsetTop ?? S.y) - tall * 0.5 }
    if (once('key', KEYED)) { forgeSound.key(true); if (big) { this.fx.ring(C.x, C.y, 9, 120, '#ffffff', 0.5, 7); this.fx.spark(C.x, C.y, 30, '#ffd940', 220, 0.7) } }
    if (once('hum', 0.5)) forgeSound.hum(a.gentle ? 0.6 : 1.5)
    for (let i = 0; i < 3; i++) if (once(`facet${i}`, 0.7 + i * 0.4)) { forgeSound.pull(i); if (big) { this.fx.bolt(this.at(p.wells[i]), S, shardHex(a.kinds[i]), 0.4, 6); this.fx.spark(S.x, S.y, 14, shardHex(a.kinds[i]), 180, 0.5) } }
    if (once('drain', 2)) forgeSound.drain(a.gentle ? 0.5 : 1.2)
    if (big && u >= 0.7 && u < 2.6 && u - a.bolt > 0.15) { a.bolt = u; const i = Math.floor(Math.random() * 3); this.fx.bolt(this.at(p.wells[i]), S, '#dfe8ff', 0.2, 4, 0.2); if (Math.random() < 0.4) forgeSound.crackle() }
    for (let i = 0; i < 3; i++) if (once(`pulse${i}`, 3.25 + i * 0.35)) { forgeSound.pulse(i); if (big) this.fx.ring(S.x, S.y, 30, 130, shardHex(a.kinds[i]), 0.45, 6) }
    if (once('whine', 4.2)) forgeSound.whine(a.gentle ? 0.25 : 0.6)
    if (once('hush', STILL)) hush()
    if (once('bang', BANG)) { forgeSound.boom(); if (big) { this.fx.clear(); g.setTransform(1 / GRID, 0, 0, 1 / GRID, 0, 0); this.fx.ring(M.x, M.y, 40, w * 0.8, this.hue, 0.8, 14); for (let i = 0; i < 3; i++) this.fx.spark(M.x, M.y, 30, shardHex(a.kinds[i]), 460, 1.1) } }
    if (once('chime', 5.5)) forgeSound.chime()
    if (once('down', 6.02) && big) { play('thud'); const foot = p.mon?.parentElement?.offsetTop ?? S.y; for (const x of [-1, 1]) this.fx.spark(M.x + x * tall * 0.3, foot, 10, '#fff1c8', 120, 0.5) }
    if (big && u > 5.6 && Math.random() < 0.35) this.fx.mote(M.x + (Math.random() - 0.5) * w * 0.8, S.y, Math.random() < 0.5 ? '#fff6d8' : this.hue)

    // light from each facet winds up out of the stone and round the Pokemon, always behind it
    if (big && u < BANG) for (let k = 0; k < 3; k++) {
      const grown = clamp((u - 0.9 - k * 0.4) / 2.2), close = 1 - 0.75 * inOut((u - 4.2) / 0.6)
      g.fillStyle = shardHex(a.kinds[k])
      for (let i = 0; i < 64 * grown; i++) { const q = i / 64, turn = q * 5.4 + u * (3 + clamp(u - 3) * 1.6) + k * 2.1, deep = Math.cos(turn), x = M.x + Math.sin(turn) * tall * (0.24 + 0.44 * Math.sin(Math.min(1, q * 1.15) * Math.PI)) * close, y = S.y - (S.y - M.y + tall * 0.5) * q, s = deep > 0 || i % 9 === 0 ? 6 : 3; g.globalAlpha = (0.35 + 0.65 * (i / (64 * grown))) * (u > STILL ? clamp(1 - (u - STILL) / 0.1) : 1); g.fillRect(Math.round(x / GRID) * GRID, Math.round(y / GRID) * GRID, s, s) }
      g.globalAlpha = 1
    }
    // the light behind the new form: rays in its own colour, turning
    if (big && u >= BANG) for (let i = 0; i < 16; i++) { const r = (i / 16) * Math.PI * 2 + (u - BANG) * 0.35, wide = 0.1, len = w * (0.35 + 0.6 * out((u - BANG) / 0.35)); g.globalAlpha = 0.75 * (1 - inOut((u - 5.5) / 1)); g.fillStyle = i % 2 ? this.hue : shardHex(a.kinds[i % 3]); g.beginPath(); g.moveTo(M.x, M.y); g.lineTo(M.x + Math.cos(r - wide) * len, M.y + Math.sin(r - wide) * len); g.lineTo(M.x + Math.cos(r + wide) * len, M.y + Math.sin(r + wide) * len); g.fill() }
    g.globalAlpha = 1

    // the Key Stone is lifted over the middle of the altar, driven in, and stays, white-hot, until it is over
    const raise = out(u / 0.26), slam = Math.pow(clamp((u - 0.3) / (KEYED - 0.3)), 3)
    p.key.style.opacity = String(1 - clamp((u - 5.4) / 0.5))
    p.key.style.transform = big ? `translateY(${-(raise * 40) * (1 - slam) + 5 * spring(u - KEYED, 0.4)}px) scale(${1 + 0.35 * raise * (1 - slam)})` : ''
    p.key.style.filter = `brightness(${1 + gs.wells[3] * 1.4}) drop-shadow(0 0 ${8 + 20 * gs.wells[3]}px #fff)`
    // the light climbs from it into the stone
    const pour = clamp((u - 3.2) / 0.9), fade = 1 - clamp((u - STILL) / 0.2)
    p.beam.style.opacity = String(pour * fade * (0.75 + 0.25 * Math.sin(u * 30)))
    p.beam.style.height = `${Math.max(0, C.y - S.y) * out(pour)}px`
    // the stone: shaken and whitened, drawn small in the silence, and whole when it can be seen again
    const hot = clamp((u - 2) / 2.8), shud = big && u > 0.6 && u < STILL ? 0.5 + 2.6 * clamp((u - 0.6) / 4) : 0, still = clamp((u - STILL) / (BANG - STILL))
    p.stone.style.translate = shud ? `${(Math.random() - 0.5) * shud}px ${(Math.random() - 0.5) * shud}px` : ''
    p.stone.style.scale = String(u < BANG ? 1 + 0.06 * hot - 0.16 * inOut(still) : 1 + (big ? 0.24 * spring(u - BANG, 0.8, 1.5) : 0))
    p.stone.style.filter = u < BANG ? `brightness(${1 + hot * 2.2}) saturate(${1 - hot * 0.75}) drop-shadow(0 0 ${6 + hot * 20}px #fff)` : `brightness(${1 + 1.6 * (1 - clamp((u - BANG) / 0.8))}) drop-shadow(0 0 12px ${this.hue})`
    if (once('whole', BANG)) p.root.dataset.whole = '1'
    // the Pokemon fills with light until only its shape is left, gathers itself, and is something else: dark against the white, then in its own colours
    const pale = inOut((u - 2.9) / 1.3), changed = u >= BANG, beat = big && u > 4.2 && u < STILL ? 0.04 * Math.sin((u - 4.2) * 26) : 0
    if (p.mon) { p.mon.style.opacity = changed ? '0' : '1'; p.mon.style.filter = pale > 0 ? `contrast(${1 - pale}) brightness(${1 + pale}) drop-shadow(0 0 ${10 * pale}px #fff)` : ''; p.mon.style.transform = big ? `scale(${1 + 0.05 * pale + beat - 0.1 * inOut(still)}, ${1 + 0.05 * pale + beat - 0.13 * inOut(still)})` : '' }
    if (p.mega) {
      const shape = clamp((u - 5.46) / 0.5), drop = clamp((u - 5.62) / 0.4)
      p.mega.style.opacity = changed ? '1' : '0'
      p.mega.style.filter = big ? `brightness(${shape < 1 ? shape * 1.5 : 1.5 - 0.5 * clamp((u - 5.96) / 0.4)}) saturate(${0.3 + 0.7 * shape})` : `brightness(${1 + 2 * (1 - clamp((u - 5.3) / 1))})`
      p.mega.style.transform = big ? `translateY(${-9 * (1 - drop * drop)}px) scale(${1 + 0.07 * (1 - out((u - BANG) / 0.5)) + 0.04 * spring(u - 6.02, 0.4)}, ${1 + 0.07 * (1 - out((u - BANG) / 0.5)) - 0.07 * spring(u - 6.02, 0.4)})` : ''
    }
    p.dark.style.opacity = String(u < BANG ? 0.7 * clamp(u / 1.2) + 0.25 * clamp((u - 4.3) / 0.5) : 0)
    p.bloom.style.background = '#fff'
    p.bloom.style.opacity = String(u < BANG ? 0 : big ? 1 - inOut((u - 5.46) / 0.75) : 0.45 * (1 - clamp((u - BANG) / 1.2)))
    if (!big) return
    const k = shakeAt(u - BANG, w), d = shakeAt(u - KEYED, 80), land = shakeAt(u - 6.02, 40)
    this.look(u < BANG ? 1 + 0.03 * spring(u - KEYED, 0.4) + 0.13 * inOut((u - 0.6) / 4) + 0.05 * inOut(still) : 1.05 - 0.05 * out((u - BANG) / 1.1), (k.x + d.x + land.x) * 0.7, (k.y + d.y + land.y) * 0.7)
  }
}
