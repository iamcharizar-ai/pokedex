// Mega Evolution in a fight, as you see it: the stone to press, what it would change while you make up your mind, and the change itself.
import { type RefObject } from 'react'
import { asMega, canMega, MEGA_TURNS, type Battle as Fight } from '../../core/battle.ts'
import { nameOf } from '../../core/fold.ts'
import { MegaStone, megaStoneName } from '../Ball.tsx'
import { still } from '../lib/art.ts'
import { play } from '../lib/sfx.ts'
import { typeColor } from '../screens/types.ts'
import { TypeSign } from './bits.tsx'
import { wait } from './fight.ts'

const STAT = ['Attack', 'Defence', 'Speed'] as const
/** Does anyone here still have a stone to use? Then the button stands there, even when it is not this one's. */
export const someMega = (b: Fight): boolean => !b.megaUsed && b.team.some((f) => f.hp > 0 && f.megas?.length)

export function MegaButton({ b, armed, busy, onArm }: { b: Fight; armed: number | null; busy: boolean; onArm: (which: number | null) => void }) {
  const f = b.team[b.ti], can = canMega(b), form = f.megas?.[armed ?? 0]
  return <button type="button" className={`act a-mega ${armed !== null ? 'on' : ''}`} disabled={busy || !can} aria-pressed={armed !== null} onClick={() => { onArm(armed === null ? 0 : null); play('click') }}>{form ? <MegaStone mega={form} size={24} /> : <span className="a-mega-no" aria-hidden />}Mega{can && <em>{f.lit ? 'all fight' : `${MEGA_TURNS} turns`}</em>}</button>
}

/** What would change, in the only numbers that matter here: its types, and each strength as a bar that grows or shrinks. */
export function MegaSay({ b, armed, onArm }: { b: Fight; armed: number; onArm: (which: number) => void }) {
  const f = b.team[b.ti], x = asMega(b, armed).team[b.ti], was = [f.atk, f.def, f.spe], is = [x.atk, x.def, x.spe], top = Math.max(...was, ...is), clean = f.status || f.steps.some((s) => s < 0)
  return (
    <div className="mega-say" role="group" aria-label={`${nameOf(x.form)}: what changes`}>
      <img src={still(x.form, x.shiny)} alt="" width={72} height={72} className="pix" />
      <div>
        <b>{nameOf(x.form)}<span>{x.types.map((t) => <TypeSign key={t} t={t} small />)}</span></b>
        <ul>{STAT.map((s, i) => { const d = is[i] - was[i]; return <li key={s} className={d > 0 ? 'up' : d < 0 ? 'down' : ''}><span>{s}</span><i><u style={{ width: `${(is[i] / top) * 100}%` }} /><s style={{ left: `${(was[i] / top) * 100}%` }} /></i><em>{d > 0 ? `+${d}` : d < 0 ? d : 'same'}</em></li> })}</ul>
        <small>Moves first this turn{clean ? ', and shakes off what ails it' : ''}.</small>
      </div>
      {(f.megas?.length ?? 0) > 1 && <div className="mega-which">{f.megas!.map((m, i) => <button key={m} type="button" aria-pressed={i === armed} onClick={() => { onArm(i); play('tap') }} aria-label={megaStoneName(m)}><MegaStone mega={m} size={32} /></button>)}</div>}
    </div>
  )
}

/** The change: the scene falls dark, light runs in along two strands, a shell closes round it, and what breaks out is something else. */
export async function megaRise(root: RefObject<HTMLElement | null>, host: HTMLElement | null, at: { x: number; y: number }, fig: Element | null, form: string, types: string[], swap: () => void): Promise<void> {
  const name = document.createElement('b')
  name.className = 'mega-name'; name.textContent = nameOf(form)
  if (!host || matchMedia('(prefers-reduced-motion: reduce)').matches) { swap(); host?.append(name); await wait(900); name.remove(); return }
  const [a, z] = [typeColor(types[0]), typeColor(types[1] ?? types[0])], made: HTMLElement[] = []
  const put = (cls: string, style: Partial<CSSStyleDeclaration> = {}) => { const e = document.createElement('i'); e.className = cls; Object.assign(e.style, { left: `${at.x}px`, top: `${at.y}px`, ...style }); host.append(e); made.push(e); return e }
  try {
    root.current?.setAttribute('data-mega', ''); play('level')
    for (let i = 0; i < 22; i++) {
      const side = i % 2 ? 1 : -1, bit = put('mega-bit', { background: i % 4 < 2 ? a : z })
      void bit.animate(Array.from({ length: 9 }, (_, k) => { const p = k / 8, r = (1 - p) * 170; return { transform: `translate(-50%,-50%) translate(${Math.sin(p * 7 + i * 0.35) * r * side}px, ${(1 - p) * (i % 2 ? -190 : 190) * (0.5 + (i % 5) / 8)}px) scale(${1.3 - p * 0.8})`, opacity: k === 0 ? 0 : 1 } }), { duration: 780, delay: i * 26, easing: 'ease-in', fill: 'both' })
    }
    void fig?.animate([{ filter: 'none' }, { filter: 'brightness(5) saturate(0)' }], { duration: 760, delay: 240, fill: 'forwards' })
    await wait(860)
    const shell = put('mega-shell', { background: `radial-gradient(circle at 36% 30%, #fff 0 12%, ${a} 40%, ${z} 72%, #1a1030 100%)` })
    await shell.animate([{ transform: 'translate(-50%,-50%) scale(0)' }, { transform: 'translate(-50%,-50%) scale(1.08)', offset: 0.7 }, { transform: 'translate(-50%,-50%) scale(1)' }], { duration: 420, easing: 'ease-out', fill: 'forwards' }).finished
    swap()
    await wait(260)
    play('hit'); navigator.vibrate?.(30)
    for (let i = 0; i < 14; i++) { const an = (i / 14) * Math.PI * 2, s = put('mega-shard', { background: i % 2 ? a : z }); void s.animate([{ transform: `translate(-50%,-50%) rotate(${an}rad) scale(1)`, opacity: 1 }, { transform: `translate(calc(-50% + ${Math.cos(an) * 190}px), calc(-50% + ${Math.sin(an) * 170}px)) rotate(${an + 3}rad) scale(0.3)`, opacity: 0 }], { duration: 620, easing: 'cubic-bezier(0.1, 0.7, 0.3, 1)', fill: 'both' }) }
    fig?.getAnimations().forEach((x) => x.cancel())
    void shell.animate([{ transform: 'translate(-50%,-50%) scale(1)', opacity: 1 }, { transform: 'translate(-50%,-50%) scale(1.7)', opacity: 0 }], { duration: 300, fill: 'forwards' })
    host.append(name)
    void name.animate([{ opacity: 0, letterSpacing: '0.5em' }, { opacity: 1, letterSpacing: '0.04em', offset: 0.3 }, { opacity: 1, offset: 0.8 }, { opacity: 0 }], { duration: 1150, fill: 'both' })
    await wait(1100)
  } finally { made.forEach((e) => e.remove()); name.remove(); root.current?.removeAttribute('data-mega') }
}
