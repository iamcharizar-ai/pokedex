// A place, filling whatever it is put in: the scene painter (screens/stage.ts) at any size, what you add to it painted on the same pixel
// grid, and Pokemon that stand in it. Every new screen is one of these with something happening in it.
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { SPECIES } from '../../core/species.ts'
import { still as pixelStill } from '../lib/art.ts'
import { spritePath } from '../../core/fold.ts'
import { sceneItem, type Biome } from '../../core/places.ts'
import { useBoxes } from '../Fit.tsx'
import { cycleMs, posePath } from './poses.ts'
import { useBack } from '../lib/backs.ts'
import { GridSprite, useNatural } from '../lib/pixel.tsx'
import { typeColor } from '../screens/types.ts'
import { useClock } from '../screens/Sky.tsx'
import { Stage } from '../screens/Stage.tsx'
import { sceneryOf } from './scenes/index.ts'
import { spriteScale } from './layout.ts'
import { lightAt, litFilter, lookOf, type Ctx, type Layout, type Spot } from '../screens/stage.ts'

export interface View { w: number; h: number; k: number; lay: Layout; dark: number; /** 0 to 1 of dawn or dusk */ warm?: number; /** a battle: `lay.foe` and `lay.me` are stood on */ pads?: boolean }
export interface PlaceProps {
  place: Biome
  /** where the ground begins, as a share of the height (or worked out from the size, in screen pixels) */
  horizon?: number | ((w: number, h: number) => number)
  /** discs to stand on, as shares of the size (a battle); without them the place is bare */
  foe?: [x: number, y: number]
  me?: [x: number, y: number]
  meType?: string
  seed?: string
  /** what is painted there instead of the place itself (a stadium, a hall) */
  scenery?: (g: Ctx, v: View, t: number) => void
  paint?: (g: Ctx, v: View, t: number) => void
  className?: string
  children?: (v: View) => ReactNode
}
const reduced = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches

export function Place({ place, horizon = 0.44, foe, me, meType, seed, paint, scenery = sceneryOf(place), className = '', children }: PlaceProps) {
  const root = useRef<HTMLDivElement>(null)
  const [[cw, ch], setBox] = useState<[number, number]>([0, 0])
  useLayoutEffect(() => {
    const el = root.current
    if (!el) return
    const read = () => setBox((was) => (was[0] === el.clientWidth && was[1] === el.clientHeight ? was : [el.clientWidth, el.clientHeight]))
    read()
    const ro = new ResizeObserver(read)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  const minutes = useClock()
  const k = cw < 560 ? 2 : 3
  const w = Math.max(1, Math.ceil(cw / k)), h = Math.max(1, Math.ceil(ch / k))
  const spot = (p: [number, number] | undefined, rx: number): Spot => ({ x: Math.round(w * (p?.[0] ?? 0.5)), y: Math.round(h * (p?.[1] ?? 0.7)), rx: Math.round(rx), ry: Math.max(4, Math.round(rx * 0.28)) })
  const wide = Math.min(w, 240)
  const lay: Layout = { w, h, horizon: Math.round(h * (typeof horizon === 'function' ? horizon(cw || 1, ch || 1) : horizon)), foe: spot(foe, wide * 0.19), me: spot(me, wide * 0.25) }
  const s = { lay, minutes, score: null, theme: sceneItem(place), biome: place, seed: seed ?? place, partnerTc: meType ? typeColor(meType) : undefined, bare: !foe }
  const look = lookOf({ ...s, t: 0 })
  const light = look.cave ? { b: 0.86, s: 0.9, warm: 0 } : lightAt(look.minutes, 0)
  const v: View = { w, h, k, lay, dark: look.dark, warm: light.warm, pads: Boolean(foe) }
  return (
    <div ref={root} className={`wplace ${className}`} data-dark={look.dark > 0.5 || undefined} style={{ ['--lit' as string]: litFilter(light) } as CSSProperties}>
      {cw > 0 && (scenery ? <Paint v={v} paint={scenery} /> : <Stage k={k} s={s} label="" />)}
      {cw > 0 && paint && <Paint v={v} paint={paint} />}
      {cw > 0 && children?.(v)}
    </div>
  )
}

function Paint({ v, paint }: { v: View; paint: NonNullable<PlaceProps['paint']> }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const now = useRef({ v, paint })
  now.current = { v, paint }
  useEffect(() => {
    const g = ref.current?.getContext('2d')
    if (!g) return
    let id = 0, last = -1e9, t = 0
    const draw = () => { const c = now.current; g.clearRect(0, 0, c.v.w, c.v.h); c.paint(g, c.v, t) }
    draw()
    if (reduced()) return
    const tick = (at: number) => { id = requestAnimationFrame(tick); if (document.hidden || at - last < 125) return; last = at; t++; draw() }
    id = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(id)
  }, [v.w, v.h, v.dark > 0.5, paint])
  return <canvas ref={ref} className="wplace-paint" width={v.w} height={v.h} style={{ width: v.w * v.k, height: v.h * v.k }} aria-hidden />
}

/** A sprite about `size` pixels across at a whole-number scale: animated when the file is, cropped when it is a still. */
export function Figure({ form, shiny, size, back, still, className = '', max = 5 }: { form: string; shiny?: boolean; size: number; back?: boolean; still?: boolean; className?: string; max?: number }) {
  const boxes = useBoxes(), rear = useBack(form, shiny)
  const sheet = posePath(form, !!back, !!shiny)
  const [failed, fail] = useState('')
  const front = still || reduced() ? pixelStill(form, shiny) : spritePath(form, shiny)
  const art = back && rear ? rear : { path: front, gif: front.endsWith('.gif'), crop: front.endsWith('.gif') ? undefined : boxes?.[form], hold: !front.endsWith('.gif') && !boxes }
  const { px, onLoad } = useNatural(art.path)
  const own = art.crop ? [art.crop[2] - art.crop[0], art.crop[3] - art.crop[1]] : px
  const k = own ? spriteScale(Math.max(own[0], own[1]), size, typeof devicePixelRatio === 'number' ? devicePixelRatio : 1, max) : 2
  // The sheet's own whitespace is part of the pose. Cropping each frame
  // individually would move the feet up and down as the wings open.
  if (sheet && sheet !== failed) {
    const edge = 96 * spriteScale(96, size, window.devicePixelRatio || 1, max)
    return <span className={'pose-strip ' + className} style={{ width: edge, height: edge }}>
      <img key={sheet} src={sheet} alt="" className={still ? 'pose-fixed' : 'pose-loop'} style={{ animationDuration: cycleMs(form, !!back, !!shiny) + 'ms' }} draggable={false} onError={() => fail(sheet)} />
    </span>
  }
  return (
    <>
      {!px && <img src={art.path} alt="" hidden onLoad={onLoad} onError={back && rear ? rear.fail : undefined} />}
      {px && <GridSprite key={art.path + k} src={art.path} k={k} maxW={size * 1.25} maxH={size * 1.25} animated={art.gif && !still} crop={art.crop} hold={art.hold} className={className} />}
    </>
  )
}

/** A Pokemon standing at a point of the scene, feet on it, its shadow under it. */
export function Stand({ x, y, form, shiny, size, back, className = '', label, onClick, asleep, children, z }: { x: number; y: number; form: string; shiny?: boolean; size: number; back?: boolean; className?: string; label?: string; onClick?: (el: HTMLElement) => void; asleep?: boolean; children?: ReactNode; z?: number }) {
  const big = SPECIES[form] ? size : size
  const inner = <><i className="stand-shadow" style={{ width: big * 0.72, height: big * 0.17 }} aria-hidden /><span className={`stand-fig ${asleep ? 'asleep' : ''}`}><Figure form={form} shiny={shiny} size={big} back={back} /></span>{children}</>
  const style = { left: x, top: y, zIndex: z } as CSSProperties
  return onClick
    ? <button type="button" className={`stand ${className}`} style={style} aria-label={label} onClick={(e) => onClick(e.currentTarget)}>{inner}</button>
    : <div className={`stand ${className}`} style={style} aria-hidden={label ? undefined : true} role={label ? 'img' : undefined} aria-label={label}>{inner}</div>
}
