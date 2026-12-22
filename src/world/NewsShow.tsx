// One piece of news, full screen: the place that opened, coming out of the mist with its sign let down on chains; a badge or a cup on a podium under the
// lights; somebody standing where their kind is from; an object on a cushion. And when a lot has waited, the rest of it pinned to one board.
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { FIRST_EGG, type DoorId } from '../../core/doors.ts'
import { newsKey } from '../../core/events.ts'
import { FACILITIES } from '../../core/frontier.ts'
import { isGym, leaderOf, nameOf, type Game, type Moment } from '../../core/fold.ts'
import { LEAGUES } from '../../core/gyms.ts'
import { biomeOfForm, placeFolk, type Biome } from '../../core/places.ts'
import { levelAt, ROUTES } from '../../core/trips.ts'
import { giantOf } from '../../core/raid.ts'
import { REGIONS } from '../../core/rules.ts'
import { SPECIES } from '../../core/species.ts'
import type { ArenaId } from '../../core/arena.ts'
import { Ball, BallItem, KeyStone, MegaStone } from '../Ball.tsx'
import { ItemIcon } from '../Item.tsx'
import { badgeArt, leaderArt, still } from '../lib/art.ts'
import { play } from '../lib/sfx.ts'
import { labOf } from '../lib/party.ts'
import { useClock } from '../screens/Sky.tsx'
import { lightAt, litFilter } from '../screens/stage.ts'
import { typeColor } from '../screens/types.ts'
import { stamp, GOLD as SPARK } from './fx/pen.ts'
import { paintLab, paintNest, paintNestFront, paintNursery } from './homes.ts'
import { ISLE_H, ISLE_W, paintIsle, type HallState } from './isle.ts'
import { lightOf, Moonrise } from './Moonrise.tsx'
import { prizeOf, say, shinyOf, tagOf, trackPays, weight, whenOf, whole, type Page } from './news.ts'
import { cork, cup, draped, medal, podium, sign, SIGN_GAP, SILVER, veil, type Boards, type Drape, type Veil } from './newsart.ts'
import { nightAt } from './Nursery.tsx'
import { Figure, Place, Stand, type View } from './Place.tsx'
import { legendKeys } from './Quests.tsx'
import { stormDen } from './Rift.ts'
import { roomView } from './listart.ts'
import { Scene } from './Scene.tsx'
import { sceneryOf } from './scenes/index.ts'
import { cloud, kitFor, type Painter } from './scenes/kit.ts'
import type { Nav, Over } from './Shell.tsx'
import { stadium } from './Stadium.ts'
import { paintTown, planOf, TOWN_K } from './townart.ts'
import type { Service, TownId } from '../../core/towns.ts'

const calm = (): boolean => matchMedia('(prefers-reduced-motion: reduce)').matches
type V<K extends Moment['kind']> = Extract<Moment, { kind: K }>

// ── what every scene shares ──
interface Do { word: string; go?: () => void }
/** The frame of a scene. `ms`: how long it takes to arrive. A tap before that hurries it, a tap after goes on; the button is always itself. */
function Stage({ label, kind, ms, cover, sound, main, quiet, left, of, onSeen, onNext, children }: { label: string; kind: string; ms: number; cover?: Veil; sound: Parameters<typeof play>[0]; main: Do; quiet?: string; left: number; of: number; onSeen: () => void; onNext: () => void; children: (here: boolean) => ReactNode }) {
  const [here, setHere] = useState(calm), root = useRef<HTMLDivElement>(null), go = useRef<HTMLButtonElement>(null), seen = useRef(false)
  // told once it has stood there, or been walked past: never before it could be read
  const saw = () => { if (!seen.current) { seen.current = true; onSeen() } }
  const next = useRef(() => {}); next.current = () => { saw(); onNext() }
  useEffect(() => { if (here) { saw(); return } const id = window.setTimeout(() => setHere(true), ms); return () => clearTimeout(id) }, [here])
  useEffect(() => { play(sound); go.current?.focus({ preventScroll: true }) }, [])
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      root.current?.classList.add('keys')
      if (e.key === 'Escape') { e.preventDefault(); next.current() }
      else if (e.key === 'Enter' && !(e.target instanceof HTMLButtonElement)) { e.preventDefault(); next.current() }
      else if (e.key === 'Tab') { // the camp behind is not reached from here
        const all = [...(root.current?.querySelectorAll('button') ?? [])], at = all.indexOf(document.activeElement as HTMLButtonElement)
        e.preventDefault(); all[(at + (e.shiftKey ? -1 : 1) + all.length) % all.length]?.focus()
      }
    }
    window.addEventListener('keydown', key); return () => window.removeEventListener('keydown', key)
  }, [])
  const on = () => { play('tap'); next.current() }
  return (
    <div ref={root} className={`news24 n-${kind} ${here ? 'here' : ''}`} role="dialog" aria-modal="true" aria-label={label} onClick={() => { if (here) on(); else setHere(true) }}>
      {children(here)}
      {cover && !here && <Cover v={cover} ms={ms * 0.82} />}
      {of > 1 && <ol className="news-pips" aria-label={`${of - left + 1} of ${of}`}>{Array.from({ length: of }, (_, i) => <li key={i} className={i <= of - left ? 'on' : ''} />)}</ol>}
      <div className="news-do" onClick={(e) => e.stopPropagation()}>
        <button ref={go} type="button" className="big b-amber" onClick={() => { if (main.go) { play('click'); next.current(); main.go() } else on() }}><b>{main.word}</b></button>
        {quiet && <button type="button" className="news-later" onClick={on}>{quiet}</button>}
      </div>
    </div>
  )
}
/** What it comes out of, over the scene and gone when it has. */
function Cover({ v, ms }: { v: Veil; ms: number }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useLayoutEffect(() => {
    const c = ref.current!, box = c.parentElement!, g = c.getContext('2d')!, w = (c.width = Math.ceil(box.clientWidth / 3)), h = (c.height = Math.ceil(box.clientHeight / 3))
    c.style.width = `${w * 3}px`; c.style.height = `${h * 3}px`
    let id = 0, t0 = 0
    veil(g, w, h, 0, v)
    const tick = (now: number) => { t0 ||= now; const p = (now - t0) / ms; veil(g, w, h, Math.min(1, Math.max(0, p)), v); if (p < 1) id = requestAnimationFrame(tick) }
    id = requestAnimationFrame(tick); return () => cancelAnimationFrame(id)
  }, [])
  return <canvas ref={ref} className="news-veil" aria-hidden />
}

/** The name of a place on boards let down from above, and under it what the place is for. */
function Sign({ title, line, boards }: { title: string; line: string; boards: Boards }) {
  const box = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null), [size, set] = useState<[number, number, number]>([0, 0, 0])
  useLayoutEffect(() => { const el = box.current!, read = () => { const [h, p] = [el.querySelector('h1')!, el.querySelector('p')!]; set([el.clientWidth, h.offsetHeight, p.offsetHeight]) }; read(); const ro = new ResizeObserver(read); ro.observe(el); for (const c of el.children) ro.observe(c); return () => ro.disconnect() }, [])
  const [w, a, b] = size.map((x) => Math.ceil(x / 2)), rope = 34, H = rope + a + SIGN_GAP + b + 6
  useLayoutEffect(() => { const g = canvas.current?.getContext('2d'); if (!g || !w) return; g.clearRect(0, 0, w, H); sign(g, w, rope, a, b, boards, title.length * 13 + 5) }, [w, a, b, boards])
  return <div ref={box} className="news-sign" style={{ paddingTop: rope * 2 } as CSSProperties}><canvas ref={canvas} width={w || 1} height={H} style={{ width: w * 2, height: H * 2 }} aria-hidden /><h1>{title}</h1><p style={{ marginTop: SIGN_GAP * 2 }}>{line}</p></div>
}
/** What it is and what it did, in the letters of a win. */
const Words = ({ title, line, when }: { title: string; line: string; when: string }) => <header className="news-words">{when && <small>{when}</small>}<h1 className={title.length > 15 ? 'long' : ''}>{title}</h1><p>{line}</p></header>

// ── a place opens ──
const OAK: Boards = ['#e0a566', '#b9783f', '#96582e', '#4a2718', '#ffe0a0'], RED: Boards = ['#f08a62', '#cc5238', '#a5392f', '#4f1720', '#ffd98a'], SLATE: Boards = ['#9c97bd', '#6f6990', '#534d74', '#221d38', '#e8d48a'], TEAL: Boards = ['#7fd0bd', '#3f9a8d', '#2c766f', '#103a3d', '#e6fff0'], ROSE: Boards = ['#f3a88e', '#d9705f', '#b34f4d', '#5a2028', '#fff0c8'], PLUM: Boards = ['#d86a98', '#a13c70', '#782858', '#330f30', '#ffb8d0'], NIGHT: Boards = ['#7f8fd8', '#4d5cab', '#36428a', '#151b48', '#ffe6a0'], IRON: Boards = ['#a98a7e', '#7a5f5c', '#5c4549', '#271a24', '#ffb35a']
const DOOR: Record<DoorId, { boards: Boards; to: Over; veil: Veil }> = {
  dewfall: { boards: OAK, to: { k: 'town', id: 'dewfall' }, veil: { way: 'mist' } },
  gym: { boards: RED, to: { k: 'room', id: 'gym' }, veil: { way: 'gate' } },
  nursery: { boards: ROSE, to: { k: 'room', id: 'nursery' }, veil: { way: 'dark', at: [[0.5, 0.62]], tint: '#24101c' } },
  lab: { boards: TEAL, to: { k: 'room', id: 'lab' }, veil: { way: 'dark', at: [[0.5, 0.5], [0.12, 0.4], [0.88, 0.4]], tint: '#08201f' } },
  boss: { boards: PLUM, to: { k: 'room', id: 'boss' }, veil: { way: 'dark', at: [[0.5, 0.28]], tint: '#14061c' } },
  frontier: { boards: SLATE, to: { k: 'room', id: 'frontier' }, veil: { way: 'mist' } },
  forge: { boards: IRON, to: { k: 'room', id: 'forge' }, veil: { way: 'dark', at: [[0.24, 0.7], [0.3, 0.2]], tint: '#0f0a1c' } },
  quests: { boards: NIGHT, to: { k: 'room', id: 'quests' }, veil: { way: 'dark', at: [[0.72, 0.2]], tint: '#070a22' } },
}
const TOWN_UNDER = 44
/** A town, and an arrow over the one house in it that is new. */
function TownView({ id, fresh }: { id: TownId; fresh?: Service }) {
  const now = useClock(), dark = nightAt(now), light = lightAt(now)
  return (
    <div className="news-town" style={{ ['--lit' as string]: litFilter(light) } as CSSProperties}>
      <Scene className="news-fill" k={TOWN_K} keyed={`${id}${dark}${light.warm}`} paint={(g, w, h, t) => {
        // the lowest houses stand clear of the buttons; under those the ground runs on
        const c = g as CanvasRenderingContext2D, H = h - TOWN_UNDER
        paintTown(g, id, w, H, t, dark, light.warm)
        for (let q = H; q < h; q += 3) c.drawImage(c.canvas, 0, H - 3, w, 3, 0, q, w, 3)
        for (const x of planOf(id, w, H).houses) if (fresh === x.room) { const low = h < 340, bob = Math.round(Math.sin(t * 0.8) * 2); stamp(c, low ? 'up' : 'down', x.x, low ? x.base + 11 + bob : x.base - x.tall - 9 + bob, SPARK) }
      }}>
        {({ w, h, k }) => planOf(id, w, h - TOWN_UNDER).strays.map((x) => <span key={x.form} className="town-stray" aria-hidden style={{ left: x.x * k, top: x.y * k, ['--walk' as string]: `${x.walk * k}px` } as CSSProperties}><i className="stand-shadow" /><span className="stand-fig"><Figure form={x.form} size={x.size} max={2} /></span></span>)}
      </Scene>
    </div>
  )
}
function DoorView({ id, game }: { id: DoorId; game: Game }) {
  const dark = nightAt(useClock()), key = legendKeys(game)[0]
  switch (id) {
    case 'dewfall': return <TownView id="dewfall" />
    case 'gym': return <TownView id="halt" fresh="gym" />
    case 'nursery': return <NurseryView egg={game.egg?.kind ?? FIRST_EGG} dark={dark} />
    case 'lab': return <Scene className="news-fill" keyed={`${dark}`} paint={(g, w, h, t) => paintLab(g, w, h, t, dark, game.lab.need ? Math.min(1, game.lab.points / game.lab.need) : 0.2)}>{() => labOf(game).slice(0, 2).map((m, i) => <span key={m.uid} className={`news-hand h${i}`} aria-hidden><Figure form={m.form} shiny={m.shiny} size={112} /></span>)}</Scene>
    case 'boss': { const f = SPECIES[giantOf(game.trips.raid.week)].gm!; return <div className="news-den"><Place place="cave" scenery={stormDen} horizon={0.5}>{(v) => <Stand className="news-giant" x={v.w * v.k * 0.5} y={v.h * v.k * 0.955} form={f} size={Math.min(300, v.w * v.k * 0.74, v.h * v.k * 0.42)} />}</Place></div> }
    case 'frontier': return <IsleView dark={dark} game={game} />
    case 'forge': return <TownView id="gate" fresh="forge" />
    case 'quests': return <div className="news-moon"><Moonrise of={key}>{key && <span className="obs-held" style={{ ['--li' as string]: lightOf(key) } as CSSProperties} aria-hidden><ItemIcon id={key} size={144} /></span>}</Moonrise></div>
  }
}
function NurseryView({ egg, dark }: { egg: string; dark: number }) {
  const B = 1.75, size = 168, W = 80, H = 34, front = (c: HTMLCanvasElement | null) => { const g = c?.getContext('2d'); if (g) { g.clearRect(0, 0, W, H); paintNestFront(g, W / 2, 10, B) } }
  return (
    <Scene className="news-fill" keyed={`${dark}`} paint={(g, w, h, t) => { paintNursery(g, w, h, t, dark); paintNest(g, w / 2, Math.round(h * 0.75), t, 0.75, B) }}>
      {({ w, h, k }) => <span className="news-egg" style={{ left: (w / 2) * k, top: Math.round(h * 0.75) * k }} aria-hidden><span><ItemIcon id={egg} size={size} /></span><canvas ref={front} width={W} height={H} style={{ width: W * k, height: H * k, left: (-W / 2) * k, top: -10 * k }} /></span>}
    </Scene>
  )
}
const CLOUDS = [[0.06, 0.05, 44, 13], [0.86, 0.2, 40, 12], [0.1, 0.34, 34, 10], [0.96, 0.02, 34, 10]] as const
/** The island from the water, as big as whole pixels allow, the sea round it to the edges of the screen. */
function IsleView({ dark, game }: { dark: number; game: Game }) {
  const buf = useMemo(() => { const c = document.createElement('canvas'); c.width = ISLE_W; c.height = ISLE_H; return c }, [])
  const at = useMemo(() => Object.fromEntries((['tower', 'dome', 'pyramid', 'palace', 'factory', 'pike', 'arena'] as ArenaId[]).map((id) => { const s = game.trips.arena[id]; return [id, { open: true, best: s.best, trophy: null, waiting: false }] })) as Record<ArenaId, HallState>, [game])
  return <Scene className="news-fill" keyed={`${dark}`} paint={(g, w, h, t) => {
    const c = g as CanvasRenderingContext2D, x = Math.round((w - ISLE_W) / 2), y = Math.round(h * 0.33), b = buf.getContext('2d')!; paintIsle(b, t, dark, at)
    // the sea and the sky run on from the picture's own edges
    for (let q = 0; q < h; q++) { const from = Math.min(ISLE_H - 1, Math.max(0, q - y)); c.drawImage(buf, 0, from, 1, 1, 0, q, w, 1) }
    c.drawImage(buf, x, y)
    // far enough up to look down on clouds, and on what they shade
    const k = kitFor(g, { ...roomView(w, h, 0), dark }, 3)
    for (const [u, v, a, q] of CLOUDS) { const at = ((u * w + t * 0.12 + 40) % (w + 80)) - 40; k.soft(0.22, () => k.blot(at + 9, h * v + 20, a * 0.5, q * 0.5, '#0b2a66')); cloud(k, at, h * v, a, q) }
    for (let i = 0; i < 16; i++) { const a = (i * 47) % w, q = (i * 29) % y; if ((i + (t >> 2)) % 4) k.r(a, q, 3 + (i % 4), 1, '#8fe0f0') }
  }} />
}

/** One of those who live there, standing in it: somebody you do not have, if there is one. */
function Dweller({ id, game, v, side }: { id: Biome; game: Game; v: View; side?: number }) {
  const all = placeFolk(id).filter((f) => (SPECIES[f].g ?? 9) <= game.regions), form = all.find((f) => !game.dex[f]?.own && SPECIES[f].r === 'U') ?? all.find((f) => !game.dex[f]?.own) ?? all[0], w = v.w * v.k, h = v.h * v.k
  return form ? <Stand x={side === undefined ? w / 2 : w * (side ? 0.22 : 0.78)} y={h * (side === undefined ? 0.72 : 0.9)} form={form} size={side === undefined ? Math.min(240, w * 0.6, h * 0.32) : Math.min(120, h * 0.72)} /> : null
}

/** Where a region is first seen from, and who is known to live there. */
const VISTA: [Biome, string[]][] = [['meadow', ['bulbasaur', 'squirtle', 'charmander']], ['ruins', ['chikorita', 'totodile', 'cyndaquil']], ['shore', ['treecko', 'mudkip', 'torchic']], ['snow', ['turtwig', 'piplup', 'chimchar']], ['steel', ['snivy', 'oshawott', 'tepig']], ['flowers', ['chespin', 'froakie', 'fennekin']], ['volcano', ['rowlet', 'popplio', 'litten']], ['marsh', ['grookey', 'sobble', 'scorbunny']], ['canyon', ['sprigatito', 'quaxly', 'fuecoco']]]

// ── one thing ──
interface One { m: Moment; game: Game; today: string; nav: Nav; left: number; of: number; onSeen: () => void; onNext: () => void }
const DEEP = 0.42
/** Somebody, standing where their kind is from. `was`: who they were until a moment ago. `by`: what lies beside them. */
function Living({ form, shiny, was, by, place, scenery, dark }: { form: string; shiny?: boolean; was?: string; by?: ReactNode; place: Biome; scenery?: Painter; dark?: boolean }) {
  return (
    <Place place={place} scenery={scenery ?? sceneryOf(place)} horizon={DEEP} className={dark ? 'unmet' : ''}>
      {(v) => {
        const w = v.w * v.k, h = v.h * v.k, size = Math.round(Math.min(w * 0.72, h * 0.36, 300)), y = h * 0.77
        return <>
          <span className="news-glow" style={{ left: w / 2, top: y - size * 0.45, width: size * 1.7, height: size * 1.7 }} aria-hidden />
          {was && <Stand className="news-was" x={w / 2} y={y} z={2} form={was} shiny={shiny} size={size} />}
          <Stand className={`news-is ${was ? 'grown' : ''}`} x={w / 2} y={y} z={3} form={form} shiny={shiny} size={size} label={nameOf(form)} />
          {by && <span className="news-by" style={{ left: Math.min(w - 76, w / 2 + size * 0.52), top: y + 12 }} aria-hidden>{by}</span>}
        </>
      }}
    </Place>
  )
}
/** How far down the podium's top is. */
const STAND = 0.64
const Podium = ({ type, on, light, party, side, children }: { type: string; on?: Parameters<typeof podium>[1]; light: string; party: boolean; side?: string; children?: ReactNode }) => {
  const [hall, stand] = useMemo(() => [stadium(type), podium(STAND, on ?? (() => { /* what stands on it is a picture */ }), light, party)], [type])
  return <Place place="steel" scenery={hall} horizon={DEEP} paint={stand}>{(v) => <>{side && <img src={side} alt="" width={160} height={160} className="pix news-beaten" style={{ left: v.w * v.k * 0.5 - 178, top: v.h * v.k * STAND + 104 - 160 }} />}<div className="news-top" style={{ top: Math.round(v.h * STAND) * v.k }}>{children}</div></>}</Place>
}
const Velvet = ({ cloth, cushion, children }: { cloth: Drape; cushion: string; children: ReactNode }) => {
  const paint = useMemo(() => draped(cloth, cushion), [cloth, cushion])
  return <Scene className="news-fill" k={2} keyed={cloth + cushion} paint={(g, w, h, t) => paint(g, roomView(w, h, 0), t)}>{({ h, k }) => <div className="news-lain" style={{ top: Math.round(h * 0.55) * k }}>{children}</div>}</Scene>
}

function OneScene(o: One) {
  const { m, game, today, nav, onNext } = o, s = say(m, game)!, shiny = shinyOf(game, m), when = whenOf(m.day, today), label = whole(m, game)
  const share = { label, left: o.left, of: o.of, onSeen: o.onSeen, onNext }
  const go: Do = { word: 'Go on' }, words = <Words {...s} when={when} />
  const lived = (form: string, more: Partial<Parameters<typeof Living>[0]> = {}, sound: Parameters<typeof play>[0] = 'catch', ms = 1100) => { const place = biomeOfForm(form); return <Stage {...share} kind="mon" ms={ms} sound={sound} main={go} cover={{ way: 'dark', at: [[0.5, 0.6]], tint: '#0b1030' }}>{() => <><Living form={form} shiny={shiny} place={place} {...more} />{words}</>}</Stage> }
  const lain = (cloth: Drape, cushion: string, what: ReactNode, sound: Parameters<typeof play>[0] = 'item') => <Stage {...share} kind="thing" ms={1100} sound={sound} main={go} cover={{ way: 'dark', at: [[0.5, 0.5]], tint: '#150818' }}>{() => <><Velvet cloth={cloth} cushion={cushion}>{what}</Velvet>{words}</>}</Stage>
  const stood = (p: Parameters<typeof Podium>[0], sound: Parameters<typeof play>[0]) => <Stage {...share} kind="podium" ms={1200} sound={sound} main={go} cover={{ way: 'dark', at: [[0.5, 0.52]], tint: '#070b24' }}>{() => <><Podium {...p} />{words}</>}</Stage>
  switch (m.kind) {
    case 'door': { const d = DOOR[m.id]; return <Stage {...share} kind={`door d-${m.id}`} ms={1700} sound={m.id === 'gym' ? 'open' : 'morning'} cover={d.veil} main={{ word: 'Go there', go: () => nav.open(d.to) }} quiet="Later">{() => <><DoorView id={m.id} game={game} /><Sign {...s} boards={d.boards} /></>}</Stage> }
    case 'road': { const one = m.all.length === 1, off = (b: Biome) => nav.open({ k: 'trail', place: b }); return (
      <Stage {...share} kind={`door road ${one ? '' : 'roads'}`} ms={1700} sound="morning" cover={{ way: 'mist' }} main={one ? { word: 'Go there', go: () => off(m.id) } : { word: 'Later' }} quiet={one ? 'Later' : undefined}>{() => one ? <><Place place={m.id} horizon={DEEP}>{(v) => <Dweller id={m.id} game={game} v={v} />}</Place><Sign {...s} boards={OAK} /></>
        : <><header className="roads-top"><h1>{s.title}</h1><p>{s.line}</p></header><ul className="roads-all" onClick={(e) => e.stopPropagation()}>{m.all.slice(0, 4).map((b, i) => <li key={b} style={{ ['--i' as string]: i } as CSSProperties}><button type="button" onClick={() => { play('click'); o.onSeen(); onNext(); off(b) }}><Place place={b} horizon={0.4}>{(v) => <Dweller id={b} game={game} v={v} side={i % 2} />}</Place><b>{ROUTES[b].name}<small>from Lv {levelAt(b, { badges: game.trips.badges, best: game.trips.best })}</small></b></button></li>)}</ul></>}</Stage>) }
    case 'region': { const [place, three] = VISTA[m.n - 1] ?? VISTA[0]; return (
      <Stage {...share} kind="door region" ms={1700} sound="morning" cover={{ way: 'mist' }} main={go}>{() => <><Place place={place} scenery={sceneryOf(place)} horizon={DEEP}>{(v) => { const w = v.w * v.k, h = v.h * v.k, size = Math.min(132, w * 0.32); return three.filter((f) => SPECIES[f]).map((f, i) => <Stand key={f} x={w * [0.22, 0.78, 0.5][i]} y={h * [0.655, 0.67, 0.79][i]} z={i} form={f} size={i === 2 ? size * 1.2 : size} label={nameOf(f)} />) }}</Place><Sign title={REGIONS[m.n - 1]} line={s.line} boards={OAK} /></>}</Stage>) }
    case 'gym': { const t = leaderOf(m.league, m.slot)!, art = badgeArt(m.league, m.slot), gym = isGym(m.league, m.slot); return stood({ type: t.type, light: typeColor(t.type), party: gym, side: gym ? leaderArt(t) : undefined, on: gym && !art ? (k, x, y) => medal(k, x, y - 4, typeColor(t.type)) : undefined, children: gym ? art && <img src={art} alt="" width={112} height={112} className="pix news-badge" /> : <img src={leaderArt(t)} alt="" width={240} height={240} className="pix news-leader" /> }, 'badge') }
    case 'league': { const t = LEAGUES[m.league].champion; return stood({ type: t.type, light: '#ffd95a', party: true, side: leaderArt(t), on: (k, x, y) => cup(k, x, y + 1) }, 'victory') }
    case 'lap': return stood({ type: 'Dragon', light: '#ffd95a', party: true, on: (k, x, y) => cup(k, x, y + 1, undefined, m.lap + 1) }, 'victory')
    case 'symbol': { const f = FACILITIES.find((x) => x.id === m.facility)!; return m.tier === 'gold' ? lain('navy', '#c9932e', <ItemIcon id={f.goldKey} size={144} />, 'badge') : stood({ type: 'Steel', light: '#dbe6f2', party: false, on: (k, x, y) => cup(k, x, y + 1, SILVER) }, 'badge') }
    case 'evolve': return lived(m.form, { was: m.from }, 'evolved', 1900)
    case 'itemevo': return lived(m.form, { was: m.from, by: <ItemIcon id={m.item} size={72} /> }, 'evolved', 1900)
    case 'catch': return lived(m.form, { by: m.thrown ? <BallItem id={m.thrown} size={72} /> : <Ball ball={ballOf(game, m)} size={72} /> })
    case 'mega': return lived(m.form, { by: <MegaStone mega={m.form} size={72} /> }, 'mega-now')
    case 'boss': return lived(m.form, { place: 'cave', scenery: stormDen, dark: m.what === 'appear' }, m.what === 'appear' ? 'giant' : 'victory')
    case 'graduate': case 'master': case 'partner': case 'form': return lived(m.form, {}, m.kind === 'partner' ? 'catch' : 'level')
    case 'summon': return lain('navy', '#3a4aa8', <ItemIcon id={m.key} size={144} />, 'resonance')
    case 'key': return lain('plum', '#e8e0f4', <KeyStone size={96} />, 'mega')
    case 'feat': return lain('plum', '#c9932e', <ItemIcon id={prizeOf(m)!} size={144} />)
    case 'track': return lain('teal', '#b8455a', trackPays(m).map((id) => <ItemIcon key={id} id={id} size={120} />))
    case 'kit': return lain('moss', '#3a5aa8', <ItemIcon id={m.shard ? 'red-shard' : 'iron'} size={144} />)
    case 'review': return lain('navy', '#b8455a', <ItemIcon id="comet-shard" size={144} />)
    case 'research': return lain('teal', '#d9b45a', <ItemIcon id="journal" size={120} />)
    default: return null
  }
}
function ballOf(g: Game, m: V<'catch'>) { return [...g.queue, ...g.graduates, g.partner].find((x) => x.uid === m.uid)?.ball ?? g.days.find((d) => d.day === m.day)?.ball ?? 'poke' }

// ── the board ──
/** What is the same again is pinned once: the last of it, and how many there were. */
function heaps(ms: readonly Moment[]): { m: Moment; n: number }[] {
  const out = new Map<string, { m: Moment; n: number }>()
  for (const m of [...ms].sort((a, b) => (a.day < b.day ? -1 : 1))) { const k = m.kind === 'research' || m.kind === 'review' || m.kind === 'kit' ? m.kind : m.kind === 'track' ? `track${m.tag}` : m.kind === 'catch' ? `catch${m.form}` : newsKey(m); out.set(k, { m, n: (out.get(k)?.n ?? 0) + 1 }) }
  return [...out.values()].sort((a, b) => weight(b.m) - weight(a.m) || (a.m.day < b.m.day ? 1 : -1))
}
/** A thing small enough to pin up. `z`: larger, when there are few. */
function Small({ m, game, z }: { m: Moment; game: Game; z: number }) {
  switch (m.kind) {
    case 'door': case 'region': case 'road': return <ItemIcon id="town-map" size={72 * z} />
    case 'gym': { const t = leaderOf(m.league, m.slot)!, art = badgeArt(m.league, m.slot); return art ? <img src={art} alt="" width={64 * z} height={64 * z} className="pix" /> : <img src={leaderArt(t)} alt="" width={80 * z} height={80 * z} className="pix" /> }
    case 'league': case 'lap': return <CupArt z={z} />
    case 'symbol': { const f = FACILITIES.find((x) => x.id === m.facility)!; return <ItemIcon id={m.tier === 'gold' ? f.goldKey : f.icon} size={72 * z} /> }
    case 'key': return <KeyStone size={64 * z} />
    case 'feat': return <ItemIcon id={prizeOf(m)!} size={72 * z} />
    case 'summon': return <ItemIcon id={m.key} size={72 * z} />
    case 'track': return <ItemIcon id={trackPays(m)[0]} size={72 * z} />
    case 'kit': return <ItemIcon id={m.shard ? 'red-shard' : 'iron'} size={72 * z} />
    case 'review': return <ItemIcon id="comet-shard" size={72 * z} />
    case 'research': return <ItemIcon id="journal" size={72 * z} />
    default: return 'form' in m && m.form ? <img src={still(m.form, shinyOf(game, m))} alt="" width={96 * z} height={96 * z} className="pix" /> : null
  }
}
function CupArt({ z }: { z: number }) { const ref = useRef<HTMLCanvasElement>(null); useEffect(() => { const g = ref.current?.getContext('2d'); if (!g) return; const r = (x: number, y: number, w: number, h: number, c: string) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))) }; cup({ raw: r, blot: (x: number, y: number, a: number, b: number, c: string) => { for (let j = -b; j <= b; j++) { const q = Math.round(a * Math.sqrt(Math.max(0, 1 - (j * j) / ((b + 0.4) * (b + 0.4))))); r(x - q, y + j, q * 2 + 1, 1, c) } } } as Parameters<typeof cup>[0], 32, 60) }, []); return <canvas ref={ref} width={64} height={62} className="pix" style={{ width: 64 * z, height: 62 * z }} aria-hidden /> }
/** As many as fit without crowding: three across, and rows by the height. */
const fits = (): number => 3 * (innerHeight < 640 ? 2 : innerHeight < 760 ? 3 : 4)
function Board({ ms, game, today, left, of, onSeen, onNext }: Omit<One, 'm' | 'nav'> & { ms: Moment[] }) {
  const all = useMemo(() => heaps(ms), [ms]), max = fits(), show = all.length > max ? all.slice(0, max - 1) : all, more = all.length - show.length, [sel, setSel] = useState(0), m = show[sel]?.m, on = show.length + (more ? 1 : 0), few = on <= 4, z = on <= 6 && innerHeight > 700 ? 1.5 : 1
  return (
    <Stage kind="board" label="While you were away" ms={500 + show.length * 70} sound="nav" main={{ word: 'Go on' }} left={left} of={of} onSeen={onSeen} onNext={onNext}>{() => <>
      <Scene className="news-fill" k={2} keyed="cork" paint={(g, w, h, t) => cork(g, roomView(w, h, 0), t)} />
      <h1>While you were away</h1>
      <ul className={`news-pins ${z > 1 ? 'few' : ''}`} style={{ ['--n' as string]: few ? 2 : 3 } as CSSProperties} onClick={(e) => e.stopPropagation()}>
        {show.map(({ m: x, n }, i) => <li key={i} style={{ ['--i' as string]: i } as CSSProperties}><button type="button" aria-pressed={i === sel} aria-label={whole(x, game)} onClick={() => { setSel(i); play('tap') }}><span><Small m={x} game={game} z={z} /></span><i aria-hidden /><b>{tagOf(x, game)}{n > 1 && x.kind !== 'research' && <em> ×{n}</em>}</b></button></li>)}
        {more > 0 && <li className="more" style={{ ['--i' as string]: show.length } as CSSProperties}><p><b>+{more}</b>more in your journal</p></li>}
      </ul>
      <p className="news-slip" aria-live="polite">{m && <><b>{say(m, game)!.title}</b>{whenOf(m.day, today) && <small>{whenOf(m.day, today)}</small>}<span>{say(m, game)!.line}</span></>}</p>
    </>}</Stage>
  )
}

export function NewsShow({ page, ...o }: Omit<One, 'm'> & { page: Page }) { return page.k === 'one' ? <OneScene {...o} m={page.m} /> : <Board {...o} ms={page.ms} /> }
