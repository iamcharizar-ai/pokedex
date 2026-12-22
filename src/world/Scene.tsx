// A picture painted in code on its own pixel grid, eight frames a second, as wide and high as what holds it.
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import type { Ctx } from '../screens/stage.ts'

export interface Size { w: number; h: number; k: number }
export function Scene({ paint, keyed, className = '', children, k = 3 }: { paint: (g: Ctx, w: number, h: number, t: number) => void; /** what it depends on: another value is another picture */ keyed: string; className?: string; children?: (s: Size) => ReactNode; k?: number }) {
  const box = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null), [s, set] = useState<Size>({ w: 0, h: 0, k })
  const now = useRef(paint); now.current = paint
  useLayoutEffect(() => { const el = box.current; if (!el) return; const read = () => set({ w: Math.ceil(el.clientWidth / k), h: Math.ceil(el.clientHeight / k), k }); read(); const ro = new ResizeObserver(read); ro.observe(el); return () => ro.disconnect() }, [k])
  useEffect(() => {
    const g = canvas.current?.getContext('2d'); if (!g || !s.w || !s.h) return
    let id = 0, last = -1e9, t = 0
    const draw = () => { g.clearRect(0, 0, s.w, s.h); now.current(g, s.w, s.h, t) }
    draw()
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const tick = (at: number) => { id = requestAnimationFrame(tick); if (document.hidden || at - last < 125) return; last = at; t++; draw() }
    id = requestAnimationFrame(tick); return () => cancelAnimationFrame(id)
  }, [s.w, s.h, keyed])
  return <div ref={box} className={`scene24 ${className}`}><canvas ref={canvas} width={s.w || 1} height={s.h || 1} style={{ width: s.w * k, height: s.h * k }} aria-hidden />{s.w > 0 && children?.(s)}</div>
}
