// Evolution, as an event of its own. It is in the ledger before the first light, so closing the app in the middle loses only the rest of the show.
// Everything on screen is a function of the time since it began: nothing to fall out of step, and it can be stopped at any frame to be looked at.
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { createPortal } from 'react-dom'
import { nameOf } from '../../core/fold.ts'
import { baseOf } from '../../core/basestats.ts'
import { learnset, MOVE_LIST } from '../../core/moves.ts'
import { play } from '../lib/sfx.ts'
import { typeColor } from '../screens/types.ts'
import { TypeSign, typesOf } from './bits.tsx'
import { Figure } from './Place.tsx'

export interface Change { from: string; to: string; shiny?: boolean; lv: number; name: string; /** the first of its kind you have had */ first?: boolean }
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x)), out = (p: number) => 1 - Math.pow(1 - clamp(p), 3)
/** Seconds: it whitens, the two shapes trade places faster and faster, it breaks open, it stands there. */
const WHITE = 1.1, TRADE = 1.6, OPEN = 4.7, SHOWN = 5.9
/** When the outline changes over. Never faster than four times a second. */
export const SWAPS: number[] = (() => { const at: number[] = []; let t = TRADE, gap = 0.66; while (t < OPEN - 0.3) { at.push(t); t += gap; gap = Math.max(0.25, gap * 0.8) } return at })()
export const showsNew = (t: number): boolean => t >= OPEN || SWAPS.filter((s) => s <= t).length % 2 === 1

function paint(g: CanvasRenderingContext2D, w: number, h: number, t: number, cy: number, hues: string[]): void {
  g.clearRect(0, 0, w, h)
  const cx = w / 2, build = clamp((t - 0.5) / (OPEN - 0.5)), burst = clamp((t - OPEN) / 1.5)
  // light on the ground and behind it
  const glow = t < OPEN ? build : 1 - burst * 0.6, r = 90 + glow * 130, lamp = g.createRadialGradient(cx, cy, 8, cx, cy, r)
  lamp.addColorStop(0, `rgba(255,255,255,${0.5 * glow})`); lamp.addColorStop(0.35, `${hues[0]}${Math.round(110 * glow).toString(16).padStart(2, '0')}`); lamp.addColorStop(1, `${hues[0]}00`)
  g.fillStyle = lamp; g.fillRect(0, 0, w, h)
  // motes drawn in from all round, more and faster as it nears
  if (t < OPEN) for (let i = 0; i < 90; i++) {
    const seed = (i * 0.618034) % 1, born = 0.4 + seed * (OPEN - 1.1), life = 1.35 - build * 0.45, p = (t - born) / life
    if (p < 0 || p > 1) continue
    const a = i * 2.39996 + p * 1.7, d = (1 - p * p) * (150 + (i % 7) * 16), s = 3 + (i % 3) * 2
    g.globalAlpha = Math.min(1, p * 4) * 0.95; g.fillStyle = i % 4 === 0 ? '#ffffff' : hues[i % hues.length]
    g.fillRect(Math.round(cx + Math.cos(a) * d), Math.round(cy + Math.sin(a) * d * 0.86), s, s)
  }
  // it opens: one ring, and everything it drew in goes out again
  if (t >= OPEN && burst < 1) {
    g.globalAlpha = 1 - burst; g.strokeStyle = '#ffffff'; g.lineWidth = 7 * (1 - burst) + 1
    g.beginPath(); g.ellipse(cx, cy, 40 + out(burst) * w * 0.62, 34 + out(burst) * w * 0.52, 0, 0, 7); g.stroke()
    for (let i = 0; i < 110; i++) {
      const a = i * 2.39996, d = out(burst) * (110 + (i % 11) * 21), s = (3 + (i % 4) * 2) * (1 - burst * 0.6)
      g.fillStyle = i % 5 === 0 ? '#ffffff' : hues[i % hues.length]
      g.fillRect(Math.round(cx + Math.cos(a) * d), Math.round(cy + Math.sin(a) * d * 0.9 + burst * burst * 70), s, s)
    }
  }
  g.globalAlpha = 1
}

export function Ceremony({ change, onDone }: { change: Change; onDone: () => void }) {
  const { from, to, shiny, lv, name, first } = change
  const still = useRef(matchMedia('(prefers-reduced-motion: reduce)').matches).current
  const root = useRef<HTMLDivElement>(null), air = useRef<HTMLCanvasElement>(null), was = useRef<HTMLDivElement>(null), is = useRef<HTMLDivElement>(null), skip = useRef(false), next = useRef<HTMLButtonElement>(null)
  const [done, setDone] = useState(still)
  const hues = useMemo(() => typesOf(to).map(typeColor), [to])
  const size = Math.min(300, Math.round(Math.min(innerWidth, 520) * 0.74), Math.round(innerHeight * 0.33))
  useEffect(() => {
    const a = was.current!, b = is.current!, c = air.current!, g = c.getContext('2d')!, box = root.current!
    if (still) { a.style.opacity = '0'; b.style.opacity = '1'; play('catch'); return }
    let raf = 0, t0 = 0, heard = -1
    const frame = (now: number) => {
      t0 ||= now
      if (skip.current) t0 = Math.min(t0, now - OPEN * 1000)
      const t = (now - t0) / 1000, w = box.clientWidth, h = box.clientHeight, d = Math.min(2, devicePixelRatio || 1)
      if (c.width !== Math.round(w * d) || c.height !== Math.round(h * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d) }
      g.setTransform(d, 0, 0, d, 0, 0)
      const r = b.parentElement!.getBoundingClientRect(), o = box.getBoundingClientRect()
      paint(g, w, h, t, r.top - o.top + r.height - size * 0.46, hues)
      const swapped = showsNew(t), count = SWAPS.filter((s) => s <= t).length, last = SWAPS[count - 1] ?? 0
      // it stirs first; then only its outline is left, and the outline changes
      const white = t < OPEN ? clamp((t - 0.45) / (WHITE - 0.45)) : 1 - clamp((t - OPEN - 0.25) / 0.7), pulse = t < TRADE || t >= OPEN ? 1 : 1.07 - 0.07 * out((t - last) / 0.2)
      const stir = t < 0.5 ? Math.sin(t * 38) * 2.5 : 0, land = t >= OPEN ? 1 + 0.16 * (1 - out((t - OPEN) / 0.5)) : pulse
      const look = white >= 1 ? `brightness(0) invert(1) drop-shadow(0 0 16px ${hues[0]})` : white > 0 ? `brightness(${1 + white * 2}) grayscale(${white}) brightness(${1 + white * 30}) drop-shadow(0 0 ${Math.round(16 * white)}px ${hues[0]})` : ''
      a.style.opacity = swapped ? '0' : '1'; b.style.opacity = swapped ? '1' : '0'
      a.style.filter = b.style.filter = look
      a.style.transform = `translateX(${stir}px) scale(${pulse})`; b.style.transform = `scale(${land})`
      if (count > heard && t < OPEN) { if (heard >= 0) play('click', count); heard = count }
      if (t >= OPEN && heard < 99) { heard = 99; play('catch') }
      if (t >= SHOWN) { setDone(true); return }
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [])
  useEffect(() => { if (done) next.current?.focus({ preventScroll: true }) }, [done])
  const a = baseOf(from), b = baseOf(to), most = (['HP', 'Attack', 'Defence', 'Speed'] as const).map((n, i) => ({ n, was: a[i], now: b[i] }))
  const newType = typesOf(to).filter((t) => !typesOf(from).includes(t)), knew = new Set(learnset(from).filter((x) => x.at <= lv).map((x) => x.id)), fresh = learnset(to).filter((x) => x.at <= lv && !knew.has(x.id)).slice(0, 3)
  return createPortal(
    <div className={`evolve24 ${done ? 'done' : ''}`} ref={root} role="dialog" aria-modal="true" aria-label={`${name} evolves`} style={{ ['--tc' as string]: hues[0] } as CSSProperties} onClick={() => { skip.current = true }}>
      <canvas ref={air} className="ev-air" aria-hidden />
      <p className="ev-say" role="status">{done ? <><b>{nameOf(to)}</b>{name !== nameOf(from) ? `${name} evolved` : `${nameOf(from)} evolved`}</> : `${name} is evolving`}</p>
      <div className="ev-stage" style={{ height: size }}>
        <div ref={was} className="ev-fig"><Figure form={from} shiny={shiny} size={size} still /></div>
        <div ref={is} className="ev-fig" style={{ opacity: 0 }}><Figure form={to} shiny={shiny} size={size} still={!done} /></div>
      </div>
      <div className="ev-card" inert={!done || undefined}>
        <div className="ev-kind">{typesOf(to).map((t) => <TypeSign key={t} t={t} />)}{newType.length > 0 && <em>{newType.join(' and ')} is new</em>}{first && <em>First in your Dex</em>}</div>
        <dl>{most.map((s) => <div key={s.n}><dt>{s.n}</dt><dd><i style={{ width: `${Math.min(100, s.now / 1.5)}%` }} /><u style={{ width: `${Math.min(100, Math.min(s.was, s.now) / 1.5)}%` }} /></dd><b className={s.now < s.was ? 'less' : ''}>{s.now === s.was ? '' : `${s.now > s.was ? '+' : '−'}${Math.abs(s.now - s.was)}`}</b></div>)}</dl>
        {fresh.length > 0 && <p>Can now learn {fresh.map((x) => MOVE_LIST[x.id].n).join(', ')}.</p>}
        <button ref={next} type="button" className="big b-red" onClick={(e) => { e.stopPropagation(); play('tap'); onDone() }}><b>Go on</b></button>
      </div>
    </div>, document.querySelector('.w-shell') ?? document.body)
}
