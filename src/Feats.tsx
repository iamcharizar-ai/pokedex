// Feats: what the work has proved, and what each proof paid. Runs first (they
// can end, but nothing they paid ever does), then the ones closest to done.
import { FEATS_LIVE, ITEMS, featReward, itemName, type Feat } from '../core/economy.ts'
import type { Game } from '../core/fold.ts'
import { featShown } from './lib/shelved.ts'
import { Win, plural } from './Common.tsx'
import { Gem, ItemIcon } from './Item.tsx'
import { KMedal } from './Kit.tsx'
import { Meter } from './Meter.tsx'
import { fmtDay } from './lib/art.ts'

const GROUP: Record<Feat['group'], string> = { run: 'Runs', total: 'For life', perfect: 'Perfect days', collect: 'Collection', raise: 'Raising', league: 'Leagues', contest: 'Contests' }
const ORDER: Feat['group'][] = ['run', 'total', 'perfect', 'collect', 'raise', 'league', 'contest']

function Reward({ f, day }: { f: Feat; day: string }) {
  const reward = featReward(f, day)
  const items = Object.entries(reward.items ?? {})
  return (
    <span className="freward">
      {reward.gems ? <span className="fr"><Gem size={18} />{reward.gems}</span> : null}
      {reward.coins ? <span className="fr"><ItemIcon id="coin" size={24} />{reward.coins}</span> : null}
      {items.map(([id, n]) => <span key={id} className={`fr ${ITEMS[id]?.kind === 'unique' || ITEMS[id]?.kind === 'key' ? 'big' : ''}`} title={itemName(id)}><ItemIcon id={id} size={24} />{n > 1 ? `×${n}` : ''}</span>)}
    </span>
  )
}

function FeatRow({ f, game }: { f: Feat; game: Game }) {
  const got = game.feats.find((x) => x.id === f.id)
  const have = Math.min(f.n, game.counters[f.key] ?? 0)
  return (
    <li className={`feat ${got ? 'done' : ''}`}>
      <div className="fname"><b>{f.name}</b><small>{f.text}</small></div>
      {got ? <span className="fwhen">{fmtDay(got.day)}</span> : <Meter value={have} max={f.n} size="lg" name={f.name} label={`${have} / ${f.n}`} />}
      <Reward f={f} day={game.today.day} />
    </li>
  )
}

/** What is nearly earned, nearest first, and what has been, newest last. */
export function feats(game: Game): { next: { f: Feat; have: number }[]; earned: Feat[] } {
  const got = new Set(game.feats.map((f) => f.id)), shown = FEATS_LIVE(game.today.day).filter((f) => featShown(game, f))
  return { next: shown.filter((f) => !got.has(f.id) && f.group !== 'contest').map((f) => ({ f, have: Math.min(f.n, game.counters[f.key] ?? 0) })).sort((a, b) => b.have / b.f.n - a.have / a.f.n), earned: shown.filter((f) => got.has(f.id)) }
}
export function FeatsWin({ game }: { game: Game }) {
  const earned = new Set(game.feats.map((f) => f.id))
  // version 18: a feat about a kind of work with no habit on the Life OS list is hidden until it has one again (one already earned stays)
  // version 22: the feats are milestones (no runs but the week that pays the Key Stone): the Frontier is the one streak system
  const shown = FEATS_LIVE(game.today.day).filter((f) => featShown(game, f))
  const ratio = (f: Feat) => Math.min(1, (game.counters[f.key] ?? 0) / f.n)
  const next = shown.filter((f) => !earned.has(f.id)).sort((a, b) => ratio(b) - ratio(a)).slice(0, 2)
  return (
    <>
      <Win title="Feats" tone="gold" aside={`${earned.size} / ${shown.length}`}>
        {next.length > 0 && (
          <>
            <span className="k-label">Closest to done</span>
            <div className="k-road">
              {next.map((f, i) => {
                const have = Math.min(f.n, game.counters[f.key] ?? 0)
                const big = Object.keys(f.reward.items ?? {})[0]
                return (
                  <div key={f.id} className={`k-step ${i === 0 ? 'now' : 'ahead'}`} data-n={i + 1}>
                    <KMedal on={i === 0} color="#f5b800">{big ? <ItemIcon id={big} size={24} /> : <Gem size={30} />}</KMedal>
                    <div>
                      <span className="name">{f.name}</span><small>{f.text}</small>
                      <div style={{ marginTop: 6 }}><Meter value={have} max={f.n} kind="gold" size="lg" className="pre-sweep" name={f.name} label={`${have} / ${f.n}`} /></div>
                    </div>
                  </div>
                )
              })}
            </div>
          </>
        )}
        <details className="featgroup fold-row">
          <summary><b>All feats</b><Meter value={earned.size} max={shown.length} kind="gold" size="sm" name="All feats" /><span>{earned.size} / {shown.length}</span></summary>
          {ORDER.map((g) => {
            const list = shown.filter((f) => f.group === g)
            if (list.length === 0) return null
            const n = list.filter((f) => earned.has(f.id)).length
            return (
              <details key={g} className="featgroup fold-row">
                <summary><b>{GROUP[g]}</b><Meter value={n} max={list.length} kind="gold" size="sm" name={GROUP[g]} /><span>{n} / {list.length}</span></summary>
                <ul className="feats">{list.map((f) => <FeatRow key={f.id} f={f} game={game} />)}</ul>
              </details>
            )
          })}
        </details>
        <p className="muted">{plural(game.feats.length, 'feat')} reached.</p>
      </Win>
    </>
  )
}
