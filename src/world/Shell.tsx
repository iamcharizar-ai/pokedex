// Version 24's frame: five places to be, and whatever is open over them. No page of cards anywhere: Home is a scene that fills the screen, and
// everything reached from it opens as a place of its own with a way back (the phone's Back button works too).
import { mine } from '../lib/mine.ts'
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { Biome } from '../../core/places.ts'
import type { TripRecord } from '../../core/trips.ts'
import { ChestOpener } from '../Reveal.tsx'
import { nightKey } from './Morning.tsx'
import { News } from './News.tsx'
import { Toasts } from '../Toasts.tsx'
import { PartyAutoFill } from '../Team.tsx'
import { fitOf, useBoxes } from '../Fit.tsx'
import { still } from '../lib/art.ts'
import { play } from '../lib/sfx.ts'
import { FIXTURE } from '../lib/fixture-boot.ts'
import { start, useView } from '../lib/store.ts'
import { useBusy } from '../screens/overlay.ts'
import { Home } from './Home.tsx'
import { DexTab } from './Dex.tsx'
import { MapTab } from './Map.tsx'
import { PartyTab } from './Party.tsx'
import { BagTab } from './Bag.tsx'
import type { RoomId } from './Rooms.tsx'
import { Arena, Battle, HatchShow, MonProfile, Raid, Room, Town, Trail, fetchFar } from './near.ts'
import { isRaidTrip } from '../../core/raid.ts'
import { note, onNote, type Note } from '../lib/toast.ts'
import { readArenaNumber, type ArenaId } from '../../core/arena.ts'
import { keptTrip } from './outing.ts'
import { TOWNS, type TownId } from '../../core/towns.ts'
import { Closed, Resting } from './Adventures.tsx'
import { FixtureTag } from './FixtureTag.tsx'
import { isShut } from '../../core/doors.ts'
import { useAir } from './Sounds.tsx'
import { navStack, type NavStack } from './navstack.ts'
import { begins, FIRST_SCENE, storied } from '../story/first.ts'
import { Look, TalkOver } from '../story/near.ts'
const Stall = lazy(() => import('../story/Stall.tsx'))
const Road = lazy(() => import('../story/Road.tsx'))

export type Tab = 'bag' | 'party' | 'home' | 'map' | 'dex'
export type Over = { k: 'trail'; place: Biome; here?: boolean } | { k: 'battle'; trip: TripRecord } | { k: 'mon'; uid: string; /** come to see it grow */ grow?: boolean } | { k: 'room'; id: RoomId } | { k: 'arena'; id: ArenaId } | { k: 'town'; id: TownId } | { k: 'talk'; id: string; again?: boolean } | { k: 'look'; place: Biome } | { k: 'stall' } | { k: 'road'; to: Biome; /** what is opened there; nothing: you are just there */ then?: Over }
export interface Nav { open: (o: Over) => void; swap: (o: Over) => void; back: () => void; go: (t: Tab) => void }

const TABS: [Tab, string, string][] = [['bag', 'Bag', 'explorer-kit'], ['party', 'Party', ''], ['home', 'Camp', 'poke-ball'], ['map', 'Map', 'town-map'], ['dex', 'Dex', 'journal']]
const TAB_KEY = 'pokedex.at.v1'
/** a link opens its room once: another adventure, looked at or begun, starts at its camp */
let followed = false
/** A link from Life OS: ?go=garden opens that room, #garden still works, ?go=map a tab. */
const asked = (): Over | Tab | null => {
  if (followed) return null
  const go = new URLSearchParams(location.search).get('go') ?? (location.hash === '#garden' ? 'garden' : null)
  if (!go) return null
  if (TABS.some(([t]) => t === go)) return go as Tab
  if (go in TOWNS) return { k: 'town', id: go as TownId }
  return ['garden', 'nursery', 'forge', 'lab', 'mart', 'gym', 'boss', 'trainer', 'day', 'frontier', 'quests', 'trials', 'collect', 'story'].includes(go) ? { k: 'room', id: go as RoomId } : null
}

export function Shell() {
  const view = useView()
  const { game } = view
  const boxes = useBoxes()
  useEffect(() => start(), [])
  // what the camp leads to comes in once it has been drawn
  useEffect(() => { const id = setTimeout(fetchFar, 400); return () => clearTimeout(id) }, [])
  const first = useRef(asked()).current
  const [tab, setTab] = useState<Tab>(typeof first === 'string' ? first : 'home')
  const [over, setOver] = useState<readonly Over[]>(first && typeof first !== 'string' ? [first] : [])
  const [place, setPlaceNow] = useState<Biome>(() => { try { return (localStorage.getItem(mine(TAB_KEY)) as Biome) || 'meadow' } catch { return 'meadow' } })
  const setPlace = useCallback((b: Biome) => { setPlaceNow(b); try { localStorage.setItem(mine(TAB_KEY), b) } catch { /* it starts at the meadow next time */ } }, [])
  // the phone's Back closes the top thing open (navstack.ts)
  const here = game.trips.open.includes(place) ? place : 'meadow'
  const stack = useRef<NavStack<Over> | null>(null)
  if (!stack.current) stack.current = navStack<Over>(history, [...over], setOver)
  const resting = useRef(false)
  resting.current = view.play.resting
  // a trip to somewhere else is walked to first, where there is a story (Road.tsx)
  const by = useRef((o: Over): Over => o)
  by.current = (o) => (o.k === 'trail' && !o.here && storied(game) && o.place !== here && game.trips.open.includes(o.place) ? { k: 'road', to: o.place, then: o }
    : o.k === 'town' && storied(game) && TOWNS[o.id].near !== here && game.trips.open.includes(TOWNS[o.id].near) && !isShut(game.trips.doors, o.id) ? { k: 'road', to: TOWNS[o.id].near, then: o } : o)
  const nav = useMemo<Nav>(() => ({
    // a resting adventure is looked at: nobody goes out in it
    open: (o) => { if (resting.current && (o.k === 'trail' || o.k === 'battle' || o.k === 'arena')) { note('This adventure is resting. Go back to it to play on.', true); return } play('tap'); stack.current!.open(by.current(o)) },
    swap: (o) => stack.current!.swap(by.current(o)),
    back: () => { play('tap'); stack.current!.back() },
    go: (t) => { play('nav'); setTab(t); stack.current!.clear() },
  }), [])
  useEffect(() => {
    const pop = (e: PopStateEvent) => stack.current!.popped(e.state)
    window.addEventListener('popstate', pop)
    stack.current!.begin()
    return () => window.removeEventListener('popstate', pop)
  }, [])
  const loading = view.status === 'connecting'
  // the Professor comes before everything else, once: the scene stays up until it is over, though the game has it by then
  const [oak, setOak] = useState(false), dawn = !loading && !view.play.resting && begins(game)
  const wrote = useRef(false)
  useEffect(() => { if (!dawn) { if (!wrote.current) setOak(false); return } const id = window.setTimeout(() => setOak(true), 350); return () => clearTimeout(id) }, [dawn])
  useEffect(() => { if (!loading) followed = true }, [loading])
  // a fight left half way (the app was closed) is taken up again where it was
  const resumed = useRef(false)
  useEffect(() => {
    if (loading || resumed.current || !game.trips.on || view.play.resting) return
    resumed.current = true
    const t = keptTrip(game)
    if (t) {
      // A reload discards the room underneath a fight. Restore the run so
      // Back still leads to the next floor or the Factory trade.
      const arena = readArenaNumber(t.n)
      if (arena) nav.open({ k: 'arena', id: arena.id })
      nav.open({ k: 'battle', trip: t })
    }
  }, [loading, game, nav])
  const busy = useBusy()
  const top = over[over.length - 1]
  useAir(here, top)
  if (loading) return <div className="w-shell"><div className="w-load"><img src="/sprites/items/poke-ball.png" width={72} height={72} className="pix" alt="" /><p>Lighting the fire…</p></div></div>
  const draw = (o: Over): ReactNode => {
    const doors = game.trips.doors, at = o.k === 'room' || o.k === 'town' ? o.id : o.k === 'arena' ? 'frontier' : ''
    if (doors && isShut(doors, at)) return <Closed place={at} doors={doors} onBack={nav.back} />
    switch (o.k) {
      case 'trail': return <Trail view={view} place={o.place} here={Boolean(o.here)} nav={nav} onArrive={setPlace} />
      case 'battle': return isRaidTrip(o.trip.n) ? <Raid view={view} trip={o.trip} nav={nav} /> : <Battle view={view} trip={o.trip} nav={nav} />
      case 'mon': return <MonProfile game={game} facts={view.facts} uid={o.uid} grow={o.grow} nav={nav} />
      case 'town': return <Town game={game} id={o.id} nav={nav} />
      case 'arena': return <Arena game={game} id={o.id} nav={nav} />
      case 'talk': return <TalkOver game={game} id={o.id} again={o.again || view.play.resting} onDone={nav.back} />
      case 'stall': return <Stall onBack={nav.back} />
      case 'look': return <Look game={game} place={o.place} nav={nav} />
      // you are where you walked to before the trail is drawn, so it is not walked again
      case 'road': return <Road game={game} from={here} to={o.to} onArrive={() => { setPlace(o.to); if (o.then) stack.current!.swap(o.then); else stack.current!.back() }} />
      case 'room': return <Room id={o.id} view={view} nav={nav} />
    }
  }
  return (
    <div className="w-shell" data-tab={tab}>
      {FIXTURE && <FixtureTag f={FIXTURE} />}
      <div className="w-main" role="main" inert={over.length > 0 || oak || undefined}>
        {tab === 'home' && <Home view={view} place={here} nav={nav} covered={over.length > 0 || busy || oak || dawn} />}
        {tab === 'party' && <PartyTab game={game} place={here} nav={nav} />}
        {tab === 'map' && <MapTab game={game} here={here} nav={nav} />}
        {tab === 'bag' && <BagTab game={game} nav={nav} />}
        {tab === 'dex' && <DexTab game={game} nav={nav} />}
      </div>
      <nav className="w-nav" role="tablist" aria-label="Places" inert={over.length > 0 || undefined}>
        {TABS.map(([id, name, icon]) => (
          <button key={id} type="button" role="tab" aria-selected={tab === id} aria-label={name} className={`${tab === id ? 'on' : ''} ${id === 'home' ? 'mid' : ''}`} onClick={() => { if (tab !== id) nav.go(id) }}>
            <span className="w-nav-i">{icon ? <img src={`/sprites/items/${icon}.png`} alt="" width={48} height={48} className="pix" draggable={false} /> : <img src={still(game.partner.form, game.partner.shiny)} alt="" width={48} height={48} className="pix" draggable={false} style={{ transform: fitOf(boxes?.[game.partner.form], 48, 46) }} />}</span>
            <b>{name}</b>
          </button>
        ))}
      </nav>
      {over.map((o, i) => <div key={i + o.k} className={`w-over o-${o.k}`} inert={o !== top || undefined}><Suspense fallback={null}>{draw(o)}</Suspense></div>)}
      {/* news waits until you are back at the camp: it never comes between you and what you are doing */}
      {oak && <div className="w-over o-talk"><Suspense fallback={null}><TalkOver game={game} id={FIRST_SCENE} must onWrite={() => { wrote.current = true }} onDone={() => setOak(false)} /></Suspense></div>}
      {over.length === 0 && tab === 'home' && !view.play.resting && !oak && !dawn && <>
        <Toasts game={game} today={view.today} toldKeys={view.told} wait={game.trips.night?.day === game.today.day && !view.told.has(nightKey(game.today.day))} />
        <ChestOpener game={game} toldKeys={view.told} />
        <Suspense fallback={null}><HatchShow game={game} /></Suspense>
        <News view={view} nav={nav} />
      </>}
      {(over.length > 0 || tab !== 'home' || view.play.resting) && <Notes />}
      {over.length === 0 && <Resting />}
      {!view.play.resting && <PartyAutoFill game={game} />}
    </div>
  )
}
/** Why something could not be done, said where you are: the rail that says it at the camp is not there in a room. */
function Notes() {
  const [n, set] = useState<Note | null>(null)
  useEffect(() => onNote(set), [])
  useEffect(() => { if (!n) return; const id = window.setTimeout(() => set(null), 3600); return () => clearTimeout(id) }, [n])
  return <div className="w-note" role="status" aria-live="polite">{n && <p className={n.bad ? 'bad' : ''}>{n.text}</p>}</div>
}
