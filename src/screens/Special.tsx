import { useState } from 'react'
import { type Game, nameOf, isShelved } from '../../core/fold.ts'
import { FACILITIES } from '../../core/frontier.ts'
import { LEGEND_KEYS, LEGEND_DEEDS, itemName } from '../../core/economy.ts'
import { LEAGUES } from '../../core/gyms.ts'
import { SPECIES } from '../../core/species.ts'
import { maxChoices, prizes, routes } from '../../core/special.ts'
import { weeklyMoves, MOVES } from '../../core/techniques.ts'
import { ItemIcon } from '../Item.tsx'
import { still } from '../lib/art.ts'
import { useItem } from '../lib/store.ts'

export const symbols:Record<string,string> = {
  tower:'Ability', factory:'Knowledge', arena:'Guts', palace:'Spirits',
  dome:'Tactics', pike:'Luck', pyramid:'Brave',
}
const brain = (id:string)=>id==='tower'?'Anabel':FACILITIES.find(f=>f.id===id)!.brain
export const portrait = (id:string)=>'/battle-art/brain-'+brain(id).toLowerCase()+'.png'
const targetNames = (id:string)=>LEGEND_KEYS[id].forms.map(nameOf).join(' / ')

export function MaxPanel({game}:{game:Game}) {
  if(!game.v23 || game.tier.tier!==4) return null
  const spent=game.today.maxPrize
  const mon=game.partner
  const form=SPECIES[mon.form].gm
  return <section className="max-panel">
    <header><img className="sprite" alt="" width="66" height="66" src={still(form??mon.form,mon.shiny)}/>
      <div><small>MAX DAY　/　{spent?'SENT TO COLLECT':'PICK ONE REWARD'}</small>
        <h2>{form?'Gigantamax':'Dynamax'} {nameOf(mon.form)}</h2></div></header>
    <div className="max-picks">{(spent?[spent]:maxChoices(mon.form)).map(p=>
      <button type="button" key={p.name} disabled={!!spent} onClick={()=>useItem('',mon.uid,'maxcast',p.name)}>
        <strong>{p.name}</strong><span><ItemIcon id={p.item} size={22}/> ×{p.count} {p.coins>0 && ' + '+p.coins+' coins'}</span>
        <small>{itemName(p.item)}</small>
      </button>)}</div>
  </section>
}

export function FrontierBoard({game}:{game:Game}) {
  const facilities=FACILITIES.filter(f=>!isShelved(game,f.win)||game.frontier.some(r=>r.id===f.id && r.silver))
  const [pick,setPick]=useState('')
  const [confirm,setConfirm]=useState('')
  const f=facilities.find(x=>x.id===pick)??facilities[0]
  if(!f) return null
  const run=game.frontier.find(r=>r.id===f.id)!
  const reached=f.gap===0?run.wins:run.cur
  const goal=run.silver?f.gold:f.silver
  const {monday,moves}=weeklyMoves(game.days,game.today.day)
  const used=game.days.slice(-7).find(d=>d.day>=monday && d.frontierKey)?.frontierKey
  const earned=prizes(run)
  const keys=Object.keys(routes).filter(id=>routes[id].facility===f.id).concat(f.goldKey)
  return <section className="frontier-board">
    <div className="brain-list" aria-label="Frontier facilities" data-noswipe>
      {facilities.map(x=>{
        const r=game.frontier.find(r=>r.id===x.id)!
        return <button type="button" key={x.id} aria-pressed={f.id===x.id} onClick={()=>{setPick(x.id);setConfirm('')}}>
          <img alt="" className="sprite" width="46" height="46" src={portrait(x.id)}/>
          <span>{x.name.replace('Battle ','')}</span><i className={r.gold?'gold':r.silver?'silver':''}/>
        </button>})}
    </div>
    <div className="brain-card">
      <header><img className="sprite" width="88" height="88" alt="" src={portrait(f.id)}/>
        <div><small>{symbols[f.id].toUpperCase()} SYMBOL　/　{brain(f.id).toUpperCase()}</small>
        <h2>{f.name}</h2>
        <p>{isShelved(game,f.win)?'Paused in LifeOS':f.id==='pyramid'?'Win on Max days. All wins count.':'Win with '+f.what+'. Up to '+(f.gap-1)+' rest '+(f.gap===2?'day.':'days.')}</p></div></header>
      <div className="run-track"><i style={{width:Math.min(100,100*(run.gold?1:reached/goal))+'%'}}/></div>
      <div className="run-info"><b>{run.gold?'Both Symbols earned':reached+' / '+goal+' for '+(run.silver?'Gold':'Silver')}</b><span>Best {run.best} · {run.wins} wins</span></div>
      <div className="run-medals"><span>◇ Silver　{run.silver??f.silver+' wins'}</span><span>◆ Gold　{run.gold??f.gold+' wins'}</span></div>
      <div className="exhibition"><small>WEEKLY EXHIBITION　/　{moves.size} OF 3 MOVES</small>
        <p>{used?itemName(used)+' earned this week. Resets Monday.':'Use all three daily moves this week, then pick one key across all facilities. Symbols open new choices.'}</p>
        {keys.map(key=><button type="button" key={key} disabled={!!used||moves.size!==MOVES.length||!earned.includes(key)} onClick={()=>{
          if(confirm!==key){setConfirm(key);return}
          if(useItem('','','exhibition',key)) setConfirm('')
        }}>
          <ItemIcon id={key} size={32}/><span><strong>{itemName(key)}</strong>{targetNames(key)}</span>
          <b>{used===key?'Earned':!earned.includes(key)?routes[key]?.rank==='silver'?'Silver':'Gold':used?'—':moves.size<3?'Need moves':confirm===key?'Confirm':'Choose'}</b>
        </button>)}
      </div>
    </div>
  </section>
}

export function Summon({game,id,close}:{game:Game;id:string;close?:()=>void}) {
  const [pick,setPick]=useState('')
  const k=LEGEND_KEYS[id]
  if(game.wish.chosen) return <p>{nameOf(game.wish.chosen)} is already next in line.</p>
  if(!game.inv[id]) return null
  return <div className="summon-list">
    <p>Choose the next encounter. Calling costs one {itemName(id)}. You still have to catch it.</p>
    {k.forms.map(form=><button type="button" key={form} onClick={()=>{
      if(pick!==form) {setPick(form);return}
      if(useItem(id,'','summon',form)) close?.()
    }}>
      <img className="sprite" width="42" height="42" alt="" src={still(form)}/>
      <span>{nameOf(form)}<small>{game.dex[form]?.own?'Caught':'Uncaught'}</small></span>
      <strong>{pick===form?'Confirm call':'Select'}</strong>
    </button>)}
  </div>
}

export function sourceOf(key:string) {
  const route=routes[key]
  if(route) return 'Weekly exhibition · '+FACILITIES.find(f=>f.id===route.facility)!.name+' · '+(route.rank==='gold'?'Gold':'Silver')
  const deed=LEGEND_DEEDS[key]
  const fac=FACILITIES.find(f=>f.goldKey===key)
  const places:string[]=[]
  if(fac) places.push(fac.name+' Gold or its weekly exhibition')
  if(deed?.kind==='champion') places.push(LEAGUES[deed.league].name+' Champion'+(deed.lap?' · Rematch '+(deed.lap+1):''))
  return places.join(' or ')
}

export function LegendAtlas({game}:{game:Game}) {
  const [filter,setFilter]=useState('All')
  const [pick,setPick]=useState('')
  const keys=Object.keys(LEGEND_KEYS)
  const held=(id:string)=>game.inv[id]??0
  const missing=(id:string)=>LEGEND_KEYS[id].forms.some(f=>!game.dex[f]?.own)
  const shown=keys.filter(id=>filter==='All'||(filter==='Ready'?held(id):missing(id)))
    .sort((a,b)=>held(b)-held(a)||Number(missing(b))-Number(missing(a)))
  const sel=shown.includes(pick)?pick:shown[0]
  const forms=keys.flatMap(id=>LEGEND_KEYS[id].forms)
  return <section className="atlas">
    <div className="run-info"><h2>Legend quests</h2><strong>{forms.filter(f=>game.dex[f]?.own).length} / {forms.length}</strong></div>
    <div className="atlas-tabs">{['All','Ready','Uncaught'].map(mode=><button key={mode} type="button" aria-pressed={filter===mode} onClick={()=>{setFilter(mode);setPick('')}}>{mode}</button>)}</div>
    {game.wish.chosen && <p>Next encounter · {nameOf(game.wish.chosen)}</p>}
    {sel?<><div className="atlas-detail">
      <div className="key-head"><ItemIcon id={sel} size={40}/><div><small>{itemName(sel)}　×{held(sel)}</small><h2>{targetNames(sel)}</h2></div></div>
      <p>{sourceOf(sel)}</p>
      {!!held(sel)&& !game.wish.chosen && <Summon key={sel} game={game} id={sel}/>}
    </div>
    <div className="atlas-grid">{shown.map(id=>{
      const form=LEGEND_KEYS[id].forms.find(f=>!game.dex[f]?.own)??LEGEND_KEYS[id].forms[0]
      return <button key={id} type="button" aria-label={targetNames(id)} aria-pressed={sel===id} onClick={e=>{
        setPick(id)
        const panel=e.currentTarget.closest('.atlas')
        if(panel && panel.getBoundingClientRect().top<60) panel.scrollIntoView({block:'start'})
      }}>
        <img className="sprite" width="72" height="72" alt="" src={still(form)}/>
        <span>{nameOf(form)}{LEGEND_KEYS[id].forms.length>1?' +':''}</span>
        <small>{!missing(id)?'✓ Caught':held(id)?'Ready':'Seek key'}</small>
        <i><ItemIcon id={id} size={22}/></i>
      </button>})}</div></>:<p>{filter==='Ready'?'No keys in the Bag. Check Collect or win a Frontier Symbol.':'Every legend caught.'}</p>}
  </section>
}

