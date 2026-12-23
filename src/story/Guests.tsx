// Where the story shows in the rest of the game: somebody by the fire, in the street, at a place on the map; things to look at; and the list of it all.
import { useMemo, useState, type ReactNode } from 'react'
import type { Game } from '../../core/fold.ts'
import { ROUTES, type Biome } from '../../core/trips.ts'
import { TOWNS, type TownId } from '../../core/towns.ts'
import { play } from '../lib/sfx.ts'
import { Place } from '../world/Place.tsx'
import type { Nav } from '../world/Shell.tsx'
import { CAST, personOf, type Who } from './cast.ts'
import { keepPictures, picturesKept } from './figure.ts'
import { isNight, sceneOf, SCENES, seen, visitsLeft, waiting } from './index.ts'
import { LOVES, type Scene } from './kinds.ts'
import { LOOKS_AT } from './looks.ts'
import { Standing, Talk } from './Talk.tsx'

const open = (nav: Nav, c: Scene) => { play('open'); nav.open({ k: 'talk', id: c.id }) }
/** Somebody has come to the camp. */
export function Caller({ game, nav }: { game: Game; nav: Nav }) {
  const c = useMemo(() => waiting(game).find((x) => x.at === 'camp'), [game]); if (!c) return null
  return <button type="button" className="sy-caller" onClick={() => open(nav, c)}><i aria-hidden>!</i><span>{personOf(c.who).name} is here<small>{c.title}</small></span></button>
}
/** Who is in the street, three at most. */
export function InTown({ game, town, nav, w, h }: { game: Game; town: TownId; nav: Nav; w: number; h: number }) {
  const all = useMemo(() => waiting(game).filter((c) => c.at === town).filter((c, i, a) => a.findIndex((x) => x.who === c.who) === i).slice(0, 3), [game, town])
  // once the nail is out, the stall is honest, and open every evening the fair is here
  return <>{town === 'dewfall' && Object.hasOwn(game.story?.done ?? {}, 'dal-2') && <button type="button" className="town-stall" onClick={() => { play('open'); nav.open({ k: 'stall' }) }}>The tin stall</button>}{all.map((c, i) => <button key={c.id} type="button" className="town-guest" style={{ left: w * (all.length === 1 ? 0.5 : all.length === 2 ? [0.4, 0.6][i] : [0.33, 0.5, 0.67][i]), top: h * 0.83 }} onClick={() => open(nav, c)} aria-label={`${personOf(c.who).name}: ${c.title}`}><i aria-hidden>!</i><Standing who={c.who} tall={w > 760 ? 150 : 84} as="street" /><b>{personOf(c.who).name}</b></button>)}</>
}
export const waitingAt = (game: Game): Map<string, Scene> => { const m = new Map<string, Scene>(); for (const c of waiting(game)) if (!m.has(c.at)) m.set(c.at, c); return m }
/** At a place on the map: who is there, and a look round. */
export function AtPlace({ place, scene, nav, far }: { place: Biome; scene: Scene | undefined; nav: Nav; /** you are not there yet */ far: boolean }) {
  if (far) return <div className="map-more"><button type="button" className={`mini ${scene ? 'has' : ''}`} onClick={() => { play('nav'); nav.open({ k: 'road', to: place }) }}>{scene ? `Walk to ${personOf(scene.who).name}` : 'Walk there'}</button></div>
  return <div className="map-more">{scene && <button type="button" className="mini has" onClick={() => open(nav, scene)}>{personOf(scene.who).name} is here</button>}<button type="button" className="mini" onClick={() => { play('open'); nav.open({ k: 'look', place }) }}>Look around</button></div>
}
const KEY = 'pokedex.looked.v1'
const looked = (): Record<string, number> => { try { return (JSON.parse(localStorage.getItem(KEY) ?? '{}') ?? {}) as Record<string, number> } catch { return {} } }
/** A place, and the things in it worth a tap. What they say changes with the hour, and with what has happened. */
export function Look({ game, place, nav }: { game: Game; place: Biome; nav: Nav }) {
  const s = useMemo(() => seen(game, isNight()), [game]), [n, setN] = useState(looked), [say, setSay] = useState<string>(ROUTES[place].line), spots = LOOKS_AT[place]
  return (
    <div className="look24">
      <Place place={place} horizon={0.4}>{(v) => <>{spots.map((q, i) => { const k = `${place}${i}`; return <button key={k} type="button" className={`look-spot ${n[k] ? 'was' : ''}`} style={{ left: v.w * v.k * q.at[0], top: v.h * v.k * q.at[1] }} aria-label={q.what} onClick={() => { const of = q.says(s).filter(Boolean) as string[], c = n[k] ?? 0; play('tap'); setSay(of[c % of.length]); const x = { ...n, [k]: c + 1 }; setN(x); try { localStorage.setItem(KEY, JSON.stringify(x)) } catch { /* it is new again next time */ } }} /> })}<button type="button" className="w-back" onClick={nav.back} aria-label="Back"><span aria-hidden>‹</span></button></>}</Place>
      <div className="sy-box told talkish" aria-live="polite"><p>{say}</p></div>
    </div>
  )
}
function Row({ who, title, sub, onClick, extra }: { who: Who; title: string; sub: string; onClick?: () => void; extra?: ReactNode }) {
  const inner = <><span className="face"><Standing who={who} tall={50} as="face" /></span><span><b>{title}</b><small>{sub}</small>{extra}</span></>
  return <li>{onClick ? <button type="button" onClick={onClick}>{inner}</button> : <div>{inner}</div>}</li>
}
const whereOf = (c: Scene): string => (c.at === 'camp' ? 'By your camp' : c.at === 'gym' ? 'At the gym' : c.at in TOWNS ? TOWNS[c.at as TownId].name : ROUTES[c.at as Biome].name)
/** What is waiting, who you know, and what has been. */
export function Threads({ game, nav }: { game: Game; nav: Nav }) {
  const s = useMemo(() => seen(game), [game]), now = useMemo(() => waiting(game, s), [game, s]), had = SCENES.filter((c) => s.did(c.id)), met = (Object.keys(CAST) as Who[]).filter((w) => 'line' in CAST[w] && had.some((c) => c.who === w)), [pics, setPics] = useState(picturesKept), [said, setSaid] = useState('')
  const pictures = <section className="pics"><span>{pics.length ? `${pics.length} character pictures are on this device. Dal is drawn by Ari_ori.` : 'If you have a pictures file for the characters, open it here once. It stays on this device.'}</span><label>Open a pictures file<input type="file" aria-label="Open a pictures file" accept="application/json,.json" onChange={(e) => { const f = e.target.files?.[0]; if (f) void f.text().then((t) => { const k = keepPictures(t); setPics(picturesKept()); setSaid(k ? `${k} pictures added.` : 'That is not a pictures file.') }) }} /></label>{said && <span role="status">{said}</span>}</section>
  return (
    <main className="w-scroll threads">
      {!pics.length && pictures}
      <h2>Waiting for you</h2>
      {now.length ? <ul>{now.map((c) => <Row key={c.id} who={c.who} title={c.title} sub={`${personOf(c.who).name} · ${whereOf(c)}`} onClick={() => open(nav, c)} />)}</ul> : <p>{visitsLeft(s) ? 'Nobody just now. Go somewhere new or win a badge: people turn up.' : 'That is everybody for today. They will be about in the morning.'}</p>}
      {met.length > 0 && <><h2>People</h2><ul>{met.map((w) => { const love = (LOVES as readonly string[]).includes(w), h = love ? Math.min(5, Math.floor(s.warmth(w) / 1.6)) : 0; return <Row key={w} who={w} title={personOf(w).name} sub={personOf(w).line ?? ''} extra={love && <span className="hearts24" aria-label={`${h} of 5 hearts${s.love === w ? ', together' : ''}`}>{'♥'.repeat(h)}{'♡'.repeat(5 - h)}{s.love === w ? ' together' : ''}</span>} /> })}</ul></>}
      {had.length > 0 && <><h2>What has happened</h2><ul>{had.slice().reverse().map((c) => <Row key={c.id} who={c.who} title={c.title} sub="Tap to see it again" onClick={() => { play('open'); nav.open({ k: 'talk', id: c.id, again: true }) }} />)}</ul></>}
      {pics.length > 0 && pictures}
    </main>
  )
}
/** A scene, over whatever it was opened from. */
export function TalkOver({ game, id, again, must, onDone, onWrite }: { game: Game; id: string; again?: boolean; must?: boolean; onDone: () => void; onWrite?: () => void }) {
  const c = sceneOf(id), s = useMemo(() => seen(game), []); if (!c) return null
  return <Talk key={id} scene={c} seen={s} game={game} again={again || s.did(id)} must={must} onDone={onDone} onWrite={onWrite} />
}
