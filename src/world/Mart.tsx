// The Mart: a counter under a striped awning, the shelves behind it, and a price tag on everything. Tap a thing to have it put on the counter.
import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import type { Game } from '../../core/fold.ts'
import { ITEMS, itemName, MART_V22, NURSERY_PLACE, ONCE, RARE_V24, trackPrize, type Offer } from '../../core/economy.ts'
import { GEAR, isGear } from '../../core/gear.ts'
import { TRACK_LEN } from '../../core/rules.ts'
import { isShelved } from '../../core/fold.ts'
import { TAG_NAME } from '../App.tsx'
import { ItemIcon } from '../Item.tsx'
import { Count } from '../Play.tsx'
import { buyPop } from '../lib/fx.ts'
import { play } from '../lib/sfx.ts'
import { useItem } from '../lib/store.ts'
import { BALL_SAYS } from './ball-words.ts'
import { TopLine } from './bits.tsx'
import { everyone } from './outing.ts'
import type { Nav } from './Shell.tsx'

type Shop = 'mart' | 'rare'
const icon = (id: string): string => (id === NURSERY_PLACE ? 'rare-egg' : id)
const kind = (id: string) => ITEMS[id]?.kind
const SHELVES: [string, Shop, (id: string) => boolean][] = [
  ['Balls', 'mart', (id) => kind(id) === 'ball'], ['To hold', 'rare', isGear], ['To grow', 'mart', (id) => kind(id) === 'evo'],
  ['For the home', 'mart', () => true], ['Rare things', 'rare', (id) => kind(id) !== 'theme'], ['Places', 'rare', () => true],
]
/** Yours already, wherever it is: in the Bag or held by anyone. */
const has = (g: Game, id: string): boolean => ONCE.has(id) && ((g.inv[id] ?? 0) > 0 || everyone(g).some((m) => m.held === id))
const words = (id: string): string => BALL_SAYS[id] ?? (isGear(id) ? GEAR[id].battle : kind(id) === 'theme' ? `Pokémon of the ${itemName(id)} can come by your camp.` : kind(id) === 'evo' ? 'Evolves one in storage at once, whatever its level.' : ITEMS[id]?.text ?? '')
const price = (o: Offer) => o.coins ?? o.gems ?? 0

export function Mart({ game, nav }: { game: Game; nav: Nav }) {
  const { coins, gems } = game.wallet, left = new Set([...MART_V22.map((o) => `mart:${o.item}`), ...RARE_V24.map((o) => `rare:${o.item}`)])
  const shelves = SHELVES.map(([name, shop, test]) => { const l = (shop === 'mart' ? MART_V22 : RARE_V24).filter((o) => left.has(`${shop}:${o.item}`) && test(o.item)); l.forEach((o) => left.delete(`${shop}:${o.item}`)); return { name, shop, l } }).filter((s) => s.l.length)
  const [sel, setSel] = useState<{ shop: Shop; o: Offer } | null>(null), [side, setSide] = useState<'shop' | 'work'>('shop'), counter = useRef<HTMLDivElement>(null)
  const o = sel?.o, mine = o ? has(game, o.item) : false, can = o ? !mine && price(o) <= (o.coins ? coins : gems) : false
  const shelvesRef = useRef<HTMLElement>(null)
  useLayoutEffect(() => {
    if (sel) shelvesRef.current?.querySelector('.goods .on')?.scrollIntoView({ block: 'nearest' })
  }, [sel])
  const buy = (n: number) => { if (!sel || !o) return; let k = 0; for (; k < n && useItem(o.item, '', 'buy', sel.shop); k++); if (k) { play('buy'); buyPop(counter.current?.querySelector('.on-counter img')) } else play('thud') }
  return (
    <div className="mart24">
      <header className="mart-top"><TopLine title="Poké Mart" onBack={nav.back} dark><span className="purse"><ItemIcon id="coin" size={24} /><Count value={coins} /></span><span className="purse"><ItemIcon id="gem" size={24} /><Count value={gems} /></span></TopLine><i className="awning" aria-hidden /></header>
      <main ref={shelvesRef} className="w-scroll mart-in">
        <div className="mart-tabs" role="tablist"><button type="button" role="tab" aria-selected={side === 'shop'} onClick={() => { setSide('shop'); play('tap') }}>Shelves</button><button type="button" role="tab" aria-selected={side === 'work'} onClick={() => { setSide('work'); setSel(null); play('tap') }}>From your work</button></div>
        {side === 'shop' ? shelves.map((s) => (
          <section key={s.name}><h2>{s.name}</h2><div className="goods">{s.l.map((x) => { const got = has(game, x.item), short = price(x) > (x.coins ? coins : gems); return (
            <button key={x.item} type="button" className={`${sel?.o.item === x.item ? 'on' : ''} ${got ? 'got' : ''}`} aria-pressed={sel?.o.item === x.item} onClick={() => { setSel(sel?.o.item === x.item ? null : { shop: s.shop, o: x }); play('tap') }} aria-label={`${itemName(x.item)}, ${got ? 'yours already' : `${price(x)} ${x.coins ? 'coins' : 'gems'}`}`}>
              <ItemIcon id={icon(x.item)} size={48} /><span className="goods-name">{itemName(x.item)}</span><span className={`tag24 ${got ? 'sold' : short ? 'short' : ''}`}>{got ? 'Yours' : <><ItemIcon id={x.coins ? 'coin' : 'gem'} size={16} />{price(x).toLocaleString('en-IN')}</>}</span>
            </button>) })}</div></section>
        )) : <Work game={game} />}
      </main>
      {o && sel && (
        <div className="counter24" ref={counter} role="region" aria-label="On the counter" aria-live="polite">
          <span className="on-counter"><ItemIcon id={icon(o.item)} size={96} /></span>
          <div><button type="button" className="stow" onClick={() => setSel(null)} aria-label="Put item back">×</button><h2>{itemName(o.item)}</h2><p>{words(o.item)}</p>{(game.inv[o.item] ?? 0) > 0 && !mine && <small>You have {game.inv[o.item]}</small>}</div>
          <div className="buy24"><button type="button" className="big b-amber" disabled={!can} onClick={() => buy(1)}><b>{mine ? 'Yours already' : can ? <>Buy · <ItemIcon id={o.coins ? 'coin' : 'gem'} size={16} />{price(o).toLocaleString('en-IN')}</> : `${(price(o) - (o.coins ? coins : gems)).toLocaleString('en-IN')} short`}</b></button>{!ONCE.has(o.item) && price(o) * 5 <= (o.coins ? coins : gems) && <button type="button" className="mini" onClick={() => buy(5)}>Buy 5</button>}</div>
        </div>
      )}
    </div>
  )
}
/** Seven days of one kind of work fill its row, and the row hands over a shard or an egg. */
function Work({ game }: { game: Game }) {
  return <ul className="work24">{(Object.keys(game.tracks) as (keyof Game['tracks'])[]).filter((t) => !isShelved(game, t)).map((t) => { const x = game.tracks[t], p = [trackPrize(t)].flat().flatMap((x) => (x as { items: [string, number][] }).items.map(([id]) => id)); return <li key={t} style={{ ['--n' as string]: x.of } as CSSProperties}><div><b>{TAG_NAME[t]}</b><small>{x.ready ? 'Full: waiting in Collect' : `${TRACK_LEN - x.pips} more ${TRACK_LEN - x.pips === 1 ? 'day' : 'days'}`}</small></div><span className="pips24" role="img" aria-label={`${x.pips} of ${x.of}`}>{Array.from({ length: x.of }, (_, i) => <i key={i} className={i < x.pips || x.ready ? 'on' : ''} />)}</span><span className="prize24">{p.map((id) => <ItemIcon key={id} id={id} size={32} />)}</span></li> })}</ul>
}
