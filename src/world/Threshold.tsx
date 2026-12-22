// The way in: offered over the old game, asked twice, and then a date. It is only offered when the build says so (VITE_JOURNEY=1), on a fixture, or in
// development: a release without the switch is the old game, whatever else is in it.
import { useState } from 'react'
import { BeginNew, OFFERED } from './Adventures.tsx'
import { beginJourney, canChoose, journeyState, returnTo, useView } from '../lib/store.ts'
import { fmtDay } from '../lib/art.ts'
import { play } from '../lib/sfx.ts'
import { ItemIcon } from '../Item.tsx'

export function Threshold({ today }: { today: string }) {
  const [asking, setAsking] = useState(false), [later, setLater] = useState(false), [fresh, setFresh] = useState(false), s = journeyState(), all = useView().play.all, opens = all.opens
  // a new adventure was chosen instead: it opens in the morning, and until then this one can still be kept
  if (all.waiting || opens) return (
    <aside className="threshold set" role="status"><ItemIcon id="town-map" size={48} /><p><b>{opens ? `A new adventure, ${fmtDay(opens.day)}` : 'Waiting for the ledger'}</b>{opens ? 'This one rests from then on, kept as it is.' : 'The choice is saved here and goes out when you are online.'}</p>{opens && <button type="button" className="mini" disabled={!canChoose()} onClick={() => { const here = all.all.find((a) => a.id !== opens.id); if (here && returnTo(here.id)) play('click') }}>Stay</button>}</aside>
  )
  if (fresh) return <BeginNew onDone={() => { setFresh(false); setAsking(false) }} />
  // "not yet" puts it away until the next visit
  if (!s.from && !s.waiting && !(OFFERED && s.can && !later)) return null
  if (s.from || s.waiting) return (
    <aside className="threshold set" role="status"><ItemIcon id="town-map" size={48} /><p><b>{s.from ? `The road opens ${s.from > today ? fmtDay(s.from) : 'this morning'}` : 'Waiting for the ledger'}</b>{s.from ? 'Today finishes as it always has. Everything you have comes with you.' : 'The choice is saved here and goes out when you are online.'}</p></aside>
  )
  return asking ? (
    <div className="threshold-ask" role="dialog" aria-modal="true" aria-labelledby="th-h">
      <div>
        <ItemIcon id="town-map" size={96} /><h2 id="th-h">Begin the journey?</h2>
        <ul><li>Every Pokemon, badge, item and coin comes with you.</li><li>Walking and habits earn trips: you go out, fight and catch.</li><li>Your work wears a gym leader down. The badge is won in a battle.</li><li>It opens tomorrow morning, in Life OS too, and there is no way back to the old rules.</li></ul>
        <button type="button" className="big b-amber" onClick={() => { if (beginJourney()) play('level'); setAsking(false) }}><b>Begin tomorrow</b></button>
        <button type="button" className="mini wide" onClick={() => { play('tap'); setFresh(true) }}>Or start a new adventure, and keep this one</button>
        <button type="button" className="mini wide" onClick={() => { setAsking(false); setLater(true) }}>Not yet</button>
      </div>
    </div>
  ) : <button type="button" className="threshold" onClick={() => { play('tap'); setAsking(true) }}><ItemIcon id="town-map" size={48} /><p><b>A road goes on from here</b>The journey is ready when you are.</p></button>
}
