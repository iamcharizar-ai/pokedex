// Today: what your day has done, and the two small choices it leaves you. Everything here is read from the day; only the move and the Max day's gift are taps.
import { useState } from 'react'
import { itemName } from '../../core/economy.ts'
import { EDGES } from '../../core/battle.ts'
import { CARDIO_DAY_MIN, rhythmOf, type Pace as Rhythm } from '../../core/fitness.ts'
import type { DayFacts } from '../../core/facts.ts'
import { leaderOf, nameOf, type Game } from '../../core/fold.ts'
import { maxChoices } from '../../core/special.ts'
import { MOVES, moveNames, technique, weeklyMoves, type Move } from '../../core/techniques.ts'
import { STEPS_PER_TRIP, sumTrips, WIND_WEEK, type TripSource } from '../../core/trips.ts'
import { ItemIcon } from '../Item.tsx'
import { fmtDay } from '../lib/art.ts'
import { play } from '../lib/sfx.ts'
import { useItem, type View as Store } from '../lib/store.ts'
import { TopLine } from './bits.tsx'
import { nameFor } from './care.ts'
import type { Nav } from './Shell.tsx'

const FROM: Record<TripSource, [string, string]> = { steps: ['Walking', 'float-stone'], code: ['Code', 'scope-lens'], fitness: ['Gym', 'muscle-band'], arbor: ['Arbor', 'miracle-seed'], guitar: ['Guitar', 'metronome'], chores: ['Half your habits', 'journal'] }
const fmt = (n: number) => n.toLocaleString('en-IN'), hours = (m: number) => `${Math.floor(m / 60)} h ${m % 60} min`

export function Today({ view, nav }: { view: Store; nav: Nav }) {
  const { game, facts, nights } = view, f = facts[facts.length - 1], habits = f?.habits ?? [], steps = f?.body?.steps, got = game.trips.from, wind = game.trips.wind, ran = f?.body?.cardioMin, r = rhythmOf(facts), night = nights[game.today.day], slip = game.slip
  const pillars = habits.filter((h) => h.pillar), rest = habits.filter((h) => !h.pillar)
  return (
    <div className="room r-day">
      <TopLine title="Today" sub="What your day has done" onBack={nav.back} dark />
      <main className="w-scroll room-in today24">
        <section className="day24">
          <h2>{sumTrips(got) || 'No'} {sumTrips(got) === 1 ? 'trip' : 'trips'} earned today</h2>
          <ul className="earned24">{(Object.keys(FROM) as TripSource[]).filter((s) => s === 'steps' || s === 'chores' || pillars.some((h) => h.tag === s)).map((s) => <li key={s} className={got[s] ? 'on' : ''}><ItemIcon id={FROM[s][1]} size={24} /><span><b>{FROM[s][0]}</b><small>{s === 'steps' ? (typeof steps === 'number' ? `${fmt(steps)} steps · one for each ${fmt(STEPS_PER_TRIP)}` : 'No reading yet') : got[s] ? 'Done' : s === 'chores' ? `${rest.filter((h) => h.frac >= 1).length} of ${rest.length} ticked` : 'Not yet'}</small></span><em>+{got[s] ?? 0}</em></li>)}</ul>
          {slip && <p className="slip24">Nothing was ticked on {fmtDay(slip.empty)}{slip.leader ? `, and the leader won back ${slip.leader} HP` : ''}. Nothing finished is ever lost.</p>}
          {game.warnings.map((w) => <p key={w} role="alert" className="slip24">{w}</p>)}
        </section>
        <MaxGift game={game} />
        {f && game.v22 && <DayMove key={game.today.day} game={game} f={f} />}
        <section className="day24">
          <h3>Second wind <small>{wind.bank} waiting</small></h3>
          <p className="wind-say"><ItemIcon id="swift-wing" size={48} /><span>{typeof ran !== 'number' ? `No exercise reading for today yet. A run, ride, swim or row of ${CARDIO_DAY_MIN} minutes, recorded on the band or in Google Health, gives one.` : ran >= CARDIO_DAY_MIN ? wind.today ? `${ran} min of cardio today: that is one.` : `${ran} min of cardio today. This week has given its ${WIND_WEEK}: the rest is for you.` : ran > 0 ? `${ran} min of cardio so far. ${CARDIO_DAY_MIN} makes a second wind.` : `No cardio recorded today, and nothing is lost: they wait. Steps do not make one.`}</span></p>
          <h3>Your rhythm</h3>
          <ul className="rhythm">{([['Strength', 'red', r.strength, `${r.strength.week} this week`], ['Endurance', 'blue', r.endurance, r.endurance.word === 'No reading' ? 'Waiting for Google Health' : `${r.endurance.week} this week`], ['Movement', 'green', r.movement, r.movement.word === 'No reading' ? 'Waiting for Google Health' : `${fmt(r.movement.week)} steps a day`]] as [string, string, Rhythm, string][]).map(([name, tone, p, note]) => <li key={name}><b>{name}</b><i className={`d-${tone}`}><u style={{ width: `${Math.round(p.share * 100)}%` }} /></i><span>{note}</span></li>)}</ul>
          {game.trips.edges.length > 0 && <><h3>In battle today</h3><ul className="edges">{game.trips.edges.map((e) => <li key={e}><ItemIcon id={EDGES[e].icon} size={24} /><span><b>{EDGES[e].name}</b>{EDGES[e].text}</span></li>)}</ul></>}
          {game.sleep.state === 'measured' && <><h3>Last night</h3><p className="wind-say"><ItemIcon id="lunar-wing" size={48} /><span>{typeof night?.sleepMin === 'number' ? `${hours(night.sleepMin)} asleep${typeof night.deepMin === 'number' ? `, ${night.deepMin} min of it deep` : ''}. ` : ''}The band scored it {game.sleep.score}.</span></p></>}
        </section>
      </main>
    </div>
  )
}

const ICON: Record<Move, string> = { pursuit: 'razor-claw', focus: 'focus-sash', rush: 'power-bracer' }
/** One move a day, charged by the day's work: at the wild one, the leader, or into your partner. All three in a week earn a shard. */
function DayMove({ game, f }: { game: Game; f: DayFacts }) {
  const [pick, setPick] = useState<Move>(), charge = game.moveCharge ?? 0, used = game.today.technique, wild = game.wild, leader = leaderOf(game.league.index, game.league.slot), { moves, shard } = weeklyMoves(game.days, game.today.day)
  const room: Record<Move, number> = { pursuit: wild && !wild.caught ? wild.hp : 0, focus: Infinity, rush: !leader || game.league.waiting || game.moments.some((m) => m.kind === 'gym' && m.day === f.day) ? 0 : game.league.hp }
  const see = (m: Move) => { const t = technique(f.day, charge, m, game.days.at(-2)); return Math.min(t.amount, room[m]) }
  const does = (m: Move, n: number) => (m === 'focus' ? `+${n} XP for ${nameFor(game.partner)}` : m === 'rush' ? `${n} off ${leader?.name ?? 'the leader'}’s guard` : `${n} HP off the wild ${wild ? nameOf(wild.form) : 'Pokémon'}`)
  const m = used?.move ?? pick
  return (
    <section className="day24 move24">
      <h3>Today’s move <span className="charge24" role="img" aria-label={`${charge} of 4 charged`}>{[1, 2, 3, 4].map((n) => <i key={n} className={charge >= n ? 'on' : ''} />)}</span></h3>
      <div className="moves3">{MOVES.map((x) => <button key={x} type="button" aria-pressed={m === x} disabled={Boolean(used) || !charge || !room[x]} onClick={() => { setPick(pick === x ? undefined : x); play('tap') }}><img src={`${import.meta.env.BASE_URL}techniques/${ICON[x]}.png`} alt="" width={48} height={48} className="pix" /><b>{moveNames[x]}</b>{moves.has(x) && <em aria-label="Used this week">✓</em>}</button>)}</div>
      <p aria-live="polite">{used ? `${does(used.move, used.amount)}. Another one tomorrow is stronger.` : !charge ? 'Code, training, guitar or Arbor charges it.' : m ? does(m, see(m)) : 'Your work has charged one. Where does it go?'}</p>
      {!used && m && <button type="button" className="big b-red" onClick={() => { if (useItem('', '', 'technique', m)) { play('level'); setPick(undefined) } }}><b>Use {moveNames[m]}</b></button>}
      <p className="week3"><ItemIcon id={shard} size={24} />{moves.size === MOVES.length ? `All three this week: the ${itemName(shard)} is yours.` : `Each once by Sunday earns a ${itemName(shard)}. ${moves.size} of 3.`}</p>
    </section>
  )
}
/** A Max day: every pillar and three-quarters of the rest. One gift, chosen. */
function MaxGift({ game }: { game: Game }) {
  if (!game.v23 || game.tier.tier !== 4) return null
  const got = game.today.maxPrize
  return <section className="day24 max24"><h3>A Max day</h3><p>{got ? `${itemName(got.item)}${got.count > 1 ? ` × ${got.count}` : ''} went to Collect.` : 'Everything you set out to do. Choose one.'}</p>{!got && <div className="moves3">{maxChoices(game.partner.form).map((p) => <button key={p.name} type="button" onClick={() => { if (useItem('', game.partner.uid, 'maxcast', p.name)) play('collect') }}><ItemIcon id={p.item} size={48} /><b>{itemName(p.item)}{p.count > 1 ? ` × ${p.count}` : ''}</b>{p.coins > 0 && <small>+{p.coins} coins</small>}</button>)}</div>}</section>
}
