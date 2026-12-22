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
import { bells, roomView } from './listart.ts'
import { nightAt } from './Nursery.tsx'
import { Figure } from './Place.tsx'
import { Scene } from './Scene.tsx'
import type { Nav } from './Shell.tsx'

const worth = (m: Mon): number => labWorth(levelOf(m.xp) - (m.joined ?? 1) + 1, (SPECIES[m.form]?.e?.length ?? 0) === 0, m.shiny)
/** Who sits where: by what each of them adds. */
const BENCHES: [number, string, string][] = [[30, 'Leading the work', '30 or more each'], [10, 'At the benches', '10 to 30 each'], [0, 'Learning', 'up to 10 each']]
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
          <div className="lab-go"><span className="lab-flasks" aria-hidden>{Array.from({ length: Math.min(pillars, 6) }, (_, i) => <i key={i} />)}</span><div><h2>{pillars === 1 ? 'One more pillar fills the tank' : `${pillars} more pillars fill the tank`}</h2><p>{fmt(left)} to go, and each pillar adds {fmt(each)}.{L.today > 0 && <b> +{fmt(L.today)} today.</b>}</p></div></div>
          <Scene className="lab-bells" keyed="bells" paint={(g, w, h, t) => bells(g, roomView(w, h, 0), t)}>{() => <ol>{L.next.map((_, i) => <li key={i}><ItemIcon id={gift(L.rank + 1 + i)} size={72} /></li>)}</ol>}</Scene>
          <ol className="lab-gifts">{L.next.map((title, i) => <li key={i}><small>Rank {L.rank + 1 + i}</small><b>{title}</b></li>)}</ol>
          {all.length === 0 ? <p className="lab-none">Nobody at work yet. Whoever you catch or hatch starts here.</p>
            : BENCHES.map(([from, name, each], b) => { const here = all.filter(({ w }) => w >= from && w < (b ? BENCHES[b - 1][0] : Infinity)), seen = here.filter((x) => all.indexOf(x) < n), sum = here.reduce((s, x) => s + x.w, 0); return seen.length > 0 && (
              <section key={name} className="lab-bench"><header><h3>{name} <small>{here.length}</small></h3><span>{each}, <b>+{fmt(Math.round(sum * 10) / 10)}</b> together</span></header>
                <div>{seen.map(({ m, w }) => <button key={m.uid} type="button" onClick={() => open(m.uid)} aria-label={`${nameOf(m.form)} adds ${w.toFixed(1)}`}><img src={still(m.form, m.shiny)} alt="" width={64} height={64} className="pix" loading="lazy" /></button>)}</div></section>
            ) })}
          {all.length > n && <button type="button" className="mini wide" onClick={() => { setN(n + 48); play('tap') }}>Everyone</button>}
        </section>
      </main>
      <TopLine title="Professor’s Lab" sub="Everyone in storage helps" onBack={nav.back} dark />
    </div>
  )
}
