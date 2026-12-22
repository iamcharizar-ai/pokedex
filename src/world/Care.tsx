// What you do for one of yours: what it holds, what it eats, where it stands.
import { useEffect, useRef, useState } from 'react'
import { ITEMS, itemName } from '../../core/economy.ts'
import { GEAR, gearHelps } from '../../core/gear.ts'
import type { Game, Mon } from '../../core/fold.ts'
import { ItemIcon } from '../Item.tsx'
import { canLead, nextPlace } from '../lib/party.ts'
import { react } from '../lib/fx.ts'
import { play } from '../lib/sfx.ts'
import { useItem } from '../lib/store.ts'
import { move } from '../Team.tsx'
import { berriesIn, bondOf, gearOf, nameFor, treat } from './care.ts'
import type { Nav } from './Shell.tsx'

export function Holds({ game, m, nav }: { game: Game; m: Mon; nav: Nav }) {
  const [open, setOpen] = useState(false), all = gearOf(game), partner = m.uid === game.partner.uid
  const give = (id: string) => { if (useItem('', m.uid, 'equip', id)) play(id ? 'collect' : 'click'); setOpen(false) }
  // through the day, for the partner only, an item also does what the Mart says it does
  const day = (id: string) => (partner ? ITEMS[id]?.text.replace(/^Hold: /, '') : null)
  return (
    <section className="holds">
      <button type="button" className="hold24" aria-expanded={open} onClick={() => { setOpen(!open); play('tap') }}>
        <i>{m.held && <ItemIcon id={m.held} size={48} />}</i>
        <span><b>{m.held ? itemName(m.held) : 'Holds nothing'}</b><small>{m.held ? GEAR[m.held]?.battle ?? ITEMS[m.held]?.text : all.length ? 'Tap to give it something for battle.' : 'The Mart sells things to hold.'}</small></span><em aria-hidden>{open ? '▴' : '▾'}</em>
      </button>
      {open && (
        <ul className="learn gear-list">
          {all.map(({ id, by }) => {
            const mine = by?.uid === m.uid, helps = gearHelps(id, m.form, Boolean(m.graduated))
            return <li key={id}><button type="button" onClick={() => give(mine ? '' : id)}><ItemIcon id={id} size={32} /><span><b>{itemName(id)}</b><small>{helps ? GEAR[id].battle : 'Does nothing for this one in battle.'}</small>{day(id) && <small className="by-day">All day: {day(id)}</small>}</span><em>{mine ? 'Take off' : by ? `With ${nameFor(by)}` : ''}</em></button></li>
          })}
          {all.length === 0 && <li><button type="button" onClick={() => nav.open({ k: 'room', id: 'mart' })}><ItemIcon id="coin" size={32} /><span><b>To the Mart</b></span></button></li>}
        </ul>
      )}
    </section>
  )
}

/** Berries, the one it likes first. A tap feeds one; holding keeps feeding, faster. */
export function Treats({ game, m, stage }: { game: Game; m: Mon; stage: () => Element | null | undefined }) {
  const now = useRef({ game, m }), timer = useRef(0), fed = useRef(0)
  now.current = { game, m }
  const stop = () => { clearTimeout(timer.current); timer.current = 0 }
  useEffect(() => stop, [])
  const feed = (id: string): boolean => {
    const { game: g, m: x } = now.current, t = treat(g, x, id)
    if (t.hearts <= 0 || !(g.inv[id] > 0) || !useItem(id, x.uid, 'feed')) return false
    fed.current++; play('feed'); const el = stage(); react(el?.querySelector('.stand-fig'), el, Math.min(4, t.hearts)); return true
  }
  const hold = (id: string) => { stop(); fed.current = 0; const again = () => { if (feed(id)) timer.current = window.setTimeout(again, Math.max(90, 330 - fed.current * 30)) }; timer.current = window.setTimeout(again, 420) }
  const ids = berriesIn(game).map((id) => ({ id, ...treat(game, m, id) })).sort((a, b) => Number(b.likes) - Number(a.likes) || b.hearts - a.hearts), bond = bondOf(m)
  return (
    <section className="treats24">
      <div className="bond24"><b aria-label={`Bond ${bond.level} of 5`}>{'♥'.repeat(bond.level)}<s>{'♥'.repeat(5 - bond.level)}</s></b><i><u style={{ width: `${bond.need ? (bond.have / bond.need) * 100 : 100}%` }} /></i><em>{bond.left > 0 && bond.level < 5 ? `${bond.left} to go` : 'Best friends'}</em></div>
      {ids.length > 0 && bond.level < 5 && (
        <div className="berries" data-noswipe role="group" aria-label="Berries to feed it">
          {ids.map(({ id, hearts, likes }) => <button key={id} type="button" className={likes ? 'likes' : ''} disabled={hearts <= 0} onPointerDown={() => hold(id)} onPointerUp={stop} onPointerLeave={stop} onPointerCancel={stop} onContextMenu={(e) => e.preventDefault()} onClick={() => { stop(); if (fed.current === 0) feed(id); fed.current = 0 }} aria-label={`Feed ${itemName(id)}, ${game.inv[id]} left, ${hearts} hearts${likes ? ', its favourite' : ''}`}><ItemIcon id={id} size={48} /><b>+{hearts}♥</b><small>{game.inv[id]}</small></button>)}
        </div>
      )}
    </section>
  )
}

export function Stands({ game, m }: { game: Game; m: Mon }) {
  const here = m.uid === game.partner.uid ? 'partner' : game.teamSlots.some((x) => x?.uid === m.uid) ? 'party' : 'box', why = here === 'partner' ? null : canLead(game, m)
  const go = (to: 'partner' | 'party' | 'box') => { if (to !== here) move(game, m.uid, to === 'partner' ? { slot: 0 } : to === 'box' ? 'lab' : { slot: nextPlace(game) }) }
  return (
    <section>
      <div className="stands24" role="group" aria-label="Where it stands">{([['partner', 'Partner'], ['party', 'Party'], ['box', 'Storage']] as const).map(([id, n]) => <button key={id} type="button" aria-pressed={here === id} disabled={here !== id && (here === 'partner' || (id === 'partner' && why !== null))} onClick={() => go(id)}>{n}</button>)}</div>
      {here === 'partner' ? <p className="why24">To change your partner, make someone else the partner.</p> : why && <p className="why24">{why}</p>}
    </section>
  )
}
