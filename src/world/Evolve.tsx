// Evolution, as an event of its own. It is in the ledger before the first light, so closing the app in the middle loses only the rest of the show.
// Everything on screen is a function of the time since it began: nothing to fall out of step, and it can be stopped at any frame to be looked at.
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { createPortal } from 'react-dom'
import { nameOf } from '../../core/fold.ts'
import { baseOf } from '../../core/basestats.ts'
import { learnset, MOVE_LIST } from '../../core/moves.ts'
import { cut, play } from '../lib/sfx.ts'
import { typeColor } from '../screens/types.ts'
import { TypeSign, typesOf } from './bits.tsx'
import { disc, dot, GOLD, outE, part, poly, rampOf, ring, rnd, stamp, type G, type P, type Ramp } from './fx/pen.ts'
import { flatOf, Show, type Snap } from './fx/show.ts'
import { Figure } from './Place.tsx'

export interface Change { from: string; to: string; shiny?: boolean; lv: number; name: string; /** the first of its kind you have had */ first?: boolean }
const full = (s: Snap | null): Snap | null => (s?.dots.length ? s : null)
/** Seconds: it whitens, the two shapes trade places faster and faster, it breaks open, it stands there. */
const WHITE = 1.1, TRADE = 1.6, OPEN = 4.7, SHOWN = 5.9
/** When the outline changes over. Never faster than four times a second. */
export const SWAPS: number[] = (() => { const at: number[] = []; let t = TRADE, gap = 0.66; while (t < OPEN - 0.3) { at.push(t); t += gap; gap = Math.max(0.25, gap * 0.8) } return at })()
export const showsNew = (t: number): boolean => t >= OPEN || SWAPS.filter((s) => s <= t).length % 2 === 1

/** The two shapes, pixel for pixel: which one of the old goes where in the new. Both are read from the top down, so heads become heads and feet feet. */
function pairs(a: Snap, b: Snap): [P, P][] {
  const way = (s: Snap) => [...s.dots].sort((m, n) => m[1] - n[1] || m[0] - n[0]).map(([x, y]) => ({ x: s.px + x, y: s.py + y })), p = way(a), q = way(b), n = Math.max(p.length, q.length)
  return Array.from({ length: n }, (_, i) => [p[Math.floor((i / n) * p.length)], q[Math.floor((i / n) * q.length)]])
}
/** Behind them: a turning wheel of light in the colours of what it will be, motes drawn in, and all of it let go at once. */
function behind(g: G, w: number, h: number, t: number, at: P, foot: number, half: number, a: Ramp, b: Ramp): void {
  g.clearRect(0, 0, w, h)
  const build = part(t, 0.4, OPEN), open = t - OPEN, far = Math.hypot(w, h)
  for (let i = 0; i < 60; i++) if ((i + Math.floor(t * 5)) % 5) dot(g, rnd(i) * w, rnd(i + 70) * h, 1, 1, i % 7 ? '#5a4fa0' : '#cfc8ff')
  const ray = (r: number, turn: number, n: number, wide: number, c: string): void => { for (let i = 0; i < n; i++) { const m = (i / n) * 6.283 + turn, e = (6.283 / n) * wide; poly(g, [at, { x: at.x + Math.cos(m - e) * r, y: at.y + Math.sin(m - e) * r }, { x: at.x + Math.cos(m + e) * r, y: at.y + Math.sin(m + e) * r }], c) } }
  if (open < 0) {
    ray(half + build * build * far * 0.8, t * 0.24, 12, 0.24, a[4]); if (build > 0.4) ray(half + (build - 0.4) * far * 0.6, -t * 0.3, 12, 0.13, b[4])
    // steps of light round it, a little wider with each change
    const beat = SWAPS.filter((s) => s <= t).length, since = t - (SWAPS[beat - 1] ?? 0), throb = beat ? 5 * (1 - outE(since / 0.24)) : 0, r = half * (0.5 + 0.5 * build) + beat * 1.4 + throb
    if (build > 0.08) { disc(g, at.x, at.y, r + 13, a[4]); disc(g, at.x, at.y, r + 7, a[3]); disc(g, at.x, at.y, r + 1, a[2]) }
    for (let i = 0; i < 120; i++) { const born = 0.3 + rnd(i) * (OPEN - 0.9), life = 1.3 - build * 0.6, p = (t - born) / life; if (p <= 0 || p >= 1) continue; const q = i * 2.39996 + p * 1.9, d = (1 - p * p) * (half + 34 + (i % 7) * 13) + half * 0.3, x = at.x + Math.cos(q) * d, y = at.y + Math.sin(q) * d * 0.92, c = i % 3 ? a : b; if (i % 6 === 0) stamp(g, 'glint', x, y, c); else { const z = 1 + (i % 3); dot(g, x - 1, y - 1, z + 2, z + 2, c[4]); dot(g, x, y, z, z, c[i % 2]) } }
    for (let i = 0; i < 3; i++) { const q = (t * 0.7 + i / 3) % 1; ring(g, at.x, foot, half * (1.5 - q * 0.8) * Math.min(1, t), 2, a[i % 2 ? 1 : 2], half * 0.34 * (1.5 - q * 0.8) * Math.min(1, t)) }
    return
  }
  const out = outE(open / 0.42), calm = open > 1.05, night = part(open, 0.86, 1.3)
  if (open < 0.07) disc(g, at.x, at.y, far, a[1])
  // the light at its height, and then it lets the words be read
  ray(half + out * far, 0.3 + open * 0.1, 16, 0.25, calm ? a[4] : a[3]); ray(half + out * far * (calm ? 0.34 : 0.5), 0.5 + open * 0.1, 16, 0.13, calm ? a[3] : a[2]); if (open < 1.05) ray(half + out * far * 0.34 * (1 - part(open, 0.5, 1.05)), 0.6 + open * 0.2, 16, 0.08, b[1])
  if (night > 0) { const top = Math.round(h - (h - foot - half * 0.36) * outE(night)); for (let x = 0; x < w; x += 4) { const j = top + Math.round(3 * Math.sin(x * 0.09) + 3 * rnd(x)); dot(g, x, j - 3, 4, 3, a[3]); dot(g, x, j, 4, h - j, '#0e0a28') } }
  const r = half * (1.06 + 0.5 * (1 - outE(open / 0.6))); disc(g, at.x, at.y, r + 9, a[4]); disc(g, at.x, at.y, r + 4, a[2]); disc(g, at.x, at.y, r, a[1])
  disc(g, at.x, foot, half * 1.05, a[4], half * 0.2); disc(g, at.x, foot - 1, half * 0.98, a[3], half * 0.17)
}
/** In front of them: what flies past. */
function before(g: G, w: number, h: number, t: number, at: P, half: number, a: Ramp, b: Ramp): void {
  const open = t - OPEN
  if (open < 0) return
  for (let i = 0; i < 3; i++) { const q = part(open, i * 0.09, 0.62 + i * 0.12); if (q > 0 && q < 1) ring(g, at.x, at.y, half * 1.2 + outE(q) * w * 0.8, 6 * (1 - q) + 1, i % 2 ? b[1] : '#ffffff') }
  for (let i = 0; i < 90; i++) { const q = open / (0.9 + rnd(i) * 1.1); if (q >= 1 || q <= 0) continue; const k = i * 2.39996, d = half * 1.05 + outE(q) * (30 + rnd(i + 5) * w * 0.7), x = at.x + Math.cos(k) * d, y = at.y + Math.sin(k) * d * 0.9 + q * q * 46, c = i % 3 ? a : b; if (i % 4 === 0) stamp(g, i % 8 ? 'glint' : 'star', x, y, c); else { const z = q < 0.5 ? 3 : 2; dot(g, x - 1, y - 1, z + 2, z + 2, c[4]); dot(g, x, y, z, z, c[i % 2]) } }
  // afterwards a few lights still come down, at the sides
  if (open > 0.8) for (let i = 0; i < 14; i++) { const q = (open * 0.16 + rnd(i)) % 1, x = ((i % 2 ? 0.8 : 0.02) + rnd(i + 3) * 0.18) * w + Math.sin(q * 9 + i) * 4; if ((i + Math.floor(open * 6)) % 6) stamp(g, i % 3 ? 'spark' : 'glint', x, q * h * 0.7, i % 2 ? a : b) }
}

export function Ceremony({ change, onDone }: { change: Change; onDone: () => void }) {
  const { from, to, shiny, lv, name, first } = change
  const still = useRef(matchMedia('(prefers-reduced-motion: reduce)').matches).current
  const root = useRef<HTMLDivElement>(null), air = useRef<HTMLCanvasElement>(null), fore = useRef<HTMLCanvasElement>(null), was = useRef<HTMLDivElement>(null), is = useRef<HTMLDivElement>(null), skip = useRef(0), next = useRef<HTMLButtonElement>(null)
  const [done, setDone] = useState(still), [named, setNamed] = useState(still)
  const hues = useMemo(() => typesOf(to).map(typeColor), [to])
  const size = Math.min(300, Math.round(Math.min(innerWidth, 520) * 0.74), Math.round(innerHeight * 0.33))
  useEffect(() => {
    const a = was.current!, b = is.current!, kinds = typesOf(to), A = rampOf(kinds[0]), B = kinds[1] ? rampOf(kinds[1]) : GOLD, eye = new Show(() => ({ root: root.current, place: root.current, front: fore.current, back: air.current }))
    // the shapes are read from the pictures themselves, as soon as they are there
    let old: Snap | null = null, now: Snap | null = null, foot0 = 0, pair: [P, P][] | null = null
    const at = (): { at: P; foot: number; half: number } => { const o = root.current!.getBoundingClientRect(), r = b.parentElement!.getBoundingClientRect(), k = eye.k, foot = (r.bottom - o.top) / k; return { at: { x: (r.left + r.width / 2 - o.left) / k, y: foot - size / k / 2 }, foot, half: size / k / 2 } }
    const show = (t: number): void => {
      const g = air.current?.getContext('2d'), f = fore.current?.getContext('2d')
      if (!g || !f || !root.current) return
      old ??= full(eye.snap(a)); now ??= full(eye.snap(b)); if (old && now) pair ??= pairs(old, now)
      const p = at(), swapped = showsNew(t), count = SWAPS.filter((s) => s <= t).length, last = SWAPS[count - 1] ?? 0
      // the name takes two lines when it comes, and the stage moves down for it: the copies go with it
      const down = Math.round(p.foot - (foot0 || p.foot)); foot0 = foot0 && !down ? foot0 : p.foot
      if (down) for (const s of [old, now]) if (s) s.py += down
      behind(g, eye.w, eye.h, t, p.at, p.foot, p.half, A, B)
      f.clearRect(0, 0, eye.w, eye.h); f.imageSmoothingEnabled = false
      a.style.opacity = swapped ? '0' : '1'; b.style.opacity = swapped ? '1' : '0'
      if (!old || !now || !pair) { a.style.filter = b.style.filter = t > WHITE && t < OPEN + 0.3 ? 'brightness(0) invert(1)' : ''; before(f, eye.w, eye.h, t, p.at, p.half, A, B); return }
      a.style.filter = b.style.filter = ''
      if (t < TRADE) { // it stirs, and light climbs it from the feet
        a.style.translate = t < WHITE && Math.floor(t * 26) % 2 ? `${eye.k}px 0` : '0 0'
        const h = old.pic.height, y = Math.round(h * (1 - outE(part(t, 0.45, WHITE)))), s = flatOf(old, '#ffffff'); if (y < h) { a.style.opacity = '0'; f.drawImage(old.pic, old.px, old.py); f.drawImage(s, 0, y, old.pic.width, h - y, old.px, old.py + y, old.pic.width, h - y); f.fillStyle = A[1]; for (const [x, q] of old.dots) if (q >= y - 2 && q < y) f.fillRect(old.px + x, old.py + q, 1, 1) }
      } else if (t < OPEN) { // one shape runs into the other, a pixel at a time
        a.style.opacity = b.style.opacity = '0'
        const q = count ? outE((t - last) / 0.2) : 1, s = swapped ? now : old, e = showsNew(last - 0.001)
        if (q >= 1 || e === swapped) { for (const [x, y] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) f.drawImage(flatOf(s, A[1]), s.px + x, s.py + y); f.drawImage(flatOf(s, '#ffffff'), s.px, s.py) }
        else { f.fillStyle = '#ffffff'; const burst = Math.sin(q * Math.PI) * 5; pair.forEach(([m, n], i) => { const u = swapped ? m : n, v = swapped ? n : m, k = i * 2.39996; f.fillRect(Math.round(u.x + (v.x - u.x) * q + Math.cos(k) * burst * rnd(i)), Math.round(u.y + (v.y - u.y) * q + Math.sin(k) * burst * rnd(i)), 1, 1) }) }
      } else { // it is there, in white; the white runs off it from the top
        const y = Math.round(now.pic.height * outE(part(t, OPEN + 0.24, OPEN + 0.95))), h = now.pic.height; if (y < h) { b.style.opacity = '0'; f.drawImage(now.pic, now.px, now.py); f.drawImage(flatOf(now, '#ffffff'), 0, y, now.pic.width, h - y, now.px, now.py + y, now.pic.width, h - y); f.fillStyle = A[2]; for (const [x, q] of now.dots) if (q >= y && q < y + 2) f.fillRect(now.px + x, now.py + q, 1, 1) }
        const l = part(t, OPEN + 0.95, OPEN + 1.2); b.style.translate = `0 ${-Math.round(Math.sin(l * Math.PI) * 4) * eye.k}px`
      }
      before(f, eye.w, eye.h, t, p.at, p.half, A, B)
    }
    if (still) { a.style.opacity = '0'; b.style.opacity = '1'; play('evolved'); const g = air.current?.getContext('2d'); eye.snap(b); if (g) { const p = at(); behind(g, eye.w, eye.h, SHOWN + 3, p.at, p.foot, p.half, A, B) } return }
    let raf = 0, t0 = 0, heard = 0, drawn = 0, over = false
    play('evolve')
    const frame = (n: number): void => {
      raf = requestAnimationFrame(frame)
      t0 ||= n
      if (skip.current === 1) t0 = Math.min(t0, n - OPEN * 1000)
      if (skip.current > 1) t0 = Math.min(t0, n - SHOWN * 1000)
      const t = (n - t0) / 1000
      if (n - drawn < (t > SHOWN ? 120 : 24)) return
      drawn = n; show(t)
      const count = SWAPS.filter((s) => s <= t).length
      if (count > heard && t < OPEN) { heard = count; play('click', Math.min(12, count)) }
      if (t >= OPEN && heard < 99) { heard = 99; cut('evolve'); play('evolved') }
      if (t >= OPEN + 0.3) setNamed(true)
      if (t >= SHOWN && !over) { over = true; setDone(true) }
    }
    raf = requestAnimationFrame(frame)
    return () => { cancelAnimationFrame(raf); cut('evolve') }
  }, [])
  useEffect(() => { if (done) next.current?.focus({ preventScroll: true }) }, [done])
  const a = baseOf(from), b = baseOf(to), most = (['HP', 'Attack', 'Defence', 'Speed'] as const).map((n, i) => ({ n, was: a[i], now: b[i] }))
  const newType = typesOf(to).filter((t) => !typesOf(from).includes(t)), knew = new Set(learnset(from).filter((x) => x.at <= lv).map((x) => x.id)), fresh = learnset(to).filter((x) => x.at <= lv && !knew.has(x.id)).slice(0, 3)
  return createPortal(
    <div className={`evolve24 ${done ? 'done' : ''}`} ref={root} role="dialog" aria-modal="true" aria-label={`${name} evolves`} style={{ ['--tc' as string]: hues[0] } as CSSProperties} onClick={() => { skip.current = named ? 2 : 1 }}>
      <canvas ref={air} className="ev-air" style={{ imageRendering: 'pixelated' }} aria-hidden />
      <p className="ev-say" role="status">{named ? <><b>{nameOf(to)}</b>{name !== nameOf(from) ? `${name} evolved` : `${nameOf(from)} evolved`}</> : `${name} is evolving`}</p>
      <div className="ev-stage" style={{ height: size }}>
        <div ref={was} className="ev-fig"><Figure form={from} shiny={shiny} size={size} /></div>
        <div ref={is} className="ev-fig" style={{ opacity: 0 }}><Figure form={to} shiny={shiny} size={size} /></div>
      </div>
      <canvas ref={fore} className="ev-air" style={{ imageRendering: 'pixelated', pointerEvents: 'none' }} aria-hidden />
      <div className="ev-card" inert={!done || undefined}>
        <div className="ev-kind">{typesOf(to).map((t) => <TypeSign key={t} t={t} />)}{newType.length > 0 && <em>{newType.join(' and ')} is new</em>}{first && <em>First in your Dex</em>}</div>
        <dl>{most.map((s) => <div key={s.n}><dt>{s.n}</dt><dd><i style={{ width: `${Math.min(100, s.now / 1.5)}%` }} /><u style={{ width: `${Math.min(100, Math.min(s.was, s.now) / 1.5)}%` }} /></dd><b className={s.now < s.was ? 'less' : ''}>{s.now === s.was ? '' : `${s.now > s.was ? '+' : '−'}${Math.abs(s.now - s.was)}`}</b></div>)}</dl>
        {fresh.length > 0 && <p>Can now learn {fresh.map((x) => MOVE_LIST[x.id].n).join(', ')}.</p>}
        <button ref={next} type="button" className="big b-red" onClick={(e) => { e.stopPropagation(); play('tap'); onDone() }}><b>Go on</b></button>
      </div>
    </div>, document.querySelector('.w-shell') ?? document.body)
}
