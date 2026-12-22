// What a fight in the Arena or the Palace shows that no other does: how the judges see it so far, and three things to ask for instead of four moves.
import { askOdds, canAsk, type Battle as Fight, type Beat } from '../../core/battle.ts'
import { ASK_NAME, ASKS, heeds, JUDGE_TURNS, marks, MOODS } from '../../core/halls.ts'
import { ItemIcon } from '../Item.tsx'

const ROWS = [['Will', 'who attacks'], ['Skill', 'how well it lands'], ['Body', 'who is less hurt']] as const
/** The three things judged, as they stand now: whose way each leans. */
export function JudgeStrip({ b }: { b: Fight }) {
  const j = b.judge!, me = b.team[b.ti], foe = b.foes[b.fi], left = [me.hp / me.max / Math.max(0.01, j.from[0]), foe.hp / foe.max / Math.max(0.01, j.from[1])]
  const at = [marks(j.mind[0], j.mind[1]), marks(j.skill[0], j.skill[1]), marks(Math.round(left[0] * 100), Math.round(left[1] * 100))]
  return (
    <div className="judge24" role="group" aria-label="The judges">
      <b>{Math.min(j.t + 1, JUDGE_TURNS)}<small>/{JUDGE_TURNS}</small></b>
      {ROWS.map(([n], i) => { const [a, z] = at[i], who = a > z ? 'mine' : z > a ? 'theirs' : 'even'; return <span key={n} className={who} aria-label={`${n}: ${who === 'mine' ? 'yours so far' : who === 'theirs' ? 'theirs so far' : 'level'}`}><i aria-hidden />{n}</span> })}
    </div>
  )
}
export function Verdict({ v }: { v: Extract<Beat, { b: 'judge' }> }) {
  const rows = [v.mind, v.skill, v.body], sum = (k: 0 | 1) => rows.reduce((n, r) => n + r[k], 0)
  return <div className={`verdict24 ${v.out === 1 ? 'won' : ''}`} role="status"><h3>{v.out === 1 ? 'Yours!' : 'Theirs'}</h3>{ROWS.map(([n, what], i) => <p key={n}><b>{rows[i][0]}</b><span>{n}<small>{what}</small></span><b>{rows[i][1]}</b></p>)}<p className="sum"><b>{sum(0)}</b><span /><b>{sum(1)}</b></p></div>
}
const SIGN = { strike: 'muscle-band', guard: 'metal-coat', plot: 'wise-glasses' } as const
/** The Palace: ask for one of three, and see beforehand how likely each is to be listened to. */
export function Asks({ b, busy, onAsk }: { b: Fight; busy: boolean; onAsk: (i: number) => void }) {
  const f = b.team[b.ti], mood = f.mood ?? 'steady', can = canAsk(b), hurt = f.hp * 2 < f.max
  return (
    <div className="asks24">
      <p><b>{MOODS[mood].name}{hurt ? ', and hurt' : ''}</b>{MOODS[mood].line}</p>
      <div>{ASKS.map((a, i) => { const odds = askOdds(b, a)[i]; return <button key={a} type="button" className={`ask a-${a}`} disabled={busy || !can[i]} onClick={() => onAsk(i)}><ItemIcon id={SIGN[a]} size={32} /><b>{ASK_NAME[a]}</b><i aria-hidden><u style={{ height: `${odds * 100}%` }} /></i><small>{can[i] ? `${Math.round(odds * 100)}% will` : 'Knows no way'}</small></button> })}</div>
      {mood === 'steady' && <small className="sr-only">{`Listens ${Math.round(heeds(mood) * 100)} times in 100`}</small>}
    </div>
  )
}
