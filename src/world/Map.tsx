// The region map: where you are, where you have been, and what is still under the mist. Tap a place to look at it, and set out from there.
import { useEffect, useMemo, useRef, useState } from 'react'
import { leaderOf, nameOf, type Game } from '../../core/fold.ts'
import { SPECIES } from '../../core/species.ts'
import { PLACE_INFO, placeFolk } from '../../core/places.ts'
import { PLACE_IDS, reachable, ROUTES, SCOUT, scouted, type Biome } from '../../core/trips.ts'
import { ItemIcon } from '../Item.tsx'
import { still } from '../lib/art.ts'
import { play } from '../lib/sfx.ts'
import { Boots } from './Home.tsx'
import { placeState } from '../../core/quests.ts'
import { legendKeys } from './Quests.tsx'
import { AT, MAP_H, MAP_W, regionPixels, SPOTS } from './region.ts'
import type { Nav } from './Shell.tsx'

export function MapTab({ game, here, nav }: { game: Game; here: Biome; nav: Nav }) {
  const { trips } = game, open = trips.open
  const near = useMemo(() => PLACE_IDS.filter((b) => !open.includes(b) && reachable(b, open)), [open])
  const canvas = useRef<HTMLCanvasElement>(null), box = useRef<HTMLDivElement>(null)
  const [sel, setSel] = useState<Biome>(here)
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
  // the map is as wide as the screen, in pixels as near whole as the screen allows
  const k = Math.min(cw / MAP_W, 3)
  useEffect(() => { const el = box.current; if (el) el.scrollTop = AT[here][1] * k - el.clientHeight * 0.42 }, [k])
  const r = ROUTES[sel], isOpen = open.includes(sel), isNear = near.includes(sel), done = trips.at[sel] ?? 0
  const folk = placeFolk(sel).filter((id) => (SPECIES[id].g ?? 9) <= game.regions), met = folk.filter((id) => game.dex[id])
  const leader = leaderOf(game.league.index, game.league.slot), quest = trips.quests.now, keys = legendKeys(game).length
  const at = trips.log.filter((l) => l.place === sel && !l.gym && !l.arena && !l.lair && !l.raid && l.kind !== 'here'), asks = placeState(sel, at.length, at.filter((l) => l.kind === 'trainer' && l.how === 'won').length, folk, (id) => Boolean(game.dex[id]))
  return (
    <div className="maptab">
      {(quest || keys > 0 || trips.quests.done.length > 0) && <button type="button" className="map-quest" onClick={() => nav.open({ k: 'room', id: 'quests' })}><ItemIcon id={quest?.key ?? 'journal'} size={32} />{quest ? (quest.signs >= quest.need ? 'The lair' : `${quest.signs} of ${quest.need} signs`) : keys ? `${keys} ${keys === 1 ? 'rumour' : 'rumours'}` : 'Rumours'}</button>}
      <div className="map-scroll" ref={box}>
        <div className="map-sheet" style={{ width: MAP_W * k, height: MAP_H * k }}>
          <canvas ref={canvas} width={MAP_W} height={MAP_H} aria-hidden />
          {PLACE_IDS.map((b) => {
            const [x, y] = AT[b], st = open.includes(b) ? 'open' : near.includes(b) ? 'near' : 'far'
            return (
              <button key={b} type="button" className={`pin s-${st} ${sel === b ? 'on' : ''} ${b === here ? 'here' : ''}`} style={{ left: x * k, top: y * k }} onClick={() => { setSel(b); play('tap') }} aria-label={st === 'far' ? 'Under the mist' : `${ROUTES[b].name}${b === here ? ', you are here' : ''}`} aria-pressed={sel === b}>
                <i>{b === here && <img src="/trainers/red.png" alt="" className="pix" width={80} height={80} />}</i>
                {quest?.place === b && <span className="legend-at"><ItemIcon id={quest.key} size={32} /></span>}
                {st !== 'far' && <b>{ROUTES[b].name}{trips.done[b] ? ' ✓' : ''}</b>}
              </button>
            )
          })}
          {SPOTS.filter((s) => { const i = PLACE_IDS.reduce((a, b) => (Math.hypot(AT[b][0] - s.at[0], AT[b][1] - s.at[1]) < Math.hypot(AT[a][0] - s.at[0], AT[a][1] - s.at[1]) ? b : a), 'meadow' as Biome); return s.id === 'gym' || s.id === 'forge' || s.id === 'boss' || s.id === 'frontier' || open.includes(i) }).map((s) => (
            <button key={s.id} type="button" className="spot24" style={{ left: s.at[0] * k, top: s.at[1] * k }} onClick={() => nav.open({ k: 'room', id: s.id })}>{s.id === 'gym' && leader ? `${leader.name}’s Gym` : s.name}</button>
          ))}
        </div>
      </div>
      <section className={`map-card ${isOpen ? '' : 'shut'}`} aria-live="polite">
        <div className="map-card-h">
          <h2>{isOpen || isNear ? r.name : 'Under the mist'}</h2>
          {isOpen && <span className="map-lv">{done > 0 ? `${done} ${done === 1 ? 'trip' : 'trips'}` : 'Unexplored'}</span>}
        </div>
        <p>{isOpen ? r.line : isNear ? `Go out beside it ${SCOUT - scouted(sel, trips.reach)} more ${SCOUT - scouted(sel, trips.reach) === 1 ? 'time' : 'times'} and you will find the way in.` : 'No road from here goes that far yet.'}</p>
        {isOpen && folk.length > 0 && (
          <div className="folk" aria-label={`${met.length} of ${folk.length} met here`}>
            {[...met, ...folk.filter((id) => !game.dex[id])].slice(0, 7).map((id) => <img key={id} src={still(id)} alt={game.dex[id] ? nameOf(id) : 'Not met yet'} width={96} height={96} className={`pix ${game.dex[id] ? '' : 'dim'}`} />)}
            <small><b>{met.length}</b>/{folk.length}</small>
          </div>
        )}
        {isOpen && !trips.done[sel] && <ul className="asks" aria-label="What is left to do here">{asks.map((a) => <li key={a.id} className={a.have >= a.need ? 'on' : ''}><i aria-hidden>{a.have >= a.need ? '✓' : a.have}</i><span>{a.id === 'walk' ? `${a.need} trips` : a.id === 'duel' ? 'Beat a trainer' : `Meet ${a.need} kinds`}</span></li>)}</ul>}
        {isNear && <div className="scout" role="img" aria-label={`${scouted(sel, trips.reach)} of ${SCOUT}`}>{Array.from({ length: SCOUT }, (_, i) => <i key={i} className={i < scouted(sel, trips.reach) ? 'on' : ''} />)}<span>{PLACE_INFO[sel].kin}</span></div>}
        <div className="map-go">
          <Boots n={trips.bank} wind={trips.wind.bank} />
          <button type="button" className="big b-amber" disabled={!isOpen || trips.bank < 1} onClick={() => nav.open({ k: 'trail', place: sel })}><b>{!isOpen ? 'Closed' : trips.bank < 1 ? 'No trips left' : 'Set out'}</b></button>
        </div>
      </section>
    </div>
  )
}
export { ItemIcon }
