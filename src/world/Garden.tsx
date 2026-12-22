// The berry garden behind the camp: five beds that ripen on the days you log water, and a blanket for a picnic on the days you log a meal.
import { useMemo, useRef, useState } from 'react'
import { nameOf, type Game } from '../../core/fold.ts'
import { BERRY_OF, itemName } from '../../core/economy.ts'
import { likesBerry } from '../../core/v22.ts'
import { ItemIcon } from '../Item.tsx'
import { useClock } from '../screens/Sky.tsx'
import { still } from '../lib/art.ts'
import { react } from '../lib/fx.ts'
import { play } from '../lib/sfx.ts'
import { useItem } from '../lib/store.ts'
import { TopLine } from './bits.tsx'
import { bondOf, heartsOf, nameFor } from './care.ts'
import { paintBed, paintGarden, STAGE_WORD } from './homes.ts'
import { nightAt } from './Nursery.tsx'
import { everyone, monOf } from './outing.ts'
import { Figure } from './Place.tsx'
import { gardenStage } from './plants.ts'
import { Scene } from './Scene.tsx'
import type { Nav } from './Shell.tsx'
import { HEART_CAP } from '../../core/rules.ts'

const BEDS: [number, number][] = [[0.2, 0.5], [0.52, 0.46], [0.83, 0.54], [0.34, 0.82], [0.68, 0.84]]
const HUE: Record<string, string> = { 'tamato-berry': '#ff5a3c', 'hondew-berry': '#7ed957', 'kelpsy-berry': '#4f86ff', 'grepa-berry': '#ffd23f', 'qualot-berry': '#ffc27a', 'pomeg-berry': '#ff7a3c' }

export function GardenRoom({ game, nav }: { game: Game; nav: Nav }) {
  const dark = nightAt(useClock()), g0 = game.today.garden, wet = (g0?.waterMl ?? 0) > 0, picked = g0?.berry, meal = g0?.picnic, beds = Object.values(BERRY_OF).slice(0, 5)
  // The droplets show the week. Plant growth remembers earlier water too.
  const watered = useMemo(() => game.days.slice(0, -1).map((d) => (d.garden?.waterMl ?? 0) > 0), [game.days])
  const past = watered.slice(-6), stage = gardenStage(watered, wet)
  const [sel, setSel] = useState<number | null>(null), [side, setSide] = useState<'beds' | 'picnic'>(g0?.meal && !meal ? 'picnic' : 'beds'), [guest, setGuest] = useState<string | null>(null), [bad, setBad] = useState(false)
  const room = useRef<HTMLDivElement>(null)
  const guests = useMemo(() => everyone(game).filter((m) => heartsOf(m) < HEART_CAP).sort((a, b) => Number(b.uid === game.partner.uid) - Number(a.uid === game.partner.uid) || heartsOf(b) - heartsOf(a)), [game])
  const who = (meal ? everyone(game).find((m) => m.form === meal.form) : monOf(game, guest ?? '')) ?? guests[0], likes = (id: string) => game.team.concat(game.partner).filter((m) => likesBerry(id, m.form, game.today.day))
  const pick = (i: number) => {
    const id = beds[i]
    if (!useItem('', '', 'harvest', id)) { setBad(true); play('thud'); return }
    play('collect'); setSel(null)
    // it goes from the bed to the basket
    const el = room.current?.querySelector(`.bed-${i}`), to = room.current?.querySelector('.basket')
    if (el && to && !matchMedia('(prefers-reduced-motion: reduce)').matches) { const a = el.getBoundingClientRect(), b = to.getBoundingClientRect(); for (let k = 0; k < 3; k++) { const d = document.createElement('img'); d.src = `/sprites/items/${id}.png`; d.className = 'pix flying24'; room.current!.append(d); const r = room.current!.getBoundingClientRect(), x = a.left - r.left + a.width / 2 - 24, y = a.top - r.top, X = b.left - r.left, Y = b.top - r.top; d.animate([{ transform: `translate(${x}px, ${y}px) scale(0.6)` }, { transform: `translate(${(x + X) / 2}px, ${Math.min(y, Y) - 70 - k * 16}px) scale(1.15)`, offset: 0.45 }, { transform: `translate(${X}px, ${Y}px) scale(0.6)`, opacity: 0.9 }], { duration: 620 + k * 110, easing: 'ease-in-out', fill: 'forwards' }).finished.then(() => d.remove(), () => d.remove()) } }
  }
  const share = () => { if (!who) return; if (!useItem('', who.uid, 'picnic')) { setBad(true); play('thud'); return } play('feed'); const el = room.current?.querySelector('.picnic24'); react(el?.querySelector('.guest'), el, 4) }
  return (
    <div className="gard24" ref={room}>
      {side === 'beds' ? (
        <Scene className="gard-beds" keyed={`${dark}${stage}${picked}${sel}`} paint={(g, w, h, t) => { paintGarden(g, w, h, t, dark, wet, false); BEDS.map((b, i) => [b, i] as const).sort((a, b) => a[0][1] - b[0][1]).forEach(([[x, y], i]) => paintBed(g, w * x, h * y, t, stage, HUE[beds[i]] ?? '#ff7a7a', { picked: Boolean(picked) && picked === beds[i], on: sel === i, wet, i })) }}>
          {({ w, h, k }) => <>{BEDS.map(([x, y], i) => <button key={i} type="button" className={`bed24 bed-${i}`} style={{ left: w * x * k, top: h * y * k }} disabled={!wet || Boolean(picked)} aria-pressed={sel === i} onClick={() => { setSel(sel === i ? null : i); play('tap') }} aria-label={`${itemName(beds[i])}: ${STAGE_WORD[stage]}`}><b>{game.inv[beds[i]] ?? 0}</b></button>)}</>}
        </Scene>
      ) : (
        <div className="picnic24">
          <Scene className="gard-lawn" keyed={`${dark}`} paint={(g, w, h, t) => paintGarden(g, w, h, t, dark, wet, false)} />
          <span className="blanket" aria-hidden><i /><i /></span>
          <ItemIcon id="berry-juice" size={48} className="food a" /><ItemIcon id="lava-cookie" size={48} className="food b" />
          {who && <span className="guest"><Figure key={who.uid} form={who.form} shiny={who.shiny} size={150} /></span>}
        </div>
      )}
      <TopLine title={side === 'beds' ? 'Berry Garden' : 'Picnic'} sub={side === 'beds' ? 'Grows on the days you log water' : 'For the days you log a meal'} onBack={nav.back} dark><span className="basket"><ItemIcon id="berry-pouch" size={48} /></span></TopLine>
      <section className="gard-panel">
        <div className="den-tabs gard-tabs" role="tablist"><button type="button" role="tab" aria-selected={side === 'beds'} onClick={() => { setSide('beds'); play('tap') }}>Garden</button><button type="button" role="tab" aria-selected={side === 'picnic'} onClick={() => { setSide('picnic'); play('tap') }}>Picnic{g0?.meal && !meal && <i aria-label="ready" />}</button></div>
        {bad && <p role="alert" className="gard-bad">Your day has changed on another device. Look again before you choose.</p>}
        {side === 'beds' ? (
          <>
            <ol className="wet7" aria-label={`Water on ${past.filter(Boolean).length + Number(wet)} of the last seven days`}>{[...past, wet].map((d, i, l) => <li key={i} className={`${d ? 'on' : ''} ${i === l.length - 1 ? 'today' : ''}`} />)}<li className="word">{STAGE_WORD[stage]}</li></ol>
            {picked ? <p>{itemName(picked)} is in your Bag. The beds will be ready again on the next day you log water.</p>
              : !wet ? <p>Log water in Google Health and everything here is ripe. A dry day only makes it wait.</p>
              : sel === null ? <p>Everything is ripe. Choose a bed: one harvest a day.</p>
              : <p><b>{itemName(beds[sel])}.</b> {likes(beds[sel]).length ? `${likes(beds[sel]).slice(0, 2).map(nameFor).join(' and ')} would like that.` : 'Nobody in the party has it as a favourite.'}</p>}
            <button type="button" className="big b-amber" disabled={sel === null || !wet || Boolean(picked)} onClick={() => sel !== null && pick(sel)}><b>{picked ? 'Picked today' : !wet ? 'Not ripe yet' : sel === null ? 'Choose a bed' : 'Pick it'}</b></button>
          </>
        ) : meal ? <p className="gard-done">{nameOf(meal.form)} ate with you today, and is {meal.hearts} {meal.hearts === 1 ? 'heart' : 'hearts'} closer.</p>
          : !who ? <p className="gard-done">Everyone is already your best friend. The blanket is out all the same.</p> : (
            <>
              <div className="guests" data-noswipe>{guests.slice(0, 40).map((m) => <button key={m.uid} type="button" aria-pressed={who.uid === m.uid} onClick={() => { setGuest(m.uid); play('tap') }} aria-label={`${nameFor(m)}, bond ${bondOf(m).level} of 5`}><img src={still(m.form, m.shiny)} alt="" width={64} height={64} className="pix" loading="lazy" /><small>{'♥'.repeat(bondOf(m).level) || '·'}</small></button>)}</div>
              <button type="button" className="big b-red" disabled={!g0?.meal} onClick={share}><b>{g0?.meal ? `Eat with ${nameFor(who)}` : 'No meal logged yet'}</b><small>{g0?.meal ? `+${Math.min(2, HEART_CAP - heartsOf(who))} ♥, once a day` : 'Any meal in Google Health opens it. What it was stays there.'}</small></button>
            </>
          )}
      </section>
    </div>
  )
}
