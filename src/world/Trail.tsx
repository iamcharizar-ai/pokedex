// The head of a trail: three ways on, who goes with you, and set out. Also the one place you meet the wild Pokemon standing by your camp.
// What can be seen of a way is a shape in the grass, its types and its level: enough to choose a team for, not enough to be told the answer.
import { useState } from 'react'
import { nameOf } from '../../core/fold.ts'
import { itemName } from '../../core/economy.ts'
import { SPECIES } from '../../core/species.ts'
import { levelOf } from '../../core/rules.ts'
import { EDGES } from '../../core/battle.ts'
import { leadsOf, ROUTES, type Biome, type Lead, type Pace } from '../../core/trips.ts'
import { CARDIO_DAY_MIN } from '../../core/fitness.ts'
import { ItemIcon } from '../Item.tsx'
import { still } from '../lib/art.ts'
import { play } from '../lib/sfx.ts'
import { useItem, type View as Store } from '../lib/store.ts'
import { TopLine, TypeSign, typesOf } from './bits.tsx'
import { paintPath } from './camp.ts'
import { soilOf } from './Home.tsx'
import { called, campLevel, everyone, hitsHard, keepSquad, keepTrip, monOf, squadOf, tripTo } from './outing.ts'
import { Place, Stand } from './Place.tsx'
import type { Nav } from './Shell.tsx'

const SPOTS: [number, number][] = [[0.22, 0.73], [0.53, 0.535], [0.82, 0.75]]
const RARE: Record<string, string> = { C: 'Common', U: 'Uncommon', R: 'Rare', L: 'Legendary' }

export function Trail({ view, place, here, nav, onArrive }: { view: Store; place: Biome; here: boolean; nav: Nav; onArrive: (b: Biome) => void }) {
  const { game } = view, { trips, wild } = game
  // a second wind changes what the trip is for: past the turning, or every road out. Without one there is only the path
  const [pace, setPace] = useState<Pace | null>(null)
  const shut = ROUTES[place].to.filter((b) => !trips.open.includes(b)), wind = trips.wind.bank > 0
  const leads: Lead[] = here
    ? wild && !wild.caught ? [{ kind: 'wild', rarity: wild.rarity, foes: [{ uid: 'wild', form: wild.form, lv: campLevel(game) }], shiny: wild.shiny }] : []
    : leadsOf(place, trips.n, { regions: game.regions, badges: trips.badges, own: (id) => Boolean(game.dex[id]?.own), best: trips.best }, pace === 'far')
  const [way, setWay] = useState(0)
  const [squad, setSquad] = useState(() => squadOf(game))
  const [picking, setPicking] = useState<number | null>(null)
  const [found, setFound] = useState<Lead | null>(null), [was, setWas] = useState<Biome[]>([])
  const lead = leads[Math.min(way, leads.length - 1)]
  const seen = (l: Lead) => Boolean(l.foes[0] && game.dex[l.foes[0].form])
  const title = (l: Lead) => (l.kind === 'trainer' ? l.trainer!.name : l.kind === 'find' ? 'Something glints' : seen(l) ? nameOf(l.foes[0].form) : 'Something moves')
  const line = (l: Lead) => (l.kind === 'trainer' ? `“${l.trainer!.says}”` : l.kind === 'find' ? 'Half buried just off the path. No fight, no risk.'
    : here ? `It has stood by your camp a while. Your habits have worn it down to ${Math.ceil((wild!.hp / wild!.max) * 100)}%. If it gets away from you today, it stays, and so does the damage.`
    : `${RARE[l.rarity]}. It will not wait long, and it is gone when you leave.`)
  const pickMon = (uid: string) => {
    const at = picking ?? 0, next = [...squad], was = next.indexOf(uid)
    if (was >= 0) next[was] = next[at]
    next[at] = uid
    setSquad(next); keepSquad(next); setPicking(null); play('click')
  }
  const go = () => {
    if (!lead || trips.bank < 1) return
    const t = tripTo(game, squad, place, here ? 'here' : (way as 0 | 1 | 2), here ? null : lead, pace ?? undefined)
    if (!here) onArrive(place)
    if (lead.kind === 'find') {
      setWas(shut)
      if (useItem('', '', 'trip', JSON.stringify(t))) { play('collect'); setFound(lead) }
      return
    }
    keepTrip(t)
    play('throw')
    nav.swap({ k: 'battle', trip: t })
  }
  /** How hard it will be for these three: its level against the best of them, and what rarity adds. */
  const gap = lead?.foes.length ? Math.max(...lead.foes.map((f) => f.lv)) - Math.max(...squad.map((id) => levelOf(monOf(game, id)!.xp))) + { C: 0, U: 2, R: 5, L: 8 }[lead.rarity] : 0
  const tough = gap <= -8 ? 0 : gap <= 1 ? 1 : 2
  const foeTypes = lead?.foes[0] ? typesOf(lead.foes[0].form) : []
  /** Does anything it takes into battle hit what is there hard? The one hint a team is chosen by. */
  const strong = (uid: string): boolean => { const m = monOf(game, uid); return Boolean(m && hitsHard(m, foeTypes)) }
  return (
    <div className="trail">
      <Place place={place} horizon={0.3} seed={`${place}${trips.n}${pace === 'far' ? 'far' : ''}`} className={pace === 'far' ? 'far-side' : ''} paint={(g, v, t) => { if (place !== 'cliff') paintPath(g, { w: v.w, h: v.h, horizon: v.lay.horizon, dark: v.dark, t, soil: soilOf(place) }) }}>
        {(v) => leads.map((l, i) => {
          const [x, y] = here ? [0.5, 0.78] : i === 1 && v.h * v.k < 290 ? [0.53, 0.64] : SPOTS[i], X = v.w * v.k * x, Y = v.h * v.k * y
          const cls = `lead ${i === way ? 'on' : ''} ${!here && l.foes.length && !seen(l) && l.kind !== 'trainer' ? 'unknown' : ''}`
          return l.kind === 'trainer' ? (
            <button key={i} type="button" className={`stand ${cls}`} style={{ left: X, top: Y }} onClick={() => { setWay(i); play('tap') }} aria-label={`${l.trainer!.name}, a trainer`} aria-pressed={i === way}>
              <i className="stand-shadow" style={{ width: 60, height: 14 }} /><img src={`/trainers/${l.trainer!.art}.png`} alt="" width={96} height={96} className="pix sprite" /><b className="lead-n">!</b>
            </button>
          ) : l.kind === 'find' ? (
            <button key={i} type="button" className={`stand ${cls} glint`} style={{ left: X, top: Y }} onClick={() => { setWay(i); play('tap') }} aria-label="Something on the ground" aria-pressed={i === way}>
              <i className="stand-shadow" style={{ width: 34, height: 9 }} /><img src="/sprites/items/item-drop.png" alt="" width={48} height={48} className="pix" /><b className="lead-n">✦</b>
            </button>
          ) : (
            <Stand key={i} className={cls} x={X} y={Y} form={l.foes[0].form} shiny={l.shiny} size={here ? 200 : i === 1 ? 84 : 104} label={title(l)} onClick={() => { setWay(i); play('tap') }}><b className="lead-n">{l.shiny ? '★' : l.rarity === 'C' ? '?' : l.rarity === 'U' ? '??' : '???'}</b></Stand>
          )
        })}
      </Place>
      <TopLine title={ROUTES[place].name} sub={here ? 'By your camp' : ROUTES[place].line} onBack={nav.back} />
      {found ? (
        <div className="trail-panel tfound" role="status">
          <span className="found-art"><ItemIcon id={found.item ?? 'coin'} size={96} /></span>
          <h2>{found.item ? `${(found.n ?? 1) > 1 ? `${found.n} × ` : ''}${itemName(found.item)}` : `${found.coins} coins`}</h2>
          <p>{found.item ? 'In your Bag.' : 'In your purse.'} {pace === 'roads' && was.length ? `And you know the way to ${was.map((b) => ROUTES[b].name).join(', ')}.` : 'Everyone stretched their legs.'}</p>
          <button type="button" className="big b-amber" onClick={nav.back}><b>Back to camp</b></button>
        </div>
      ) : lead ? (
        <div className="trail-panel">
          {!here && (wind ? (
            <div className="paces" role="group" aria-label="How to go">
              {([[null, 'The path', 'As it comes'], ['far', 'Go far', 'Rarer, stronger'], ...(shut.length ? [['roads', 'All roads', `Finds ${shut.length} ${shut.length === 1 ? 'place' : 'places'}`]] : [])] as [Pace | null, string, string][]).map(([id, name, note]) => (
                <button key={name} type="button" aria-pressed={pace === id} onClick={() => { setPace(id); play('click') }}><b>{name}</b><small>{id && <ItemIcon id="swift-wing" size={24} />}{note}</small></button>
              ))}
            </div>
          ) : <button type="button" className="nowind" onClick={() => nav.open({ k: 'room', id: 'day' })}><ItemIcon id="swift-wing" size={24} /><span>{CARDIO_DAY_MIN} min of cardio gives a second wind: go far, or find every road</span></button>)}
          <div className="trail-what">
            <div><h2>{title(lead)}{lead.shiny && <em className="shiny"> ★</em>}</h2><p>{line(lead)}</p></div>
            {lead.foes.length > 0 && <div className="trail-tags"><b className={`tough t-${tough}`}>{lead.kind === 'trainer' ? `Lv ${Math.max(...lead.foes.map((f) => f.lv))}` : ['Easy', 'Even', 'Tough'][tough]}</b>{lead.kind === 'trainer' ? <span className="two">{lead.foes.length} Pokémon</span> : foeTypes.map((t) => <TypeSign key={t} t={t} />)}</div>}
          </div>
          {lead.kind !== 'find' && (
            <>
              <div className="squad" role="group" aria-label="Who goes with you">
                {squad.map((uid, i) => {
                  const m = monOf(game, uid)!
                  return (
                    <button key={uid} type="button" className={`squad-m ${picking === i ? 'on' : ''} ${strong(uid) ? 'strong' : ''}`} onClick={() => { setPicking(picking === i ? null : i); play('tap') }} aria-label={`${called(m, nameOf(m.form))}, level ${levelOf(m.xp)}${strong(uid) ? ', hits it hard' : ''}. Tap to change`}>
                      <img src={still(m.form, m.shiny)} alt="" width={96} height={96} className="pix" /><b>{called(m, nameOf(m.form))}</b><small>Lv {levelOf(m.xp)}</small>{i === 0 && <i className="first">First</i>}
                    </button>
                  )
                })}
              </div>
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
          )}
          <button type="button" className={`big ${lead.kind === 'find' ? 'b-amber' : lead.kind === 'trainer' ? 'b-blue' : 'b-red'}`} disabled={trips.bank < 1} onClick={go}>
            <b>{trips.bank < 1 ? 'No trips left today' : lead.kind === 'find' ? 'Pick it up' : lead.kind === 'trainer' ? 'Battle' : here ? 'Approach' : 'Follow it'}</b>
            <small>{trips.bank < 1 ? 'Walk 5,000 steps or finish a pillar' : `Uses 1 of ${trips.bank} trips${pace ? ' and a second wind' : ''}`}</small>
          </button>
        </div>
      ) : <div className="trail-panel"><h2>Nobody here now</h2><p>The next one comes with the morning.</p><button type="button" className="big b-amber" onClick={nav.back}><b>Back</b></button></div>}
    </div>
  )
}
export { SPECIES }
