import { useState } from 'react'
import { type Game, leaderOf, nameOf } from '../../core/fold.ts'
import type { DayFacts } from '../../core/facts.ts'
import { ItemIcon } from '../Item.tsx'
import { itemName } from '../../core/economy.ts'
import { MOVES, weeklyMoves, moveNames, technique, type Move, type Technique } from '../../core/techniques.ts'
import { SPECIES } from '../../core/species.ts'
import { beats } from '../../core/types.ts'
import { still } from '../lib/art.ts'
import { useItem } from '../lib/store.ts'

const icons = { pursuit: 'razor-claw', focus: 'focus-sash', rush: 'power-bracer' }
function Icon({move}:{move:Move}) {
  return <img alt="" className="sprite" width="32" height="32" src={import.meta.env.BASE_URL+'techniques/'+icons[move]+'.png'} />
}
const benefit = (t:Technique, fight = false) => t.move === 'focus' || (fight && t.move === 'rush') ? '+'+t.amount+' XP' : '−'+t.amount+' HP'
const targets = { pursuit:'Wild', focus:'Partner', rush:'Leader' }

export function Commands({game,fact}:{game:Game;fact?:DayFacts}) {
  const [pick,setPick] = useState<Move>()
  if (!game.v22 || !fact) return null
  const charge = game.moveCharge ?? 0
  const past = game.days.at(-2)
  const used = game.today.technique
  const leader = leaderOf(game.league.index,game.league.slot)
  const wild = game.wild
  const hp = {
    pursuit: wild && !wild.caught ? wild.hp : 0,
    focus: Infinity,
    rush: game.league.fight ? (game.team.length ? Infinity : 0) : !leader || game.league.waiting || game.moments.some(m=>m.kind==='gym' && m.day===fact.day) ? 0 : game.league.hp
  }
  const preview = (move:Move) => {
    const t = technique(fact.day,charge,move,past)
    return {...t,amount:Math.min(t.amount,hp[move])}
  }
  const selected = used ?? (pick && preview(pick))
  const names = {pursuit: wild && nameOf(wild.form),focus:nameOf(game.partner.form),rush:game.league.fight ? 'Your team' : leader?.name}
  return <section className="commands" aria-label="Daily battle move">
    <div className="cmd-title"><strong>{used ? 'Move locked in' : 'Choose a move'}</strong>
      <span aria-label={charge+' of 4 charges'}>⚡ {charge} / 4 <i aria-hidden>{[1,2,3,4].map(n=><b key={n} className={charge>=n?'lit':''}/>)}</i></span>
    </div>
    <div className="cmd-grid">
      {MOVES.map(move=>{
        const active = selected?.move === move
        const t = active ? selected : preview(move)
        return <button key={move} type="button" data-move={move} aria-pressed={active}
          disabled={!!used || !charge || !hp[move]} onClick={()=>setPick(active ? undefined : move)}>
          <Icon move={move}/><strong>{moveNames[move]}</strong>
          <small>{used && !active ? targets[move] : !hp[move] && !used ? 'Cleared' : !charge ? targets[move] : benefit(t,game.league.fight)}</small>
          {t.chain>1 && (!used || active) && <em>×{1+(t.chain-1)*.25}</em>}
        </button>
      })}
    </div>
    <div className="cmd-note" aria-live="polite">
      {used ? <span>{targets[used.move]} · {benefit(used,game.league.fight)} today. Switch moves tomorrow for a chain bonus.</span>
      : !charge ? 'Code, train, practise guitar or log Arbor to charge a move.'
      : selected && selected.amount ? <>
        <span>{names[selected.move]} · {benefit(selected,game.league.fight)}<br/>One move per day</span>
        <button type="button" onClick={()=>{if(useItem('','','technique',selected.move)) setPick(undefined)}}>Use {moveNames[selected.move]}</button>
      </> : 'Pursuit hits wild Pokémon. ' + (game.league.fight ? 'Rush trains the three behind your partner.' : 'Rush hits leaders.')}
    </div>
  </section>
}

export function WeeklyQuest({game}:{game:Game}) {
  if(!game.v22) return null
  const {moves,shard} = weeklyMoves(game.days,game.today.day)
  const complete=moves.size===MOVES.length
  return <section className="week-quest">
    <div className="week-reward"><ItemIcon id={shard} size={42}/></div>
    <div><small>WEEKLY CHALLENGE　{moves.size} / 3</small>
      <h2>{complete?'Earned a ':'Win a '}{itemName(shard)}</h2>
      <div className="week-checks">{MOVES.map(move=><span key={move} className={moves.has(move)?'met':''}>{moves.has(move)?'✓ ':'○ '}{moveNames[move]}</span>)}</div>
      <p>{complete?game.v23?'Shard earned. Visit Journey → Frontier for your weekly key if you have a Symbol.':'Reward sent to Collect.':'Use each move once by Sunday.'}</p>
    </div>
  </section>
}

export function MoveRecord({game}:{game:Game}) {
  if (!game.v22) return null
  const log = game.days.flatMap(d=>d.technique?.charge ? [{...d.technique,day:d.day}] : [])
  const recent = log.slice(-7).reverse()
  return <section className="field-panel record">
    <small>TRAINER LOG　/　{log.length} {log.length===1?'MOVE':'MOVES'}</small>
    <h2>Move history</h2>
    {recent.map(t=><div className="log-line" key={t.day}><Icon move={t.move}/>{t.day.slice(5)} <strong>{moveNames[t.move]}</strong> {t.chain>1 && '×'+(1+(t.chain-1)*.25)} <b>{benefit(t)}</b></div>)}
    <p>{!log.length && 'Choose your first move on Today. '}Switch moves on consecutive days for +25% on day two and +50% from day three.</p>
  </section>
}

export function Scouting({game}:{game:Game}) {
  const leader = leaderOf(game.league.index,game.league.slot)
  if (!leader || game.league.waiting) return null
  const field = [game.partner,...game.team]
  const counters = [...new Map([...field,...game.graduates,...game.queue].map(m=>[m.uid,m])).values()].filter(m=>{
    const r = SPECIES[m.form]
    return beats([r.t,r.t2],leader.type)
  })
  const active = counters.filter(m=>field.some(x=>x.uid===m.uid))
  const bench = counters.find(m=>!field.some(x=>x.uid===m.uid))
  return <section className="field-panel scouting">
    <small>TYPE MATCHUP　/　{leader.type.toUpperCase()}</small>
    <h2>Facing {leader.name}</h2>
    {active.length>0 && <div className="counters">{active.map(m=><span key={m.uid}><img src={still(m.form,m.shiny)} alt="" className="sprite" width={44} height={44}/>{nameOf(m.form)}</span>)}</div>}
    <p>{active.length ? 'These types have the advantage.' : 'No type advantage in your lineup.'} {bench && 'Consider bringing '+nameOf(bench.form)+' from your reserves.'}</p>
  </section>
}

