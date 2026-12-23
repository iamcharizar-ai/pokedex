// The tin stall at the Night Fair. Free, as often as you like, and worth nothing but bears.
import { useEffect, useRef, useState } from 'react'
import { play } from '../lib/sfx.ts'
import { mine } from '../lib/mine.ts'
import { aimAt, BALLS, thrown, TINS } from './tins.ts'
import { Standing } from './Talk.tsx'
const KEY = 'pokedex.bears.v1'
const bears = (): number => { try { return Number(localStorage.getItem(mine(KEY))) || 0 } catch { return 0 } }
const SAID = ['The middle one at the bottom, that’s the secret. I didn’t say that.', 'Not a single one! That takes a kind of talent.', 'Some of them are thinking about it.', 'So close! The bear saw everything.', 'ALL OF THEM! BEAR! WE HAVE A BEAR SITUATION!']
export default function Stall({ onBack }: { onBack: () => void }) {
  const [up, setUp] = useState<number[]>(() => TINS.map((_, i) => i)), [balls, setBalls] = useState(BALLS), [won, setWon] = useState(bears), [ball, setBall] = useState<number | null>(null), aim = useRef<HTMLElement>(null), at = useRef(0), t0 = useRef(performance.now())
  const over = balls === 0 || up.length === 0, down = TINS.length - up.length, line = !over ? SAID[0] : up.length === 0 ? SAID[4] : down === 0 ? SAID[1] : down < 4 ? SAID[2] : SAID[3]
  useEffect(() => { if (over) return; let id = 0; const step = () => { at.current = aimAt(performance.now() - t0.current, BALLS - balls); if (aim.current) aim.current.style.left = `${50 + at.current * 22}%`; id = requestAnimationFrame(step) }; step(); return () => cancelAnimationFrame(id) }, [balls, over])
  const go = () => {
    if (over) { setUp(TINS.map((_, i) => i)); setBalls(BALLS); setBall(null); t0.current = performance.now(); play('tap'); return }
    const x = at.current, left = thrown(up, x); setBall(x); setUp(left); setBalls(balls - 1); play(left.length < up.length ? 'hit' : 'throw')
    if (!left.length) { play('level'); setWon(won + 1); try { localStorage.setItem(mine(KEY), String(won + 1)) } catch { /* the bear is yours all the same */ } }
  }
  return (
    <div className="talk24 stall24" role="dialog" aria-modal="true" aria-label="The tin stall">
      <div className="sy-top" onPointerDown={() => { if (!over) go() }}>
        <div className="sy-back"><img src="/scenes/fair.png" alt="" className="sy-pic pix" draggable={false} /></div>
        <span className="stall-dal"><Standing who="dal" tall={190} as="street" /></span>
        <div className="stall-shelf" aria-hidden>{TINS.map(([x, r], i) => <i key={i} className={up.includes(i) ? '' : 'down'} style={{ left: `${50 + x * 22}%`, bottom: `${r * 33.3}%` }} />)}{!over && <em ref={aim} />}{ball !== null && <u key={balls} style={{ left: `${50 + ball * 22}%` }} />}</div>
        <h2 className="sy-title">The tin stall</h2><button type="button" className="sy-skip" onPointerDown={(e) => e.stopPropagation()} onClick={onBack}>Leave</button>
      </div>
      <div className="sy-box"><b style={{ background: '#a82a78' }}>Dal</b><p aria-live="polite">{line}</p><div className="stall-do"><button type="button" className="big b-amber" onClick={go}><b>{over ? 'Again' : 'Throw'}</b><small>{over ? 'It is free' : `${balls} ${balls === 1 ? 'ball' : 'balls'} left`}</small></button><span>{won} {won === 1 ? 'bear' : 'bears'}</span></div></div>
    </div>
  )
}
