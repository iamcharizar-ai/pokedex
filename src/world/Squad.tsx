// Who goes with you: three, tapped to change, the ones with an answer to what is there marked. On a trail and at a gym's door.
import { useState } from 'react'
import { EDGES } from '../../core/battle.ts'
import { nameOf, type Game } from '../../core/fold.ts'
import { levelOf } from '../../core/rules.ts'
import { ItemIcon } from '../Item.tsx'
import { still } from '../lib/art.ts'
import { play } from '../lib/sfx.ts'
import { fill } from './Teams.tsx'
import { called, everyone, keepSquad, litToday, megasOf, monOf } from './outing.ts'
import { MegaStone, megaStoneName } from '../Ball.tsx'

export function Squad({ game, squad, strong, onChange }: { game: Game; squad: string[]; strong: (uid: string) => boolean; onChange: (squad: string[]) => void }) {
  const { trips } = game
  const [picking, setPicking] = useState<number | null>(null)
  const pickMon = (uid: string) => {
    const at = picking ?? 0, next = [...squad], was = next.indexOf(uid)
    if (was >= 0) next[was] = next[at]
    next[at] = uid
    onChange(next); keepSquad(next); setPicking(null); play('click')
  }
  return (
    <>
      <div className="squad" role="group" aria-label="Who goes with you">
        {squad.map((uid, i) => {
          const m = monOf(game, uid)!
          return (
            <button key={uid} type="button" className={`squad-m ${picking === i ? 'on' : ''} ${strong(uid) ? 'strong' : ''}`} onClick={() => { setPicking(picking === i ? null : i); play('tap') }} aria-label={`${called(m, nameOf(m.form))}, level ${levelOf(m.xp)}${strong(uid) ? ', hits it hard' : ''}${megasOf(m).length ? ', can Mega Evolve' : ''}. Tap to change`}>
              <img src={still(m.form, m.shiny)} alt="" width={96} height={96} className="pix" /><b>{called(m, nameOf(m.form))}</b><small>Lv {levelOf(m.xp)}</small>{i === 0 && <i className="first">First</i>}{megasOf(m)[0] && <span className={`squad-stone ${litToday(game, m) ? 'lit' : ''}`} title={`${megaStoneName(megasOf(m)[0])}${litToday(game, m) ? ', shining today' : ''}`}><MegaStone mega={megasOf(m)[0]} size={24} /></span>}
            </button>
          )
        })}
      </div>
      {picking === null && game.presets.length > 0 && <div className="team-chips" role="group" aria-label="Your teams" data-noswipe>{game.presets.map((p) => { const three = fill(game, p.uids); return <button key={p.i} type="button" aria-pressed={three.join() === squad.join()} onClick={() => { onChange(three); keepSquad(three); play('click') }}>{p.name}</button> })}</div>}
      {picking !== null && (
        <div className="squad-pick" data-noswipe>
          {everyone(game).sort((a, b) => Number(strong(b.uid)) - Number(strong(a.uid)) || b.xp - a.xp).map((m) => (
            <button key={m.uid} type="button" className={`${squad.includes(m.uid) ? 'in' : ''} ${strong(m.uid) ? 'strong' : ''}`} onClick={() => pickMon(m.uid)} aria-label={`${called(m, nameOf(m.form))}, level ${levelOf(m.xp)}`}>
              <img src={still(m.form, m.shiny)} alt="" width={64} height={64} className="pix" loading="lazy" /><small>{levelOf(m.xp)}</small>
            </button>
          ))}
        </div>
      )}
      {picking === null && trips.edges.length > 0 && <ul className="edges" aria-label="From today's work">{trips.edges.map((e) => <li key={e} title={EDGES[e].text}><ItemIcon id={EDGES[e].icon} size={24} /><span><b>{EDGES[e].name}</b>{EDGES[e].text}</span></li>)}</ul>}
    </>
  )
}
