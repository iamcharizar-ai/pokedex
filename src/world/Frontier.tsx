// The Battle Frontier: two doors you can go through (the Tower and the Factory, core/arena.ts), and one screen for a run behind either. Below the doors, the
// Symbols and the legends' keys that a season of real days earns, as they were.
import { useState } from 'react'
import { DOME_FIGHTS, ARENA_IDS, ARENA_LV, ARENA_PRIZES, arenaFoes, ARENAS, brainOf, isLegend, rentals, ROUNDS, type ArenaId } from '../../core/arena.ts'
import type { Entrant } from '../../core/battle.ts'
import { itemName } from '../../core/economy.ts'
import { nameOf, type Game } from '../../core/fold.ts'
import { leadsOf } from '../../core/trips.ts'
import { FrontierWin, LegendWin } from '../Champion.tsx'
import { ItemIcon } from '../Item.tsx'
import { still } from '../lib/art.ts'
import { play } from '../lib/sfx.ts'
import { TopLine, TypeSign, typesOf } from './bits.tsx'
import { arenaKey, arenaTrip, called, everyone, keepTrip, levelled, monOf, squadOf } from './outing.ts'
import { Place } from './Place.tsx'
import type { Nav } from './Shell.tsx'

const Floors = ({ won, now }: { won: number; now?: number }) => <span className="floors" role="img" aria-label={`${won} of ${ROUNDS} won`}>{Array.from({ length: ROUNDS }, (_, i) => <i key={i} className={`${i < won ? 'won' : ''} ${i === now ? 'now' : ''} ${i === ROUNDS - 1 ? 'top' : ''}`} />)}</span>

export function Frontier({ game, nav }: { game: Game; nav: Nav }) {
  const { trips } = game
  return (
    <div className="room r-frontier">
      <TopLine title="Battle Frontier" sub="Everyone fights at one level here" onBack={nav.back} dark />
      <main className="w-scroll legacy room-in">
        <div className="doors">
          {ARENA_IDS.map((id) => {
            const a = ARENAS[id], s = trips.arena[id], open = trips.badges >= a.badges || s.best > 0 || s.round > 0
            return (
              <button key={id} type="button" className={`door d-${id}`} disabled={!open} onClick={() => nav.open({ k: 'arena', id })}>
                <Place place={a.place} horizon={0.62} seed={id} className="door-view" />
                <span className="door-t"><b>{a.name}</b><small>{!open ? `Opens with ${a.badges} badges. You have ${trips.badges}.` : s.round > 0 ? `Floor ${s.round + 1} is waiting` : a.line}</small>{open && <Floors won={s.round || s.best} now={s.round > 0 ? s.round : undefined} />}</span>
                {s.clears > 0 && <em aria-label={`Cleared ${s.clears} times`}>★{s.clears > 1 && s.clears}</em>}
              </button>
            )
          })}
        </div>
        <FrontierWin game={game} /><LegendWin game={game} />
      </main>
    </div>
  )
}

function Card({ game, e, on, tag, onClick, dim }: { game: Game; e: Entrant; on?: boolean; tag?: string; onClick?: () => void; dim?: boolean }) {
  const m = monOf(game, e.uid), n = m ? called(m, nameOf(e.form)) : nameOf(e.form)
  return <button type="button" className={`acard ${on ? 'on' : ''} ${dim ? 'dim' : ''}`} aria-pressed={on} onClick={onClick} disabled={!onClick} aria-label={`${n}, ${typesOf(e.form).join(' and ')}${tag ? `, ${tag}` : ''}`}><img src={still(e.form, e.shiny)} alt="" width={96} height={96} className="pix" /><b>{n}</b><span>{typesOf(e.form).map((t) => <TypeSign key={t} t={t} small />)}</span>{tag && <em>{tag}</em>}</button>
}

export function Arena({ game, id, nav }: { game: Game; id: ArenaId; nav: Nav }) {
  const a = ARENAS[id], s = game.trips.arena[id], k = arenaKey(game, id), foes = arenaFoes(k), fresh = s.round === 0, dome = id === 'dome', picks = fresh || dome, last = s.round === ROUNDS - 1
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
  const squad: Entrant[] = held ? held.map((e) => (trade && e.uid === swap.out ? trade : e)) : id !== 'factory' ? mine.map((u) => levelled(game, monOf(game, u)!)) : rent.map((u) => shelf.find((e) => e.uid === u)!)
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
  const left = (uid: string): number => (dome ? DOME_FIGHTS - (s.used?.[uid] ?? 0) : 1), after = dome && !last ? arenaFoes({ ...k, round: k.round + 1 }) : null
  const next = ARENA_PRIZES.find((p) => s.best < p.at)
  return (
    <div className={`room arena24 a-${id}`}>
      <TopLine title={a.name} sub={fresh ? `Best ${s.best} of ${ROUNDS}` : `Floor ${s.round + 1} of ${ROUNDS}`} onBack={nav.back} dark><Floors won={s.round} now={s.round} /></TopLine>
      <div className="arena-hall">
        <Place place={a.place} horizon={0.5} seed={`${id}${s.run}${s.round}`}>
          {(v) => { const W = v.w * v.k, H = v.h * v.k, z = H > 250 ? 144 : H > 120 ? 72 : 48; return <>{foes.map((f, i) => { const seen = Boolean(game.dex[f.form]); return <img key={f.uid} src={still(f.form)} alt={seen ? nameOf(f.form) : `Unknown, ${typesOf(f.form)[0]} type`} width={96} height={96} className={`gym-mon pix ${seen ? '' : 'dark'}`} style={{ left: W * [0.18, 0.5, 0.82][i], top: H * 0.62, width: z, height: z }} /> })}{foes.map((f, i) => <span key={`t${f.uid}`} className="arena-t" style={{ left: W * [0.18, 0.5, 0.82][i] }}>{typesOf(f.form).map((t) => <TypeSign key={t} t={t} small />)}</span>)}</> }}
        </Place>
        {last && <img src={`/battle-art/brain-${brainOf(id).toLowerCase()}.png`} alt="" className="arena-brain pix" />}
        <p className="arena-who">{last ? `${brainOf(id)}, the Frontier Brain` : who.name}</p>
      </div>
      <div className="gym-panel arena-panel">
        {id === 'factory' && fresh ? <><p className="arena-say">Rent three. {rent.length < 3 ? `${3 - rent.length} to choose.` : 'The first one chosen leads.'}</p>
          <div className="cards six">{shelf.map((e) => { const at = rent.indexOf(e.uid); return <Card game={game} key={e.uid} e={e} on={at >= 0} tag={at === 0 ? 'First' : undefined} dim={at < 0 && rent.length === 3} onClick={() => { play('tap'); setRent(at >= 0 ? rent.filter((u) => u !== e.uid) : rent.length < 3 ? [...rent, e.uid] : rent) }} /> })}</div></>
          : <><p className="arena-say">{dome ? `Send any three to each round. Nobody can fight more than ${DOME_FIGHTS}.${legends > 1 ? ' Only one legend may come.' : ''}` : fresh ? `They all stand at level ${ARENA_LV}, whatever they are outside.${legends > 1 ? ' Only one legend may come.' : ''}` : id === 'factory' && (swap.out || swap.in) && !trade ? (swap.out ? 'For which of theirs?' : 'For which of yours?') : id === 'factory' ? 'Healed, and one may be traded for one you beat.' : 'Healed. Tap one to send it first.'}</p>
            <div className="cards">{squad.map((e, i) => <Card game={game} key={e.uid} e={e} on={picks ? slot === i : swap.out === e.uid || Boolean(trade && trade.uid === e.uid)} tag={dome ? `${left(e.uid)} left` : i === 0 ? 'First' : undefined} onClick={picks ? () => { play('tap'); setSlot(slot === i ? null : i) } : id === 'factory' ? () => { play('tap'); setSwap(trade ? {} : swap.out === e.uid ? { in: swap.in } : { ...swap, out: e.uid }) } : () => lead(e.uid)} />)}</div>
            {picks && slot !== null && <div className="squad-pick" data-noswipe>{everyone(game).filter((m) => left(m.uid) > 0).sort((x, y) => y.xp - x.xp).map((m) => <button key={m.uid} type="button" className={mine.includes(m.uid) ? 'in' : ''} aria-label={called(m, nameOf(m.form))} onClick={() => { const n = [...mine], was = n.indexOf(m.uid); if (was >= 0) n[was] = n[slot]; n[slot] = m.uid; setMine(n); setSlot(null); play('click') }}><img src={still(m.form, m.shiny)} alt="" width={64} height={64} className="pix" loading="lazy" /></button>)}</div>}
            {id === 'factory' && !fresh && <><p className="arena-say small">You beat</p><div className="cards theirs">{s.offer.map((e) => <Card game={game} key={e.uid} e={e} on={swap.in === e.uid} dim={Boolean(trade && trade.uid !== e.uid)} onClick={() => { play('tap'); setSwap(swap.in === e.uid ? { out: swap.out } : { ...swap, in: e.uid }) }} />)}</div></>}</>}
        {after && slot === null && <p className="dome-next"><span>After them</span>{after.map((f) => <img key={f.uid} src={still(f.form)} alt={game.dex[f.form] ? nameOf(f.form) : `Unknown, ${typesOf(f.form)[0]} type`} width={56} height={56} className={`pix ${game.dex[f.form] ? '' : 'dim'}`} />)}</p>}
        {fresh && next && slot === null && !dome && <p className="arena-prize"><ItemIcon id={next.items[0][0]} size={24} /><span>{next.at} in a row, once: {next.items.map(([i, n]) => `${n > 1 ? `${n} × ` : ''}${itemName(i)}`).join(', ')} and {next.gems} gems</span></p>}
        <button type="button" className="big b-red" disabled={!can} onClick={go}><b>{fresh && bank < 1 ? 'No trips left today' : fresh ? 'Go in' : last ? `Face ${brainOf(id)}` : `Floor ${s.round + 1}`}</b><small>{fresh ? (bank < 1 ? 'Walk 5,000 steps or finish a pillar' : `Uses 1 of ${bank} trips, for the whole run`) : 'Stop here and it waits for you'}</small></button>
      </div>
    </div>
  )
}
