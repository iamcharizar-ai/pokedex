// Mega Evolution in a fight: the stone to press, and what it would change while you make up your mind. The change itself is fx/rise.ts.
import { asMega, canMega, MEGA_TURNS, type Battle as Fight } from '../../core/battle.ts'
import { nameOf } from '../../core/fold.ts'
import { MegaStone, megaStoneName } from '../Ball.tsx'
import { still } from '../lib/art.ts'
import { play } from '../lib/sfx.ts'
import { TypeSign } from './bits.tsx'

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

/** What it is called, large: "Mega Charizard X". */
export const megaName = (form: string): string => nameOf(form).replace(/^(.+)-Mega(?:-([A-Z]))?$/, (_, mon: string, which?: string) => `Mega ${mon}${which ? ` ${which}` : ''}`)
