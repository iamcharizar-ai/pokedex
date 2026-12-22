// The party: six Pokemon standing together at the camp, and the storage box under them. Tap one to go to it; Arrange to move them about.
import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { nameOf, type Game, type Mon } from '../../core/fold.ts'
import { SPECIES } from '../../core/species.ts'
import { bondLevel, levelOf } from '../../core/rules.ts'
import { ALL_TYPES, effect } from '../../core/types.ts'
import { placeFolk, type Biome } from '../../core/places.ts'
import { ROUTES } from '../../core/trips.ts'
import { MOVE_LIST } from '../../core/moves.ts'
import { useBoxes } from '../Fit.tsx'
import { fitOf } from '../Fit.tsx'
import { still } from '../lib/art.ts'
import { play } from '../lib/sfx.ts'
import { move } from '../Team.tsx'
import { TypeSign, typesOf } from './bits.tsx'
import { meadow } from './Meadow.ts'
import { paintFireflies, paintPath } from './camp.ts'
import { readyToGrow, soilOf } from './Home.tsx'
import { partyLayout } from './layout.ts'
import { bondOf, stonesFor } from './care.ts'
import { called, everyone, kitNow } from './outing.ts'
import { Place, Stand } from './Place.tsx'
import { Teams } from './Teams.tsx'
import type { Nav } from './Shell.tsx'

/** Who to look at in storage: those who can evolve now, those still learning, shinies, best friends, and kinds you have more than one of. */
type Only = 'grow' | 'learn' | 'shiny' | 'friend' | 'twin'
const ONLY: [Only, string][] = [['grow', 'Can evolve'], ['learn', 'In training'], ['shiny', 'Shiny'], ['friend', 'Best friends'], ['twin', 'Doubles']]
type Sort = 'level' | 'new' | 'type' | 'dex'
const SORTS: [Sort, string][] = [['level', 'Strongest'], ['new', 'Newest'], ['type', 'Type'], ['dex', 'Number']]

export function PartyTab({ game, place, nav }: { game: Game; place: Biome; nav: Nav }) {
  const valley = useMemo(meadow, [])
  const six: (Mon | null)[] = [game.partner, ...game.teamSlots]
  const [arrange, setArrange] = useState(false), [held, setHeld] = useState<string | null>(null)
  const [sort, setSort] = useState<Sort>('level'), [find, setFind] = useState(''), [only, setOnly] = useState<Only | null>(null)
  const boxes = useBoxes()
  const scene = useRef<HTMLDivElement>(null), [cw, setCw] = useState(0)
  useLayoutEffect(() => { const el = scene.current; if (!el) return; const read = () => setCw(el.clientWidth); read(); const ro = new ResizeObserver(read); ro.observe(el); return () => ro.disconnect() }, [])
  const lay = partyLayout(Math.min(cw || 375, 520))
  const mid = Math.max(0, (cw - 520) / 2)
  const grow = new Set(readyToGrow(game).map((m) => m.uid))
  const party = new Set(six.flatMap((m) => (m ? [m.uid] : [])))
  const whole = useMemo(() => [...game.queue, ...game.graduates].filter((m) => !party.has(m.uid)), [game])
  const fits: Record<Only, (m: Mon) => boolean> = { grow: (m) => grow.has(m.uid) || stonesFor(game, m).length > 0, learn: (m) => !m.graduated, shiny: (m) => m.shiny, friend: (m) => bondOf(m).level >= 5, twin: (m) => everyone(game).filter((x) => x.form === m.form).length > 1 }
  const some = ONLY.filter(([id]) => whole.some(fits[id]))
  const box = useMemo(() => {
    const q = find.trim().toLowerCase()
    const by: Record<Sort, (a: Mon, b: Mon) => number> = { level: (a, b) => b.xp - a.xp, new: (a, b) => (a.from < b.from ? 1 : -1), type: (a, b) => (SPECIES[a.form].t < SPECIES[b.form].t ? -1 : 1), dex: (a, b) => SPECIES[a.form].d - SPECIES[b.form].d }
    return whole.filter((m) => (!only || fits[only](m)) && (!q || `${nameOf(m.form)} ${m.nick ?? ''} ${typesOf(m.form).join(' ')}`.toLowerCase().includes(q))).sort(by[sort])
  }, [whole, sort, find, only])
  /** Arrange: the first tap picks one up, the second puts it down (swapping with whoever is there). */
  const tap = (uid: string | null, slot: number | null) => {
    if (!arrange) { if (uid) nav.open({ k: 'mon', uid }); return }
    play('click')
    if (!held) { if (uid) setHeld(uid); return }
    if (held === uid) { setHeld(null); return }
    if (slot !== null) move(game, held, { slot })
    else if (party.has(held) && uid) { const at = six.findIndex((m) => m?.uid === held); move(game, uid, { slot: at }) }
    setHeld(null)
  }
  // the team against every type: what hits it hard twice over, and what nobody can answer
  const team = six.filter((m): m is Mon => m !== null)
  const weak = ALL_TYPES.map((t) => [t, team.filter((m) => effect(t, typesOf(m.form)) > 1).length - team.filter((m) => effect(t, typesOf(m.form)) < 1).length] as const).filter(([, n]) => n >= 2).sort((a, b) => b[1] - a[1]).slice(0, 4)
  const hits = new Set(team.flatMap((m) => kitNow(m).filter((id) => MOVE_LIST[id].p).map((id) => MOVE_LIST[id].t)))
  const gaps = ALL_TYPES.filter((t) => ![...hits].some((h) => effect(h, [t]) > 1)).slice(0, 5)
  return (
    <div className="w-scroll partytab">
      <div className="formation" ref={scene} style={{ height: lay.h }}>
        <Place place={place} scenery={place === 'meadow' ? valley : undefined} horizon={lay.horizon} paint={(g, v, t) => { if (place !== 'cliff') paintPath(g, { w: v.w, h: v.h, horizon: v.lay.horizon, dark: v.dark, t, soil: soilOf(place) }); paintFireflies(g, v.w, v.h, v.lay.horizon, t, v.dark) }}>
          {() => six.map((m, i) => {
            const { x, y: Y, size } = lay.stands[i], X = x + mid
            if (!m) return !arrange || !held ? null : <button key={i} type="button" className={`stand hole ${held ? 'can' : ''}`} style={{ left: X, top: Y }} onClick={() => tap(null, i)} aria-label="An open place">＋</button>
            return (
              <Stand key={m.uid} className={`pm pm-${i} ${held === m.uid ? 'held' : ''} ${arrange ? 'arr' : ''}`} z={i === 0 ? 4 : i < 3 ? 3 : 2} x={X} y={Y} form={i === 0 ? game.display : m.form} shiny={m.shiny} size={size} label={`${called(m, nameOf(m.form))}, level ${levelOf(m.xp)}${i === 0 ? ', your partner' : ''}`} onClick={() => tap(m.uid, i)}>
                <span className="pm-tag">{grow.has(m.uid) && <i className="grow">▲</i>}<b>{called(m, nameOf(m.form))}</b><small>{levelOf(m.xp)}</small></span>
              </Stand>
            )
          })}
        </Place>
        <h1 className="placard"><span>Your party</span></h1>
        {(whole.length > 0 || team.length > 1) && <button type="button" className={`arrange ${arrange ? 'on' : ''}`} aria-pressed={arrange} onClick={() => { setArrange(!arrange); setHeld(null); play('tap') }}>{arrange ? 'Done' : 'Arrange'}</button>}
        {arrange && <p className="arrange-say">{held ? 'Now tap where it goes.' : 'Tap one to pick it up.'}</p>}
      </div>
      {team.length === 1 && !whole.length ? <div className="first-route"><section className="first-friend">
        <p><b>Your first teammate</b>Weaken a wild Pokémon, then throw a ball before it leaves.</p>
        <button className="mini" type="button" disabled={!game.trips.bank} onClick={() => nav.open({k:'trail',place})}>{game.trips.bank ? 'Explore' : 'Out of trips'}</button>
      </section>
        <div className="first-wild"><h2>Wild in {ROUTES[place].name}</h2>
        <div>{placeFolk(place).filter(id => (SPECIES[id]?.g ?? 9) <= game.regions).sort((a,b)=>Number(!!game.dex[b])-Number(!!game.dex[a])).slice(0,4).map(id=>
          <span key={id}><img className={game.dex[id] ? 'pix' : 'pix dim'} src={still(id)} alt="" width={64} height={64}/>{game.dex[id] ? nameOf(id) : '???'}</span>)}</div>
        </div></div> : <><div className="balance">
        <div><small>Watch for</small><span>{weak.length ? weak.map(([t]) => <TypeSign key={t} t={t} small />) : <em>Nothing shared</em>}</span></div>
        <div><small>No strong hit on</small><span>{gaps.length ? gaps.map((t) => <TypeSign key={t} t={t} small />) : <em>Every type covered</em>}</span></div>
      </div>
      <Teams game={game} />
      <section className="box24">
        <header><h2>Storage <small>{game.queue.length + game.graduates.length + 1 - party.size}</small></h2><input type="search" value={find} onChange={(e) => setFind(e.target.value)} placeholder="Name or type" aria-label="Find a Pokemon" /></header>
        <div className="box-sort" role="group" aria-label="Order">{SORTS.map(([id, name]) => <button key={id} type="button" aria-pressed={sort === id} onClick={() => { setSort(id); play('tap') }}>{name}</button>)}</div>
        {some.length > 0 && <div className="box-only" role="group" aria-label="Only" data-noswipe>{some.map(([id, name]) => <button key={id} type="button" aria-pressed={only === id} onClick={() => { setOnly(only === id ? null : id); play('tap') }}>{name}</button>)}</div>}
        <div className="box-grid">
          {box.map((m) => (
            <button key={m.uid} type="button" className={`bxcell ${held === m.uid ? 'held' : ''} ${m.shiny ? 'shiny' : ''}`} onClick={() => tap(m.uid, null)} aria-label={`${called(m, nameOf(m.form))}, level ${levelOf(m.xp)}`}>
              <img src={still(m.form, m.shiny)} alt="" width={76} height={76} className="pix" loading="lazy" style={{ transform: fitOf(boxes?.[m.form], 76, 62) }} />
              <small>{levelOf(m.xp)}</small>{grow.has(m.uid) && <i className="grow">▲</i>}{bondLevel((m.together ?? 0) + (m.fed ?? 0)) >= 3 && <i className="heart">♥</i>}
            </button>
          ))}
          {box.length === 0 && <p className="cmd-none">{find || only ? 'Nobody like that in storage.' : 'Everyone you have is in the party.'}</p>}
        </div>
      </section></>}
    </div>
  )
}
