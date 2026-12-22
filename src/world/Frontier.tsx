// The Battle Frontier: an island with seven halls on it (core/arena.ts, core/halls.ts), and one screen for a run in the five that are fights one after another.
// The Pike and the Pyramid have their own (Halls.tsx). Below the island, the
// Symbols and the legends' keys that a season of real days earns (Symbols.tsx).
import { type ReactNode, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { DOME_FIGHTS, ARENA_IDS, ARENA_LV, ARENA_PRIZES, arenaFoes, ARENAS, brainOf, hallTier, isLegend, prizeOf, rentals, roams, ROUNDS, trophyOf, type ArenaId } from '../../core/arena.ts'
import { MOODS } from '../../core/halls.ts'
import type { Entrant } from '../../core/battle.ts'
import { itemName } from '../../core/economy.ts'
import { nameOf, type Game } from '../../core/fold.ts'
import { leadsOf } from '../../core/trips.ts'
import { ItemIcon } from '../Item.tsx'
import { still } from '../lib/art.ts'
import { play } from '../lib/sfx.ts'
import { useBoxes } from '../Fit.tsx'
import { hallScenery, STAND_Y, STANDS } from './scenes/halls.ts'
import { TopLine, TypeSign, typesOf } from './bits.tsx'
import { arenaKey, arenaTrip, called, everyone, keepTrip, levelled, monOf, squadOf, temper } from './outing.ts'
import { Place } from './Place.tsx'
import { Symbols } from './Symbols.tsx'
import { Roam } from './Halls.tsx'
import { HALL_AT, ISLE_H, ISLE_W, paintIsle, type HallState } from './isle.ts'
import { useClock } from '../screens/Sky.tsx'
import { nightAt } from './Nursery.tsx'
import type { Nav } from './Shell.tsx'

export const Floors = ({ won, now }: { won: number; now?: number }) => <span className="floors" role="img" aria-label={`${won} of ${ROUNDS} won`}>{Array.from({ length: ROUNDS }, (_, i) => <i key={i} className={`${i < won ? 'won' : ''} ${i === now ? 'now' : ''} ${i === ROUNDS - 1 ? 'top' : ''}`} />)}</span>
const SHORT: Record<ArenaId, string> = { tower: 'Tower', factory: 'Factory', dome: 'Dome', arena: 'Arena', palace: 'Palace', pike: 'Pike', pyramid: 'Pyramid' }
/** How each is played, in one breath. */
const HOW: Record<ArenaId, string> = {
  tower: 'Your three, the same three, seven floors.', factory: 'Rent three of six. Win, and you may trade one for one you beat.', dome: 'You see who is next. Send any three, but nobody more than four times.',
  arena: 'Three turns to a pair. Still standing? The judges choose. No switching.', palace: 'You ask for an attack, for care or for a trick. Each answers by its temper.', pike: 'Three doors in every hall, and a hint at each. Nobody is healed on the way.', pyramid: 'One team, seven floors down, and what you find. Climb out with it, or go on.',
}
const FLOOR: Partial<Record<ArenaId, string>> = { pike: 'Hall', arena: 'Bout', dome: 'Round' }
export const floorWord = (id: ArenaId): string => FLOOR[id] ?? 'Floor'
const isOpen = (game: Game, id: ArenaId): boolean => { const s = game.trips.arena[id]; return game.trips.badges >= ARENAS[id].badges || s.best > 0 || s.round > 0 }

export function Frontier({ game, nav }: { game: Game; nav: Nav }) {
  const { trips } = game, dark = nightAt(useClock())
  const at = Object.fromEntries(ARENA_IDS.map((id) => { const s = trips.arena[id]; return [id, { open: isOpen(game, id), best: s.best, trophy: trophyOf(s), waiting: s.round > 0 }] })) as Record<ArenaId, HallState>
  // it opens on the run you left, else the last hall you may enter and have not won
  const [sel, setSel] = useState<ArenaId>(() => ARENA_IDS.find((id) => at[id].waiting) ?? ARENA_IDS.find((id) => at[id].open && !at[id].trophy) ?? 'tower')
  const a = ARENAS[sel], s = trips.arena[sel], here = at[sel], won = ARENA_IDS.filter((id) => at[id].trophy).length, next = ARENA_PRIZES.find((p) => s.best < p.at)
  return (
    <div className="room r-frontier">
      <TopLine title="Battle Frontier" sub={won ? `${won} of ${ARENA_IDS.length} halls won` : 'Everyone fights at one level here'} onBack={nav.back} dark />
      <main className="w-scroll legacy room-in isle-page">
        <Isle at={at} dark={dark} sel={sel} onPick={(id) => { setSel(id); play('tap') }} />
        <section className="hall-card" aria-live="polite">
          <img src={`/battle-art/brain-${brainOf(sel).toLowerCase()}.png`} alt="" width={80} height={80} className={`pix hall-brain ${here.trophy ? '' : 'unmet'}`} />
          <div className="hall-t"><h2>{a.name}{here.trophy && <i className={`cup ${here.trophy}`} role="img" aria-label={`${here.trophy} trophy`} />}</h2><p>{HOW[sel]}</p></div>
          <div className="hall-b"><Floors won={s.round || s.best} now={s.round > 0 ? s.round : undefined} />
            <small>{!here.open ? `${a.badges - trips.badges} more ${a.badges - trips.badges === 1 ? 'badge' : 'badges'}` : s.round > 0 ? `${floorWord(sel)} ${s.round + 1} is next` : here.trophy === 'gold' ? `Won ${s.clears} times` : here.trophy === 'silver' ? 'Now for gold: they are all stronger' : s.best > 0 ? `Best: ${s.best}` : 'Not tried yet'}</small></div>
          {next && here.open && s.round === 0 && <p className="hall-prize"><ItemIcon id={prizeOf(sel, next)[0][0]} size={24} />{next.at} in a run, once: {prizeOf(sel, next).map(([i, n]) => `${n > 1 ? `${n} × ` : ''}${itemName(i)}`).join(', ')} and {next.gems} gems</p>}
          <button type="button" className="big b-red" disabled={!here.open} onClick={() => nav.open({ k: 'arena', id: sel })}><b>{!here.open ? `Opens with ${a.badges} badges` : s.round > 0 ? 'Go on with the run' : `To the ${SHORT[sel]}`}</b>{!here.open && <small>You have {trips.badges}</small>}</button>
        </section>
        <Symbols game={game} nav={nav} />
      </main>
    </div>
  )
}
/** The island, and seven places on it to press. */
function Isle({ at, dark, sel, onPick }: { at: Record<ArenaId, HallState>; dark: number; sel: ArenaId; onPick: (id: ArenaId) => void }) {
  const box = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null), [k, setK] = useState(2.8), key = JSON.stringify([at, dark]), now = useRef(at)
  now.current = at
  useLayoutEffect(() => { const el = box.current; if (!el) return; const read = () => setK(Math.min(el.clientWidth / ISLE_W, 4)); read(); const ro = new ResizeObserver(read); ro.observe(el); return () => ro.disconnect() }, [])
  useEffect(() => {
    const g = canvas.current?.getContext('2d'); if (!g) return
    let id = 0, last = -1e9, t = 0
    paintIsle(g, t, dark, now.current)
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const tick = (ms: number) => { id = requestAnimationFrame(tick); if (document.hidden || ms - last < 125) return; last = ms; paintIsle(g, ++t, dark, now.current) }
    id = requestAnimationFrame(tick); return () => cancelAnimationFrame(id)
  }, [key])
  return (
    <div className="isle" ref={box}>
      <div style={{ width: ISLE_W * k, height: ISLE_H * k }}>
        <canvas ref={canvas} width={ISLE_W} height={ISLE_H} aria-hidden />
        {ARENA_IDS.map((id) => { const [x, y] = HALL_AT[id], s = at[id]; return <button key={id} type="button" className={`hall h-${id} ${sel === id ? 'on' : ''} ${s.open ? '' : 'shut'}`} aria-pressed={sel === id} style={{ left: x * k, top: (y + 5) * k, width: 40 * k, height: 40 * k }} onClick={() => onPick(id)} aria-label={`${ARENAS[id].name}${s.open ? '' : ', not open yet'}${s.waiting ? ', a run is waiting' : ''}${s.trophy ? `, ${s.trophy} trophy` : ''}`}><b>{SHORT[id]}</b></button> })}
      </div>
    </div>
  )
}

export function Card({ game, e, on, tag, onClick, dim, below }: { game: Game; e: Entrant; on?: boolean; tag?: string; below?: ReactNode; onClick?: () => void; dim?: boolean }) {
  const m = monOf(game, e.uid), n = m ? called(m, nameOf(e.form)) : nameOf(e.form)
  return <button type="button" className={`acard ${on ? 'on' : ''} ${dim ? 'dim' : ''}`} aria-pressed={on} onClick={onClick} disabled={!onClick} aria-label={`${n}, ${typesOf(e.form).join(' and ')}${tag ? `, ${tag}` : ''}`}><img src={still(e.form, e.shiny)} alt="" width={96} height={96} className="pix" /><b>{n}</b><span>{typesOf(e.form).map((t) => <TypeSign key={t} t={t} small />)}</span>{below}{tag && <em>{tag}</em>}</button>
}

export function Arena({ game, id, nav }: { game: Game; id: ArenaId; nav: Nav }) { return roams(id) ? <Roam game={game} id={id} nav={nav} /> : <Bouts game={game} id={id} nav={nav} /> }
function Bouts({ game, id, nav }: { game: Game; id: ArenaId; nav: Nav }) {
  const a = ARENAS[id], s = game.trips.arena[id], k = arenaKey(game, id), tier = hallTier(s), foes = arenaFoes(k, tier), word = floorWord(id), fresh = s.round === 0, dome = id === 'dome', picks = fresh || dome, last = s.round === ROUNDS - 1
  const boxes = useBoxes()
  const who = leadsOf(a.place, arenaTrip(game, id, []).n, { regions: 9, badges: 0, own: () => false, best: 1 })[0].trainer!
  const [mine, setMine] = useState<string[]>(() => { let legend = false; const rest = (u: string) => !dome || DOME_FIGHTS - (s.used?.[u] ?? 0) > 0; return [...squadOf(game), ...everyone(game).sort((x, y) => y.xp - x.xp).map((m) => m.uid)].filter((u, i, all) => all.indexOf(u) === i && rest(u)).filter((u) => { const l = isLegend(monOf(game, u)!.form); if (l && legend) return false; legend ||= l; return true }).slice(0, 3) })
  const shelf = rentals(s.run)
  const [rent, setRent] = useState<string[]>([])
  /** after a win: who leads, and (Factory) who is traded for whom */
  const [order, setOrder] = useState<string[]>(() => s.squad?.map((e) => e.uid) ?? [])
  const [swap, setSwap] = useState<{ out?: string; in?: string }>({})
  const [slot, setSlot] = useState<number | null>(null)
  const held = dome ? null : s.squad && order.length === 3 && order.every((u) => s.squad!.some((e) => e.uid === u)) ? order.map((u) => s.squad!.find((e) => e.uid === u)!) : s.squad
  const trade = swap.out && swap.in ? s.offer.find((e) => e.uid === swap.in) : undefined
  const squad: Entrant[] = held ? held.map((e) => (trade && e.uid === swap.out ? trade : e)) : id !== 'factory' ? mine.map((u) => { const m = monOf(game, u)!; return { ...levelled(m), ...(id === 'palace' ? { mood: temper(m) } : {}) } }) : rent.map((u) => shelf.find((e) => e.uid === u)!)
  const legends = squad.filter((e) => isLegend(e.form)).length, bank = game.trips.bank
  const can = squad.length === 3 && legends <= 1 && (!fresh || bank > 0) && !(swap.out || swap.in) === !trade
  const lead = (uid: string) => { const at = squad.findIndex((e) => e.uid === uid); if (at > 0) { const u = squad.map((e) => e.uid); u.splice(at, 1); if (held && !trade) setOrder([uid, ...u]); play('click') } }
  const go = () => {
    if (!can) return
    const trip = arenaTrip(game, id, squad)
    keepTrip(trip); play('throw')
    setSwap({}); setRent([]); setOrder([]); setSlot(null)
    nav.open({ k: 'battle', trip })
  }
  /** Dome: rounds each has left in it. */
  const left = (uid: string): number => (dome ? DOME_FIGHTS - (s.used?.[uid] ?? 0) : 1), after = dome && !last ? arenaFoes({ ...k, round: k.round + 1 }, tier) : null
  const next = ARENA_PRIZES.find((p) => s.best < p.at)
  return (
    <div className={`room arena24 a-${id}`}>
      <TopLine title={a.name} sub={fresh ? tier ? 'For gold' : `Best ${s.best} of ${ROUNDS}` : `${word} ${s.round + 1} of ${ROUNDS}`} onBack={nav.back} dark><Floors won={s.round} now={s.round} /></TopLine>
      <div className="arena-hall">
        <Place place={a.place} horizon={0.5} scenery={hallScenery(id, s.round)}>
          {(v) => {
            // each stands on its own plinth (scenes/halls.ts), by the feet it is drawn with and not by the edge of its picture
            const W = v.w * v.k, H = v.h * v.k, z = H > 300 ? 144 : H > 190 ? 96 : H > 120 ? 72 : 48
            return <>{foes.map((f, i) => { const seen = Boolean(game.dex[f.form]), [l, , r, b] = boxes?.[f.form] ?? [0, 0, 96, 88]; return <img key={f.uid} src={still(f.form)} alt={seen ? nameOf(f.form) : `Unknown, ${typesOf(f.form)[0]} type`} width={96} height={96} className={`gym-mon pix ${seen ? '' : 'dark'}`} style={{ left: Math.round(W * STANDS[i] - ((l + r) / 192) * z), top: Math.round(H * STAND_Y + 3 - (b / 96) * z), width: z, height: z }} /> })}{foes.map((f, i) => <span key={`t${f.uid}`} className="arena-t" style={{ left: W * STANDS[i], bottom: H < 140 ? 1 : undefined }}>{typesOf(f.form).map((t) => <TypeSign key={t} t={t} small />)}</span>)}</>
          }}
        </Place>
        {last && <img src={`/battle-art/brain-${brainOf(id).toLowerCase()}.png`} alt="" className="arena-brain pix" />}
        <p className="arena-who">{last ? `${brainOf(id)}, the Frontier Brain` : who.name}</p>
      </div>
      <div className="gym-panel arena-panel">
        {id === 'factory' && fresh ? <><p className="arena-say">Rent three. {rent.length < 3 ? `${3 - rent.length} to choose.` : 'The first one chosen leads.'}</p>
          <div className="cards six">{shelf.map((e) => { const at = rent.indexOf(e.uid); return <Card game={game} key={e.uid} e={e} on={at >= 0} tag={at === 0 ? 'First' : undefined} dim={at < 0 && rent.length === 3} onClick={() => { play('tap'); setRent(at >= 0 ? rent.filter((u) => u !== e.uid) : rent.length < 3 ? [...rent, e.uid] : rent) }} /> })}</div></>
          : <><p className="arena-say">{dome ? `Send any three to each round. Nobody can fight more than ${DOME_FIGHTS}.${legends > 1 ? ' Only one legend may come.' : ''}` : fresh ? `${id === 'arena' ? 'They fight in this order: no switching, three turns to a pair.' : id === 'palace' ? 'You will not choose their moves. Bring tempers you can work with.' : `They all stand at level ${ARENA_LV}, whatever they are outside.`}${legends > 1 ? ' Only one legend may come.' : ''}` : id === 'factory' && (swap.out || swap.in) && !trade ? (swap.out ? 'For which of theirs?' : 'For which of yours?') : id === 'factory' ? 'Healed, and one may be traded for one you beat.' : 'Healed. Tap one to send it first.'}</p>
            <div className="cards">{squad.map((e, i) => <Card game={game} key={e.uid} e={e} on={picks ? slot === i : swap.out === e.uid || Boolean(trade && trade.uid === e.uid)} tag={dome ? `${left(e.uid)} left` : i === 0 ? 'First' : undefined} below={e.mood && <small className={`mood m-${e.mood}`} title={MOODS[e.mood].line}>{MOODS[e.mood].name}</small>} onClick={picks ? () => { play('tap'); setSlot(slot === i ? null : i) } : id === 'factory' ? () => { play('tap'); setSwap(trade ? {} : swap.out === e.uid ? { in: swap.in } : { ...swap, out: e.uid }) } : () => lead(e.uid)} />)}</div>
            {picks && slot !== null && <div className="squad-pick" data-noswipe>{everyone(game).filter((m) => left(m.uid) > 0).sort((x, y) => y.xp - x.xp).map((m) => <button key={m.uid} type="button" className={mine.includes(m.uid) ? 'in' : ''} aria-label={called(m, nameOf(m.form))} onClick={() => { const n = [...mine], was = n.indexOf(m.uid); if (was >= 0) n[was] = n[slot]; n[slot] = m.uid; setMine(n); setSlot(null); play('click') }}><img src={still(m.form, m.shiny)} alt="" width={64} height={64} className="pix" loading="lazy" />{id === 'palace' && <small className={`mood m-${temper(m)}`}>{MOODS[temper(m)].name}</small>}</button>)}</div>}
            {id === 'factory' && !fresh && <><p className="arena-say small">You beat</p><div className="cards theirs">{s.offer.map((e) => <Card game={game} key={e.uid} e={e} on={swap.in === e.uid} dim={Boolean(trade && trade.uid !== e.uid)} onClick={() => { play('tap'); setSwap(swap.in === e.uid ? { out: swap.out } : { ...swap, in: e.uid }) }} />)}</div></>}</>}
        {after && slot === null && <p className="dome-next"><span>After them</span>{after.map((f) => <img key={f.uid} src={still(f.form)} alt={game.dex[f.form] ? nameOf(f.form) : `Unknown, ${typesOf(f.form)[0]} type`} width={56} height={56} className={`pix ${game.dex[f.form] ? '' : 'dim'}`} />)}</p>}
        {fresh && next && slot === null && !dome && <p className="arena-prize"><ItemIcon id={prizeOf(id, next)[0][0]} size={24} /><span>{next.at} in a row, once: {prizeOf(id, next).map(([i, n]) => `${n > 1 ? `${n} × ` : ''}${itemName(i)}`).join(', ')} and {next.gems} gems</span></p>}
        <button type="button" className="big b-red" disabled={!can} onClick={go}><b>{fresh && bank < 1 ? 'No trips left today' : fresh ? 'Go in' : last ? `Face ${brainOf(id)}` : `${word} ${s.round + 1}`}</b><small>{fresh ? (bank < 1 ? 'Walk 5,000 steps or finish a pillar' : `Uses 1 of ${bank} trips, for the whole run`) : 'Stop here and it waits for you'}</small></button>
      </div>
    </div>
  )
}
