// What the days have earned, laid out on a cloth by the camp: pick things up one by one, or all at once. Where two lie on a tray, one of them is yours.
// Nothing left here is ever lost: it goes to you by itself after a while (CLAIM_AUTO).
import { useEffect, useRef, type CSSProperties } from 'react'
import { itemName, manyOf } from '../../core/economy.ts'
import { CLAIM_AUTO } from '../../core/rules.ts'
import type { Game, Held } from '../../core/fold.ts'
import { Count } from '../Common.tsx'
import { ItemIcon } from '../Item.tsx'
import { daysLeft, heapsOf, partsOf, sumOf, useClaims, type Part } from '../lib/claims.ts'
import { useClock } from '../screens/Sky.tsx'
import { lightAt } from '../screens/stage.ts'
import { TopLine } from './bits.tsx'
import { nameFor } from './care.ts'
import { roomView } from './listart.ts'
import { nightAt } from './Nursery.tsx'
import { Figure } from './Place.tsx'
import { Scene } from './Scene.tsx'
import type { Nav } from './Shell.tsx'
import { spread } from './spreadart.ts'

/** The picture of a sum grows with it. */
const iconOf = (p?: Part): string => (!p ? 'loot-sack' : p.pocket === 'coins' ? (p.n >= 250 ? 'loot-sack' : p.n >= 100 ? 'big-nugget' : 'coin') : p.pocket === 'gems' ? 'gem' : p.item ?? 'loot-sack')
const partSaid = (p: Part): string => (p.item ? (p.n > 1 ? manyOf(p.n, p.item) : itemName(p.item)) : `${p.n.toLocaleString('en-IN')} ${p.pocket}`)

export function Collect({ game, today, nav }: { game: Game; today: string; nav: Nav }) {
  const held = game.held, { said, ref, choose, claim } = useClaims(), now = useClock(), dark = nightAt(now), warm = lightAt(now).warm, had = useRef(held.length > 0)
  const plain = held.filter((h) => !h.choice), pairs = held.filter((h) => h.choice), heaps = heapsOf(plain), sum = sumOf(plain)
  if (held.length) had.current = true
  // when the last one has been picked up and has landed, the cloth is folded
  useEffect(() => { if (held.length || !had.current) return; const id = window.setTimeout(nav.back, 1300); return () => clearTimeout(id) }, [held.length])
  const adds = [sum.coins && `${sum.coins.toLocaleString('en-IN')} coins`, sum.gems && `${sum.gems.toLocaleString('en-IN')} gems`, sum.items && `${sum.items} ${sum.items === 1 ? 'thing' : 'things'}`].filter(Boolean).join(' · ')
  let i = 0
  const lands = () => ({ ['--i' as string]: Math.min(12, i++) }) as CSSProperties
  return (
    <div className="gifts24">
      <Scene className="gifts-cloth" keyed={`${Math.round(dark * 12)}/${Math.round(warm * 8)}`} paint={(g, w, h, t) => spread(g, { ...roomView(w, h, 0), dark: dark * 0.72, warm }, t)} />
      <span className="sr-only" role="status" aria-live="polite">{said}</span>
      <TopLine title="Collect" onBack={nav.back}>
        <span className="hud-coin" data-reward-target="coins"><ItemIcon id="coin" size={24} /><Count value={game.wallet.coins} /></span>
        <span className="hud-coin" data-reward-target="gems"><ItemIcon id="gem" size={24} /><Count value={game.wallet.gems} /></span>
      </TopLine>
      <main className="w-scroll gifts-in">
        {pairs.map((h) => (
          <section key={h.key} className="gift-pair" style={lands()} aria-label={`${h.title}: choose one`}>
            <h2>{h.title}</h2>
            <div>{h.choice!.map((o, k) => <button key={k} type="button" onClick={(e) => choose(h, k as 0 | 1, e.currentTarget)} aria-label={`Choose ${o.name}`}><ItemIcon id={iconOf(partsOf(o)[0])} size={72} /><b>{o.name}</b></button>)}<i aria-hidden>or</i></div>
            {daysLeft(h, today) <= 1 && <small>Choose today, or tomorrow brings {h.choice![0].name.replace(/^A(n?) /, 'a$1 ')}</small>}
          </section>
        ))}
        {heaps.length > 0 && <ul className="gift-all">{heaps.map((all) => <Gift key={all[0].key} all={all} style={lands()} at={ref(all)} soon={all.some((h) => daysLeft(h, today) <= 1)} onTake={() => claim(all)} />)}</ul>}
        {held.length === 0 && <div className="gift-none"><Figure form={game.display} shiny={game.partner.shiny} size={168} />{!had.current && <p><b>Nothing here yet</b>{nameFor(game.partner)} keeps the cloth ready. What your days earn is laid out here, and waits {CLAIM_AUTO} days for you.</p>}</div>}
      </main>
      <footer className="gifts-do">{held.length + Number(had.current) > 0 && <span className="gifts-bag" data-reward-target="bag" aria-hidden><ItemIcon id="explorer-kit" size={72} /></span>}{plain.length > 0 ? <button type="button" className="big b-amber" onClick={() => claim(plain)}><b>{plain.length > 1 ? `Collect all ${plain.length}` : 'Collect'}</b><small>{adds}</small></button> : held.length === 0 && !had.current ? <button type="button" className="big b-amber" onClick={nav.back}><b>Back to camp</b></button> : null}</footer>
    </div>
  )
}
function Gift({ all, at, soon, onTake, style }: { all: Held[]; at: (el: HTMLElement | null) => void; soon: boolean; onTake: () => void; style: CSSProperties }) {
  const parts = partsOf(all[0]), n = all.length, p = parts[0], more = parts.slice(1)
  const worth = !p ? '' : p.pocket === 'bag' ? (p.n * n > 1 ? `×${p.n * n}` : '') : (p.n * n).toLocaleString('en-IN')
  return (
    <li className={soon ? 'soon' : ''} style={style}>
      <button type="button" onClick={onTake} aria-label={`Collect ${all[0].title}${n > 1 ? `, ${n} of them` : ''}: ${parts.map(partSaid).join(', ')}${soon ? ', comes by itself tomorrow' : ''}`}>
        <span className="gift-pic" ref={at}><ItemIcon id={iconOf(p && { ...p, n: p.n * n })} size={72} />{more.map((q, i) => <ItemIcon key={i} id={iconOf(q)} size={48} />)}</span>
        <b>{all[0].title}{n > 1 && <em> ×{n}</em>}</b>{worth && <small>{p?.pocket !== 'bag' && <ItemIcon id={p!.pocket === 'coins' ? 'coin' : 'gem'} size={24} />}{worth}{more.map((q, i) => <span key={i}><ItemIcon id={iconOf(q.pocket === 'coins' ? { ...q, n: 1 } : q)} size={24} />{q.n * n}</span>)}</small>}
      </button>
    </li>
  )
}
