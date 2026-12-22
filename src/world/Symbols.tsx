// The Symbols a season of real days earns, facility by facility, and where each legend's key is to be had.
import { useState } from 'react'
import { isShelved, nameOf, type Game } from '../../core/fold.ts'
import { FACILITIES } from '../../core/frontier.ts'
import { itemName, LEGEND_KEYS } from '../../core/economy.ts'
import { prizes, routes } from '../../core/special.ts'
import { MOVES, weeklyMoves } from '../../core/techniques.ts'
import { ItemIcon } from '../Item.tsx'
import { portrait, sourceOf, symbols } from '../screens/Special.tsx'
import { still } from '../lib/art.ts'
import { play } from '../lib/sfx.ts'
import { useItem } from '../lib/store.ts'
import type { Nav } from './Shell.tsx'

export function Symbols({ game, nav }: { game: Game; nav: Nav }) {
  const list = FACILITIES.filter((f) => !isShelved(game, f.win) || game.frontier.some((r) => r.id === f.id && r.silver)), [id, setId] = useState(() => (list.find((f) => !game.frontier.find((r) => r.id === f.id)?.gold) ?? list[0])?.id), [sure, setSure] = useState(''), [who, setWho] = useState('')
  const f = list.find((x) => x.id === id) ?? list[0]; if (!f) return null
  const of = (x: string) => game.frontier.find((r) => r.id === x)!, run = of(f.id), have = f.gap === 0 ? run.wins : run.cur, goal = run.silver ? f.gold : f.silver, { monday, moves } = weeklyMoves(game.days, game.today.day)
  const used = game.days.slice(-7).find((d) => d.day >= monday && d.frontierKey)?.frontierKey, mine = prizes(run), keys = Object.keys(routes).filter((k) => routes[k].facility === f.id).concat(f.goldKey), ready = moves.size === MOVES.length && !used
  const all = Object.keys(LEGEND_KEYS).flatMap((k) => LEGEND_KEYS[k].forms.map((form) => ({ k, form }))), out = all.filter((x) => !game.dex[x.form]?.own), sel = out.find((x) => x.form === who)
  return (
    <div className="sym24">
      <h2>Symbols <small>{game.frontier.reduce((n, r) => n + Number(Boolean(r.silver)) + Number(Boolean(r.gold)), 0)} of 14</small></h2>
      <p>Your real days win these: a run of wins at each brain’s own kind of work.</p>
      <div className="brains" data-noswipe>{list.map((x) => { const r = of(x.id); return <button key={x.id} type="button" aria-pressed={x.id === f.id} onClick={() => { setId(x.id); setSure(''); play('tap') }} aria-label={`${x.name}${r.gold ? ', Gold Symbol' : r.silver ? ', Silver Symbol' : ''}`}><img src={portrait(x.id)} alt="" width={80} height={80} className="pix" /><i className={r.gold ? 'gold' : r.silver ? 'silver' : ''} /></button> })}</div>
      <article key={f.id}>
        <h3>{f.name}<small>{symbols[f.id]} Symbol</small></h3>
        <p>{isShelved(game, f.win) ? 'Its habit is not on your Life OS list, so it waits.' : f.id === 'pyramid' ? 'Max days win here, and they all count.' : `Win with ${f.what}. ${f.gap - 1} rest ${f.gap === 2 ? 'day' : 'days'} in a row ${f.gap === 2 ? 'does' : 'do'} not break it.`}</p>
        <i className="sym-bar" role="meter" aria-valuemin={0} aria-valuemax={goal} aria-valuenow={Math.min(have, goal)} aria-label={`Toward the ${run.silver ? 'Gold' : 'Silver'} Symbol`}><u style={{ width: `${run.gold ? 100 : Math.min(100, (have / goal) * 100)}%` }} /></i>
        <b className="sym-have">{run.gold ? 'Both are yours' : `${have} of ${goal} for ${run.silver ? 'Gold' : 'Silver'}`}</b>
        <div className="sym-keys">{keys.map((k) => { const open = mine.includes(k), can = open && ready; return <button key={k} type="button" disabled={!can} onClick={() => { if (sure !== k) { setSure(k); play('tap'); return } if (useItem('', '', 'exhibition', k)) { play('collect'); setSure('') } }}><ItemIcon id={k} size={48} /><b>{sure === k ? 'Tap again to take it' : itemName(k)}</b><small>{used === k ? 'Yours this week' : open ? LEGEND_KEYS[k].forms.map((x) => (game.dex[x] ? nameOf(x) : '???')).join(', ') : `Needs the ${routes[k]?.rank === 'silver' ? 'Silver' : 'Gold'} Symbol`}</small></button> })}</div>
        {mine.length > 0 && <p className="sym-week">{used ? 'This week’s key is taken. The next is Monday’s.' : ready ? 'One key this week, from any brain whose Symbol you hold.' : `Use all three of the day’s moves this week and a key is yours: ${moves.size} of 3.`}</p>}
      </article>
      <h2>Legends <small>{all.length - out.length} of {all.length}</small></h2>
      {out.length > 0 && <><div className="lost24" data-noswipe>{out.map((x) => <button key={x.form} type="button" aria-pressed={who === x.form} onClick={() => { setWho(who === x.form ? '' : x.form); play('tap') }} aria-label={game.dex[x.form] ? nameOf(x.form) : 'A legend you have not met'}><img src={still(x.form)} alt="" width={64} height={64} loading="lazy" className={`pix ${game.dex[x.form] ? '' : 'dark24'}`} />{(game.inv[x.k] ?? 0) > 0 && <i />}</button>)}</div>
        {sel && <p className="lost-say" aria-live="polite"><ItemIcon id={sel.k} size={24} /><span><b>{itemName(sel.k)}</b> {(game.inv[sel.k] ?? 0) > 0 ? 'is in your Bag.' : sourceOf(sel.k) ? `${sourceOf(sel.k)}.` : 'Nobody knows where it is.'}</span>{(game.inv[sel.k] ?? 0) > 0 && <button type="button" className="mini" onClick={() => nav.open({ k: 'room', id: 'quests' })}>Follow it</button>}</p>}</>}
    </div>
  )
}
