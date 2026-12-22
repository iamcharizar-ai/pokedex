// The workshop's moving parts: one loop that keeps the altar's water, the air in the room, a shard on its way to its facet, and the forging. It owns time and
// light; Workshop.tsx owns what is true. Nothing here changes the game: a facet is in the ledger before its shard has left the shelf, so closing the app in the
// middle of any of this loses only the rest of the show.
//
// The altar (its light, its order of events and its sounds) is the one of screens/forge/, seen from the side instead of from above.
import { AltarGlow, CALM, loadAltarMaps, type GlowState } from '../../screens/forge/glow.ts'
import { glowAt, RESTING, settle } from '../../screens/forge/choreo.ts'
import { Particles, type Pt } from '../../screens/forge/fx.ts'
import { flashAt, shakeAt } from '../../screens/forge/director.ts'
import { GENTLE_LENGTH, LENGTH } from '../../screens/forge/machine.ts'
import { isComet, shardHex, shardRgb } from '../../screens/forge/look.ts'
import { forgeSound, hush } from '../../screens/forge/sound.ts'
import { DRIFT, facetPixels, PAD, type StoneArt } from './stone.ts'

const clamp = (x: number, a = 0, b = 1): number => Math.min(b, Math.max(a, x))
const out = (p: number): number => 1 - Math.pow(1 - clamp(p), 3)
const inOut = (p: number): number => { const x = clamp(p); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2 }

/** What drifts in the air, by the stone's first type: a direction, a shape and a pace, so a fire stone and a water stone do not feel alike. */
interface Air { rise: number; sway: number; size: number; n: number; how: 'dot' | 'ring' | 'shard' | 'spark' }
const AIR: Record<string, Air> = {
  Fire: { rise: 34, sway: 10, size: 2, n: 16, how: 'dot' }, Water: { rise: 20, sway: 16, size: 5, n: 10, how: 'ring' }, Ice: { rise: -16, sway: 12, size: 3, n: 14, how: 'shard' },
  Electric: { rise: 6, sway: 60, size: 2, n: 14, how: 'spark' }, Grass: { rise: -14, sway: 22, size: 3, n: 12, how: 'shard' }, Bug: { rise: 8, sway: 34, size: 2, n: 12, how: 'dot' },
  Psychic: { rise: 9, sway: 26, size: 5, n: 10, how: 'shard' }, Fairy: { rise: 11, sway: 20, size: 3, n: 14, how: 'spark' }, Ghost: { rise: 13, sway: 30, size: 6, n: 8, how: 'ring' },
  Dragon: { rise: 24, sway: 30, size: 3, n: 14, how: 'spark' }, Rock: { rise: -9, sway: 4, size: 3, n: 10, how: 'dot' }, Ground: { rise: -7, sway: 8, size: 2, n: 14, how: 'dot' }, Steel: { rise: 26, sway: 14, size: 2, n: 12, how: 'spark' },
}
const PLAIN: Air = { rise: 10, sway: 16, size: 2, n: 12, how: 'dot' }

export interface Parts {
  root: HTMLElement
  /** the altar's light, the sparks, and the air with whatever pixels are in flight */
  glow: HTMLCanvasElement; sparks: HTMLCanvasElement; air: HTMLCanvasElement
  /** three marks on the altar's wells and one on its middle: where they come out on the screen, once it lies flat */
  wells: (HTMLElement | null)[]; centre: HTMLElement
  /** the stone, its Pokemon in its own colours, the same in white, and the Mega */
  stone: HTMLElement; mon: HTMLElement | null; pale: HTMLElement | null; mega: HTMLElement | null
  key: HTMLElement; beam: HTMLElement; dark: HTMLElement; flash: HTMLElement; shard: HTMLElement
}
type Landing = { k: 'land'; t0: number; from: Pt; f: number; kind: string; last: boolean; art: StoneArt; px: number; opened: boolean; hit: boolean; done_: boolean; clap: boolean; landed: () => void; done: () => void }
type Forging = { k: 'forge'; t0: number; gentle: boolean; kinds: string[]; fired: Set<string>; bolt: number; done: () => void }

export class Show {
  private p: Parts
  private glow: AltarGlow | null = null
  private fx: Particles
  private g: CanvasRenderingContext2D
  private raf = 0
  private prev = 0
  private lastGlow = 0
  private act: Landing | Forging | null = null
  private kinds: (string | null)[] = [null, null, null]
  private fill = [0, 0, 0]
  private motes: { x: number; y: number; p: number; s: number }[] = []
  private kindOfAir: Air = PLAIN
  private hue = '#ffb35a'
  private gone = false
  readonly reduced: boolean
  constructor(parts: Parts, reduced: boolean) {
    this.p = parts
    this.reduced = reduced
    this.fx = new Particles(parts.sparks)
    this.g = parts.air.getContext('2d')!
    this.resize()
    loadAltarMaps().then(({ meta, images }) => { if (this.gone) return; try { this.glow = new AltarGlow(parts.glow, meta, images); this.light() } catch { /* no WebGL: the wells are lit by the stylesheet */ } }).catch(() => undefined)
    this.kick()
  }
  destroy(): void { this.gone = true; cancelAnimationFrame(this.raf); this.raf = 0; this.glow?.destroy(); this.glow = null; hush() }
  resize(): void {
    const w = this.p.root.clientWidth, h = this.p.root.clientHeight, d = Math.min(2, devicePixelRatio || 1)
    for (const c of [this.p.sparks, this.p.air]) { c.width = Math.round(w * d); c.height = Math.round(h * d) }
    this.g.setTransform(d, 0, 0, d, 0, 0)
    this.g.imageSmoothingEnabled = false
    this.glow?.resize()
    this.kick()
  }
  get busy(): boolean { return this.act !== null }
  /** Which stone is on the pedestal: what is set in it, and the air its type brings. */
  stone(kinds: (string | null)[], type: string, hue: string): void {
    this.kinds = [...kinds]
    if (!this.act) this.fill = kinds.map((k) => (k ? 1 : 0))
    this.kindOfAir = AIR[type] ?? PLAIN
    this.hue = hue
    this.motes = Array.from({ length: this.kindOfAir.n }, () => ({ x: Math.random(), y: Math.random(), p: Math.random() * 6.3, s: 0.5 + Math.random() }))
    this.light()
    this.kick()
  }
  private at(el: HTMLElement | null): Pt { const r = this.p.root.getBoundingClientRect(), b = (el ?? this.p.root).getBoundingClientRect(); return { x: b.left - r.left + b.width / 2, y: b.top - r.top + b.height / 2 } }
  /** Where an art pixel of the stone is on the screen. */
  private pixel(x: number, y: number, px: number): Pt { const c = this.at(this.p.stone); return { x: c.x + (x - 7) * px, y: c.y + (y - 7) * px } }

  private light(extra: Partial<GlowState> = {}): void {
    const k = this.kinds
    this.glow?.set({ ...CALM, fill: [this.fill[0], this.fill[1], this.fill[2]], colour: [shardRgb(k[0]), shardRgb(k[1]), shardRgb(k[2])], prism: [isComet(k[0]), isComet(k[1]), isComet(k[2])], wells: [RESTING * this.fill[0], RESTING * this.fill[1], RESTING * this.fill[2], 0], time: this.prev / 1000, ...extra })
  }
  private kick(): void { if (!this.raf && !this.gone) this.raf = requestAnimationFrame(this.frame) }
  private frame = (now: number): void => {
    this.raf = 0
    if (this.gone) return
    const dt = clamp((now - (this.prev || now)) / 1000, 0, 0.05)
    this.prev = now
    const w = this.p.root.clientWidth, h = this.p.root.clientHeight
    this.g.clearRect(0, 0, w, h)
    if (!this.reduced) this.breathe(dt, w, h, now / 1000)
    let again = !this.reduced
    if (this.act?.k === 'land') { this.land(this.act, now); again = true } else if (this.act?.k === 'forge') { this.forge(this.act, now, w, h); again = true }
    else if (!this.reduced && now - this.lastGlow > 60 && this.fill.some((f) => f > 0)) { this.lastGlow = now; this.light() }
    this.fx.draw(dt, w > 0 ? this.p.sparks.width / w : 1)
    if (this.fx.alive) again = true
    if (again) this.kick()
  }
  /** What hangs in the air. */
  private breathe(dt: number, w: number, h: number, t: number): void {
    const a = this.kindOfAir, g = this.g
    for (const m of this.motes) {
      m.y -= (a.rise * m.s * dt) / h
      if (m.y < 0) m.y += 1
      if (m.y > 1) m.y -= 1
      const x = m.x * w + Math.sin(t * (0.5 + m.s * 0.5) + m.p) * a.sway, y = m.y * h, s = a.size * (0.7 + m.s * 0.5)
      g.globalAlpha = clamp(Math.sin(m.y * Math.PI) * 0.85) * (a.how === 'spark' ? 0.35 + 0.65 * Math.abs(Math.sin(t * 5 * m.s + m.p)) : 0.75)
      g.fillStyle = g.strokeStyle = this.hue
      if (a.how === 'ring') { g.lineWidth = 1.5; g.beginPath(); g.arc(x, y, s, 0, 6.3); g.stroke() }
      else if (a.how === 'shard') { const k = Math.cos(t * m.s + m.p); g.beginPath(); g.moveTo(x, y - s); g.lineTo(x + s * 0.7 * k, y); g.lineTo(x, y + s); g.lineTo(x - s * 0.7 * k, y); g.fill() }
      else g.fillRect(Math.round(x), Math.round(y), Math.round(s), Math.round(s))
    }
    g.globalAlpha = 1
  }

  // ── a shard finds its facet ──
  /**
   * The shard leaves the shelf (`from`, on the screen) while the gap it is for lights up in its colour. In front of the gap it opens into the very piece that is
   * missing, in crystal of its own colour, and stays a moment to be read; then it slides home, locks, and cools into the stone. `landed` is when the picture under
   * it takes over; the third also claps the three together.
   */
  land24(o: { from: HTMLElement; f: number; kind: string; last: boolean; art: StoneArt; px: number; landed: () => void; done: () => void }): void {
    const r = this.p.root.getBoundingClientRect(), b = o.from.getBoundingClientRect()
    this.kinds[o.f] = o.kind
    if (this.reduced) {
      this.fill[o.f] = 1
      this.light()
      forgeSound.snap(o.f)
      o.landed()
      window.setTimeout(() => { if (!this.gone) o.done() }, 350)
      return
    }
    forgeSound.lift()
    this.act = { k: 'land', t0: performance.now(), from: { x: b.left - r.left + b.width / 2, y: b.top - r.top + b.height / 2 }, f: o.f, kind: o.kind, last: o.last, art: o.art, px: o.px, opened: false, hit: false, done_: false, clap: false, landed: o.landed, done: o.done }
    this.kick()
  }
  private land(a: Landing, now: number): void {
    const t = Math.max(0, now - a.t0) / 1000, { shard, dark, mon } = this.p, w = this.p.root.clientWidth, g = this.g, hue = shardHex(a.kind)
    const LIFT = 0.5, OPEN = 0.86, HOLD = 1.32, HIT = 1.6, SET = 2.15, END = a.last ? 3.05 : 2.5
    const parts = facetPixels(a.art, a.f), [cx, cy] = [parts.reduce((n, p) => n + p.x, 0) / parts.length + 0.5, parts.reduce((n, p) => n + p.y, 0) / parts.length + 0.5]
    const [dx, dy] = DRIFT[a.f], home = this.pixel(cx + dx, cy + dy, a.px), mid = this.at(this.p.stone)
    // it waits outside its own gap, on the side it goes in by, far enough to be seen whole and never off the edge
    const away = a.px * 7.5, len = Math.hypot(dx, dy) || 1, half = a.px * 6
    const wait = { x: Math.max(half, Math.min(w - half, home.x + (dx / len) * away)), y: Math.max(half * 0.8, home.y + (dy / len) * away * (dy < 0 ? 0.62 : 0.4)) }
    dark.style.opacity = String(t < SET ? 0.68 * clamp(t / 0.3) : 0.68 * (1 - clamp((t - SET) / 0.3)))
    // the gap it is for, ringed in its colour from the moment the shard leaves the shelf
    if (t < HIT) {
      const beat = 0.45 + 0.45 * Math.abs(Math.sin(t * 5.5)), at = (p: { x: number; y: number }) => this.pixel(p.x + 0.5, p.y + 0.5, a.px), has = new Set(parts.map((p) => p.y * 100 + p.x))
      g.fillStyle = hue
      for (const p of parts) { if ([[1, 0], [-1, 0], [0, 1], [0, -1]].every(([i, j]) => has.has((p.y + j) * 100 + p.x + i))) { g.globalAlpha = 0.16 * beat } else g.globalAlpha = beat; const e = at(p); g.fillRect(e.x - a.px / 2, e.y - a.px / 2, a.px + 0.5, a.px + 0.5) }
      g.globalAlpha = 1
    }
    // the shard, up from the shelf and turning
    const open = clamp((t - LIFT) / (OPEN - LIFT))
    if (open < 1) {
      const p = inOut(t / LIFT), s = 2 + 3.4 * p
      shard.style.opacity = String(1 - open)
      shard.style.transform = `translate(${a.from.x + (wait.x - a.from.x) * p}px, ${a.from.y + (wait.y - a.from.y) * p - Math.sin(p * Math.PI) * 26}px) translate(-50%, -50%) rotate(${(1 - p) * -220}deg) scale(${s * (1 + open * 0.35)})`
      shard.style.filter = `drop-shadow(0 0 ${3 + 4 * p}px ${hue}) brightness(${1 + 1.4 * open})`
    } else shard.style.opacity = '0'
    // it opens into the piece that is missing: the same pixels, in crystal of the shard's colour, held where it can be read, then home
    if (open > 0 && t < SET) {
      if (!a.opened) { a.opened = true; forgeSound.pull(a.f); this.fx.spark(wait.x, wait.y, 26, hue, 150, 0.5) }
      const q = clamp((t - HOLD) / (HIT - HOLD)), slide = q * q * q, size = (1.42 - 0.42 * slide) * (0.55 + 0.45 * out(open)), at = { x: wait.x + (home.x - wait.x) * slide, y: wait.y + (home.y - wait.y) * slide + (q > 0 ? 0 : Math.sin(t * 5) * 2.5) }
      const [hr, hg, hb] = shardRgb(a.kind).map((v) => v * 255), cool = clamp((t - HIT - 0.05) / (SET - HIT - 0.05)), hot = t < HIT ? clamp(1 - open * 1.25) : 1 - clamp((t - HIT) / 0.22), px = a.px * size, has = new Set(parts.map((p) => p.y * 100 + p.x))
      // a trail as it goes in
      if (q > 0.15 && q < 1) for (let k = 1; k <= 3; k++) { g.globalAlpha = 0.16 / k; g.fillStyle = hue; for (const p of parts) g.fillRect(at.x + (p.x + 0.5 - cx) * px + (wait.x - home.x) * 0.09 * k - px / 2, at.y + (p.y + 0.5 - cy) * px + (wait.y - home.y) * 0.09 * k - px / 2, px, px) }
      for (const p of parts) {
        const edge = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([i, j]) => !has.has((p.y + j) * 100 + p.x + i)), lit = (p.c[0] + p.c[1] + p.c[2]) / 765, x = at.x + (p.x + 0.5 - cx) * px, y = at.y + (p.y + 0.5 - cy) * px
        // crystal: the shard's colour, shaded by the stone's own light and dark, paler along its cut edge
        const k = 0.5 + lit * 0.62, c = [hr, hg, hb].map((v, n) => { const glass = Math.min(255, v * k + (edge ? 58 : lit > 0.8 ? 40 : 0)), own = p.c[n], m = glass + (own - glass) * (t < HIT ? 0.1 : 0.1 + 0.9 * cool); return Math.round(m + (255 - m) * hot * 0.85) })
        g.globalAlpha = 1; g.fillStyle = `rgb(${c[0]},${c[1]},${c[2]})`; g.fillRect(x - px / 2, y - px / 2, px + 0.6, px + 0.6)
      }
    }
    if (t < HIT) return
    if (!a.hit) {
      a.hit = true
      forgeSound.snap(this.kinds.filter(Boolean).length - 1); forgeSound.trickle()
      this.fx.spark(home.x, home.y, 38, hue, 240, 0.6); this.fx.ring(home.x, home.y, 6, a.px * 9, hue, 0.5, 4)
      mon?.animate([{ transform: 'none' }, { transform: 'translateY(-14px)' }, { transform: 'none' }, { transform: 'translateY(-5px)' }, { transform: 'none' }], { duration: 560, delay: 160, easing: 'ease-out' })
    }
    const k = shakeAt(t - HIT, 90)
    this.p.stone.style.translate = k.x || k.y ? `${k.x}px ${k.y}px` : ''
    // light runs once along the cut it closed
    if (t < SET + 0.25) {
      const run = clamp((t - HIT) / 0.5), rows = parts.filter((p) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([i, j]) => { const X = p.x + i, Y = p.y + j; return X >= 0 && Y >= 0 && X < 14 && Y < 14 && a.art[Y * 14 + X][3] > 60 && !parts.some((q) => q.x === X && q.y === Y) })).sort((p, q) => Math.atan2(p.y - cy, p.x - cx) - Math.atan2(q.y - cy, q.x - cx))
      rows.forEach((p, n) => { const d = Math.abs(n / rows.length - run * 1.3); if (d > 0.3) return; const e = this.pixel(p.x + 0.5 + dx, p.y + 0.5 + dy, a.px); g.globalAlpha = 1 - d / 0.3; g.fillStyle = '#fff'; g.fillRect(e.x - a.px / 2, e.y - a.px / 2, a.px + 0.5, a.px + 0.5) })
      g.globalAlpha = 1
    }
    if (t >= SET && !a.done_) { a.done_ = true; a.landed() }
    this.fill[a.f] = settle(clamp((t - HIT) / 1.1), 3)
    this.light()
    // the third: they are one shape now, and it is heard
    if (a.last && t >= 2.45 && !a.clap) {
      a.clap = true
      forgeSound.float()
      this.fx.ring(mid.x, mid.y, a.px * 5, a.px * 15, '#ffffff', 0.7, 5); this.fx.spark(mid.x, mid.y, 40, '#ffffff', 260, 0.8)
      for (let i = 0; i < 3; i++) this.fx.bolt(this.at(this.p.wells[i]), mid, shardHex(this.kinds[i]), 0.35, 2.5)
      this.p.stone.animate([{ scale: 1.16 }, { scale: 0.96 }, { scale: 1 }], { duration: 420, easing: 'ease-out' })
    }
    if (t >= END) { this.act = null; this.fill[a.f] = 1; dark.style.opacity = ''; this.p.stone.style.translate = ''; this.light(); a.done() }
  }

  // ── the forging ──
  /** From the Key Stone going in: the order of events is the altar's own (choreo.ts), and the light it pours runs up into the stone and across to its Pokemon. */
  start(kinds: string[], done: () => void): void {
    this.kinds = [...kinds]
    this.act = { k: 'forge', t0: performance.now(), gentle: this.reduced, kinds, fired: new Set(), bolt: 0, done }
    this.kick()
  }
  /** To the end of it, now. */
  skip(): void { if (this.act?.k === 'forge') this.end(this.act) }
  private end(a: Forging): void {
    hush()
    this.act = null
    this.fill = [0, 0, 0]
    this.fx.clear()
    this.glow?.set({ ...CALM })
    const p = this.p
    // what comes after is on the screen before the light's hold on it is let go, or the old form shows for a frame
    a.done()
    p.root.style.translate = ''
    for (const el of [p.stone, p.mon, p.pale, p.mega, p.key, p.beam, p.dark, p.flash]) if (el) for (const k of ['opacity', 'translate', 'scale', 'filter', 'transform', 'height'] as const) if (!(k === 'opacity' && el === p.mon)) el.style[k] = ''
    this.kick()
  }
  private forge(a: Forging, now: number, w: number, h: number): void {
    const t = Math.max(0, now - a.t0) / 1000, u = t * (a.gentle ? LENGTH / GENTLE_LENGTH : 1), big = !a.gentle, p = this.p
    const gs = glowAt(t, { colour: [shardRgb(a.kinds[0]), shardRgb(a.kinds[1]), shardRgb(a.kinds[2])], prism: [isComet(a.kinds[0]), isComet(a.kinds[1]), isComet(a.kinds[2])] }, a.gentle)
    if (!gs) { this.end(a); return }
    this.glow?.set(gs)
    const once = (k: string, from: number): boolean => { if (u < from || a.fired.has(k)) return false; a.fired.add(k); return true }
    const C = this.at(p.centre), S = this.at(p.stone)
    if (once('key', 0)) { forgeSound.key(true); if (big) { this.fx.ring(C.x, C.y, 8, 90, '#ffffff', 0.5, 3); this.fx.spark(C.x, C.y, 26, '#ffd940', 170, 0.7) } }
    if (once('hum', 0.5)) forgeSound.hum(a.gentle ? 0.6 : 1.5)
    for (let i = 0; i < 3; i++) if (once(`facet${i}`, 0.6 + i * 0.4)) { forgeSound.pull(i); if (big) { this.fx.bolt(this.at(p.wells[i]), S, shardHex(a.kinds[i]), 0.4, 3); this.fx.spark(S.x, S.y, 14, shardHex(a.kinds[i]), 180, 0.5) } }
    if (once('drain', 2)) forgeSound.drain(a.gentle ? 0.5 : 1.2)
    if (big && u >= 0.6 && u < 2.6 && u - a.bolt > 0.13) { a.bolt = u; const i = Math.floor(Math.random() * 3); this.fx.bolt(this.at(p.wells[i]), S, '#dfe8ff', 0.2, 2, 0.2); if (Math.random() < 0.4) forgeSound.crackle() }
    for (let i = 0; i < 3; i++) if (once(`pulse${i}`, 3.25 + i * 0.35)) { forgeSound.pulse(i); if (big) this.fx.ring(S.x, S.y, 20, 100, '#ffffff', 0.4, 2) }
    if (once('whine', 4.2)) forgeSound.whine(a.gentle ? 0.25 : 0.6)
    if (once('hush', 4.8)) hush()
    if (once('bang', 5.2)) { forgeSound.boom(); if (big) { this.fx.rayBurst(S); this.fx.ring(S.x, S.y, 20, h * 0.7, '#ffffff', 0.8, 6); this.fx.spark(S.x, S.y, 80, '#ffffff', 420, 1) } }
    if (once('chime', 5.45)) forgeSound.chime()
    if (big && u > 5.5 && Math.random() < 0.3) this.fx.mote(S.x + (Math.random() - 0.5) * 90, S.y + 30, Math.random() < 0.5 ? '#fff6d8' : this.hue)

    // the Key Stone drops into the middle of the altar and stays, white-hot, until it is over
    const drop = clamp(u / 0.2)
    p.key.style.opacity = String(clamp(drop * 2) * (1 - clamp((u - 5.4) / 0.8)))
    p.key.style.transform = `translateY(${-(1 - out(drop)) * 70}px)`
    p.key.style.filter = `brightness(${1 + gs.wells[3] * 1.4}) drop-shadow(0 0 ${8 + 20 * gs.wells[3]}px #fff)`
    // the light climbs from it into the stone
    const pour = clamp((u - 3.2) / 0.9), fade = 1 - clamp((u - 5.3) / 0.5)
    p.beam.style.opacity = String(pour * fade * (0.75 + 0.25 * Math.sin(u * 30)))
    p.beam.style.height = `${Math.max(0, C.y - S.y) * out(pour)}px`
    // the stone: shaken, lifted, whitened; whole when the white clears
    const lift = inOut((u - 2) / 2.4) * h * 0.035, hot = clamp((u - 2) / 2.8), shud = big && u > 0.6 && u < 5.2 ? 0.5 + 2.6 * clamp((u - 0.6) / 4) : 0
    p.stone.style.translate = u < 5.2 ? `${(Math.random() - 0.5) * shud}px ${-lift + (Math.random() - 0.5) * shud}px` : `0 ${-lift * (1 - out((u - 5.3) / 1.1))}px`
    p.stone.style.filter = u < 5.2 ? `brightness(${1 + hot * 2.2}) saturate(${1 - hot * 0.75}) drop-shadow(0 0 ${6 + hot * 26}px #fff)` : `brightness(${1 + 1.6 * (1 - clamp((u - 5.3) / 1))}) drop-shadow(0 0 18px ${this.hue})`
    if (once('whole', 5.22)) p.root.dataset.whole = '1'
    // and across: the Pokemon goes white, swells, and is something else when it can be seen again
    const pale = clamp((u - 3.4) / 0.9), after = u >= 5.25, beat = u > 4.2 && u < 5.2 ? 1 + 0.07 * Math.sin((u - 4.2) * (big ? 26 : 9)) : 1
    if (p.mon) p.mon.style.opacity = after ? '0' : String(1 - pale)
    if (p.pale) { p.pale.style.opacity = after ? '0' : String(pale); p.pale.style.scale = String((1 + 0.12 * inOut((u - 4) / 1.2)) * beat) }
    if (p.mega) { const m = clamp((u - 5.3) / 1); p.mega.style.opacity = after ? '1' : '0'; p.mega.style.filter = `brightness(${1 + 6 * (1 - m)}) saturate(${m})`; p.mega.style.scale = String(1.14 - 0.14 * out(m)) }
    p.dark.style.opacity = String(u < 5.2 ? 0.66 * clamp(u / 1.2) : 0.66 * (1 - clamp((u - 5.3) / 1)))
    if (big) { p.flash.style.opacity = String(flashAt(u)); const k = shakeAt(u - 5.2, w); p.root.style.translate = k.x || k.y ? `${k.x}px ${k.y}px` : '' }
    else p.flash.style.opacity = String(u >= 5.2 ? 0.45 * (1 - clamp((u - 5.2) / 1.2)) : 0)
  }
}
export { PAD }
