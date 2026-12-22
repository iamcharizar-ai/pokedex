// The leaders' challenges (core/trials.ts): ten people you have beaten, each asking for a team made a certain way. A list, and the one you open. The
// pieces are the app's own: the goals list, the squad row and the big button.
import { useMemo, useState } from 'react'
import { nameOf, type Game } from '../../core/fold.ts'
import { threeFor, TRIAL_BADGES, TRIAL_IDS, TRIAL_LV, trialPrize, TRIALS, winnersOf, type TrialId } from '../../core/trials.ts'
import { itemName } from '../../core/economy.ts'
import { ItemIcon } from '../Item.tsx'
import { fmtDay, still } from '../lib/art.ts'
import { play } from '../lib/sfx.ts'
import { TopLine, TypeSign, typesOf } from './bits.tsx'
import { called, everyone, keepTrip, monOf, squadOf, trialMon, trialTrip } from './outing.ts'
import { Squad } from './Squad.tsx'
import type { Nav } from './Shell.tsx'

export function TrialsRoom({ game, nav }: { game: Game; nav: Nav }) {
  const { trials, badges, bank } = game.trips, [open, setOpen] = useState<TrialId | null>(null), nth = Object.keys(trials.won).length + 1
  return (
    <div className="me24">
      <header className="me-top"><TopLine title={open ? TRIALS[open].who.name : 'Leaders’ challenges'} sub={open ? TRIALS[open].name : `${nth - 1} of ${TRIAL_IDS.length} won`} onBack={open ? () => { play('tap'); setOpen(null) } : nav.back} dark /></header>
      <main className="w-scroll me-page" key={open ?? ''}><div className="goals24">
        {badges < TRIAL_BADGES ? <p>They will talk to you when you have {TRIAL_BADGES} badges. You have {badges}.</p>
          : open ? <One key={open} id={open} game={game} nav={nav} nth={nth} bank={bank} />
          : <ul>{TRIAL_IDS.map((id) => { const t = TRIALS[id], w = trials.won[id]; return (
            <li key={id}><img src={`/sprites/trainers/${t.who.art}.png`} alt="" width={64} height={64} className="pix" />
              <div><b>{t.name}</b><small>{t.ask}</small>{w ? <small>✓ {fmtDay(w.day)}, by {w.by.map((u) => { const m = monOf(game, u); return m ? called(m, nameOf(m.form)) : '' }).filter(Boolean).join(', ')}</small> : <button type="button" className="mini" onClick={() => { play('tap'); setOpen(id) }}>Take it on</button>}</div></li>
          ) })}</ul>}
      </div></main>
    </div>
  )
}
function One({ id, game, nav, nth, bank }: { id: TrialId; game: Game; nav: Nav; nth: number; bank: number }) {
  const t = TRIALS[id], w = useMemo(() => ({ winners: winnersOf(game.trips.trials) }), [game.trips.trials]), of = (uid: string) => trialMon(monOf(game, uid)!), all = useMemo(() => everyone(game).sort((a, b) => b.xp - a.xp).map(trialMon), [game])
  // everyone stands even here: nothing from today's work goes in with them
  const even = useMemo(() => ({ ...game, trips: { ...game.trips, edges: [] } }), [game])
  const can = useMemo(() => threeFor(id, all, w), [id, all, w]), [squad, setSquad] = useState(() => can ?? squadOf(game)), ok = squad.length === 3 && t.ok(squad.map(of), w), prize = trialPrize(nth)
  return (
    <>
      <p><b>{t.ask}</b> Yours stand at level {TRIAL_LV}, theirs at {TRIAL_LV + t.up}.</p>
      <ul>{t.foes.map((f) => <li key={f}><img src={still(f)} alt="" width={64} height={64} className="pix" /><div><b>{nameOf(f)}</b><span>{typesOf(f).map((x) => <TypeSign key={x} t={x} />)}</span></div></li>)}</ul>
      <Squad game={even} squad={squad} strong={(uid) => (t.one ? t.one(of(uid), w) : false)} onChange={setSquad} />
      <p role="status">{ok ? 'These three will do.' : can ? 'These three are not what they asked for.' : 'You do not have three like that yet.'}</p>
      <p style={{ display: 'flex', alignItems: 'center', gap: 6 }}><ItemIcon id="coin" size={24} />{prize.coins} <ItemIcon id="gem" size={24} />{prize.gems}{prize.items.map(([x]) => <span key={x} style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><ItemIcon id={x} size={24} />{itemName(x)}</span>)}</p>
      <button type="button" className="big b-red" style={{ width: '100%' }} disabled={!ok || bank < 1} onClick={() => { const trip = trialTrip(game, id, squad); keepTrip(trip); play('throw'); nav.swap({ k: 'battle', trip }) }}><b>{bank < 1 ? 'No trips left today' : 'Challenge'}</b>{bank > 0 && <small style={{ color: 'inherit' }}>Uses 1 of {bank} trips</small>}</button>
    </>
  )
}
