// Health in a fight. What was lost stays a moment as a pale piece, and then runs out; the number runs down with it. The bar reads the true value at once to
// whoever cannot see it.
import { useEffect, useRef, useState } from 'react'
import { calm } from './show.ts'

export function Bar({ hp, max, ghost = 0, num }: { hp: number; max: number; /** what the move picked would take */ ghost?: number; num?: boolean }) {
  const s = Math.max(0, hp / max), g = Math.min(s, ghost / max), [shown, setShown] = useState(hp), from = useRef({ hp, max })
  useEffect(() => {
    const was = from.current.hp, sameOne = from.current.max === max
    from.current = { hp, max }
    if (was === hp || !sameOne || calm()) { setShown(hp); return }
    let id = 0
    const t0 = performance.now(), run = (n: number): void => { const p = Math.min(1, (n - t0) / 420); setShown(Math.round(was + (hp - was) * p)); if (p < 1) id = requestAnimationFrame(run) }
    id = requestAnimationFrame(run)
    return () => cancelAnimationFrame(id)
  }, [hp, max])
  return (
    <span className={`hp24 bar24 ${s <= 0.2 ? 'low' : s <= 0.5 ? 'mid' : ''}`} role="meter" aria-valuemin={0} aria-valuemax={max} aria-valuenow={hp} aria-label="HP">
      <s style={{ width: `${s * 100}%` }} /><i style={{ width: `${s * 100}%` }} />{g > 0 && <u style={{ left: `${(s - g) * 100}%`, width: `${g * 100}%` }} />}{num && <b>{shown}<em>/{max}</em></b>}
    </span>
  )
}
