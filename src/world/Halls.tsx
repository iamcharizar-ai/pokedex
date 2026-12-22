// The Pike and the Pyramid: halls you walk through. Three ways on, what little is known of each, your three as the last room left them, and (in the Pyramid)
// what you have found. Every way taken is a row in the ledger, so a hall can be left standing for a week and gone on with from another phone.
import { useEffect, useRef, useState } from 'react'
import { ARENA_PRIZES, ARENAS, brainOf, hallTier, isLegend, prepared, prizeOf, ROUNDS, type ArenaId } from '../../core/arena.ts'
import type { Entrant } from '../../core/battle.ts'
import { statusName } from '../../core/battle.ts'
import { applyFind, ARENA_WAY, doorsOf, FINDS, HINTS, PACK_MAX, POT_KEPT, WAY_IDS, WAYS, type Find, type Hint } from '../../core/halls.ts'
import { itemName, manyOf } from '../../core/economy.ts'
import type { Game } from '../../core/fold.ts'
import type { TripLog } from '../../core/trips.ts'
import { ItemIcon } from '../Item.tsx'
import { play } from '../lib/sfx.ts'
import { useItem } from '../lib/store.ts'
import { Hp, TopLine } from './bits.tsx'
import { Card, Floors, floorWord } from './Frontier.tsx'
import { everyone, keepTrip, levelled, monOf, roomTrip, squadOf } from './outing.ts'
import { paintPike, paintPyramid } from './hallart.ts'
import { Scene } from './Scene.tsx'
import { still } from '../lib/art.ts'
import { nameFor } from './care.ts'
import type { Nav } from './Shell.tsx'

/** What a room with nobody in it did, said once you are through it. */
const ROOM_SAID: Record<string, [string, string]> = {
  rest: ['A warm room', 'Somebody left the fire lit. Everyone gets half their strength back.'], ail: ['Spores!', 'It gets into everyone’s lungs. The first in line takes the worst of it.'],
  gift: ['Coins in the dust', 'Nobody has been here for a long time.'], skip: ['A way round', 'The passage comes out one hall further on.'],
}
export function Roam({ game, id, nav }: { game: Game; id: ArenaId; nav: Nav }) {
  const a = ARENAS[id], s = game.trips.arena[id], fresh = s.round === 0, last = s.round === ROUNDS - 1, pike = id === 'pike', bank = game.trips.bank, tier = hallTier(s)
  const [mine, setMine] = useState<string[]>(() => { let legend = false; return [...squadOf(game), ...everyone(game).sort((x, y) => y.xp - x.xp).map((m) => m.uid)].filter((u, i, all) => all.indexOf(u) === i).filter((u) => { const l = isLegend(monOf(game, u)!.form); if (l && legend) return false; legend ||= l; return true }).slice(0, 3) })
  const [slot, setSlot] = useState<number | null>(null), [way, setWay] = useState<0 | 1 | 2 | null>(last ? 0 : null), [use, setUse] = useState<[string, string][]>([]), [held, setHeld] = useState<Find | null>(null), [sure, setSure] = useState(false)
  const [order, setOrder] = useState<string[]>([])
  // a new hall: nothing is chosen in it yet
  const at = `${s.run}:${s.round}`, was = useRef(at)
  useEffect(() => { if (was.current === at) return; was.current = at; setWay(s.round === ROUNDS - 1 ? 0 : null); setUse([]); setHeld(null); setSure(false); setSlot(null) }, [at])
  const now = s.squad ? prepared(s, use) ?? { squad: s.squad, pack: s.pack ?? [] } : null
  const base: Entrant[] = now ? now.squad : mine.map((u) => levelled(monOf(game, u)!))
  const squad = order.length === 3 && order.every((u) => base.some((e) => e.uid === u)) ? order.map((u) => base.find((e) => e.uid === u)!) : [...base].sort((x, y) => Number(y.hp !== 0) - Number(x.hp !== 0))
  const legends = squad.filter((e) => isLegend(e.form)).length, doors = pike && !last ? doorsOf(s.run, s.round) : null
  // the room just left, if it had nobody in it
  const before = game.trips.log.at(-1), said: TripLog | null = before?.arena?.id === id && before.how === 'found' && before.arena.run === s.run && before.arena.round < s.round ? before : null
  const can = way !== null && legends <= 1 && (!fresh || bank > 0) && squad[0]?.hp !== 0
  const go = () => {
    if (!can) return
    const trip = roomTrip(game, id, squad, way!, use)
    setSlot(null); setHeld(null); setOrder([])
    if (trip.foes.length) { keepTrip(trip); play('throw'); nav.open({ k: 'battle', trip }); return }
    play('click'); useItem('', '', 'trip', JSON.stringify(trip))
  }
  const out = () => { if (!sure) { setSure(true); play('tap'); return } const t = roomTrip(game, id, squad, 0); useItem('', '', 'trip', JSON.stringify({ ...t, foes: [], acts: ['out'] })); play('collect'); setSure(false) }
  const lead = (uid: string) => { const x = squad.find((e) => e.uid === uid)!; if (x.hp === 0) return; setOrder([uid, ...squad.filter((e) => e.uid !== uid).map((e) => e.uid)]); play('click') }
  const tap = (e: Entrant, i: number) => {
    if (held) { if (applyFind(e, held)) { setUse([...use, [held, e.uid]]); play('feed') } else play('thud'); setHeld(null); return }
    if (fresh) { setSlot(slot === i ? null : i); play('tap') } else lead(e.uid)
  }
  const word = floorWord(id), prize = ARENA_PRIZES.find((p) => s.best < p.at), pack = now?.pack ?? []
  return (
    <div className={`room arena24 roam a-${id}`}>
      <TopLine title={a.name} sub={fresh ? (tier ? 'For gold' : `Best ${s.best} of ${ROUNDS}`) : `${word} ${s.round + 1} of ${ROUNDS}`} onBack={nav.back} dark><Floors won={s.round} now={s.round} /></TopLine>
      <Scene className="roam-hall" keyed={`${at}${way}`} paint={(g, w, h, t) => (pike ? paintPike(g, w, h, t, s.round, way, doors?.map((d) => d.hint) ?? null) : paintPyramid(g, w, h, t, s.round, way, last))}>
        {({ w, h, k }) => (
          <>
            {last ? <img src={`/battle-art/brain-${brainOf(id).toLowerCase()}.png`} alt={brainOf(id)} className="roam-brain pix" /> : ARENA_WAY.map((x, i) => (
              <button key={i} type="button" className={`way24 ${way === i ? 'on' : ''}`} aria-pressed={way === i} style={{ left: w * k * x, top: h * k * 0.3, width: w * k * 0.29, height: h * k * 0.56 }} onClick={() => { setWay(i as 0 | 1 | 2); play('tap') }} aria-label={doors ? HINTS[doors[i].hint].name : WAYS[WAY_IDS[i]].name}><b>{doors ? HINTS[doors[i].hint].name : WAYS[WAY_IDS[i]].name}</b></button>
            ))}
            {said && way === null && <div className="roam-said" role="status"><b>{ROOM_SAID[said.arena!.room!]?.[0]}</b><span>{ROOM_SAID[said.arena!.room!]?.[1]}{said.coins ? ` +${said.coins}` : ''}</span></div>}
            {last && <p className="arena-who">{brainOf(id)}, the Frontier Brain</p>}
          </>
        )}
      </Scene>
      <div className="gym-panel arena-panel roam-panel">
        <p className="arena-say">{held ? `Who gets the ${FINDS[held].name}?` : last ? `${brainOf(id)} is through here, with three.` : way === null ? (pike ? 'Which door?' : 'Which way down?') : doors ? HINTS[doors[way].hint].line : `${WAYS[WAY_IDS[way]].line} Adds ${WAYS[WAY_IDS[way]].pay} to the pot.`}{legends > 1 ? ' Only one legend may come.' : ''}</p>
        <div className="cards">{squad.map((e, i) => <Card game={game} key={e.uid} e={e} on={slot === i} dim={e.hp === 0 && held !== 'tonic'} tag={i === 0 ? 'First' : undefined} onClick={() => tap(e, i)} below={fresh ? undefined : <span className="worn"><Hp hp={Math.round((e.hp ?? 1) * 100)} max={100} />{e.st && <i className={`st st-${e.st}`}>{statusName(e.st)}</i>}{e.hp === 0 && <i className="st">out</i>}</span>} />)}</div>
        {fresh && slot !== null && <div className="squad-pick" data-noswipe>{everyone(game).sort((x, y) => y.xp - x.xp).map((m) => <button key={m.uid} type="button" className={mine.includes(m.uid) ? 'in' : ''} aria-label={nameFor(m)} onClick={() => { const n = [...mine], w = n.indexOf(m.uid); if (w >= 0) n[w] = n[slot]; n[slot] = m.uid; setMine(n); setSlot(null); play('click') }}><img src={still(m.form, m.shiny)} alt="" width={64} height={64} className="pix" loading="lazy" /></button>)}</div>}
        {!pike && !fresh && <div className="pack24"><span className="pot" aria-label={`${s.pot ?? 0} coins in the pot`}><ItemIcon id="coin" size={24} />{s.pot ?? 0}</span>
          {Array.from({ length: PACK_MAX }, (_, i) => pack[i] ? <button key={i} type="button" aria-pressed={held === pack[i]} onClick={() => { setHeld(held === pack[i] ? null : pack[i]); play('tap') }} aria-label={`${FINDS[pack[i]].name}. ${FINDS[pack[i]].line}`} title={FINDS[pack[i]].line}><img src={`/sprites/items/${FINDS[pack[i]].icon}.png`} alt="" width={32} height={32} className="pix" /></button> : <i key={i} />)}
          <button type="button" className="mini out" onClick={out}>{sure ? `Out with ${s.pot ?? 0}?` : 'Climb out'}</button></div>}
        {held && <p className="roam-find">{FINDS[held].line}</p>}
        {fresh && prize && slot === null && <p className="arena-prize"><ItemIcon id={prizeOf(id, prize)[0][0]} size={24} /><span>{pike ? 'Nobody is healed between halls.' : `Fall, and ${Math.round(POT_KEPT * 100)}% of the pot is lost.`} {prize.at} in a run, once: {prizeOf(id, prize).map(([i, n]) => n > 1 ? manyOf(n, i) : itemName(i)).join(', ')}</span></p>}
        <button type="button" className="big b-red" disabled={!can} onClick={go}><b>{fresh && bank < 1 ? 'No trips left today' : last ? `Face ${brainOf(id)}` : way === null ? (pike ? 'Choose a door' : 'Choose a way') : pike ? 'Open it' : 'Go down'}</b><small>{fresh ? (bank < 1 ? 'Walk 5,000 steps or finish a pillar' : `Uses 1 of ${bank} trips, for the whole run`) : 'Stop here and it waits for you'}</small></button>
      </div>
    </div>
  )
}
export type { Hint }
