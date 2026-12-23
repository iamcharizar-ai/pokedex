// The map from close to: ground you walk. Tap where you want to go (or hold, or use the arrow keys) and you walk there, your partner behind you. A signpost has a word to say about the place,
// a door opens its town, and grass that stirs is a trip waiting in the place it grows in. What is not found yet lies under mist, and the mist is where you stop.
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { Game } from '../../../core/fold.ts'
import { isShut } from '../../../core/doors.ts'
import type { TownId } from '../../../core/towns.ts'
import { ROUTES, type Biome } from '../../../core/trips.ts'
import { still } from '../../lib/art.ts'
import { play } from '../../lib/sfx.ts'
import { useClock } from '../../screens/Sky.tsx'
import { nightAt } from '../Nursery.tsx'
import type { Nav } from '../Shell.tsx'
import { faceOf, youArt, youOf } from '../you.ts'
import { grassFront } from './art.ts'
import { paintGround, SIDE } from './ground.ts'
import { firm, H, Kind, kindAt, land, placeAt, TILE, W, wayTo } from './land.ts'
import { grain, type Pix } from './pix.ts'
import { flat, signs, standing, stirsOn, type Thing } from './scene.ts'
import { lookOf, PLAIN, walker, type Way } from './walker.ts'

type At = [number, number]
const reduced = (): boolean => matchMedia('(prefers-reduced-motion: reduce)').matches
const KEPT = 'pokedex.walk.v1', STEP_MS = 145
const sheets = new WeakMap<Pix, HTMLCanvasElement>()
/** A made picture as something a canvas can be given quickly. */
function sheet(p: Pix): HTMLCanvasElement {
  let c = sheets.get(p)
  if (!c) { c = document.createElement('canvas'); c.width = p.w; c.height = p.h; c.getContext('2d')!.putImageData(new ImageData(new Uint8ClampedArray(p.d.buffer as ArrayBuffer, p.d.byteOffset, p.d.byteLength), p.w, p.h), 0, 0); sheets.set(p, c) }
  return c
}
/** A battle sprite made half its size without blur: ink stays where most of it was, then the commonest colour. */
function small(img: HTMLImageElement): { c: HTMLCanvasElement; foot: number } | null {
  const w = img.naturalWidth, h = img.naturalHeight, a = document.createElement('canvas'); a.width = w; a.height = h
  const g = a.getContext('2d', { willReadFrequently: true })!; g.drawImage(img, 0, 0)
  const s = new Uint32Array(g.getImageData(0, 0, w, h).data.buffer), W2 = w >> 1, H2 = h >> 1, o = new Uint32Array(W2 * H2); let foot = 0, any = false
  for (let y = 0; y < H2; y++) for (let x = 0; x < W2; x++) {
    const px = [s[y * 2 * w + x * 2], s[y * 2 * w + x * 2 + 1], s[(y * 2 + 1) * w + x * 2], s[(y * 2 + 1) * w + x * 2 + 1]].filter((c) => c >>> 24 > 127); if (px.length < 2) continue
    const ink = px.filter((c) => (c & 255) + ((c >> 8) & 255) + ((c >> 16) & 255) < 150), of = ink.length > 1 ? ink : px, n = new Map<number, number>(); for (const c of of) n.set(c, (n.get(c) ?? 0) + 1)
    o[y * W2 + x] = [...n].sort((p, q) => q[1] - p[1])[0][0]; foot = y; any = true
  }
  if (!any) return null
  const c = document.createElement('canvas'); c.width = W2; c.height = H2; c.getContext('2d')!.putImageData(new ImageData(new Uint8ClampedArray(o.buffer), W2, H2), 0, 0); return { c, foot }
}
const load = (src: string): Promise<HTMLImageElement> => new Promise((ok, no) => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => ok(i); i.onerror = no; i.src = src })
/** Mist: a soft round for its edge and body, and a long wisp of light lying on it here and there. Whole pixels, nothing regular. */
let clouds: [HTMLCanvasElement, HTMLCanvasElement] | null = null
function mist(): [HTMLCanvasElement, HTMLCanvasElement] {
  if (clouds) return clouds
  const make = (w: number, h: number, f: (x: number, y: number) => string | null): HTMLCanvasElement => { const c = document.createElement('canvas'), g = c.getContext('2d')!; c.width = w; c.height = h; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = f(x, y); if (v) { g.fillStyle = v; g.fillRect(x, y, 1, 1) } } return c }
  const round = make(60, 60, (x, y) => { const r = Math.hypot(x - 30, y - 30) / 30 + Math.sin(Math.atan2(y - 30, x - 30) * 5) * 0.05; return r < 0.8 ? '#cbd9f1' : r < 0.9 ? '#bfcfec' : r < 1 && (x + y) % 2 ? '#bfcfec' : null })
  const wisp = make(72, 18, (x, y) => { const u = (x - 36) / 36, top = 5 + Math.sin(x / 7) * 2.4 + Math.sin(x / 3.1) * 1.2, low = 13 - Math.abs(u) * 3, on = Math.abs(u) < 1 && y > top + u * u * 5 && y < low; return on ? (y < top + u * u * 5 + 3 ? '#f3f8ff' : '#dfe9fa') : null })
  return (clouds = [round, wisp])
}

export function Walk({ game, here, nav, onPlace }: { game: Game; here: Biome; nav: Nav; /** whose ground you are on now */ onPlace: (b: Biome) => void }) {
  const box = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null), [size, setSize] = useState<At>([0, 0]), dark = nightAt(useClock())
  const open = game.trips.open, [read, setRead] = useState<Biome | null>(null), live = useRef({ game, nav, onPlace, dark }); live.current = { game, nav, onPlace, dark }
  const k = size[0] >= 640 ? 3 : 2, partner = game.partner, you = youOf(game)
  useLayoutEffect(() => { const el = box.current!, read = () => setSize([el.clientWidth, el.clientHeight]); read(); const ro = new ResizeObserver(read); ro.observe(el); return () => ro.disconnect() }, [])
  const go = useRef<(x: number, y: number) => void>(() => {})
  useEffect(() => {
    const el = canvas.current, g = el?.getContext('2d'); if (!g || !size[0]) return
    const w = Math.ceil(size[0] / k), h = Math.ceil(size[1] / k), free = new Set<Biome>(open), L = land(), calm = reduced(), day = game.today.day
    const kept = ((): At | null => { try { const p = JSON.parse(localStorage.getItem(KEPT) ?? 'null') as At | null; return p && Number.isInteger(p[0]) && Number.isInteger(p[1]) && firm(p[0], p[1], free) ? p : null } catch { return null } })()
    let at: At = kept ?? [...L.places[free.has(here) ? here : open[0]]], from: At = at, mid: At = at, tail: At = ([[2, 0], [-2, 0], [1, 0], [-1, 0], [0, -1]] as const).map(([i, j]): At => [at[0] + i, at[1] + j]).find((q) => firm(q[0], q[1], free)) ?? at, tailFrom: At = tail, since = -1e9, way: Way = 'down', path: At[] = [], then: (() => void) | null = null, foot = 0, want: At | null = null, place: Biome | null = null, done = false
    let men = walker(PLAIN), mate: { c: HTMLCanvasElement; foot: number } | null = null
    void load(youArt({ room: game.room })).then((i) => { const c = document.createElement('canvas'); c.width = i.naturalWidth; c.height = i.naturalHeight; const q = c.getContext('2d', { willReadFrequently: true })!; q.drawImage(i, 0, 0); men = walker(lookOf(q.getImageData(0, 0, c.width, c.height).data, c.width, faceOf(you))) }).catch(() => undefined)
    void load(still(partner.form, partner.shiny)).then((i) => { mate = small(i) }).catch(() => undefined)
    const post = signs(), stirs = (x: number, y: number): boolean => live.current.game.trips.bank > 0 && free.has(placeAt(x, y)) && stirsOn(x, y, day)
    const enter = (t: TownId) => { if (isShut(live.current.game.trips.doors, t)) { play('thud'); return } play('open'); live.current.nav.open({ k: 'town', id: t }) }
    const setOut = (b: Biome) => { play('open'); live.current.nav.open({ k: 'trail', place: b }) }
    const heed = () => { const b = placeAt(at[0], at[1]); if (b !== place) { place = b; live.current.onPlace(b) } }
    heed()
    /** walk to a tile, and do what is to be done there */
    const head = (x: number, y: number) => {
      then = null
      const house = L.houses.find((q) => Math.abs(q.x - x) <= 2 && y <= q.y && y >= q.y - 4 && !(y < q.y - 2 && firm(x, y, free))), sign = post.find((q) => q.x === x && (q.y === y || q.y === y + 1))
      if (house) { const t: At = [house.x, house.y + 1]; path = wayTo(at, t, free); const end = path.at(-1) ?? at; if (Math.abs(end[0] - t[0]) + Math.abs(end[1] - t[1]) < 3) then = () => enter(house.town) } else if (sign) { path = wayTo(at, [sign.x, sign.y + 1], free); then = () => { play('tap'); setRead(null); requestAnimationFrame(() => setRead(sign.place)) } } else { path = wayTo(at, [x, y], free); if (stirs(x, y) && (path.at(-1)?.[0] ?? at[0]) === x && (path.at(-1)?.[1] ?? at[1]) === y) then = () => setOut(placeAt(x, y)) }
      if (!path.length && then) { const f = then; then = null; f() }
    }
    const cam = (px: number, py: number): At => [Math.max(0, Math.min(W * TILE - w, Math.round(px + 8 - w / 2))), Math.max(0, Math.min(H * TILE - h, Math.round(py + 4 - h / 2)))]
    let look: At = cam(at[0] * TILE, at[1] * TILE)
    go.current = (cx, cy) => { want = [Math.floor((look[0] + cx / k) / TILE), Math.floor((look[1] + cy / k) / TILE)]; head(...want) }
    const squares = new Map<string, HTMLCanvasElement>()
    let things: Thing[] = [], thingsAt = '', id = 0, last = -1e9
    const keys = new Set<string>(), KEY: Record<string, At> = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }
    const down = (e: KeyboardEvent) => { if (!KEY[e.key] || (e.target as HTMLElement).closest?.('input,textarea,[role="tablist"]')) return; e.preventDefault(); keys.add(e.key); path = []; then = null }, up = (e: KeyboardEvent) => { keys.delete(e.key) }
    const next = (now: number) => {
      if (keys.size) { const [dx, dy] = KEY[[...keys].at(-1)!], t: At = [at[0] + dx, at[1] + dy]; way = dx < 0 ? 'left' : dx > 0 ? 'right' : dy < 0 ? 'up' : 'down'; if (firm(t[0], t[1], free)) path = [t]; else { const h2 = L.houses.find((q) => q.x === t[0] && q.y === t[1] && dy < 0); if (h2) { keys.clear(); enter(h2.town) } return } }
      const t = path.shift(); if (!t) return
      way = t[0] < at[0] ? 'left' : t[0] > at[0] ? 'right' : t[1] < at[1] ? 'up' : 'down'
      tailFrom = tail; tail = mid; mid = at; from = at; // two steps behind, so it never stands in front of you
       at = t; since = now; foot ^= 1
      heed(); try { localStorage.setItem(KEPT, JSON.stringify(at)) } catch { /* only for next time */ }
      if (keys.size && stirs(at[0], at[1])) { keys.clear(); then = () => setOut(placeAt(at[0], at[1])) }
    }
    const draw = (now: number) => {
      id = requestAnimationFrame(draw)
      const moving = now - since < STEP_MS
      if (!moving) { if (path.length || keys.size) next(now); else if (then && !done) { const f = then; then = null; f() } }
      const busy = now - since < STEP_MS
      if (document.hidden || (!busy && now - last < (calm ? 400 : 90))) return
      last = now
      const p = Math.min(1, (now - since) / STEP_MS), slide = (a: At, b: At): At => [Math.round((a[0] + (b[0] - a[0]) * p) * TILE), Math.round((a[1] + (b[1] - a[1]) * p) * TILE)], me = slide(from, at), pal = slide(tailFrom, tail), beat = calm ? 0 : Math.floor(now / 260)
      look = cam(me[0], me[1]); const [ox, oy] = look
      let owed = 1
      for (let j = Math.floor(oy / SIDE); j * SIDE < oy + h; j++) for (let i = Math.floor(ox / SIDE); i * SIDE < ox + w; i++) { const key = `${i}:${j}`; let c = squares.get(key); if (!c) { c = sheet(paintGround(i, j)); squares.set(key, c); if (squares.size > 30) squares.delete(squares.keys().next().value!) } g.drawImage(c, i * SIDE - ox, j * SIDE - oy) }
      // the square you are walking toward is painted before you see it, one a frame
      for (const [i, j] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) { const a = Math.floor((ox + w / 2 + i * w * 0.8) / SIDE), b = Math.floor((oy + h / 2 + j * h * 0.8) / SIDE), key = `${a}:${b}`; if (owed && a >= 0 && b >= 0 && a * SIDE < W * TILE && b * SIDE < H * TILE && !squares.has(key)) { squares.set(key, sheet(paintGround(a, b))); owed = 0 } }
      const x0 = Math.floor(ox / TILE), y0 = Math.floor(oy / TILE), x1 = Math.ceil((ox + w) / TILE), y1 = Math.ceil((oy + h) / TILE), key = `${x0}:${y0}`
      for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) for (const f of flat(x, y, beat)) g.drawImage(sheet(f), x * TILE - ox + (stirs(x, y) && beat % 6 < 3 ? (beat % 2) * 2 - 1 : 0), y * TILE - oy)
      if (key !== thingsAt) { things = standing(x0, y0, x1, y1 + 3); thingsAt = key }
      g.fillStyle = 'rgba(22,48,74,0.3)'; for (const t of things) if (t.p.w >= 30 && t.p.w < 60) { const cx = t.x - ox + (t.p.w >> 1), cy = t.foot - oy; for (let j = -4; j <= 4; j++) { const n = Math.round(14 * Math.sqrt(1 - (j / 4.6) ** 2)); g.fillRect(cx + 1 - n, cy + j, n * 2, 1) } }
      const step = busy ? (p < 0.6 ? 1 + foot : 0) : 0, feet = me[1] + 14, folk: { foot: number; f: () => void }[] = [{ foot: feet, f: () => {
        g.fillStyle = 'rgba(22,48,74,0.35)'; g.fillRect(me[0] + 2 - ox, me[1] + 13 - oy, 12, 3); g.fillRect(me[0] + 4 - ox, me[1] + 12 - oy, 8, 5)
        g.drawImage(sheet(men[way][step]), me[0] - ox, me[1] - 7 - (step ? 1 : 0) - oy); if (kindAt(at[0], at[1]) === Kind.grass && p > 0.4) g.drawImage(sheet(front(placeAt(at[0], at[1]))), at[0] * TILE - ox, at[1] * TILE - oy)
      } }]
      const m = mate; if (m && (tail[0] !== at[0] || tail[1] !== at[1])) folk.push({ foot: pal[1] + 13, f: () => {
        const mx = pal[0] + 8 - ox, my = pal[1] + 14 - oy, hop = busy && !calm ? Math.round(Math.sin(p * Math.PI) * 2) : beat % 4 === 0 ? 1 : 0, right = (busy ? tail[0] - tailFrom[0] : at[0] - tail[0]) > 0
        g.fillStyle = 'rgba(22,48,74,0.32)'; g.fillRect(mx - 10, my - 1, 20, 3); g.fillRect(mx - 7, my - 2, 14, 5)
        g.save(); g.translate(mx, my - m.foot - hop); if (right) g.scale(-1, 1); g.drawImage(m.c, -(m.c.width >> 1), 0); g.restore()
      } })
      let i = 0; folk.sort((a, b) => a.foot - b.foot)
      for (const t of things) { while (i < folk.length && folk[i].foot <= t.foot) folk[i++].f(); g.drawImage(sheet(t.p), t.x - ox, t.y - oy) } while (i < folk.length) folk[i++].f()
      // grass that stirs says so over its head
      for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) if (stirs(x, y)) { const bx = x * TILE + 3 - ox, by = y * TILE - 11 - (beat % 4 < 2 ? 1 : 0) - oy; g.fillStyle = '#2b1d33'; g.fillRect(bx, by + 1, 10, 9); g.fillRect(bx + 1, by, 8, 11); g.fillStyle = '#fff8e6'; g.fillRect(bx + 1, by + 1, 8, 9); g.fillStyle = '#e2413a'; g.fillRect(bx + 4, by + 2, 2, 4); g.fillRect(bx + 4, by + 7, 2, 2) }
      if (live.current.dark > 0.02) { g.fillStyle = `rgba(18,22,84,${(0.5 * live.current.dark).toFixed(3)})`; g.fillRect(0, 0, w, h); if (live.current.dark > 0.45) for (const q of L.houses) for (const s of [-28, 15]) { g.fillStyle = '#ffdf8a'; g.fillRect(q.x * TILE + 8 + s - ox, (q.y + 1) * TILE - 26 - oy, 13, 10); g.fillStyle = 'rgba(255,214,120,0.16)'; g.fillRect(q.x * TILE + 3 + s - ox, (q.y + 1) * TILE - 31 - oy, 23, 24) } }
      const [round, wisp] = mist(), shut = (x: number, y: number): boolean => x >= 0 && y >= 0 && x < W && y < H && kindAt(x, y) !== Kind.sea && !free.has(placeAt(x, y)); let by = false
      for (let y = y0 - 3; y < y1 + 3; y++) for (let x = x0 - 3; x < x1 + 3; x++) if ((x + y) % 2 === 0 && shut(x, y)) { const q = grain(x, y, 12), s = calm ? 0 : Math.round(Math.sin(now / 2300 + q * 9) * 3); if (Math.abs(x - at[0]) < 5 && Math.abs(y - at[1]) < 5) by = true; g.drawImage(round, x * TILE - 22 + Math.round((q - 0.5) * 9) + s - ox, y * TILE - 22 + Math.round((grain(x, y, 13) - 0.5) * 9) - oy) }
      for (let y = y0 - 3; y < y1 + 3; y++) for (let x = x0 - 5; x < x1 + 5; x++) if (grain(x, y, 14) > 0.955 && [-2, 0, 2].every((i) => shut(x + i, y) && shut(x + i, y + 1))) g.drawImage(wisp, x * TILE - 28 + (calm ? 0 : Math.round(Math.sin(now / 3400 + x) * 9)) - ox, y * TILE - oy)
      // nobody is swallowed at the edge of it
      if (by) for (const f of folk) f.f()
    }
    window.addEventListener('keydown', down); window.addEventListener('keyup', up); id = requestAnimationFrame(draw)
    return () => { done = true; cancelAnimationFrame(id); window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); try { localStorage.setItem(KEPT, JSON.stringify(at)) } catch { /* only for next time */ } }
    // what is open, who you are and who is with you make another walk; the rest is read as it changes
  }, [size[0], size[1], k, open.join(), partner.form, partner.shiny, you, game.today.day])
  // a finger held down leads the way
  const held = useRef(0), aim = (e: React.PointerEvent) => { const r = canvas.current!.getBoundingClientRect(); go.current(e.clientX - r.left, e.clientY - r.top) }
  return (
    <div className="over24" ref={box} data-noswipe>
      <canvas ref={canvas} width={Math.ceil(size[0] / k) || 1} height={Math.ceil(size[1] / k) || 1} style={{ width: Math.ceil(size[0] / k) * k, height: Math.ceil(size[1] / k) * k }} role="img" aria-label="The ground around you. Arrow keys walk; every place is also on the map when it is zoomed out."
        onPointerDown={(e) => { held.current = performance.now(); e.currentTarget.setPointerCapture(e.pointerId); aim(e) }} onPointerMove={(e) => { if (!e.buttons || performance.now() - held.current < 260) return; held.current = performance.now() - 130; aim(e) }} />
      {read && <p className="over-name" key={read} role="status" onAnimationEnd={() => setRead(null)}>{ROUTES[read].line}</p>}
    </div>
  )
}
const fronts = new Map<Biome, Pix>()
const front = (b: Biome): Pix => { let p = fronts.get(b); if (!p) fronts.set(b, (p = grassFront(b))); return p }
