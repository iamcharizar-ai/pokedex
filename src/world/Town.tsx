// A town: one street at the hour it is. Every house is a door to somewhere, and somebody in the road would like a favour.
import { useState } from 'react'
import { itemName } from '../../core/economy.ts'
import type { Game } from '../../core/fold.ts'
import { FRIEND_AT, favourId, TOWNS, type Favour, type Service, type TownId } from '../../core/towns.ts'
import { ROUTES } from '../../core/trips.ts'
import { useClock } from '../screens/Sky.tsx'
import { ItemIcon } from '../Item.tsx'
import { play } from '../lib/sfx.ts'
import { useItem } from '../lib/store.ts'
import { TopLine } from './bits.tsx'
import { nightAt } from './Nursery.tsx'
import { Scene } from './Scene.tsx'
import { HOUSES, paintTown } from './townart.ts'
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
    case 'give': return `It is for a pie. ${f.need} ${itemName(f.item!)}, if your garden can spare them.`
  }
}
const STEP: Record<Favour['kind'], (f: Favour) => string> = { visit: (f) => `${MANY(f.need, 'trip')} to ${ROUTES[f.place!].name}`, win: (f) => `Beat ${MANY(f.need, 'trainer')} on the roads`, bring: (f) => `${MANY(f.need, 'win')} with a ${f.type} type in the fight`, meet: (f) => `Meet ${f.need} wild Pokémon at ${ROUTES[f.place!].name}`, give: (f) => `${f.need} × ${itemName(f.item!)}` }

export function Town({ game, id, nav }: { game: Game; id: TownId; nav: Nav }) {
  const town = TOWNS[id], s = game.trips.towns[id], f = s.now, dark = nightAt(useClock()), [thanked, setThanked] = useState<string | null>(null)
  const have = f?.kind === 'give' ? Math.min(f.need, game.inv[f.item!] ?? 0) : f?.have ?? 0
  const give = () => { if (!f) return; const key = favourId(f); if (useItem('', '', 'favour', key)) { play('collect'); setThanked(key) } }
  return (
    <div className="town24">
      <TopLine title={town.name} sub={s.done ? (s.gift ? 'You are one of them now' : `Helped ${MANY(s.done, 'time')}`) : `By ${ROUTES[town.near].name}`} onBack={nav.back} dark />
      <Scene className="town-street" keyed={`${id}${dark}`} paint={(g, w, h, t) => paintTown(g, id, w, h, t, dark)}>
        {({ w, h, k }) => (
          <>
            {HOUSES[id].map(([room, x, y]) => <button key={room} type="button" className="town-house" style={{ left: w * k * x, top: h * k * y + 4 }} onClick={() => nav.open({ k: 'room', id: room })}><b>{SERVICE[room]}</b></button>)}
            <img src={`/trainers/${town.who.art}.png`} alt="" width={96} height={96} className="pix town-who" style={{ left: w * k * 0.5, top: h * k * (id === 'dewfall' ? 0.72 : 0.92) }} />
            {(f || thanked) && <span className="town-mark" style={{ left: w * k * 0.5, top: h * k * (id === 'dewfall' ? 0.72 : 0.92) - 98 }} aria-hidden>{f && have >= f.need ? '!' : f ? '…' : '♥'}</span>}
          </>
        )}
      </Scene>
      <section className="town-panel" aria-live="polite">
        {f ? (
          <>
            <h2>{town.who.name}</h2>
            <p>{askText(f)}</p>
            <div className="town-ask"><span className="town-need"><i role="meter" aria-label={STEP[f.kind](f)} aria-valuemin={0} aria-valuemax={f.need} aria-valuenow={have}>{Array.from({ length: f.need }, (_, i) => <u key={i} className={i < have ? 'on' : ''} />)}</i><b>{STEP[f.kind](f)}</b></span>
              <span className="town-pay" aria-label={`Thanks: ${f.coins} coins and ${f.items.map(([x, n]) => `${n} ${itemName(x)}`).join(', ')}`}><ItemIcon id="coin" size={24} />{f.coins}{f.items.map(([x, n]) => <span key={x}><ItemIcon id={x} size={24} />{n}</span>)}</span></div>
            {f.kind === 'give' ? <button type="button" className="big b-amber" disabled={have < f.need} onClick={give}><b>{have < f.need ? `You have ${have}` : 'Hand them over'}</b>{have < f.need && <small>Pillars and the garden give berries</small>}</button>
              : <button type="button" className="big b-amber" onClick={() => { if (f.place && game.trips.open.includes(f.place) && game.trips.bank > 0) nav.swap({ k: 'trail', place: f.place }); else { nav.back(); nav.go('map') } }}><b>{f.place && game.trips.bank > 0 ? 'Go there' : 'To the map'}</b></button>}
          </>
        ) : (
          <>
            <h2>{town.who.name}</h2>
            <p>{s.gift && s.gift === s.last ? `Take these. No, take them. ${town.name} does not forget people.` : 'That is all I needed. Thank you! Come by tomorrow, I am sure to think of something.'}</p>
            <p className="town-later">Your thanks are in Collect.{!s.gift && s.done < FRIEND_AT ? ` ${FRIEND_AT - s.done} more and the whole town will know you.` : ''}</p>
          </>
        )}
      </section>
    </div>
  )
}
