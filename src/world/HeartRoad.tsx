import { useLayoutEffect, useRef, useState } from 'react'
import { trainerOptions } from '../../core/economy.ts'
import type { Game } from '../../core/fold.ts'
import { TRAINER_HEARTS, POWER_TRAINER } from '../../core/rules.ts'
import { PLACE_IDS } from '../../core/trips.ts'
import { PERKS22 } from '../Common.tsx'
import { ItemIcon } from '../Item.tsx'
import { play } from '../lib/sfx.ts'
import { youArt } from './you.ts'
import { MAP_H, MAP_W, regionPixels } from './region.ts'

const xs = [92, 132, 65, 118, 68, 128, 78]
const y = (i: number) => 491 - i * 71
function paint(canvas: HTMLCanvasElement) {
  const c = canvas.getContext('2d')
  if (!c) return
  const img = c.createImageData(MAP_W, MAP_H)
  img.data.set(regionPixels(PLACE_IDS, []))
  c.putImageData(img, 0, 0)
  c.fillStyle = '#15274645'
  c.fillRect(0,0,MAP_W,MAP_H)
  c.beginPath()
  c.moveTo(xs[0], y(0))
  xs.slice(1).forEach((x,i) => c.bezierCurveTo(xs[i],y(i)-38,x,y(i+1)+38,x,y(i+1)))
  for (const [w,col] of [[10,'#59383b'],[8,'#db8d45'],[6,'#ffdc8e'],[2,'#fffbe2']] as const) {
    c.lineWidth = w
    c.strokeStyle = col
    if (w === 2) c.setLineDash([3,4])
    c.stroke()
  }
}
export function HeartRoad({ game }: {game: Game}) {
  const {hearts,level} = game.trainer
  const stops = [...new Set([...PERKS22.map(p=>p.at), ...xs.map((_,i)=>(level+1+i)*TRAINER_HEARTS)])].filter(n=>n>hearts).sort((a,b)=>a-b).slice(0,6)
  const [i,pick] = useState(0), map = useRef<HTMLCanvasElement>(null)
  useLayoutEffect(()=>{
    const el = map.current!
    paint(el)
  },[])
  useLayoutEffect(()=>{
    const land = map.current!.parentElement!
    const pan = land.parentElement!
    const align = () => {
      const target = land.clientHeight * y(i+1)/MAP_H
      pan.scrollTop = target - pan.clientHeight * (i === 0 ? .44 : .5)
    }
    const resize = new ResizeObserver(align)
    resize.observe(pan)
    align()
    return () => resize.disconnect()
  },[i])
  const at = stops[i], perk = PERKS22.find(p=>p.at===at)
  const lv = at % TRAINER_HEARTS === 0 ? at / TRAINER_HEARTS : 0
  const from = Math.max(level*TRAINER_HEARTS,...PERKS22.filter(p=>p.at<=hearts).map(p=>p.at))
  const label = (n:number) => n % TRAINER_HEARTS ? PERKS22.find(p=>p.at===n)!.name : 'Level '+ n/TRAINER_HEARTS
  return <div className="heart-road">
    <div className="road-pan" data-noswipe="true"><div className="road-land">
      <canvas ref={map} width={MAP_W} height={MAP_H} aria-hidden />
      <span className="road-me" style={{left:xs[0]/MAP_W*100+'%',top:y(0)/MAP_H*100+'%'}}><img src={youArt(game)} className="pix" alt="" width={80} height={80}/><b>{hearts} ♥</b></span>
      {stops.map((n,j)=><button type="button" key={n} aria-pressed={i===j} style={{left:xs[j+1]/MAP_W*100+'%',top:y(j+1)/MAP_H*100+'%'}} onClick={()=>{play('tap');pick(j)}}>
        <ItemIcon id={PERKS22.find(p=>p.at===n)?.icon ?? 'loot-sack'} size={32}/><b>{label(n)} · {n} ♥</b>
      </button>)}
    </div></div>
    <section aria-live="polite"><h2>{label(at)} <span>{at-hearts} ♥ to go</span></h2>
      <progress max={at-from} value={hearts-from} aria-label={'Hearts toward '+label(at)}/>
      {perk && <p>{lv ? perk.name+' · ' : ''}{perk.text}</p>}
      {!!lv && <><p>+{Math.round(POWER_TRAINER*1000)/10}% party power. Choose one gift in Collect.</p>
      <div>{trainerOptions(lv).map(o=><b key={o.name}><ItemIcon id={o.items[0]?.[0] ?? 'coin'} size={24}/>{o.name}</b>)}</div></>}
    </section>
  </div>
}
