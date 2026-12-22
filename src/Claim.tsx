// Rewards waiting to be collected: showing-up pay, weekly quests, season steps,
// feats, a month reviewed and the boss's prizes. Each one is held by the game
// (game.held) and reaches the wallet or the Bag only when it is claimed here, or
// on its own CLAIM_AUTO days after it was earned, so nothing is lost by not
// opening the app.
//
// It lives in the top bar as a badge with a count, so it is one tap from any tab,
// and opens as a sheet. A claim is one `claim` event in the ledger, so it is the
// same on every device. Tapping sends the coins, gems and items flying into the
// pill or tab they are kept in.
//
// From version 15 a level milestone is a choice of two: it is drawn as a card
// with a button for each side, and "Collect all" leaves it for you to choose.
import { useEffect, useState } from 'react'
import { itemName } from '../core/economy.ts'
import type { Game } from '../core/fold.ts'
import { Coin, Gem, ItemIcon } from './Item.tsx'
import { daysLeft, heapsOf, partsOf, short, sumOf, useClaims } from './lib/claims.ts'
import { Sheet } from './screens/Sheet.tsx'
import { Slot } from './Slot.tsx'

/** The badge in the top bar, and the sheet it opens. */
export function CollectButton({ game, today, onOpen }: { game: Game; today: string; /** the new world has a place of its own for it */ onOpen?: () => void }) {
  const [open, setOpen] = useState(false)
  const { said, ref, choose, claim } = useClaims()
  const held = game.held

  // once the last one is collected, let the last flight land, then put the sheet away
  useEffect(() => {
    if (!open || held.length > 0) return
    const t = window.setTimeout(() => setOpen(false), 900)
    return () => window.clearTimeout(t)
  }, [open, held.length])

  const plain = held.filter((h) => !h.choice)
  const groups = heapsOf(plain), sum = sumOf(plain)

  return (
    <>
      <span className="sr-only" role="status" aria-live="polite">{said}</span>
      <button
        type="button"
        className={`tb-collect ${held.length ? 'has breathe' : ''}`}
        onClick={() => (onOpen ? onOpen() : setOpen(true))}
        aria-label={held.length ? `Collect: ${held.length} ${held.length === 1 ? 'reward' : 'rewards'} waiting` : 'Collect: nothing waiting'}
        title={held.length ? 'Rewards waiting' : 'Nothing to collect'}
      >
        <ItemIcon id="loot-sack" size={24} />
        {held.length > 0 && <i className="tb-count">{held.length}</i>}
      </button>
      {open && (
        <Sheet title="Collect" onClose={() => setOpen(false)}>
          <div className="collect">
            <div className="collect-head">
              <h2 className="k-type">Collect</h2>
              {plain.length > 1 && <button type="button" className="k-btn main" onClick={() => claim(plain)}>Collect all {plain.length}</button>}
            </div>
            {plain.length > 1 && (
              <p className="collect-sum" aria-label={`In all: ${sum.coins} coins, ${sum.gems} gems, ${sum.items} things`}>
                {sum.coins > 0 && <span><Coin size={24} />{sum.coins.toLocaleString('en-IN')}</span>}
                {sum.gems > 0 && <span><Gem size={24} />{sum.gems.toLocaleString('en-IN')}</span>}
                {sum.items > 0 && <span><ItemIcon id="seal-bag" size={24} />{sum.items}</span>}
              </p>
            )}
            {held.length === 0 && <p className="muted">Nothing is waiting. The day's pay, track prizes, Lab gifts, feats and boss prizes arrive here.</p>}
            <div className="collect-list">
              {held.filter((h) => h.choice).map((h) => (
                <div key={h.key} className="claim-choice">
                  <b>{h.title}</b>
                  <small>Choose one{daysLeft(h, today) <= 1 ? ` · left alone, ${h.choice![0].name} pays itself soon` : ''}</small>
                  <div className="claim-sides collect-slots">
                    {h.choice!.map((o, i) => (
                      <div key={i} className="collect-cell">
                        {/* each side of the choice is a slot too: its picture and its amount; the name under it */}
                        <Slot material="glass" icon={(() => { const p = partsOf(o)[0]; return !p ? <ItemIcon id="loot-sack" size={48} /> : p.pocket === 'coins' ? <ItemIcon id={p.n >= 250 ? 'loot-sack' : p.n >= 100 ? 'big-nugget' : 'coin'} size={48} /> : p.pocket === 'gems' ? <Gem size={48} /> : <ItemIcon id={p.item ?? ''} size={48} /> })()}
                          n={(() => { const p = partsOf(o)[0]; return p && (p.pocket !== 'bag' || p.n > 1) ? short(p.n) : null })()} onClick={(e) => choose(h, i as 0 | 1, e.currentTarget)} aria-label={`Choose ${o.name}`} tip={{ title: o.name }} />
                        <small>{o.name}</small>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
              {/* everything plain as slots: identical rewards merge into one, and the picture grows with the amount (UI-AUDIT T14) */}
              {groups.length > 0 && (
                <div className="collect-slots">
                  {groups.map(([first, ...more]) => {
                    const all = [first, ...more]
                    const parts = partsOf(first)
                    const p = parts[0]
                    const total = p ? p.n * all.length : 0
                    const soon = all.some((h) => daysLeft(h, today) <= 1)
                    const what = parts.map((q) => (q.item ? `${q.n > 1 ? `${q.n} × ` : ''}${itemName(q.item)}` : `+${q.n} ${q.pocket}`)).join(' · ')
                    const icon = !p ? <ItemIcon id="loot-sack" size={48} /> : p.pocket === 'coins' ? <ItemIcon id={p.n >= 250 ? 'loot-sack' : p.n >= 100 ? 'big-nugget' : 'coin'} size={48} /> : p.pocket === 'gems' ? <Gem size={48} /> : <ItemIcon id={p.item ?? ''} size={48} />
                    return (
                      <div key={first.key} className={`collect-cell ${soon ? 'soon' : ''}`}>
                        <Slot material="glass" className="breathe" icon={icon} n={p?.pocket === 'bag' ? (total > 1 ? total : null) : short(total)} stamp={all.length > 1 ? `×${all.length}` : undefined}
                          ref={ref(all)}
                          onClick={() => claim(all)} aria-label={`Collect ${first.title}${all.length > 1 ? `, ${all.length} of them` : ''}: ${what}${soon ? ', pays itself soon' : ''}`}
                          tip={{ title: first.title, note: <>{what}{soon ? ' · pays itself soon' : ''}</> }} />
                        <small>{first.title}</small>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          </div>
        </Sheet>
      )}
    </>
  )
}
