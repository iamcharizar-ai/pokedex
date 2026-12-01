// The two pieces React uses: a card's canvas, and the wrapper that lets the big
// card lean under a finger. The drawing is fx/holo.ts, the rule fx/finish.ts.
import { useEffect, useRef, type PointerEvent, type ReactNode } from 'react'
import { attach, point, type HoloSpec } from './holo.ts'

export function HoloCanvas({ spec }: { spec: HoloSpec }) {
  const ref = useRef<HTMLCanvasElement>(null)
  // a finish is plain data and most renders do not change it: only a different one is attached again
  const key = JSON.stringify(spec)
  useEffect(() => (ref.current ? attach(ref.current, JSON.parse(key) as HoloSpec) : undefined), [key])
  return <canvas ref={ref} className={`holo ${spec.pixel ? 'pixel' : ''}`} width={0} height={0} aria-hidden />
}

/** The outer box stays still, so the pointer is measured true; the card inside it leans toward the pointer. */
export function HoloTilt({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const at = (e: PointerEvent<HTMLDivElement>) => {
    const el = ref.current!
    const r = el.getBoundingClientRect()
    const x = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width))
    const y = Math.max(0, Math.min(1, (e.clientY - r.top) / r.height))
    el.style.setProperty('--rx', `${(0.5 - y) * 14}deg`)
    el.style.setProperty('--ry', `${(x - 0.5) * 18}deg`)
    el.classList.add('hot')
    const canvas = el.querySelector<HTMLCanvasElement>('canvas.holo')
    if (canvas) point(canvas, { x, y })
  }
  const rest = () => {
    const el = ref.current
    if (!el) return
    el.classList.remove('hot')
    el.style.removeProperty('--rx')
    el.style.removeProperty('--ry')
    const canvas = el.querySelector<HTMLCanvasElement>('canvas.holo')
    if (canvas) point(canvas, null)
  }
  return (
    <div ref={ref} className="holo-tilt" onPointerEnter={at} onPointerDown={at} onPointerMove={at} onPointerLeave={rest} onPointerCancel={rest}
      onPointerUp={(e) => { if (e.pointerType !== 'mouse') rest() }}>
      <div className="holo-lean">{children}</div>
    </div>
  )
}
