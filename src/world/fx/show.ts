// The clock of a fight. Every movement of a turn, on the sprites and on the two pixel canvases (one behind the Pokemon, one in front), is a function of
// one time that runs here: so a blow can stop it for a moment, a tap can hurry it, and it can be stopped at any frame to be looked at.
// It decides nothing and saves nothing. With reduced motion nothing is drawn and nothing waits but the words.
import { clamp, dot, hump, rnd, type G, type P } from './pen.ts'

export const calm = (): boolean => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches
/** A sprite as it stands now, on the canvas' grid: its picture, and the box of what is really drawn. */
export interface Snap { pic: HTMLCanvasElement; /** where the picture's corner goes */ px: number; py: number; l: number; t: number; w: number; h: number; mid: P; foot: P; /** its solid pixels, in the picture */ dots: [x: number, y: number][] }
export interface Pose { x?: number; y?: number; sx?: number; sy?: number; turn?: number; bright?: number; /** all white, or all black */ flat?: 'white' | 'black' | 'storm'; hue?: string; hide?: boolean; /** how much of it, from the feet up, has gone into the ground */ sink?: number }
interface Act { at: number; ms: number; draw?: (g: G, p: number, t: number) => void; each?: (p: number, t: number) => void; back?: boolean; done: () => void }
export interface Seats { root: HTMLElement | null; place: HTMLElement | null; front: HTMLCanvasElement | null; back: HTMLCanvasElement | null }

export class Show {
  t = 0
  speed = 1
  k = 2
  w = 1
  h = 1
  live = true
  /** a page that looks at single frames steps the time itself */
  manual = false
  /** what is asked for now has been going for this long already: a blow is at its widest when time stops, not at its first dot */
  ahead = 0
  private seats: () => Seats
  private acts = new Set<Act>()
  private kept = new Map<string, Act>()
  private posed = new Map<HTMLElement, Pose>()
  /** over, and still on the canvas for this one frame: what comes after it is asked for in between, and there must be no empty picture there */
  private spent: Act[] = []
  private held = 0
  private knocked: HTMLElement | null = null
  private quake = { power: 0, until: 0, ms: 1 }
  private raf = 0
  private last = 0
  private drawn = -99
  private shut: (() => void)[] = []
  constructor(seats: () => Seats) { this.seats = seats }

  // ── time ──
  /** Draw for `ms`. `p` runs from 0 to 1. Resolves when it is over. */
  play(ms: number, draw: Act['draw'], o: { back?: boolean; wait?: number } = {}): Promise<void> { return this.add({ at: this.t + (o.wait ?? 0) - this.ahead, ms, draw, back: o.back }) }
  /** Move something for `ms`, without drawing. */
  move(ms: number, each: Act['each'], wait = 0): Promise<void> { return this.add({ at: this.t + wait - this.ahead, ms, each }) }
  wait(ms: number): Promise<void> { return calm() && !this.manual ? new Promise((r) => { window.setTimeout(r, Math.min(ms, 220) / this.speed) }) : this.add({ at: this.t, ms }) }
  /** Something that stays until it is dropped: a shield, a storm. */
  keep(name: string, draw: Act['draw'], back = false): void { if (calm()) return; this.drop(name); const a: Act = { at: this.t, ms: Infinity, draw, back, done: () => undefined }; this.kept.set(name, a); this.acts.add(a); this.wake() }
  drop(name: string): void { const a = this.kept.get(name); if (a) { this.acts.delete(a); this.kept.delete(name) } }
  private add(a: Omit<Act, 'done'>): Promise<void> {
    if (!this.live || (calm() && !this.manual)) return Promise.resolve()
    return new Promise((done) => { this.acts.add({ ...a, done }); this.wake() })
  }
  /** The blow lands: time stands still, and whoever was struck shivers. */
  stop(ms: number, who?: HTMLElement | null): void { if (calm()) return; this.held = Math.max(this.held, ms); this.knocked = who ?? null }
  shake(power: number, ms = 300): void { if (!calm() && power > 0) { this.quake = { power: Math.min(7, power), until: this.t + ms, ms }; void this.move(ms, () => undefined) } }
  hurry(): void { this.speed = Math.min(6, this.speed < 2 ? 3 : 6); this.held = Math.min(this.held, 20) }

  // ── the canvases ──
  private size(): void {
    const { place, front, back } = this.seats()
    if (!place) return
    this.k = place.clientWidth < 560 ? 2 : 3; this.w = Math.max(1, Math.ceil(place.clientWidth / this.k)); this.h = Math.max(1, Math.ceil(place.clientHeight / this.k))
    for (const c of [front, back]) if (c && (c.width !== this.w || c.height !== this.h)) { c.width = this.w; c.height = this.h; c.style.width = `${this.w * this.k}px`; c.style.height = `${this.h * this.k}px` }
  }
  private wake(): void { if (!this.raf && !this.manual && this.live) { this.last = performance.now(); this.raf = requestAnimationFrame(this.tick) } }
  private tick = (now: number): void => {
    this.raf = 0
    this.step(clamp(now - this.last, 0, 90)); this.last = now
    if ((this.acts.size || this.spent.length) && this.live && !this.raf) this.raf = requestAnimationFrame(this.tick)
  }
  /** Let `dt` real milliseconds go by. */
  step(dt: number): void {
    if (!this.live) return
    let run = dt * this.speed
    if (this.held > 0) { const h = Math.min(this.held, dt); this.held -= h; run = (dt - h) * this.speed }
    this.t += run
    const over: Act[] = []
    for (const a of this.spent) this.acts.delete(a)
    this.spent = []
    for (const a of this.acts) { const t = this.t - a.at; if (t < 0) continue; if (t >= a.ms) over.push(a); a.each?.(clamp(t / a.ms), Math.min(t, a.ms)) }
    const real = performance.now()
    if (this.manual || real - this.drawn > 26 || this.acts.size === over.length) { this.drawn = real; this.paint() }
    this.wear()
    this.spent = over
    for (const a of over) a.done()
  }
  private paint(): void {
    this.size()
    const { front, back } = this.seats()
    for (const [c, isBack] of [[back, true], [front, false]] as const) {
      const g = c?.getContext('2d')
      if (!g) continue
      g.clearRect(0, 0, this.w, this.h); g.imageSmoothingEnabled = false
      for (const a of this.acts) { const t = this.t - a.at; if (a.draw && Boolean(a.back) === isBack && t >= 0) { a.draw(g, a.ms === Infinity ? 0 : clamp(t / a.ms), t); g.globalAlpha = 1 } }
    }
  }

  // ── the sprites ──
  pose(el: HTMLElement | null | undefined, p: Pose | null): void { if (!el || (calm() && !this.manual)) return; if (p) this.posed.set(el, p); else { this.posed.delete(el); bare(el) } }
  private wear(): void {
    const k = this.k, shaken = this.held > 0 && this.knocked, { place } = this.seats()
    for (const [el, p] of this.posed) {
      const j = shaken === el ? (Math.floor(this.held / 24) % 2 ? 2 : -2) : 0
      el.style.translate = `${Math.round((p.x ?? 0) + j) * k}px ${Math.round(p.y ?? 0) * k}px`; el.style.scale = `${p.sx ?? 1} ${p.sy ?? 1}`; el.style.rotate = `${p.turn ?? 0}deg`
      el.style.filter = p.flat === 'white' ? 'brightness(0) invert(1)' : p.flat === 'black' ? 'brightness(0)' : p.flat === 'storm' ? 'brightness(0) invert(0.27) sepia(1) saturate(9) hue-rotate(292deg)' : p.bright || p.hue ? `var(--lit) ${p.hue ?? ''} brightness(${p.bright ?? 1})` : ''
      el.style.opacity = p.hide ? '0' : ''; el.style.clipPath = p.sink ? `inset(-60% -60% ${p.sink * 100}% -60%)` : ''
    }
    const q = this.quake, left = q.until - this.t
    if (place) { if (left > 0) { const f = left / q.ms, i = Math.floor(this.t / 34); place.style.translate = `${Math.round((rnd(i) * 2 - 1) * q.power * f) * k}px ${Math.round((rnd(i + 99) * 2 - 1) * q.power * f) * k}px` } else if (place.style.translate) place.style.translate = '' }
  }
  /** Everyone as they were: nothing of a show may outlast it. */
  rest(): void { this.mark('rise', false); this.mark('swap', false); for (const el of this.posed.keys()) bare(el); this.posed.clear(); this.held = 0; this.quake.until = 0; this.speed = 1; const p = this.seats().place; if (p) p.style.translate = ''; for (const n of [...this.kept.keys()]) this.drop(n); if (!this.acts.size) this.paint(); else this.wake() }
  /** Say on the screen's own element that something great is under way (battle24.css clears the plates away for it). */
  mark(name: 'rise' | 'swap', on: boolean): void { const r = this.seats().root; if (on) r?.setAttribute(`data-${name}`, ''); else r?.removeAttribute(`data-${name}`) }
  onShut(f: () => void): void { this.shut.push(f) }
  close(): void { this.rest(); this.live = false; cancelAnimationFrame(this.raf); this.raf = 0; const all = [...this.acts]; this.acts.clear(); this.spent = []; for (const a of all) a.done(); for (const f of this.shut.splice(0)) f() }
  open(): void { this.live = true }

  /** What stands there now, in the canvas' pixels. */
  snap(fig: HTMLElement | null | undefined): Snap | null {
    const { place } = this.seats()
    if (!fig || !place) return null
    this.size()
    const img = [...fig.querySelectorAll('img')].find((i) => !i.hidden && i.complete && i.naturalWidth > 0 && i.style.visibility !== 'hidden')
    const o = place.getBoundingClientRect(), k = this.k
    if (img) {
      const r = img.getBoundingClientRect(), f = img.closest('.pose-strip')?.getBoundingClientRect() ?? r, w = Math.max(1, Math.round(f.width / k)), h = Math.max(1, Math.round(f.height / k))
      const pic = document.createElement('canvas'); pic.width = w; pic.height = h
      const g = pic.getContext('2d', { willReadFrequently: true })!
      g.imageSmoothingEnabled = false
      try {
        g.drawImage(img, Math.round((r.left - f.left) / k / w) * w, 0, r.width / k, h)
        const d = g.getImageData(0, 0, w, h).data, dots: [number, number][] = []
        let l = w, t = h, a = 0, b = 0
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4 + 3; if (d[i] > 100) { dots.push([x, y]); l = Math.min(l, x); a = Math.max(a, x); t = Math.min(t, y); b = Math.max(b, y) } }
        if (dots.length > 20) { const px = Math.round((f.left - o.left) / k), py = Math.round((f.top - o.top) / k); return { pic, px, py, l: px + l, t: py + t, w: a - l + 1, h: b - t + 1, mid: { x: px + (l + a) / 2, y: py + (t + b) / 2 }, foot: { x: px + (l + a) / 2, y: py + b }, dots } }
      } catch { /* a picture that cannot be read: its box will do */ }
    }
    const r = fig.getBoundingClientRect(), w = Math.max(10, r.width / k), h = Math.max(10, r.height / k), l = (r.left - o.left) / k, t = (r.top - o.top) / k
    const pic = document.createElement('canvas'); pic.width = 1; pic.height = 1
    return { pic, px: l, py: t, l, t, w, h, mid: { x: l + w / 2, y: t + h / 2 }, foot: { x: l + w / 2, y: t + h }, dots: [] }
  }
  /** Words over the scene, moved by the same clock. */
  label(host: HTMLElement | null, text: string, at: P, cls: string, ms: number, at2: (p: number) => { x?: number; y?: number; s?: number }): Promise<void> {
    if (!host) return Promise.resolve()
    const b = document.createElement('b'), put = (p: number) => { const q = at2(p); b.style.left = `${Math.round(at.x + (q.x ?? 0)) * this.k}px`; b.style.top = `${Math.round(at.y + (q.y ?? 0)) * this.k}px`; b.style.scale = String(q.s ?? 1) }
    b.className = cls; b.textContent = text; b.style.translate = '-50% -50%'; put(calm() ? 0.5 : 0); host.append(b)
    const off = () => b.remove()
    this.onShut(off)
    if (calm() && !this.manual) { window.setTimeout(off, 600); return Promise.resolve() }
    return this.move(ms, put).then(off)
  }
}
/** Somebody just put in the scene, once their own picture is there and has stopped changing: a rear view takes a moment to be found, and a front one may stand in for it. */
export async function settled(s: Show, fig: () => HTMLElement | null, was: Snap | null = null): Promise<{ el: HTMLElement | null; b: Snap | null }> {
  let key = '', same = 0
  for (let i = 0; i < 18; i++) {
    await new Promise((r) => { window.setTimeout(r, i ? 25 : 0) })
    const el = fig(), img = el && [...el.querySelectorAll('img')].find((x) => !x.hidden), front = i < 14 && img && el?.closest('.f-me') && !/back|battle-art|^data:/.test(img.src), now = img && !front && img.complete && img.style.visibility !== 'hidden' ? `${img.src}/${img.style.width}` : ''
    same = now && now === key ? same + 1 : 0; key = now
    if (same >= 2) { const b = s.snap(el); if (b?.dots.length) return { el, b } }
  }
  const el = fig(), b = s.snap(el)
  return { el, b: b?.dots.length ? b : was }
}
const bare = (el: HTMLElement): void => { for (const s of ['translate', 'scale', 'rotate', 'filter', 'opacity', 'clip-path']) el.style.removeProperty(s) }

/** The shape of a sprite in one colour. */
const flats = new WeakMap<HTMLCanvasElement, Map<string, HTMLCanvasElement>>()
export function flatOf(s: Snap, c: string): HTMLCanvasElement {
  let m = flats.get(s.pic)
  if (!m) flats.set(s.pic, (m = new Map()))
  let q = m.get(c)
  if (!q) { q = document.createElement('canvas'); q.width = s.pic.width; q.height = s.pic.height; const g = q.getContext('2d')!; g.fillStyle = c; for (const [x, y] of s.dots) g.fillRect(x, y, 1, 1); m.set(c, q) }
  return q
}
/** Dim what is behind, evenly; or leave only bands of light running out from a point, as in the frame of a comic. */
export const dim = (g: G, w: number, h: number, c: string, a: number): void => { if (a <= 0) return; g.globalAlpha = a; g.fillStyle = c; g.fillRect(0, 0, w, h); g.globalAlpha = 1 }
export const flick = (t: number, ms = 60): boolean => Math.floor(t / ms) % 2 === 0
export { dot, hump }
