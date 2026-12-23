// A town: one street at the hour it is. Every house is a door to somewhere, and somebody in the road would like a favour.
import { Suspense, useState, type CSSProperties } from 'react'
import { manyOf } from '../../core/economy.ts'
import { leaderOf, type Game } from '../../core/fold.ts'
import { FRIEND_AT, favourId, TOWNS, type Favour, type Service, type TownId } from '../../core/towns.ts'
import { ROUTES } from '../../core/trips.ts'
import { useClock } from '../screens/Sky.tsx'
import { lightAt, litFilter } from '../screens/stage.ts'
import { ItemIcon } from '../Item.tsx'
import { play } from '../lib/sfx.ts'
import { useItem } from '../lib/store.ts'
import { nightAt } from './Nursery.tsx'
import { Figure } from './Place.tsx'
import { Scene } from './Scene.tsx'
import { paintTown, planOf, TOWN_K } from './townart.ts'
import { storied } from '../story/first.ts'
import { InTown } from '../story/near.ts'
import type { Nav } from './Shell.tsx'

export const SERVICE: Record<Service, string> = { mart: 'Poké Mart', lab: 'Lab', nursery: 'Nursery', garden: 'Garden', gym: 'Gym', boss: 'Max Den', forge: 'Forge', frontier: 'Frontier Gate' }
const MANY = (n: number, one: string) => `${n} ${n === 1 ? one : `${one}s`}`
/** What is asked, in the words of whoever asks. */
export function askText(f: Favour): string {
  const at = f.place ? ROUTES[f.place].name : ''
  switch (f.kind) {
    case 'visit': if (TOWNS[f.town].near === f.place) return `My knees will not take me out to ${at} any more. Go for me, twice, and tell me what is in flower.`; return ['How are things at %? Nobody has come from there in days. Go and look round, would you?', 'My sister lives out by %. Go past and tell me if her chimney smokes.', 'I am drawing a map and % is a blank on it. Two good looks would do.'][f.i % 3].replace('%', at)
    case 'win': return ['There are trainers all along the roads, and not one of them has lost this week. Do something about that.', 'I bet a good hat on you. Beat two of them out there and I keep it.'][f.i % 2]
    case 'bring': return `I have never seen a ${f.type} type fight. Not properly. Take one with you, win with it, and tell me how it was.`
    case 'meet': return `Something wild has been about at ${at}. Go and meet whoever lives there, and do not mind the teeth.`
    case 'give': return `It is for a pie. ${manyOf(f.need, f.item!)}, if your garden can spare them.`
  }
}
const STEP: Record<Favour['kind'], (f: Favour) => string> = { visit: (f) => `${MANY(f.need, 'trip')} to ${ROUTES[f.place!].name}`, win: (f) => `Beat ${MANY(f.need, 'trainer')} on the roads`, bring: (f) => `${MANY(f.need, 'win')} with a ${f.type} type in the fight`, meet: (f) => `Meet ${f.need} wild Pokémon at ${ROUTES[f.place!].name}`, give: (f) => manyOf(f.need, f.item!) }

/** A house with something in it for you today: a leader who will fight you, or beds that are ripe. */
function waiting(g: Game, room: Service): string | null {
  const L = g.league, garden = g.today.garden
  if (room === 'gym' && leaderOf(L.index, L.slot) && L.fight && !L.waiting && g.trips.bank > 0 && g.trips.best >= (L.level ?? 0) && g.trips.doors?.gym.open !== false && !g.trips.log.some((x) => x.gym && x.day === g.today.day)) return 'the leader is ready for you'
  if (room === 'garden' && (garden?.waterMl ?? 0) > 0 && !garden?.berry) return 'something is ripe'
  return null
}

export function Town({ game, id, nav }: { game: Game; id: TownId; nav: Nav }) {
  const town = TOWNS[id], s = game.trips.towns[id], f = s.now, now = useClock(), dark = nightAt(now), light = lightAt(now), [held, hold] = useState<Service | null>(null)
  const have = f?.kind === 'give' ? Math.min(f.need, game.inv[f.item!] ?? 0) : f?.have ?? 0
  const give = () => { if (!f) return; const key = favourId(f); if (useItem('', '', 'favour', key)) { play('collect') } }
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches, drop = () => hold(null)
  return (
    <div className={`town24 t-${id}`} data-dark={dark > 0.5 || undefined} style={{ ['--lit' as string]: litFilter(light) } as CSSProperties}>
      <Scene className="town-street" k={TOWN_K} keyed={`${id}/${Math.round(dark * 12)}/${Math.round(light.warm * 8)}${still ? held : ''}`} paint={(g, w, h, t) => paintTown(g, id, w, h, t, dark, light.warm, held)}>
        {({ w, h, k }) => {
          const p = planOf(id, w, h)
          return (
            <>
              {p.strays.map((x) => <span key={x.form} className="town-stray" aria-hidden style={{ left: x.x * k, top: x.y * k, ['--walk' as string]: `${x.walk * k}px` } as CSSProperties}><i className="stand-shadow" /><span className="stand-fig"><Figure form={x.form} size={x.size} max={2} /></span></span>)}
              {storied(game) && <Suspense fallback={null}><InTown game={game} town={id} nav={nav} w={w * k} h={h * k} /></Suspense>}
              {p.houses.map((x) => {
                const note = waiting(game, x.room)
                return (
                  <button key={x.room} type="button" className="town-house" style={{ left: x.x * k, top: (x.base - x.tall) * k, width: x.wide * k, height: x.tall * k + 34 }} onClick={() => nav.open({ k: 'room', id: x.room })} onPointerDown={() => hold(x.room)} onPointerUp={drop} onPointerLeave={drop} onPointerCancel={drop}>
                    <b>{SERVICE[x.room]}{note && <><i aria-hidden>!</i><span className="sr-only">, {note}</span></>}</b>
                  </button>
                )
              })}
            </>
          )
        }}
      </Scene>
      <header className="town-top">
        <button type="button" className="w-back" onClick={nav.back} aria-label="Back"><span aria-hidden>‹</span></button>
        <div className="town-sign"><h1>{town.name}</h1><small>{s.done ? (s.gift ? 'You are one of them now' : `Helped ${MANY(s.done, 'time')}`) : `By ${ROUTES[town.near].name}`}</small></div>
      </header>
      <section className="town-panel" aria-live="polite">
        <span className="town-face" aria-hidden><img src={`/trainers/${town.who.art}.png`} alt="" width={160} height={160} className="pix" />{(!f || have >= f.need) && <i>{f ? '!' : '♥'}</i>}</span>
        <div className="town-say">
          <h2>{town.who.name}</h2>
          <p>{f ? askText(f) : s.gift && s.gift === s.last ? `Take these. No, take them. ${town.name} does not forget people.` : 'That is all I needed. Thank you! Come by tomorrow, I am sure to think of something.'}</p>
        </div>
        {f ? (
          <>
            <div className="town-ask"><span className="town-need"><b>{STEP[f.kind](f)}</b><i role="meter" aria-label={STEP[f.kind](f)} aria-valuemin={0} aria-valuemax={f.need} aria-valuenow={have}>{Array.from({ length: f.need }, (_, i) => <u key={i} className={i < have ? 'on' : ''} />)}</i></span>
              <span className="town-pay" aria-label={`Thanks: ${f.coins} coins and ${f.items.map(([x, n]) => manyOf(n, x)).join(', ')}`}><span><ItemIcon id="coin" size={24} />{f.coins}</span>{f.items.map(([x, n]) => <span key={x}><ItemIcon id={x} size={24} />{n}</span>)}</span></div>
            {f.kind === 'give' ? <button type="button" className="big b-amber" disabled={have < f.need} onClick={give}><b>{have < f.need ? `You have ${have}` : 'Hand them over'}</b>{have < f.need && <small>Pillars and the garden give berries</small>}</button>
              : <button type="button" className="big b-amber" onClick={() => { if (f.place && game.trips.open.includes(f.place) && game.trips.bank > 0) nav.swap({ k: 'trail', place: f.place }); else { nav.back(); nav.go('map') } }}><b>{f.place && game.trips.bank > 0 ? 'Go there' : 'To the map'}</b></button>}
          </>
        ) : <p className="town-later">Your thanks are in Collect.{!s.gift && s.done < FRIEND_AT ? ` ${FRIEND_AT - s.done} more and the whole town will know you.` : ''}</p>}
      </section>
    </div>
  )
}
