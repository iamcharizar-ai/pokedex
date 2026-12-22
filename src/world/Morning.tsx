// The first look at the camp in the morning: what the night left, what has moved on since, and one thing from your past. Once a day, one tap to put away.
import { DOORS } from '../../core/doors.ts'
import { useMemo, useState } from 'react'
import { itemName } from '../../core/economy.ts'
import { addDays, type DayFacts } from '../../core/facts.ts'
import { nameOf, type Game } from '../../core/fold.ts'
import type { Night } from '../../core/towns.ts'
import { ROUTES } from '../../core/trips.ts'
import { ItemIcon } from '../Item.tsx'
import { Figure } from './Place.tsx'
import { still } from '../lib/art.ts'
import { play } from '../lib/sfx.ts'
import { nameFor } from './care.ts'
import type { Deed } from './deeds.ts'
import { journalOf, type Entry } from './journal.ts'

/** What the partner did with the night, in one line. */
export function nightText(n: Night, name: string): string {
  switch (n.kind) {
    case 'visitor': return `Somebody came by in the dark: ${nameOf(n.form!)}, a long way from ${ROUTES[n.place!].name}. ${name} watched it go.`
    case 'berry': return `${name} was up before you, and came back with ${n.n === 1 ? 'a berry' : `${n.n} berries`}.`
    case 'coins': return `${name} dug something shiny out from under the tent.`
    case 'ball': return `A ball lay in the wet grass. ${name} has carried it round all morning.`
  }
}
const AGO: [number, string][] = [[365, 'A year ago today'], [182, 'Half a year ago today'], [90, 'Ninety days ago today'], [60, 'Sixty days ago today'], [30, 'Thirty days ago today'], [14, 'Two weeks ago today'], [7, 'A week ago today']]
/** One day to remember, exactly some while ago. Nothing, most mornings. */
export function memoryOf(g: Game, facts: readonly DayFacts[], today: string, deeds: readonly Deed[] = []): { when: string; e: Entry } | null {
  const days = new Map(journalOf(g, facts, deeds).map((d) => [d.day, d.entries]))
  for (const [n, when] of AGO) { const e = days.get(addDays(today, -n))?.find((x) => x.big); if (e) return { when, e } }
  return null
}
export const nightKey = (day: string): string => `night:${day}`

export function Morning({ game, facts, deeds, onDone }: { game: Game; facts: DayFacts[]; deeds: () => Deed[]; onDone: () => void }) {
  const n = game.trips.night!, name = nameFor(game.partner), [out, setOut] = useState(false), past = useMemo(() => memoryOf(game, facts, game.today.day, deeds()), []), egg = game.egg
  // a new adventure: what opened with this morning
  const news = game.moments.flatMap((m) => (m.kind === 'door' && m.day === game.today.day && m.id !== 'dewfall' ? [m.id] : []))
  const got: [string, number][] = [...(n.item ? [[n.item, n.n ?? 1] as [string, number]] : []), ...(n.kind === 'coins' ? [['coin', n.n ?? 0] as [string, number]] : []), ...(n.well ? [[n.well, 1] as [string, number]] : [])]
  const close = () => { if (out) return; play('tap'); setOut(true); window.setTimeout(onDone, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 200) }
  return (
    <div className={`morning ${out ? 'out' : ''}`} role="dialog" aria-label="This morning">
      <div className="morn-sky" aria-hidden><i /><i /><i /></div>
      <section>
        <h2>Good morning</h2>
        <div className="morn-two"><Figure form={game.display} shiny={game.partner.shiny} size={132} still />{n.form && <img src={still(n.form)} alt={nameOf(n.form)} width={96} height={96} className="pix morn-guest" />}</div>
        <p>{nightText(n, name)}</p>
        {got.length > 0 && <div className="morn-got">{got.map(([id, k], i) => <span key={i}><ItemIcon id={id} size={48} /><b>{id === 'coin' ? `+${k}` : `${k} × ${itemName(id)}`}</b></span>)}</div>}
        {n.well && <small className="morn-well">One more for a night well slept.</small>}
        {(egg || past || news.length > 0) && <ul>
          {news.map((id) => <li key={id}><ItemIcon id="town-map" size={32} /><span><b>{DOORS[id].name} is open.</b> {DOORS[id].news}</span></li>)}
          {egg && <li><ItemIcon id={egg.kind} size={32} /><span>{egg.have >= egg.need ? 'The egg is ready.' : egg.have / egg.need > 0.75 ? 'The egg moved in the night.' : 'The egg is keeping warm.'} <b>{Math.round(Math.min(1, egg.have / egg.need) * 100)}% warm</b></span></li>}
          {past && <li><ItemIcon id={past.e.icon} size={32} /><span><b>{past.when}:</b> {past.e.text}</span></li>}
        </ul>}
        <button type="button" className="big b-amber" autoFocus onClick={close}><b>To the camp</b></button>
      </section>
    </div>
  )
}
