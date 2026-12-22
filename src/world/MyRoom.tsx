// Your room. You stand on the rug, your things stand where you put them, and up to three of your Pokemon keep you company. Everything can be touched: a
// thing says when it is from and who was there; put things about, and tap any place to choose what stands in it. The rows are core/room.ts.
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { type Game } from '../../core/fold.ts'
import type { DayFacts } from '../../core/facts.ts'
import { COMPANY, isOpen, lifeOf, LOOKS, roomRow, SPOTS, type LookKind, type RoomRow, type Spot } from '../../core/room.ts'
import { Figure } from './Place.tsx'
import { still } from '../lib/art.ts'
import { play } from '../lib/sfx.ts'
import { useItem as act, useView } from '../lib/store.ts'
import { badgePin, picture, thingArt } from './keeps.ts'
import type { Deed } from './deeds.ts'
import { LAMPS, lantern, Lookout, rug } from './Lookout.tsx'
import { arranged, EMPTY, monName, ownedOf, pinned, planOf, put, seat, SPOT_NAME, type Own, type Plan } from './room.ts'
import type { Nav } from './Shell.tsx'
import { brush, disc, outside } from './windows.ts'
import { youArt, youName, youOf } from './you.ts'

/** A thing at `k` screen pixels to one of its own. */
export function Thing({ o, k, bare }: { o: Pick<Own, 'art' | 'form'>; k: number; /** a badge without its box */ bare?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useLayoutEffect(() => {
    let live = true
    void (bare ? badgePin(o.art) : thingArt(o.art, o.form)).then((c) => { const el = ref.current; if (!live || !el || !c) return; el.width = c.width; el.height = c.height; el.style.width = `${c.width * k}px`; el.style.height = `${c.height * k}px`; el.getContext('2d')!.drawImage(c, 0, 0) })
    return () => { live = false }
  }, [o.art, o.form, k, bare])
  return <canvas ref={ref} width={1} height={1} className="keep24" aria-hidden />
}
/** One of yours, on the room's grid: as large as its own picture, or cut down when it is a giant. */
function Guest({ form, shiny, most }: { form: string; shiny?: boolean; most: number }) {
  const [size, set] = useState(0)
  useEffect(() => { let live = true; void picture(still(form, shiny)).then((c) => { if (live) set(Math.min(most, Math.max(c?.width ?? 48, c?.height ?? 48) * 2)) }); return () => { live = false } }, [form, shiny, most])
  return size ? <Figure form={form} shiny={shiny} size={size} /> : null
}
const day = (d: string) => new Date(d + 'T12:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })
const LOOK_NAME: Record<string, string> = { lake: 'The lake at sunrise', blossom: 'Blossom', sea: 'The sea', snow: 'Snow', stars: 'The night sky', ember: 'Ember', moss: 'Moss', tide: 'Tide', ball: 'Poké Ball', amber: 'Amber', moon: 'Moonlight', rose: 'Rose', firefly: 'Fireflies' }
const LOOK_WORD: Record<LookKind, string> = { view: 'Outside the window', rug: 'The rug', lamp: 'The lamp' }

type Mode = null | { k: 'thing'; spot: Spot } | { k: 'mon'; i: number } | { k: 'move'; hold?: string } | { k: 'pick'; spot: Spot } | { k: 'who'; i: number } | { k: 'look'; of: LookKind }
export function MyRoom({ game, facts, deeds, nav, onDress, hold, onHeld, onCase }: { game: Game; facts: DayFacts[]; deeds: () => Deed[]; nav: Nav; onDress: () => void; /** a thing brought from the case, to be put somewhere */ hold: string | null; onHeld: () => void; onCase: () => void }) {
  const { play: now } = useView(), rests = now.resting
  const owned = useMemo(() => ownedOf(game, facts, deeds()), [game, facts])
  const [draft, setDraft] = useState<RoomRow>(game.room ?? EMPTY), [mode, setMode] = useState<Mode>(hold ? { k: 'move', hold } : null)
  const seen = arranged(draft, owned, game), arranging = mode !== null && mode.k !== 'thing' && mode.k !== 'mon'
  // the ledger is written once, when the arranging is done or the room is left, and only when something is different
  const latest = useRef({ draft, game }); latest.current = { draft, game }
  const keep = () => { const { draft: d, game: g } = latest.current; if (!rests && roomRow(d) !== roomRow(g.room ?? EMPTY)) act('', '', 'room', roomRow(d)) }
  useEffect(() => { if (!mode) keep() }, [mode])
  useEffect(() => () => keep(), [])
  // another device moved something while nothing is being moved here
  const saved = roomRow(game.room ?? EMPTY)
  useEffect(() => { if (!latest.current || mode) return; setDraft(game.room ?? EMPTY) }, [saved])
  useEffect(() => { if (hold) { setMode({ k: 'move', hold }); onHeld() } }, [hold])

  const box = useRef<HTMLDivElement>(null), [size, setSize] = useState<[number, number]>([0, 0]), drawer = useRef<HTMLElement>(null), [tall, setTall] = useState(0)
  useLayoutEffect(() => { const el = box.current!, read = () => setSize([el.clientWidth, el.clientHeight]), ro = new ResizeObserver(read); read(); ro.observe(el); return () => ro.disconnect() }, [])
  useLayoutEffect(() => { const el = drawer.current; if (!el) { setTall(0); return } const read = () => setTall(el.offsetHeight), ro = new ResizeObserver(read); read(); ro.observe(el); return () => ro.disconnect() }, [mode?.k])
  const K = 2, plan = useMemo(() => planOf(Math.ceil(size[0] / K), Math.ceil(size[1] / K), 33), [size[0], size[1]])
  const say = (r: RoomRow) => { setDraft(r); play('click') }
  const tapSpot = (s: Spot) => {
    if (mode?.k === 'move' && mode.hold) { say(put(draft, seen, s, mode.hold)); setMode({ k: 'move' }); return }
    play('tap'); setMode(arranging ? { k: 'pick', spot: s } : { k: 'thing', spot: s })
  }
  const framed = SPOTS.filter((s) => s[0] === 'w' && seen.at[s] && seen.at[s]!.id !== 'photo' && !seen.at[s]!.id.startsWith('hall-')).map((s) => plan.at[s]), stools = SPOTS.filter((s) => s[0] === 'f' && (seen.at[s] || (mode?.k === 'pick' && mode.spot === s))).map((s) => plan.at[s])
  // what is being chosen for stays in sight above the drawer
  const at = mode?.k === 'pick' || mode?.k === 'thing' ? plan.at[mode.spot][1] : mode?.k === 'who' || mode?.k === 'mon' ? plan.mons[mode.i][1] : mode?.k === 'look' ? (mode.of === 'rug' ? plan.rug.y + plan.rug.b : plan.lamp[1]) : 0
  const lift = at ? Math.max(0, Math.min(tall, at * K + 14 - (size[1] - tall))) : 0
  const life = useMemo(() => lifeOf(game), [game]), you = youOf(game)

  return (
    <div className={`my-room ${arranging ? 'moving' : ''}`} ref={box}>
      {size[0] > 0 && <div className="rm-in" style={{ transform: lift ? `translateY(${-lift}px)` : undefined }}>
        <Lookout plan={plan} k={K} look={seen.look} badges={game.trips.badges} framed={framed} stools={stools} />
        {SPOTS.map((s) => { const o = seen.at[s], [x, y] = plan.at[s], hung = s[0] === 'w'; return o || arranging ? (
          <button key={s} type="button" className={`rm-spot ${o ? 'has' : ''} ${hung ? 'hung' : ''} ${hung && o?.badge ? 'pin' : ''} ${(mode?.k === 'pick' || mode?.k === 'thing') && mode.spot === s ? 'on' : ''}`} style={{ left: x * K, top: y * K, zIndex: s[0] === 'f' ? y + 4 : 1 }} onClick={() => tapSpot(s)} aria-label={o ? `${o.name}, ${SPOT_NAME[s].toLowerCase()}` : `Empty: ${SPOT_NAME[s].toLowerCase()}`}>{o ? <Thing o={o} k={K} bare={hung && o.badge} /> : <i aria-hidden>+</i>}</button>
        ) : null })}
        <button type="button" className="rm-you" style={{ left: plan.you[0] * K, top: plan.you[1] * K, zIndex: plan.you[1] }} onClick={() => { play('tap'); onDress() }} disabled={rests} aria-label={`You, as ${youName(you)}. Change clothes`}><img src={youArt(game)} alt="" width={160} height={160} className="pix" draggable={false} /></button>
        {Array.from({ length: COMPANY }, (_, i) => { const m = seen.mons[i], [x, y] = plan.mons[i]; return m || arranging ? (
          <button key={i} type="button" className={`rm-mon ${m ? 'has' : ''} ${(mode?.k === 'who' || mode?.k === 'mon') && mode.i === i ? 'on' : ''}`} style={{ left: x * K, top: y * K, zIndex: y }} onClick={() => { play('tap'); setMode(arranging ? { k: 'who', i } : { k: 'mon', i }) }} aria-label={m ? monName(m) : 'Room for a Pokémon'}>{m ? <Guest key={m.form} form={m.form} shiny={m.shiny} most={plan.floor > 130 ? 132 : 104} /> : <i aria-hidden>+</i>}</button>
        ) : null })}
        {arranging && ((plan.floor > 130 ? [['view', plan.lamp[0], plan.win.y + 22], ['lamp', plan.lamp[0], 6], ['rug', plan.rug.x - Math.round(plan.rug.a * 0.4), plan.rug.y + plan.rug.b - 12]] : [['view', plan.lamp[0] + 16, 3], ['lamp', plan.lamp[0] - 16, 3], ['rug', plan.rug.x - 16, plan.rug.y + plan.rug.b - 9]]) as [LookKind, number, number][]).map(([of, x, y]) => <button key={of} type="button" className={`rm-look rl-${of}`} aria-pressed={mode?.k === 'look' && mode.of === of} style={{ left: x * K, top: y * K }} onClick={() => { play('tap'); setMode({ k: 'look', of }) }}>{of === 'view' ? 'View' : of === 'lamp' ? 'Lamp' : 'Rug'}</button>)}
      </div>}
      {mode === null || (rests && mode === null) ? (
        <div className="rm-bar">
          {!rests && <button type="button" onClick={() => { play('tap'); onDress() }}>Clothes</button>}
          <button type="button" onClick={() => { play('tap'); onCase() }}>Keepsakes</button>
          {!rests && <button type="button" onClick={() => { play('tap'); setMode({ k: 'move' }) }}>Arrange</button>}
        </div>
      ) : mode.k === 'move' ? (
        <div className="rm-bar asks"><p>{mode.hold ? `Where does it go? ${owned.find((o) => o.id === mode.hold)?.name ?? ''}` : 'Tap a place to change what is there.'}</p><button type="button" className="rm-done" onClick={() => { play('level'); setMode(null) }}>Done</button></div>
      ) : (
        <Drawer refer={drawer} title={titleOf(mode, seen)} onClose={() => setMode(arranging ? { k: 'move' } : null)}>
          {mode.k === 'thing' && seen.at[mode.spot] && <Card o={seen.at[mode.spot]!} where={SPOT_NAME[mode.spot]} game={game} nav={nav}>{!rests && <><button type="button" className="mini" onClick={() => { play('tap'); setMode({ k: 'pick', spot: mode.spot }) }}>Swap</button><button type="button" className="mini" onClick={() => { say(put(draft, seen, mode.spot, null)); setMode(null) }}>Take down</button></>}</Card>}
          {mode.k === 'mon' && seen.mons[mode.i] && <div className="rm-card"><div><p>{(seen.mons[mode.i]!.together ?? 0) > 0 ? `${seen.mons[mode.i]!.together} working ${seen.mons[mode.i]!.together === 1 ? 'day' : 'days'} at your side.` : `With you since ${day(seen.mons[mode.i]!.from)}.`}</p><div className="rm-do"><button type="button" className="mini" onClick={() => nav.open({ k: 'mon', uid: seen.mons[mode.i]!.uid })}>Visit</button>{!rests && <><button type="button" className="mini" onClick={() => { play('tap'); setMode({ k: 'who', i: mode.i }) }}>Swap</button><button type="button" className="mini" onClick={() => { say(seat(pinned(draft, seen), seen, mode.i, null)); setMode(null) }}>Send out</button></>}</div></div></div>}
          {mode.k === 'pick' && <div className="rm-shelf">{seen.at[mode.spot] && <button type="button" className="rm-none" onClick={() => say(put(draft, seen, mode.spot, null))}>Leave it bare</button>}{owned.map((o) => <button key={o.id} type="button" className={seen.at[mode.spot]?.id === o.id ? 'on' : ''} aria-pressed={seen.at[mode.spot]?.id === o.id} onClick={() => say(put(draft, seen, mode.spot, o.id))} aria-label={o.name}><Thing o={o} k={2} /></button>)}</div>}
          {mode.k === 'who' && <div className="rm-shelf mons">{seen.mons[mode.i] && <button type="button" className="rm-none" onClick={() => say(seat(pinned(draft, seen), seen, mode.i, null))}>Nobody</button>}{[game.partner, ...game.queue, ...game.graduates].map((m) => <button key={m.uid} type="button" className={seen.mons[mode.i]?.uid === m.uid ? 'on' : ''} aria-pressed={seen.mons[mode.i]?.uid === m.uid} onClick={() => say(seat(pinned(draft, seen), seen, mode.i, m.uid))} aria-label={monName(m)}><img src={still(m.form, m.shiny)} alt="" width={96} height={96} className="pix" loading="lazy" /></button>)}</div>}
          {mode.k === 'look' && <div className="rm-looks">{Object.entries(LOOKS[mode.of]).map(([id, key]) => { const open = isOpen(key, life), on = seen.look[mode.of] === id; return <button key={id} type="button" disabled={!open} aria-pressed={on} className={on ? 'on' : ''} onClick={() => say({ ...pinned(draft, seen), look: { ...draft.look, [mode.of]: id } })}><Swatch of={mode.of} id={id} plan={plan} open={open} /><b>{open ? LOOK_NAME[id] : key!.words}</b>{!open && key!.need > 1 && <small>{key!.have(life).toLocaleString('en-IN')} of {key!.need.toLocaleString('en-IN')}</small>}</button> })}</div>}
        </Drawer>
      )}
    </div>
  )
}
const titleOf = (m: NonNullable<Mode>, s: ReturnType<typeof arranged>): string => (m.k === 'thing' ? s.at[m.spot]?.name ?? '' : m.k === 'mon' ? (s.mons[m.i] ? monName(s.mons[m.i]!) : '') : m.k === 'pick' ? s.at[m.spot]?.name ?? SPOT_NAME[m.spot] : m.k === 'who' ? (s.mons[m.i] ? monName(s.mons[m.i]!) : 'Who comes in?') : m.k === 'look' ? LOOK_WORD[m.of] : '')

function Drawer({ title, onClose, children, refer }: { title: string; onClose: () => void; children: ReactNode; refer: React.Ref<HTMLElement> }) {
  return <section className="rm-drawer" ref={refer} aria-label={title}><header><h2>{title}</h2><button type="button" className="x24" onClick={() => { play('tap'); onClose() }} aria-label="Close">✕</button></header>{children}</section>
}
/** What a keepsake is: when, what for, who was there, and where it stands. */
export function Card({ o, where, game, nav, children }: { o: Own; where: string; game: Game; nav: Nav; children?: ReactNode }) {
  const all = [game.partner, ...game.queue, ...game.graduates], who = o.with.flatMap((u) => all.find((m) => m.uid === u) ?? [])
  return (
    <div className="rm-card">
      <span className="rm-art"><Thing o={o} k={4} /></span>
      <div>
        <time dateTime={o.day}>{day(o.day)}</time><p>{o.text}</p>
        {who.length > 0 && <div className="rm-with">{who.map((m) => <button key={m.uid} type="button" onClick={() => nav.open({ k: 'mon', uid: m.uid })}><img src={still(m.form, m.shiny)} alt="" width={48} height={48} className="pix" />{monName(m)}</button>)}</div>}
        <p className="rm-where">{where}</p>
        {children && <div className="rm-do">{children}</div>}
      </div>
    </div>
  )
}
/** A little picture of a look: the view itself, the rug itself, the lamp lit. */
function Swatch({ of, id, plan, open }: { of: LookKind; id: string; plan: Plan; open: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const g = ref.current!.getContext('2d')!, r = brush(g); g.clearRect(0, 0, 52, 36)
    if (of === 'view') { r(0, 0, 52, 36, '#4e2a40'); g.save(); g.beginPath(); g.rect(2, 2, 48, 32); g.clip(); g.translate(2, 2); outside(g, id, Math.max(60, plan.win.w), Math.max(56, plan.win.h), 0); g.restore(); r(25, 2, 2, 32, '#8f4c42') }
    else if (of === 'rug') { r(0, 0, 52, 36, '#99523f'); for (let y = 0; y < 36; y += 7) r(0, y, 52, 1, '#c77a55'); rug(r, id, 26, 18, 21, 13) }
    else { r(0, 0, 52, 36, '#5d3047'); for (let y = 0; y < 36; y += 9) r(0, y, 52, 1, '#8a4b56'); for (const [a, k] of [[0.2, 24], [0.25, 16], [0.3, 11]]) { g.globalAlpha = a; disc(r, 26, 18, k, Math.min(17, k), LAMPS[id].glow) } g.globalAlpha = 1; r(26, 0, 1, 6, '#291c33'); lantern(r, 26, 26, id) }
    if (!open) { g.globalAlpha = 0.72; r(0, 0, 52, 36, '#241634'); g.globalAlpha = 1 }
  }, [of, id, open, plan])
  return <canvas ref={ref} width={52} height={36} aria-hidden />
}
