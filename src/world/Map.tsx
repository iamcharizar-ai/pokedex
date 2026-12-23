// The region map: where you are, where you have been, and what is still under the mist. Tap a place to look at it, and set out from there.
import { lazy, Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { nameOf, type Game } from '../../core/fold.ts'
import { youArt } from './you.ts'
import { SPECIES } from '../../core/species.ts'
import { PLACE_INFO, placeFolk } from '../../core/places.ts'
import { PLACE_IDS, reachable, ROUTES, SCOUT, scouted, type Biome } from '../../core/trips.ts'
import { isShut, opensWhen } from '../../core/doors.ts'
import { ItemIcon } from '../Item.tsx'
import { still } from '../lib/art.ts'
import { play } from '../lib/sfx.ts'
import { Boots } from './Home.tsx'
import { placeState } from '../../core/quests.ts'
import { legendKeys } from './Quests.tsx'
import { AT, MAP_H, MAP_W, regionPixels, TOWN_AT } from './region.ts'
import { TOWN_IDS, TOWNS } from '../../core/towns.ts'
import { flies, roadTo, storied } from '../story/first.ts'
import { AtPlace, useWaiting } from '../story/near.ts'
import type { Nav } from './Shell.tsx'
const Walk = lazy(() => import('./over/Walk.tsx').then((m) => ({ default: m.Walk })))

export function MapTab({ game, here, nav }: { game: Game; here: Biome; nav: Nav }) {
  const { trips } = game, open = trips.open
  const near = useMemo(() => PLACE_IDS.filter((b) => !open.includes(b) && reachable(b, open)), [open])
  const canvas = useRef<HTMLCanvasElement>(null), box = useRef<HTMLDivElement>(null)
  const [sel, setSel] = useState<Biome>(here)
  // near to, the map is ground you walk (over/Walk.tsx); which of the two you like is kept
  const [close, setClose] = useState(() => { try { return localStorage.getItem('pokedex.near.v1') === '1' } catch { return false } })
  const zoom = () => { setClose(!close); play('tap'); try { localStorage.setItem('pokedex.near.v1', close ? '0' : '1') } catch { /* only for next time */ } }
  const [cw, setCw] = useState(390)
  useEffect(() => { const g = canvas.current?.getContext('2d'); if (!g) return; const img = g.createImageData(MAP_W, MAP_H); img.data.set(regionPixels(open, near)); g.putImageData(img, 0, 0) }, [open.join(), near.join()])
  useEffect(() => {
    const el = box.current
    if (!el) return
    const read = () => setCw(el.clientWidth)
    read()
    const ro = new ResizeObserver(read)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  // Preserve the point the player is inspecting. A resize uses the same
  // anchor, while panning by hand leaves selection and scroll independent.
  const k = cw / MAP_W
  useLayoutEffect(() => {
    const el = box.current
    if (!el) return
    el.scrollLeft = AT[sel][0] * k - el.clientWidth / 2
    el.scrollTop = AT[sel][1] * k - el.clientHeight * 0.46
  }, [k, sel, close])
  // the story: who waits where, and how far it is from here on foot
  const tale = storied(game), who = useWaiting(game), far = tale && sel !== here && open.includes(sel) ? flies(game, here, sel) ? 0 : (roadTo(here, sel, open)?.length ?? 1) - 1 : null
  const r = ROUTES[sel], isOpen = open.includes(sel), isNear = near.includes(sel), done = trips.at[sel] ?? 0
  const folk = placeFolk(sel).filter((id) => (SPECIES[id].g ?? 9) <= game.regions), met = folk.filter((id) => game.dex[id])
  const quest = trips.quests.now, keys = legendKeys(game).length
  const at = trips.log.filter((l) => l.place === sel && !l.gym && !l.arena && !l.lair && !l.raid && !l.trial && l.kind !== 'here'), asks = placeState(sel, at.length, at.filter((l) => l.kind === 'trainer' && l.how === 'won').length, folk, (id) => Boolean(game.dex[id]))
  return (
    <div className="maptab">
      {(quest || keys > 0 || trips.quests.done.length > 0) && <button type="button" className="map-quest" onClick={() => nav.open({ k: 'room', id: 'quests' })}><ItemIcon id={quest?.key ?? 'journal'} size={32} />{quest ? (quest.signs >= quest.need ? 'The lair' : `${quest.signs} of ${quest.need} signs`) : keys ? `${keys} ${keys === 1 ? 'rumour' : 'rumours'}` : 'Rumours'}</button>}
      <button className="map-zoom" type="button" onClick={zoom}>
        {close ? <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round"><path d="M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15M15 6v15" /></svg>
          : <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M5 3h6v8l7 3c2 1 3 2 3 5H4c1-5 1-10 1-16zM4 20h17v2H4z" /></svg>}{close ? 'Map' : 'Walk'}
      </button>
      {close ? <Suspense fallback={<div className="over24" />}><Walk game={game} here={here} nav={nav} onPlace={setSel} /></Suspense> : <div className="map-scroll" ref={box}>
        <div className="map-sheet" style={{ width: MAP_W * k, height: MAP_H * k }}>
          <canvas ref={canvas} width={MAP_W} height={MAP_H} aria-hidden />
          {PLACE_IDS.map((b) => {
            const [x, y] = AT[b], st = open.includes(b) ? 'open' : near.includes(b) ? 'near' : 'far'
            return (
              <button key={b} type="button" className={`pin s-${st} ${sel === b ? 'on' : ''} ${b === here ? 'here' : ''}`} style={{ left: x * k, top: y * k }} onClick={() => { setSel(b); play('tap') }} aria-label={st === 'far' ? 'Under the mist' : `${ROUTES[b].name}${b === here ? ', you are here' : ''}`} aria-pressed={sel === b}>
                <i>{b === here && <img src={youArt(game)} alt="" className="pix" width={80} height={80} />}</i>
                {who.has(b) && <span className="sy-mark" role="img" aria-label="Somebody is here">!</span>}
                {quest?.place === b && <span className="legend-at"><ItemIcon id={quest.key} size={32} /></span>}
                {st !== 'far' && <b>{ROUTES[b].name}{trips.done[b] ? ' ✓' : ''}</b>}
              </button>
            )
          })}
          {TOWN_IDS.map((t) => { const [x, y] = TOWN_AT[t], f = trips.towns[t].now, closed = isShut(trips.doors, t), ready = !closed && f?.kind === 'give' && (game.inv[f.item!] ?? 0) >= f.need; return <button key={t} type="button" className="town-pin" data-closed={closed || undefined} style={{ left: x * k, top: y * k }} onClick={() => nav.open({ k: 'town', id: t })} aria-label={`${TOWNS[t].name}${closed ? ', ' + opensWhen(t) : ''}${ready ? ', you have what they asked for' : ''}`}><b>{TOWNS[t].name}{(ready || (!closed && who.has(t))) && <i aria-hidden>!</i>}</b></button> })}
        </div>
      </div>}
      <section className={`map-card ${isOpen ? '' : 'shut'} ${close ? 'is-near' : ''}`} aria-live="polite">
        <div className="map-card-h">
          <h2>{isOpen || isNear ? r.name : 'Under the mist'}</h2>
          {isOpen && <span className="map-lv">{folk.length > 0 && <b>{met.length === folk.length ? `All ${folk.length} met` : `${met.length} of ${folk.length} met`}</b>}{done > 0 ? `${done} ${done === 1 ? 'trip' : 'trips'}` : 'No trips yet'}</span>}
        </div>
        <p>{isOpen ? r.line : isNear ? `Go out beside it ${SCOUT - scouted(sel, trips.reach)} more ${SCOUT - scouted(sel, trips.reach) === 1 ? 'time' : 'times'} and you will find the way in.` : 'No road from here goes that far yet.'}</p>
        {isOpen && folk.length > 0 && (
          <div className="folk" aria-label={`${met.length} of ${folk.length} met here`}>
            {[...met, ...folk.filter((id) => !game.dex[id])].slice(0, 7).map((id) => <img key={id} src={still(id)} alt={game.dex[id] ? nameOf(id) : 'Not met yet'} width={96} height={96} className={`pix ${game.dex[id] ? '' : 'dim'}`} />)}
          </div>
        )}
        {isOpen && !trips.done[sel] && <ul className="asks" aria-label="What is left to do here">{asks.map((a) => <li key={a.id} className={a.have >= a.need ? 'on' : ''}><i aria-hidden>{a.have >= a.need ? '✓' : a.have}</i><span>{a.id === 'walk' ? `${a.need} trips` : a.id === 'duel' ? 'Beat a trainer' : `Meet ${a.need} kinds`}</span></li>)}</ul>}
        {isNear && <div className="scout" role="img" aria-label={`${scouted(sel, trips.reach)} of ${SCOUT}`}>{Array.from({ length: SCOUT }, (_, i) => <i key={i} className={i < scouted(sel, trips.reach) ? 'on' : ''} />)}<span>{PLACE_INFO[sel].kin}</span></div>}
        {tale && isOpen && <Suspense fallback={null}><AtPlace place={sel} scene={who.get(sel)} nav={nav} far={far !== null} /></Suspense>}
        <div className="map-go">
          <Boots n={trips.bank} wind={trips.wind.bank} />
          <button type="button" className="big b-amber" disabled={!isOpen || trips.bank < 1} onClick={() => nav.open({ k: 'trail', place: sel })}><b>{!isOpen ? 'Closed' : trips.bank < 1 ? 'No trips left' : 'Set out'}</b>{isOpen && trips.bank > 0 && far !== null && <small>{far === 0 ? 'Fennimore will take you' : `${far} ${far === 1 ? 'road' : 'roads'} on foot`}</small>}</button>
        </div>
      </section>
    </div>
  )
}
export { ItemIcon }
