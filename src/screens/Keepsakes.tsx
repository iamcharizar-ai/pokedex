import { mine } from '../lib/mine.ts'
import { useSyncExternalStore } from 'react'
import { type Game, nameOf } from '../../core/fold.ts'
import { STREAK_FEATS } from '../../core/economy.ts'
import { FACILITIES } from '../../core/frontier.ts'
import { SPECIES } from '../../core/species.ts'
import { MegaStone, megaStoneName } from '../Ball.tsx'
import { ItemIcon } from '../Item.tsx'
import { PERKS22 } from '../Champion.tsx'

const key = 'pokedex.display-title'
function subscribe(fn:()=>void) {
  window.addEventListener('storage',fn)
  window.addEventListener(key,fn)
  return ()=>{window.removeEventListener('storage',fn);window.removeEventListener(key,fn)}
}
function current() {
  try {return localStorage.getItem(mine(key))??''} catch {return ''}
}
function wear(value:string) {
  try {localStorage.setItem(mine(key),value); window.dispatchEvent(new Event(key))} catch { /* optional cosmetic */ }
}
function badges(game:Game) {
  const hearts=game.trainer.hearts
  const forged=[game.partner,...game.graduates,...game.queue].flatMap(m=>m.megas??[])
  const rare=Object.keys(game.dex).filter(f=>game.dex[f].own && SPECIES[f]?.r==='L' && !SPECIES[f].f)
  const titles=['Finder','Unshaken','Kindred Spirit']
  return [
    ...PERKS22.map((p,i)=>({title:titles[i],name:p.name,icon:p.icon,earned:hearts>=p.at,
      note:hearts>=p.at?p.text:(p.at-hearts)+' more hearts'})),
    {title:'Stargazer',name:'First legend',icon:'star-piece',earned:!!rare.length,note:rare.length?nameOf(rare[0]):'Catch a legendary Pokémon'},
    {title:'Stonekeeper',name:'First forge',icon:'key-stone',earned:!!forged.length,note:forged.length?megaStoneName(forged[0]):'Forge a Mega Stone'},
    {title:'Colossus',name:'Max memory',icon:'power-weight',earned:game.days.some(d=>d.maxPrize),note:'Claim a Max day reward'},
    ...STREAK_FEATS.map((feat,index)=>{
      const won=game.feats.find(f=>f.id===feat.id)
      return {title:['Pathfinder','Centurion','Unstoppable'][index],name:feat.n+' good days',
        icon:['relic-silver','relic-gold','relic-crown'][index],earned:!!won,
        note:won?'Earned '+won.day:feat.text}
    }),
    ...FACILITIES.map(f=>{
      const run=game.frontier.find(r=>r.id===f.id)!
      return {title:f.name.slice(7)+' Master',name:f.name,icon:f.icon,earned:!!run.gold,note:run.gold?'Gold · '+run.gold:'Earn its Gold Symbol'}
    }),
  ]
}

export function WornTitle({game}:{game:Game}) {
  const worn=useSyncExternalStore(subscribe,current)
  if(!worn || !game.v23) return null
  const badge=badges(game).find(b=>b.title===worn && b.earned)
  return badge?<span className="worn"><ItemIcon id={badge.icon} size={20}/> {badge.title}</span>:null
}
export function Keepsakes({game}:{game:Game}) {
  const worn=useSyncExternalStore(subscribe,current)
  const list=badges(game)
  const stones=[game.partner,...game.graduates,...game.queue].flatMap(m=>(m.megas??[]).map(form=>({m,form})))
  return <section className="casebook">
    <div className="run-info"><h2>Keepsakes</h2><b>{list.filter(b=>b.earned).length} / {list.length}</b></div>
    <p>Wear a title on Today. Your trainer perks stay active whichever title you choose.</p>
    <div className="trophies">{list.map(b=><button type="button" key={b.title} disabled={!b.earned} aria-pressed={b.earned && worn===b.title} onClick={()=>wear(worn===b.title?'':b.title)}>
      <ItemIcon id={b.icon} size={32}/>
      <span><small>{b.name}</small><strong>{b.title}</strong>{b.note}</span>
      <b>{!b.earned?'◇':worn===b.title?'Worn':'Wear'}</b>
    </button>)}</div>
    {!!stones.length && <><h2>Mega Stones</h2>{stones.map(({m,form})=><div className="stone-line" key={m.uid+form}>
      <MegaStone mega={form} size={32}/><span>{megaStoneName(form)} · {nameOf(m.form)}</span>
      <b>{game.megas.some(x=>x.uid===m.uid && x.form===form)?'Active':'Forged'}</b>
    </div>)}</>}
  </section>
}

