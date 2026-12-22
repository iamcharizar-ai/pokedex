import { useEffect, useRef, useState } from 'react'
import { nameOf, type Game } from '../../core/fold.ts'
import { HEART_CAP } from '../../core/rules.ts'
import { BERRY_OF, itemName } from '../../core/economy.ts'
import { still } from '../lib/art.ts'
import { useItem } from '../lib/store.ts'
import { ItemIcon } from '../Item.tsx'

export function Garden({game}:{game:Game}) {
  const panel=useRef<HTMLElement>(null)
  const [guest,setGuest]=useState('')
  const [error,setError]=useState('')
  const [crop,setCrop]=useState('')
  useEffect(()=>{
    if(location.hash==='#garden') {
      const frame=requestAnimationFrame(()=>panel.current?.scrollIntoView({block:'start'}))
      return ()=>cancelAnimationFrame(frame)
    }
  },[])
  if (!game.v23) return null
  const today=game.today.garden
  const water=today?.waterMl??0
  const ripe=water>0
  const berry=today?.berry
  const meal=today?.picnic
  const guests=[game.partner,...game.queue,...game.graduates].filter(m=>(m.together??0)+(m.fed??0)<HEART_CAP)
  const selected=guests.find(m=>m.uid===guest)??guests[0]
  const gain=selected?Math.min(2,HEART_CAP-(selected.together??0)-(selected.fed??0)):0
  function act(what:string,uid:string,to?:string) {
    setError(useItem('',uid,what,to)?'':'Your day changed. Check the latest reading and try again.')
  }
  return <section id="garden" ref={panel} className="garden" aria-label="Berry garden and picnic">
    <header><ItemIcon id="wailmer-pail" size={44}/><div><small>GOOGLE HEALTH　/　TODAY</small>
      <h2>Berry garden</h2></div></header>
    <p>{berry?itemName(berry)+' picked and added to your Bag.':ripe?'Your garden bloomed. Pick one berry for today.':'Log water in Google Health to grow today’s berry.'}</p>
    <div className="orchard">{Object.values(BERRY_OF).map(id=>
      <button type="button" key={id} disabled={!ripe||!!berry} aria-label={itemName(id)} aria-pressed={(berry??crop)===id} onClick={()=>setCrop(id)}>
        <ItemIcon id={ripe?id:'berry-pots'} size={38}/>
      </button>)}</div>
    {crop && ripe && !berry && <button className="garden-act" type="button" onClick={()=>act('harvest','',crop)}>Pick {itemName(crop)}</button>}
    <div className="garden-week"><span>{ripe?water.toLocaleString()+' ml':'Awaiting water'}</span>
      <div aria-label="Last seven days of water logs">{game.days.slice(-7).map(d=><i key={d.day} className={(d.garden?.waterMl??0)>0?'wet':''} title={d.day+' · '+(d.garden?.waterMl??0)+' ml'}/>)}</div>
    </div>
    <div className="picnic">
      <header><img alt="" className="sprite" width={58} height={58} src={still(meal?.form??selected?.form??game.partner.form, !meal && selected?.shiny)}/>
        <div><small>DAILY PICNIC</small><h2>{meal?'Meal shared':'Pokémon meal'}</h2></div>
      </header>
      <p>{meal?nameOf(meal.form)+' gained '+meal.hearts+' ♥.':!today?.meal?'Log food in Google Health to share one meal.':!selected?'Everyone is already a Best Friend.':'Food logged. Choose a guest for today’s picnic.'}</p>
      {today?.meal && !meal && selected && <div className="picnic-row">
        <select aria-label="Picnic guest" value={selected.uid} onChange={e=>setGuest(e.target.value)}>
          {guests.map(m=><option key={m.uid} value={m.uid}>{nameOf(m.form)} · {(m.together??0)+(m.fed??0)} ♥ · {m.from.slice(5)}</option>)}
        </select>
        <button className="garden-act" type="button" onClick={()=>act('picnic',selected.uid)}>Share +{gain} ♥</button>
      </div>}
    </div>
    {error && <p role="alert">{error}</p>}
  </section>
}
