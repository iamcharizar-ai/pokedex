// The nursery: a warm room under a glass roof. The egg sits in its nest and shows how far along it is by how it behaves; the steps you walk keep it warm.
import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { nameOf, type Game } from '../../core/fold.ts'
import { EGG_IDS, EGG_KINDS, FOSSILS, FOSSIL_STEPS, itemName, NURSERY_IDS, NURSERY_PLACE } from '../../core/economy.ts'
import { addDays } from '../../core/facts.ts'
import { SPECIES } from '../../core/species.ts'
import { ItemIcon } from '../Item.tsx'
import { useHatches } from '../Reveal.tsx'
import { hatchesInto } from '../screens/Nursery.tsx'
import { useClock } from '../screens/Sky.tsx'
import { typeColor } from '../screens/types.ts'
import { fmtDay, still } from '../lib/art.ts'
import { play } from '../lib/sfx.ts'
import { useItem } from '../lib/store.ts'
import { TopLine, TypeSign, typesOf } from './bits.tsx'
import { paintCracks, paintNest, paintNestFront, paintNursery } from './homes.ts'
import { monOf } from './outing.ts'
import { Figure } from './Place.tsx'
import { Scene } from './Scene.tsx'
import type { Nav } from './Shell.tsx'

/** How an egg is, by how warm it is: what it does, and how many cracks it has. */
export const EGG_STAGES: { at: number; word: string; cracks: number }[] = [
  { at: 0, word: 'It is quiet. Something is asleep in there.', cracks: 0 }, { at: 0.25, word: 'Hold it to your ear: there is a heartbeat.', cracks: 0 }, { at: 0.5, word: 'It moves now and then.', cracks: 0 },
  { at: 0.75, word: 'It moves often. You can hear it knocking.', cracks: 1 }, { at: 0.92, word: 'It is nearly time.', cracks: 2 }, { at: 1, word: 'Any moment now.', cracks: 3 },
]
export const eggStage = (share: number): number => EGG_STAGES.reduce((n, s, i) => (share >= s.at ? i : n), 0)
/** Night outside, 0 to 1, from the clock. */
export const nightAt = (min: number): number => { const h = min / 60; return h < 5 || h >= 20 ? 1 : h < 7 ? 1 - (h - 5) / 2 : h >= 18 ? (h - 18) / 2 : 0 }
const comma = (n: number) => n.toLocaleString('en-IN')

export function NurseryRoom({ game, nav }: { game: Game; nav: Nav }) {
  const dark = nightAt(useClock()), eggs = [game.egg, game.egg2].filter((e): e is NonNullable<Game['egg']> => Boolean(e)), places = (game.inv[NURSERY_PLACE] ?? 0) > 0 ? 2 : 1
  const waiting = (game.v22 ? NURSERY_IDS : EGG_IDS).filter((id) => (game.inv[id] ?? 0) > 0), [sel, setSel] = useState(0), [again, setAgain] = useState<{ form: string; egg?: string; shiny: boolean } | null>(null)
  const born = useMemo(() => [...game.moments].reverse().flatMap((m) => (m.kind === 'hatch' ? [m] : [])), [game.moments])
  const at = Math.min(sel, places - 1), e = eggs[at], share = e ? e.have / e.need : 0, left = e ? Math.max(0, e.need - e.have) : 0, days = e && e.pace > 0 ? Math.max(1, Math.ceil(left / e.pace)) : null
  const spot = (i: number, w: number, h: number): [number, number, number] => (places === 1 ? [w / 2, h * 0.86, h > 74 ? 1.25 : 1] : [w * (i ? 0.73 : 0.27), h * (i ? 0.8 : 0.88), 1])
  return (
    <div className="nurs24">
      <Scene className="nurs-room" keyed={`${dark}${places}${eggs.map((x) => x.kind + x.have).join()}`} paint={(g, w, h, t) => { paintNursery(g, w, h, t, dark); for (let i = places - 1; i >= 0; i--) { const [x, y, b] = spot(i, w, h); paintNest(g, x, y, t, eggs[i] ? eggs[i].have / eggs[i].need : 0.05, b) } }}>
        {({ w, h, k }) => Array.from({ length: places }, (_, i) => {
          const [x, y, b] = spot(i, w, h), egg = eggs[i], size = Math.round(24 * b) * k, st = egg ? eggStage(egg.have / egg.need) : 0
          return (
            <button key={i} type="button" className={`egg24 st${st} ${places > 1 && at === i ? 'on' : ''}`} style={{ left: x * k, top: y * k, width: size * 1.7, height: size * 1.35 }} aria-label={egg ? `${itemName(egg.kind)}, ${Math.round((egg.have / egg.need) * 100)} percent warm` : 'An empty nest'} onClick={(ev) => { setSel(i); play('tap'); ev.currentTarget.querySelector('.egg24-in')?.animate([{ rotate: '0deg' }, { rotate: '-9deg' }, { rotate: '8deg' }, { rotate: '-4deg' }, { rotate: '0deg' }], { duration: 460 }) }}>
              {egg && <span className="egg24-in" style={{ width: size, height: size }}><ItemIcon id={egg.kind} size={size} /><Cracks size={size} n={EGG_STAGES[st].cracks} /></span>}
              <Front size={size} b={b} k={k} />
            </button>
          )
        })}
      </Scene>
      <TopLine title="Nursery" sub="Kept warm by your steps" onBack={nav.back} dark />
      <section className="nurs-panel">
        {e ? (
          <>
            <div className="nurs-h"><h2>{itemName(e.kind)}</h2><b>{left ? `${comma(left)} steps to go` : 'Tomorrow morning'}</b></div>
            <div className="nurs-bar" role="meter" aria-valuemin={0} aria-valuemax={e.need} aria-valuenow={e.have} aria-label="How warm it is"><u style={{ width: `${Math.min(100, share * 100)}%` }} />{EGG_STAGES.slice(1, -1).map((s) => <i key={s.at} style={{ left: `${s.at * 100}%` }} className={share >= s.at ? 'on' : ''} />)}</div>
            <p>{e.since === game.today.day ? 'Just settled in. Your steps count for it from tomorrow.' : EGG_STAGES[eggStage(share)].word}{days && e.since !== game.today.day && left > 0 ? ` At your pace it hatches ${days === 1 ? 'tomorrow' : `around ${fmtDay(addDays(game.today.day, days))}`}.` : ''}</p>
            <p className="nurs-into"><small>Inside</small>{hatchesInto(e.kind)}</p>
          </>
        ) : waiting.length ? (
          <><h2>Which goes in the nest?</h2><p>Its steps count from tomorrow.</p><div className="nurs-pick">{waiting.map((id) => <button key={id} type="button" onClick={() => { if (useItem(id, '', 'warm')) play('collect') }}><ItemIcon id={id} size={48} /><b>{itemName(id)}{(game.inv[id] ?? 0) > 1 ? ` ×${game.inv[id]}` : ''}</b><small>{comma(FOSSILS[id] ? FOSSIL_STEPS : EGG_KINDS[id].steps)} steps</small></button>)}</div></>
        ) : <><h2>The nest is ready</h2><p>Walking finds an egg of its own: {comma(game.trail.every - (game.trail.walked % game.trail.every))} more steps to the next one.</p></>}
        {born.length > 0 && <div className="nurs-born"><h3>Hatched here</h3><div data-noswipe>{born.map((m) => { const who = monOf(game, m.dupe ?? m.uid); return <button key={m.uid} type="button" onClick={() => { play('tap'); setAgain({ form: m.form, egg: m.egg, shiny: Boolean(who?.shiny && !m.dupe) }) }} aria-label={`${nameOf(m.form)}, ${fmtDay(m.day)}. See it hatch again`}><img src={still(m.form, who?.shiny && !m.dupe)} alt="" width={64} height={64} className="pix" /><small>{fmtDay(m.day)}</small></button> })}</div></div>}
      </section>
      {again && <Hatching form={again.form} egg={again.egg ?? 'rare-egg'} shiny={again.shiny} line="As it was, that morning." onDone={() => setAgain(null)} />}
    </div>
  )
}
function Cracks({ size, n }: { size: number; n: number }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => { const g = ref.current?.getContext('2d'); if (!g) return; g.clearRect(0, 0, size, size); paintCracks(g, size / 2, size * 0.93, size * 0.98, n) }, [size, n])
  return <canvas ref={ref} width={size} height={size} className="cracks24" aria-hidden />
}
function Front({ size, b, k }: { size: number; b: number; k: number }) {
  const ref = useRef<HTMLCanvasElement>(null), w = Math.ceil((size * 1.7) / k), h = Math.ceil((size * 0.6) / k)
  useEffect(() => { const g = ref.current?.getContext('2d'); if (!g) return; g.clearRect(0, 0, w, h); paintNestFront(g, w / 2, h * 0.3, b) }, [w, h, b])
  return <canvas ref={ref} width={w} height={h} style={{ width: w * k, height: h * k }} className="front24" aria-hidden />
}

// ── hatching ──
const clamp = (x: number) => Math.min(1, Math.max(0, x))
/** Seconds: quiet; it rocks; a crack; nothing; it rocks again and two more; light; open; it is there. */
const T = { rock: 0.7, one: 1.7, still: 2.1, two: 3.1, three: 3.6, light: 3.9, open: 4.6, done: 5.6 }
export const cracksAt = (t: number): number => (t >= T.three ? 3 : t >= T.two ? 2 : t >= T.one ? 1 : 0)
export function Hatching({ form, egg, shiny, line, onDone }: { form: string; egg: string; shiny?: boolean; line: string; onDone: () => void }) {
  const calm = useRef(matchMedia('(prefers-reduced-motion: reduce)').matches).current, root = useRef<HTMLDivElement>(null), air = useRef<HTMLCanvasElement>(null), shell = useRef<HTMLDivElement>(null), who = useRef<HTMLDivElement>(null), skip = useRef(false), go = useRef<HTMLButtonElement>(null)
  const [n, setN] = useState(calm ? 3 : 0), [done, setDone] = useState(calm), hue = typeColor(SPECIES[form]?.t ?? 'Normal'), size = 168
  useEffect(() => {
    const s = shell.current!, m = who.current!, c = air.current!, g = c.getContext('2d')!, box = root.current!
    if (calm) { s.style.opacity = '0'; m.style.opacity = '1'; play('hatch'); return }
    let raf = 0, t0 = 0, was = 0, opened = false
    const frame = (now: number) => {
      t0 ||= now; if (skip.current) t0 = Math.min(t0, now - T.open * 1000)
      const t = (now - t0) / 1000, w = box.clientWidth, h = box.clientHeight
      if (c.width !== w || c.height !== h) { c.width = w; c.height = h }
      const k = cracksAt(t); if (k !== was) { was = k; setN(k); play('crack', k * 2) }
      const rocking = (t > T.rock && t < T.one) || (t > T.still + 0.35 && t < T.light), hard = t > T.still ? 9 : 5
      s.style.transform = `rotate(${rocking ? Math.sin(t * (t > T.still ? 27 : 17)) * hard : 0}deg) scale(${1 + clamp((t - T.light) / 0.7) * 0.08})`
      const glow = clamp((t - T.one) / 3) * 0.4 + clamp((t - T.light) / 0.7) * 0.6, after = clamp((t - T.open) / 0.9)
      s.style.filter = t < T.open && glow > 0 ? `drop-shadow(0 0 ${Math.round(glow * 26)}px #fff2c0) brightness(${1 + clamp((t - T.light) / 0.7) * 2.4})` : ''
      const r = s.getBoundingClientRect(), o = box.getBoundingClientRect(), x = r.left - o.left + r.width / 2, y = r.top - o.top + r.height * 0.55
      g.clearRect(0, 0, w, h)
      const lamp = g.createRadialGradient(x, y, 6, x, y, 90 + glow * 190); lamp.addColorStop(0, `rgba(255,246,210,${0.7 * glow * (1 - after * 0.55)})`); lamp.addColorStop(1, 'rgba(255,220,150,0)'); g.fillStyle = lamp; g.fillRect(0, 0, w, h)
      if (t >= T.open) {
        if (!opened) { opened = true; play('hatch') }
        // the shell goes up in pieces, and comes down
        for (let i = 0; i < 26; i++) { const a = -Math.PI * (0.08 + ((i * 0.618) % 1) * 0.84), v = 210 + (i % 7) * 34, q = t - T.open; g.globalAlpha = 1 - after; g.fillStyle = i % 3 ? '#fff6e2' : hue; g.fillRect(Math.round(x + Math.cos(a) * v * q), Math.round(y + Math.sin(a) * v * q + 420 * q * q), 6 + (i % 3) * 4, 6 + (i % 2) * 4) }
        g.globalAlpha = 1
      }
      s.style.opacity = t >= T.open ? '0' : '1'; m.style.opacity = t >= T.open ? '1' : '0'
      const up = clamp((t - T.open) / 0.5); m.style.transform = `translateY(${-Math.sin(up * Math.PI) * 34}px) scale(${0.7 + 0.3 * up})`; m.style.filter = after < 1 && t >= T.open ? `brightness(${1 + (1 - after) * 5})` : ''
      if (t >= T.done) { setDone(true); return }
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame); return () => cancelAnimationFrame(raf)
  }, [])
  useEffect(() => { if (done) go.current?.focus({ preventScroll: true }) }, [done])
  return createPortal(
    <div className={`hatch24 ${done ? 'done' : ''}`} ref={root} role="dialog" aria-modal="true" aria-label="An egg is hatching" onClick={() => { skip.current = true }}>
      <canvas ref={air} className="ev-air" aria-hidden />
      <p className="ev-say" role="status">{done ? <><b>{nameOf(form)}{shiny && ' ★'}</b>{line}</> : 'The room goes quiet.'}</p>
      <div className="hatch-at" style={{ width: size, height: size }}><div ref={shell} className="hatch-egg"><ItemIcon id={egg} size={size} /><Cracks size={size} n={n} /></div><div ref={who} className="hatch-mon" style={{ opacity: 0 }}><Figure form={form} shiny={shiny} size={size} /></div></div>
      <div className="ev-card" inert={!done || undefined}><div className="ev-kind">{typesOf(form).map((t) => <TypeSign key={t} t={t} />)}</div><button ref={go} type="button" className="big b-red" onClick={(e) => { e.stopPropagation(); play('tap'); onDone() }}><b>Say hello</b></button></div>
    </div>, document.querySelector('.w-shell') ?? document.body)
}
/** An egg that hatched since you were last here opens when you are back at the camp. */
export function HatchShow({ game }: { game: Game }) {
  const { h, shiny, done } = useHatches(game)
  return h ? <Hatching key={h.uid} form={h.form} egg={h.egg ?? 'rare-egg'} shiny={shiny} line={h.dupe ? `You have one already, so yours grew fonder of you instead.` : 'It has never seen anyone but you.'} onDone={done} /> : null
}
