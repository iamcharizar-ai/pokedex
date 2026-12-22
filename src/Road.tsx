// Roads: the study's trophy road, made ours. A vertical track of numbered
// nodes; the ones behind you are ticked, the one you are on shows how far, and
// the next ones are dark. The node you are on breathes, so the eye lands on it.
//
//   SeasonRoad   each XP step of the month, and what it hands over
//   LevelSheet   what the top bar's level ring opens: the partner's levels and
//                the Trainer's, each with what it pays (version 22)
//
// All of them only show what the game already knows.
import { mine } from './lib/mine.ts'
import { useEffect, useState, type CSSProperties, type ReactNode } from 'react'
import { seasonReward, itemName, milestoneOptionsV22, trainerOptions, type Option, type SeasonReward } from '../core/economy.ts'
import { nameOf, type Game } from '../core/fold.ts'
import { GEMS, HEART_CAP, MAX_LEVEL, MILESTONE_EVERY, POWER_LEVEL, POWER_PARTNER_X, POWER_TRAINER, TRAINER_HEARTS, evolveAt, graduateAt, xpForLevel } from '../core/rules.ts'
import { SPECIES } from '../core/species.ts'
import { Win } from './App.tsx'
import { Keepsakes } from './screens/Keepsakes.tsx'
import { PERKS22 } from './Champion.tsx'
import { heartsOf } from './Feed.tsx'
import { Coin, Gem, ItemIcon } from './Item.tsx'
import { KMedal } from './Kit.tsx'
import { still } from './lib/art.ts'
import { play } from './lib/sfx.ts'
import { Meter } from './Meter.tsx'
import { Sheet } from './screens/Sheet.tsx'

const AHEAD = 3

function Prize({ r, size = 30 }: { r: SeasonReward; size?: number }): ReactNode {
  return r.coins ? <Coin size={size} /> : r.gems ? <Gem size={size} /> : r.item ? <ItemIcon id={r.item} size={size} /> : null
}
const prizeText = (r: SeasonReward): string => (r.coins ? `${r.coins} coins` : r.gems ? `${r.gems} gems` : r.item ? itemName(r.item) : '')

const SEEN_KEY = 'pokedex:season-seen'
/** The step last shown on this device ("2026-11:4"), so a step collected since then lands with a stamp. */
function useNewSteps(month: string, step: number): boolean {
  const [fresh] = useState(() => {
    try {
      const [m, n] = (localStorage.getItem(mine(SEEN_KEY)) ?? '').split(':')
      return m === month ? step > Number(n) : step > 0 && m !== ''
    } catch { return false }
  })
  useEffect(() => { try { localStorage.setItem(mine(SEEN_KEY), `${month}:${step}`) } catch { /* only forgotten */ } }, [month, step])
  return fresh
}

/** This month's season (UI-AUDIT-2026-11-04 phase 8): the steps behind you collected and folded into one node, the
 *  step you are on lit with its meter, the next few locked. A step collected since you last looked lands with a stamp. */
export function SeasonRoad({ game }: { game: Game }) {
  const { step, into, need } = game.season
  const fresh = useNewSteps(game.today.day.slice(0, 7), step)
  const rule = `Every ${need.toLocaleString('en-IN')} XP of the month's work is a step. The month starts again on the 1st.`
  const rows: ReactNode[] = []
  for (let n = step + 1; n <= step + AHEAD; n++) {
    const r = seasonReward(n)
    const now = n === step + 1
    rows.push(
      <div key={n} className={`k-step ${now ? 'now ready' : 'ahead locked'}`} data-n={n}>
        <KMedal on={now} color="#f5b800"><Prize r={r} /></KMedal>
        <div>
          <span className="name">{prizeText(r)}</span>
          {now ? <div className="road-meter"><Meter value={Math.round(into)} max={need} kind="gold" size="lg" className="pre-sweep" name="This season step" label={`${Math.round(into).toLocaleString('en-IN')} / ${need.toLocaleString('en-IN')} XP`} /></div> : <small>{(n * need).toLocaleString('en-IN')} XP this month</small>}
        </div>
      </div>,
    )
  }
  return (
    <Win title="The season" tone="gold" aside={<span title={rule}>step {step}<span className="sr-only">. {rule}</span></span>}>
      <div className="k-road" title={rule}>
        {step > 0 && (
          <div className="k-step done collected" data-n="✓">
            <span className={`road-stamp ${fresh ? 'pre-stamp' : ''}`} aria-hidden>✓</span>
            <div><span className="name">{step} {step === 1 ? 'step' : 'steps'} collected</span><small>Everything behind you is paid</small></div>
          </div>
        )}
        {rows}
      </div>
    </Win>
  )
}

const num = (n: number): string => Math.ceil(n).toLocaleString('en-IN')

function OptionChip({ o }: { o: Option }) {
  return <span>{o.coins ? <Coin size={24} /> : o.gems ? <Gem size={24} /> : <ItemIcon id={o.items[0]?.[0] ?? 'loot-sack'} size={24} />}{o.name}</span>
}
/** A choice of two, as the Collect sheet will offer it. */
const Pick = ({ choice }: { choice: [Option, Option] }) => (
  <div className="road-pick"><OptionChip o={choice[0]} /><em>or</em><OptionChip o={choice[1]} /></div>
)

/** Choices already earned on this road and not yet taken. */
function Waiting({ game, prefix }: { game: Game; prefix: string }) {
  return game.held.filter((h) => h.choice && h.key.startsWith(prefix)).map((h) => (
    <div key={h.key} className="k-step now" data-n={h.key.slice(prefix.length)}>
      <KMedal color="#f5b800"><ItemIcon id="loot-sack" size={24} /></KMedal>
      <div>
        <span className="name">Waiting in Collect</span>
        <Pick choice={h.choice!} />
      </div>
    </div>
  ))
}

/** The evolutions still ahead: the level each comes at, and the form (null when the line branches and the choice is not made). */
function evolutionsAhead(game: Game, end: number): Map<number, string | null> {
  const out = new Map<number, string | null>()
  const { partner } = game
  if (partner.held === 'everstone') return out
  const stages = SPECIES[partner.base]?.x ?? 1
  let form = partner.form
  let known = true
  for (;;) {
    const r = SPECIES[form]
    if (!r?.e?.length) return out
    const at = evolveAt(stages, r.s)
    if (at === null || at >= end) return out
    const picked = form === partner.form && partner.pick && r.e.includes(partner.pick) ? partner.pick : null
    // a line that branches by the work done is not known yet; any other takes the first
    known = known && (picked !== null || r.e.length === 1 || !r.bt)
    form = picked ?? r.e[0]
    // already past that level: it evolves with its next XP
    out.set(Math.max(at, game.level + 1), known ? form : null)
  }
}

/** The partner's levels from here to the end of its training: a choice of two every MILESTONE_EVERY levels, its evolutions, and the last level. */
function PartnerRoad({ game }: { game: Game }) {
  const { partner, level } = game
  const end = partner.graduated ? MAX_LEVEL : graduateAt(SPECIES[partner.base]?.x ?? 1)
  const evos = evolutionsAhead(game, end)
  // the last level pays its choice too, just before the next Pokemon steps up (core/fold.ts gain, from LAST_GIFT)
  const gifts: number[] = []
  for (let n = (Math.floor(level / MILESTONE_EVERY) + 1) * MILESTONE_EVERY; n <= end; n += MILESTONE_EVERY) gifts.push(n)
  const stops = [...new Set([...gifts, ...evos.keys(), end])].filter((n) => n > level).sort((a, b) => a - b)
  const passed = Math.floor(level / MILESTONE_EVERY) * MILESTONE_EVERY
  const from = passed > 1 ? xpForLevel(passed) : 0
  const share = Math.round(POWER_LEVEL * POWER_PARTNER_X * 1000) / 10
  return (
    <section className="sec">
      <p className="muted">{nameOf(partner.form)} is Lv {level}. Every level adds {share}% or more to your party's power, up to Lv 50.{partner.held === 'everstone' ? ' Its Everstone holds back evolution.' : ''}</p>
      <div className="k-road">
        {passed > 0 && (
          <div className="k-step done collected" data-n="✓">
            <span className="road-stamp" aria-hidden>✓</span>
            <div><span className="name">Lv {passed} passed</span></div>
          </div>
        )}
        <Waiting game={game} prefix={`level:${partner.uid}:`} />
        {stops.map((n, i) => {
          const evo = evos.get(n)
          const gift = gifts.includes(n)
          const last = n === end
          const togo = xpForLevel(n) - partner.xp
          return (
            <div key={n} className={`k-step ${i === 0 ? 'now' : 'ahead'}`} data-n={n}>
              {evo ? <img className="sprite road-pic" src={still(evo, partner.shiny)} alt="" width={52} height={52} />
                : <KMedal on={i === 0} color="#f5b800">{evo === null ? <b aria-hidden>?</b> : last ? <Gem size={30} /> : <ItemIcon id="loot-sack" size={24} />}</KMedal>}
              <div>
                <span className="name"><span className="sr-only">Level {n}: </span>{evo ? `Evolves into ${nameOf(evo)}` : evo === null ? 'Evolves' : last ? (partner.graduated ? `Level ${MAX_LEVEL}` : 'Fully trained') : 'Choose a gift'}</span>
                {evo !== undefined && <small>+{GEMS.evolve} gems{gift ? ', and a choice of gift' : ''}</small>}
                {last && <small>{partner.graduated ? '' : `+${GEMS.graduate} gems. `}The next Pokemon becomes your partner.</small>}
                {gift && <Pick choice={milestoneOptionsV22(`level:${partner.uid}:${n}`, n)} />}
                {i === 0
                  ? <div className="road-meter"><Meter value={Math.round(partner.xp - from)} max={xpForLevel(n) - from} kind="gold" size="lg" name={`XP to Lv ${n}`} label={`${num(togo)} XP to go`} /></div>
                  : <small>{num(togo)} XP to go</small>}
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}

/** Trainer levels shown ahead: there is no last one. */
const TRAINER_AHEAD = 5

/** The Trainer's road: hearts across everything you own, a level every TRAINER_HEARTS of them, and the three perks on the way. */
function TrainerRoad({ game }: { game: Game }) {
  const { hearts, level } = game.trainer
  const levels = Array.from({ length: TRAINER_AHEAD }, (_, i) => (level + 1 + i) * TRAINER_HEARTS)
  const stops = [...new Set([...PERKS22.map((p) => p.at), ...levels])].filter((n) => n > hearts).sort((a, b) => a - b)
  const had = PERKS22.filter((p) => hearts >= p.at)
  const from = Math.max(0, level * TRAINER_HEARTS, ...had.map((p) => p.at))
  const power = Math.round(POWER_TRAINER * 100)
  const bestFriends = [game.partner, ...game.queue, ...game.graduates].filter((m) => heartsOf(m) >= HEART_CAP).length
  return (
    <section className="sec">
      <p className="muted">Trainer level {level} · {hearts.toLocaleString('en-IN')} ♥ across all your Pokemon. Every {TRAINER_HEARTS} is a level, with no last one. Perks you earn lie in your Bag as keepsakes.</p>
      <p className="muted">A Pokemon at {HEART_CAP} hearts is a Best Friend: it can hold a Mega Stone.{bestFriends > 0 ? ` You have ${bestFriends}.` : ''}</p>
      <div className="k-road">
        {(level > 0 || had.length > 0) && (
          <div className="k-step done collected" data-n="✓">
            <span className="road-stamp" aria-hidden>✓</span>
            <div><span className="name">{level > 0 ? `Level ${level} reached` : 'Perks earned'}</span>{had.length > 0 && <small>Yours for good: {had.map((p) => p.name).join(', ')}</small>}</div>
          </div>
        )}
        <Waiting game={game} prefix="trainer:" />
        {stops.map((at, i) => {
          const n = at % TRAINER_HEARTS === 0 ? at / TRAINER_HEARTS : null
          const perk = PERKS22.find((p) => p.at === at)
          return (
            <div key={at} className={`k-step ${i === 0 ? 'now' : 'ahead'}`} data-n={n ?? '♥'}>
              <KMedal on={i === 0} color="#f5b800"><ItemIcon id={perk?.icon ?? 'loot-sack'} size={24} /></KMedal>
              <div>
                <span className="name">{n === null ? perk!.name : `Level ${n}`}</span>
                {perk && <small>{n === null ? '' : `${perk.name}: `}{perk.text}</small>}
                {n !== null && <><small>+{power}% party power, and a choice of gift</small><Pick choice={trainerOptions(n)} /></>}
                {i === 0
                  ? <div className="road-meter"><Meter value={hearts - from} max={at - from} kind="gold" size="lg" name={`Hearts to ${n === null ? perk!.name : `Trainer level ${n}`}`} label={`${hearts} / ${at} ♥`} /></div>
                  : <small>at {at.toLocaleString('en-IN')} ♥</small>}
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}

/** What the level ring opens. It opens on the partner, whose level the ring shows; the Trainer's road is one tap beside it. */
export function LevelSheet({ game, onClose }: { game: Game; onClose: () => void }) {
  const [view, setView] = useState<'partner' | 'trainer' | 'case'>('partner')
  const menu: [typeof view, string, ReactNode, number][] = [
    ['partner', nameOf(game.partner.form), <img key="p" className="sprite road-tab-pic" src={still(game.partner.form, game.partner.shiny)} alt="" width={36} height={36} />, game.level],
    ['trainer', 'Trainer', <ItemIcon key="t" id="member-card" size={24} />, game.trainer.level],
  ]
  if(game.v23) menu.push(['case','Keepsakes',<ItemIcon key="case" id="relic-band" size={26}/>,game.megas.length])
  return (
    <Sheet title="Level road" onClose={onClose}>
      <div className="road-sheet">
        <h2 className="k-type">Level road</h2>
        <nav className="pmenu" style={{ ['--n' as string]: menu.length } as CSSProperties} role="tablist" aria-label="Whose levels">
          {menu.map(([id, name, icon, badge]) => (
            <button key={id} type="button" role="tab" aria-selected={view === id} className={`pmenu-btn ${view === id ? 'on' : ''}`} onClick={() => { setView(id); play('tap') }}>
              <span className="pmenu-icon">{icon}{id!=='case' && <i className="pmenu-badge">{badge}</i>}</span>
              <b>{name}</b>
            </button>
          ))}
        </nav>
        {view === 'case' ? <Keepsakes game={game}/> : view === 'partner' ? <PartnerRoad game={game} /> : <TrainerRoad game={game} />}
      </div>
    </Sheet>
  )
}
