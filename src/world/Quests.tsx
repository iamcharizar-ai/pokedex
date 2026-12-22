// Rumours. An old observatory where each key you hold can be put in the light and its story told; and, once one is followed, the place it is said to be in,
// at night, a lantern lit for every sign and the thing itself nearer with each.
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { itemName, LEGEND_KEYS } from '../../core/economy.ts'
import { nameOf, type Game } from '../../core/fold.ts'
import { keyForms, lairLevel, lairNumber, RUMOUR, signText, type Quest } from '../../core/quests.ts'
import { ROUTES, type TripRecord } from '../../core/trips.ts'
import { ItemIcon } from '../Item.tsx'
import { fmtDay, still } from '../lib/art.ts'
import { play } from '../lib/sfx.ts'
import { useItem } from '../lib/store.ts'
import { country, roomView } from './listart.ts'
import { byNight, lanterns, lightOf, Moonrise } from './Moonrise.tsx'
import { TopLine, TypeSign, typesOf } from './bits.tsx'
import { entrant, hitsHard, keepTrip, monOf, squadOf } from './outing.ts'
import { Place, Stand } from './Place.tsx'
import { Squad } from './Squad.tsx'
import type { Nav } from './Shell.tsx'

/** Into the lair with these three. */
const lairTrip = (g: Game, q: Quest, squad: string[]): TripRecord => ({
  v: 1, n: lairNumber(q.id, q.tries), place: q.place, way: 0, hp: q.hp, squad: squad.map((id) => entrant(g, monOf(g, id)!)),
  foes: [{ uid: 'wild', form: q.form, lv: lairLevel(g.trips.best) }], edges: g.trips.edges, acts: [], ...(g.dex[q.form]?.own ? { owned: true } : {}),
})
export const legendKeys = (g: Game): string[] => Object.keys(LEGEND_KEYS).filter((k) => (g.inv[k] ?? 0) > 0)

/** A picture of somewhere, to stand somebody against. */
export function Backdrop({ place, w = 44, h = 36 }: { place: string; w?: number; h?: number }) {
  const box = useRef<HTMLCanvasElement>(null)
  useEffect(() => { const g = box.current?.getContext('2d'); if (g) country(place)(g, roomView(w, h, 0), 0) }, [place, w, h])
  return <canvas ref={box} width={w} height={h} aria-hidden />
}
export function Quests({ game, nav }: { game: Game; nav: Nav }) {
  const { now: q, done } = game.trips.quests, keys = legendKeys(game)
  const [open, setOpen] = useState<string | null>(null), [sure, setSure] = useState(false), [squad, setSquad] = useState(() => squadOf(game))
  const found = q ? q.signs >= q.need : false, met = q ? Boolean(game.dex[q.form]) : false, reached = q ? game.trips.open.includes(q.place) : false
  const begin = (key: string, form: string) => { if (useItem(key, '', 'quest', form)) { play('collect'); setOpen(null) } }
  const night = useMemo(() => (q ? byNight(q.place) : undefined), [q?.place]), marks = useMemo(() => (q && !found ? lanterns(q.signs, q.need) : undefined), [q?.signs, q?.need, found])
  // one is always in the rings: the first of them until another is asked about
  const k = open && keys.includes(open) ? open : keys[0]
  return (
    <div className="quest24">
      {q ? (
        <>
          <Place place={q.place} scenery={night} paint={marks} horizon={0.46} seed={`lair${q.id}`} className={`lair ${night ? '' : 'old'}`}>{(v) => { const H = v.h * v.k; return <>
            {/* nearer with every sign */}
            <Stand key={q.form} className={`lair-mon ${found ? 'near' : ''} ${q.tries > 0 ? 'seen' : ''}`} x={v.w * v.k * 0.5} y={H * (found ? 0.93 : 0.72 + 0.12 * (q.signs / q.need))} form={q.form} size={found ? Math.min(230, H * 0.66) : 112 + 56 * (q.signs / q.need)} label={met ? nameOf(q.form) : 'Something, far off'} />
          </> }}</Place>
          <TopLine title={found && met ? nameOf(q.form) : itemName(q.key)} sub={ROUTES[q.place].name} onBack={nav.back} dark><span className="quest-key"><ItemIcon id={q.key} size={48} /></span></TopLine>
          <section className="quest-panel">
            <p className="quest-tale">{RUMOUR[q.key]}</p>
            {!found ? (
              <>
                <ol className="signs" aria-label={`${q.signs} of ${q.need} signs found`}>{Array.from({ length: q.need }, (_, i) => <li key={i} className={i < q.signs ? 'on' : i === q.signs ? 'next' : ''}><i aria-hidden /><span>{i < q.signs ? signText(q.place, i + 1) : i === q.signs ? 'Go there and look.' : ''}</span></li>)}</ol>
                {reached ? <button type="button" className="big b-amber" disabled={game.trips.bank < 1} onClick={() => nav.swap({ k: 'trail', place: q.place })}><b>{game.trips.bank < 1 ? 'No trips left' : 'Go and look'}</b><small>Any trip there finds the next sign</small></button>
                  : <button type="button" className="big b-calm" onClick={() => { nav.back(); nav.go('map') }}><b>Find the way there</b><small>{ROUTES[q.place].name} is not open yet</small></button>}
              </>
            ) : (
              <>
                <div className="lair-hp"><b>{q.tries ? `Strength left` : 'Untouched'}</b><i role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(q.hp * 100)} aria-label="Strength left"><u style={{ width: `${q.hp * 100}%` }} /></i><span>{typesOf(q.form).map((t) => <TypeSign key={t} t={t} small />)}<em>Lv {lairLevel(game.trips.best)}</em></span></div>
                <p className="quest-how">Below half it hits harder, and a ball will hold it. What you take off it stays off.</p>
                <Squad game={game} squad={squad} strong={(uid) => { const m = monOf(game, uid); return Boolean(m && hitsHard(m, typesOf(q.form))) }} onChange={setSquad} />
                <button type="button" className="big b-crystal" disabled={game.trips.bank < 1} onClick={() => { const t = lairTrip(game, q, squad); keepTrip(t); play('throw'); nav.open({ k: 'battle', trip: t }) }}><b>{game.trips.bank < 1 ? 'No trips left' : q.tries ? 'Face it again' : 'Go in'}</b><small>{game.trips.bank < 1 ? 'It will still be here' : `Uses 1 of ${game.trips.bank} trips`}</small></button>
              </>
            )}
            <button type="button" className="quest-drop" onClick={() => { if (!sure) { setSure(true); play('tap'); return } if (useItem('', '', 'quest')) { play('click'); setSure(false) } }}>{sure ? `Tap again: the ${itemName(q.key)} comes back, the ${q.tries ? 'wounds' : 'signs'} are lost` : 'Give up this search'}</button>
          </section>
        </>
      ) : (
        <>
          <div className={`w-scroll quest-list ${done.length ? 'more' : ''}`}>
            <div className="obs-room">
              <Moonrise of={k}>{k && <span key={k} className="obs-held" style={{ ['--li']: lightOf(k) } as CSSProperties} aria-hidden><ItemIcon id={k} size={144} /></span>}</Moonrise>
              {k ? <div className="obs-tale" aria-live="polite" key={`t${k}`}>
                <h2 style={{ color: lightOf(k) }}>{itemName(k)}</h2><p>{RUMOUR[k]}</p>
                <div className="rumour-go">{keyForms(k).map((f) => <button key={f} type="button" onClick={() => begin(k, f)}><img src={still(f)} alt="" width={64} height={64} className={`pix ${game.dex[f] ? '' : 'dim'}`} /><b>{game.dex[f] ? `Look for ${nameOf(f)}` : 'Follow it'}</b></button>)}</div>
              </div> : <div className="obs-tale"><p>No key to follow yet. Champions, Frontier Symbols and the longest streaks each hand one over.</p></div>}
              {keys.length > 0 && <div className="obs-shelf" role="group" aria-label="What you could ask about" data-noswipe>{keys.map((x) => <div key={x} className={`rumour ${x === k ? 'on' : ''}`}><button type="button" aria-pressed={x === k} onClick={() => { setOpen(x); play('tap') }}><ItemIcon id={x} size={72} /><b>{itemName(x)}</b></button></div>)}</div>}
            </div>
            {done.length > 0 && <section className="obs-found"><h2>Found</h2><div className="photos">{[...done].reverse().map((d) => { const m = monOf(game, d.uid); return <button key={d.id} type="button" onClick={() => m && nav.open({ k: 'mon', uid: m.uid })}><span className="photo"><Backdrop place={d.place} /><img src={still(d.form, m?.shiny)} alt="" width={96} height={96} className="pix" /></span><b>{nameOf(d.form)}</b><small>{ROUTES[d.place].name}, {fmtDay(d.day)}</small></button> })}</div></section>}
          </div>
          <TopLine title="Rumours" sub={keys.length ? 'Each of these belongs to somebody' : 'Legends, and where they were seen'} onBack={nav.back} dark />
        </>
      )}
    </div>
  )
}
