// The Professor's lab: everyone who is not in the party works here. What they find out fills the tank, and a full tank is the next gift.
import { useMemo, useState } from 'react'
import { nameOf, type Game, type Mon } from '../../core/fold.ts'
import { labReward } from '../../core/economy.ts'
import { LAB_BASE, levelOf } from '../../core/rules.ts'
import { SPECIES } from '../../core/species.ts'
import { labWorth } from '../../core/v22.ts'
import { ItemIcon } from '../Item.tsx'
import { useClock } from '../screens/Sky.tsx'
import { labOf } from '../lib/party.ts'
import { still } from '../lib/art.ts'
import { play } from '../lib/sfx.ts'
import { TopLine } from './bits.tsx'
import { nameFor } from './care.ts'
import { paintLab } from './homes.ts'
import { nightAt } from './Nursery.tsx'
import { Figure } from './Place.tsx'
import { Scene } from './Scene.tsx'
import type { Nav } from './Shell.tsx'

const worth = (m: Mon): number => labWorth(levelOf(m.xp) - (m.joined ?? 1) + 1, (SPECIES[m.form]?.e?.length ?? 0) === 0, m.shiny)
const gift = (rank: number): string => { const x = labReward(rank); return x.items[0]?.[0] ?? x.choice?.[0].items[0]?.[0] ?? 'coin' }
const fmt = (n: number) => n.toLocaleString('en-IN')

export function LabRoom({ game, nav }: { game: Game; nav: Nav }) {
  const L = game.lab, dark = nightAt(useClock()), full = L.need > 0 ? Math.min(1, L.points / L.need) : 0, each = LAB_BASE + L.strength, left = Math.max(0, L.need - L.points), pillars = Math.ceil(left / each)
  const all = useMemo(() => labOf(game).map((m) => ({ m, w: worth(m) })).sort((a, b) => b.w - a.w), [game]), [n, setN] = useState(24)
  const open = (uid: string) => { play('tap'); nav.open({ k: 'mon', uid }) }
  return (
    <div className="lab24">
      <main className="lab-in">
        <Scene className="lab-room" keyed={`${dark}${full}`} paint={(g, w, h, t) => paintLab(g, w, h, t, dark, full)}>
          {() => <>{all.slice(0, 2).map(({ m }, i) => <button key={m.uid} type="button" className={`lab-who w${i}`} onClick={() => open(m.uid)} aria-label={`${nameFor(m)}, at work`}><Figure form={m.form} shiny={m.shiny} size={104} /></button>)}<b className="lab-rank"><small>Rank</small>{L.rank}</b></>}
        </Scene>
        <section className="w-scroll lab-panel">
          <div className="nurs-h"><h2>{fmt(left)} to go</h2>{L.today > 0 && <b className="up">+{fmt(L.today)} today</b>}</div>
          <p>Each pillar you do adds {fmt(each)}, so {pillars === 1 ? 'one more fills the tank' : `${pillars} more fill the tank`}.</p>
          <ol className="lab-gifts">{L.next.map((title, i) => <li key={i}><ItemIcon id={gift(L.rank + 1 + i)} size={48} /><b>{title}</b><small>Rank {L.rank + 1 + i}</small></li>)}</ol>
          <h3>At work <small>{all.length}</small></h3>
          {all.length === 0 ? <p>Nobody yet. Whoever you catch or hatch starts here.</p> : <div className="lab-all">{all.slice(0, n).map(({ m, w }) => <button key={m.uid} type="button" onClick={() => open(m.uid)} aria-label={`${nameOf(m.form)} adds ${w.toFixed(1)}`}><img src={still(m.form, m.shiny)} alt="" width={64} height={64} className="pix" loading="lazy" /><b>+{Math.round(w * 10) / 10}</b></button>)}</div>}
          {all.length > n && <button type="button" className="mini wide" onClick={() => { setN(n + 48); play('tap') }}>Everyone</button>}
        </section>
      </main>
      <TopLine title="Professor’s Lab" sub="Everyone in storage helps" onBack={nav.back} dark />
    </div>
  )
}
