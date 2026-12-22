// The adventures there are, on your trainer card: which is being played, the ones that rest, and a new one. What each of them is: core/adventure.ts.
import { Scene } from './Scene.tsx'
import { Figure } from './Place.tsx'
import { gate } from './Pass.ts'
import { sunrise } from './sunrise.ts'
import { useEffect, useState } from 'react'
import { roomRow, STARTS } from '../../core/room.ts'
import { FIRST, STARTERS, type Adventure, type Starter } from '../../core/adventure.ts'
import { nameOf } from '../../core/fold.ts'
import { DOORS, doorOf, opensWhen, type Doors } from '../../core/doors.ts'
import type { Nav } from './Shell.tsx'
import { ItemIcon } from '../Item.tsx'
import { fmtDay, still } from '../lib/art.ts'
import { FIXTURE } from '../lib/fixture-boot.ts'
import { play } from '../lib/sfx.ts'
import { beginAdventure, canChoose, lookAt, returnTo, useItem as act, useView } from '../lib/store.ts'
import { EMPTY } from './room.ts'
import { youName, youOf, youPath } from './you.ts'

/** Offered on a fixture, in development, and in a build that says so (VITE_JOURNEY=1). A release without the switch has only the old game. */
export const OFFERED = import.meta.env.VITE_JOURNEY === '1' || import.meta.env.DEV || FIXTURE !== null
const titleOf = (a: Adventure): string => (a.id === FIRST ? 'Your first adventure' : `The one with ${nameOf(a.starter ?? 'charmander')}`)

/** Who you will be in an adventure that has not opened yet. A room is a row of the adventure it is in, so it is written on its first morning, from here. */
const NEXT_KEY = 'pokedex.nextyou.v1'
const willBe = (from: string, you: string | null) => { try { if (you) localStorage.setItem(NEXT_KEY, JSON.stringify({ from, you })); else localStorage.removeItem(NEXT_KEY) } catch { /* it opens with Red, and the dressing room is there */ } }
function useNextYou() {
  const { play: now, game, status } = useView()
  useEffect(() => {
    if (now.resting || status === 'connecting' || !now.save?.starter) return
    let p: { from?: string; you?: string } | null = null
    try { p = JSON.parse(localStorage.getItem(NEXT_KEY) ?? 'null') } catch { /* nobody was chosen */ }
    if (!p?.you || p.from === now.id) return
    willBe('', null)
    if (!game.room) act('', '', 'room', roomRow({ ...EMPTY, you: p.you }))
  }, [now.id, now.resting, status])
}

/** Asked twice: what it does, then who comes along. */
export function BeginNew({ onDone }: { onDone: () => void }) {
  const { play: now, game } = useView(), mine = youOf(game), [who, setWho] = useState<Starter | null>(null), [you, setYou] = useState<string>((STARTS as readonly string[]).includes(mine) ? mine : 'red')
  return (
    <div className="threshold-ask arrival" role="dialog" aria-modal="true" aria-labelledby="new-h">
      <div>
        <h2 id="new-h">{who ? `Begin with ${nameOf(who)}?` : 'A new adventure'}</h2>
        {!who && <p>Who comes with you?</p>}
        <Scene className="arrival-lake" k={2} keyed="dawn" paint={sunrise}>
          {({w,h,k}) => who
            ? <div className="arrival-two"><img key={you} src={youPath(you)} alt="" width={160} height={160} className="pix" draggable={false} /><span><Figure form={who} size={Math.min(96,h*k*0.5)} /></span></div>
            : <div className="arrival-pick">{STARTERS.map((s) => (
              <button key={s} type="button" className={'choose-' + s} onClick={() => { play('tap'); setWho(s) }}>
                <span><Figure form={s} size={Math.min(82, w*k*0.266)} /></span>
                <b>{nameOf(s)}</b>
              </button>
            ))}</div>}
        </Scene>
        {who ? (
          <>
            <div className="arrival-you" role="group" aria-label="Who are you?" data-noswipe>{STARTS.map((id) => <button key={id} type="button" aria-pressed={you === id} aria-label={youName(id)} onClick={() => { play('tap'); setYou(id) }}><img src={youPath(id)} alt="" width={80} height={80} className="pix" draggable={false} /></button>)}</div>
            <ul className="arrival-info"><li>Start tomorrow with one Pokémon and an empty Bag. Unlock places as you play.</li><li>Your current game stays saved. You can return to it later.</li><li>Your real-life records stay intact. Each day counts toward one adventure.</li></ul>
            <button type="button" className="big b-amber" onClick={() => { const from = now.id; if (beginAdventure(who)) { willBe(from, you === 'red' ? null : you); play('level') } onDone() }}><b>Begin tomorrow</b></button>
            <button type="button" className="mini wide" onClick={() => setWho(null)}>Somebody else</button>
          </>
        ) : (
          <>
            <button type="button" className="mini wide" onClick={onDone}>Not now</button>
          </>
        )}
      </div>
    </div>
  )
}
export function Adventures({ nav }: { nav: Nav }) {
  const { play: now, today } = useView(), [asking, setAsking] = useState(false), all = now.all, next = all.opens
  // with nothing but the first, and nothing to offer, there is nothing to say
  if (!OFFERED && all.all.length === 1) return null
  const current = all.all.find((a) => a.spans.some((s) => s.to === null || s.to > today) && a.spans[0].from <= today && a.id !== next?.id)
  return (
    <section className="saves24">
      <h2>Adventures</h2>
      <ul>
        {all.all.map((a) => {
          const playing = now.resting ? false : a.id === now.id, opens = next?.id === a.id
          return (
            <li key={a.id} className={playing ? 'on' : ''}>
              <span className={`tome t-${a.starter ?? 'first'}`} aria-hidden>{a.id === FIRST ? <ItemIcon id="poke-ball" size={48} /> : <img src={still(a.starter ?? 'charmander')} alt="" width={96} height={96} className="pix" />}</span>
              <div>
                <b>{titleOf(a)}</b>
                <small>{opens ? `Opens ${fmtDay(next!.day)}` : playing ? (next ? `Until ${fmtDay(next.day)}` : 'You are here') : 'Resting, as you left it'}</small>
                {opens && current && <button type="button" className="mini" disabled={!canChoose()} onClick={() => { if (returnTo(current.id)) play('click') }}>Stay in this one instead</button>}
                {!opens && !playing && a.spans[0].from <= today && <span className="saves-do">
                  <button type="button" className="mini" onClick={() => { nav.go('home'); lookAt(now.id === a.id ? null : a.id) }}>{now.id === a.id ? 'Stop looking' : 'Look at it'}</button>
                  {!next && <button type="button" className="mini" disabled={!canChoose()} onClick={() => { if (returnTo(a.id)) play('level') }}>Go back tomorrow</button>}
                </span>}
              </div>
            </li>
          )
        })}
      </ul>
      {all.waiting && <p>Your choice is saved here and goes out when you are online.</p>}
      {OFFERED && all.all.length === 1 && !next && !all.waiting && <button type="button" className="mini wide" disabled={!canChoose()} onClick={() => { play('tap'); setAsking(true) }}>Begin a new one beside it</button>}
      {asking && <BeginNew onDone={() => setAsking(false)} />}
    </section>
  )
}
/** Over everything while a resting adventure is looked at. */
export function Resting() {
  const { play: now, today } = useView()
  useNextYou()
  return now.resting ? <aside className="threshold set" role="status"><ItemIcon id="journal" size={48} /><p><b>As you left it on {fmtDay(today)}</b>Nothing moves here while it rests.</p><button type="button" className="mini" onClick={() => { play('tap'); lookAt(null) }}>Back</button></aside> : null
}
/** A place that has not opened yet: what opens it, and how far that is. */
export function Closed({ place, doors, onBack }: { place: string; doors: Doors; onBack: () => void }) {
  const id = doorOf(place), s = id ? doors[id] : null, name = place === 'gate' ? 'Cinder Gate' : place === 'halt' ? 'Redstep Halt' : place === 'garden' ? 'The garden' : place === 'mart' ? 'The Mart' : id ? DOORS[id].name : ''
  return (
    <div className="threshold-ask pass-gate" role="dialog" aria-modal="true" aria-labelledby="shut-h">
      <div>
        <Scene paint={gate} k={2} keyed="gate" className="pass-view" /><h2 id="shut-h">{name}</h2>
        <p style={{ margin: 0, textAlign: 'center' }}>{opensWhen(place)}.{s && s.need > 1 ? ` ${s.have} of ${s.need} so far.` : ''}{s && s.have >= s.need ? ' Come back in the morning.' : ''}</p>
        <button type="button" className="big b-amber" autoFocus onClick={onBack}><b>Back</b></button>
      </div>
    </div>
  )
}
