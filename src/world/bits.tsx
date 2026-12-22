// Small pieces every new screen uses: a type's sign, the bar at the top of a place you have gone into, HP.
import type { CSSProperties, ReactNode } from 'react'
import { SPECIES } from '../../core/species.ts'
import { typeColor } from '../screens/types.ts'

export const TypeSign = ({ t, small }: { t: string; small?: boolean }) => (
  <span className={`tsign ${small ? 'sm' : ''}`} style={{ ['--tc' as string]: typeColor(t) } as CSSProperties}><img src={`/sprites/types/${t}.png`} alt="" width={14} height={14} />{small ? <span className="sr-only">{t}</span> : t}</span>
)
export const typesOf = (form: string): string[] => { const r = SPECIES[form]; return r ? [r.t, ...(r.t2 ? [r.t2] : [])] : [] }

export function TopLine({ title, sub, onBack, children, dark }: { title: ReactNode; sub?: ReactNode; onBack: () => void; children?: ReactNode; dark?: boolean }) {
  return (
    <header className={`topline ${dark ? 'on-dark' : ''}`}>
      <button type="button" className="w-back" onClick={onBack} aria-label="Back"><span aria-hidden>‹</span></button>
      <div className="topline-t"><h1>{title}</h1>{sub && <small>{sub}</small>}</div>
      {children}
    </header>
  )
}
/** HP, drawn as the bar it is in the games: green, amber from half, red from a fifth. */
export function Hp({ hp, max, ghost = 0, num }: { hp: number; max: number; /** what the move picked would take */ ghost?: number; num?: boolean }) {
  const s = Math.max(0, hp / max), g = Math.min(s, ghost / max)
  return (
    <span className={`hp24 ${s <= 0.2 ? 'low' : s <= 0.5 ? 'mid' : ''}`} role="meter" aria-valuemin={0} aria-valuemax={max} aria-valuenow={hp} aria-label="HP">
      <i style={{ width: `${s * 100}%` }} />{g > 0 && <u style={{ left: `${(s - g) * 100}%`, width: `${g * 100}%` }} />}{num && <b>{hp}<em>/{max}</em></b>}
    </span>
  )
}
