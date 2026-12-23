// Today: the road the day went down, from first light to the stars, and on it what each thing you did lit. Then the two small choices it leaves you, and how
// you are keeping. Everything here is read from the day; only the move and the Max day's gift are taps.
import { useMemo, useState, type CSSProperties } from 'react'
import { itemName } from '../../core/economy.ts'
import { EDGES } from '../../core/battle.ts'
import { CARDIO_DAY_MIN, rhythmOf, type Pace as Rhythm } from '../../core/fitness.ts'
import type { DayFacts } from '../../core/facts.ts'
import { nameOf, type Game } from '../../core/fold.ts'
import { maxChoices } from '../../core/special.ts'
import { MOVES, RUSH_TEAM, moveNames, technique, weeklyMoves, type Move } from '../../core/techniques.ts'
import { STEPS_PER_TRIP, sumTrips, WIND_WEEK, type TripSource } from '../../core/trips.ts'
import { ItemIcon } from '../Item.tsx'
import { fmtDay } from '../lib/art.ts'
import { play } from '../lib/sfx.ts'
import { useItem, type View as Store } from '../lib/store.ts'
import { TopLine } from './bits.tsx'
import { nameFor } from './care.ts'
import { dayRoad, dayStops, dayTall, roomView } from './listart.ts'
import { Scene } from './Scene.tsx'
import type { Nav } from './Shell.tsx'

/** In the order a day has them. */
const ROAD: [TripSource, string][] = [['arbor', 'Arbor'], ['steps', 'Walking'], ['code', 'Code'], ['fitness', 'Gym'], ['chores', 'Half your habits'], ['guitar', 'Guitar']]
const fmt = (n: number) => n.toLocaleString('en-IN'), hours = (m: number) => `${Math.floor(m / 60)} h ${m % 60} min`

export function Today({ view, nav }: { view: Store; nav: Nav }) {
  const { game, facts, nights } = view, f = facts[facts.length - 1], habits = f?.habits ?? [], steps = f?.body?.steps, got = game.trips.from, wind = game.trips.wind, ran = f?.body?.cardioMin, r = rhythmOf(facts), night = nights[game.today.day], slip = game.slip
  const pillars = habits.filter((h) => h.pillar), rest = habits.filter((h) => !h.pillar), sum = sumTrips(got)
  const road = ROAD.filter(([s]) => s === 'steps' || s === 'chores' || pillars.some((h) => h.tag === s)).map(([id, name]) => ({ id, name, on: Boolean(got[id]) })), key = road.map((s) => s.id + Number(s.on)).join()
  const paint = useMemo(() => dayRoad(road), [key])
  const say = (s: TripSource) => (s === 'steps' ? (typeof steps === 'number' ? `${fmt(steps)} steps · one for each ${fmt(STEPS_PER_TRIP)}` : 'No reading yet') : got[s] ? 'Done' : s === 'chores' ? `${rest.filter((h) => h.frac >= 1).length} of ${rest.length} ticked` : 'Not yet')
  return (
    <div className="day-room">
      <TopLine title="Today" onBack={nav.back} dark><b className="day-sum"><Trip />{sum || 'No'} {sum === 1 ? 'trip' : 'trips'} earned</b></TopLine>
      <main className="w-scroll">
        <div className="road24" style={{ height: dayTall(road.length) * 3 }}><Scene keyed={key} paint={(g, w, h, t) => paint(g, roomView(w, h, 0), t)}>
          {({ w, k }) => <ul>{dayStops(road.length, w).map(([x, y], i) => { const s = road[i], n = got[s.id] ?? 0; return (
            <li key={s.id} className={s.on ? 'on' : ''} style={{ left: x * k, top: y * k }}><b>{s.name}</b><small>{say(s.id)}</small>{n > 0 && <em aria-label={`${n} ${n === 1 ? 'trip' : 'trips'}`}>{Array.from({ length: Math.min(n, 3) }, (_, j) => <Trip key={j} />)}{n > 3 && `×${n}`}</em>}</li>
          ) })}</ul>}
        </Scene></div>
        {(slip || game.warnings.length > 0) && <section className="day-slip">
          {slip && <p>Nothing was ticked on {fmtDay(slip.empty)}{slip.leader ? `, and the leader won back ${slip.leader} HP` : ''}. Nothing finished is ever lost.</p>}
          {game.warnings.map((w) => <p key={w} role="alert">{w}</p>)}
        </section>}
        <MaxGift game={game} />
        {f && game.v22 && <DayMove key={game.today.day} game={game} f={f} />}
        <section className="day-body">
          <h2>How you are keeping</h2>
          <ul className="keep24">{([['Strength', 'red', 'muscle-band', r.strength, `${r.strength.week} this week`], ['Endurance', 'blue', 'swift-wing', r.endurance, r.endurance.word === 'No reading' ? 'Waiting for Google Health' : `${r.endurance.week} this week`], ['Movement', 'green', 'float-stone', r.movement, r.movement.word === 'No reading' ? 'Waiting for Google Health' : `${fmt(r.movement.week)} steps a day`]] as [string, string, string, Rhythm, string][]).map(([name, tone, icon, p, note]) => <li key={name} className={`d-${tone}`} style={{ ['--p']: Math.round(p.share * 100) } as CSSProperties}><span className="dial-face"><ItemIcon id={icon} size={48} /></span><b>{name}</b><small>{note}</small></li>)}</ul>
          <div className="day-row"><span className="day-art"><ItemIcon id="swift-wing" size={72} />{wind.bank > 0 && <b aria-hidden>{wind.bank}</b>}</span><p><b>Second wind, {wind.bank} waiting</b>{typeof ran !== 'number' ? `No exercise reading for today yet. A run, ride, swim or row of ${CARDIO_DAY_MIN} minutes, recorded on the band or in Google Health, gives one.` : ran >= CARDIO_DAY_MIN ? wind.today ? `${ran} min of cardio today: that is one.` : `${ran} min of cardio today. This week has given its ${WIND_WEEK}: the rest is for you.` : ran > 0 ? `${ran} min of cardio so far. ${CARDIO_DAY_MIN} makes a second wind.` : `No cardio recorded today, and nothing is lost: they wait. Steps do not make one.`}</p></div>
          {game.trips.edges.length > 0 && <><h2>In battle today</h2><ul className="charms24">{game.trips.edges.map((e) => <li key={e}><ItemIcon id={EDGES[e].icon} size={48} /><b>{EDGES[e].name}</b><small>{EDGES[e].text}</small></li>)}</ul></>}
          {game.today.groomed && <div className="day-row"><span className="day-art"><ItemIcon id="soothe-bell" size={72} /></span><p><b>Well looked after</b>A heart for {nameFor(game.partner)}.</p></div>}
          {game.sleep.state === 'measured' && <div className="day-row"><span className="day-art"><ItemIcon id="lunar-wing" size={72} /></span><p><b>Last night</b>{typeof night?.sleepMin === 'number' ? `${hours(night.sleepMin)} asleep${typeof night.deepMin === 'number' ? `, ${night.deepMin} min of it deep` : ''}. ` : ''}The band scored it {game.sleep.score}.</p></div>}
        </section>
      </main>
    </div>
  )
}
/** A trip, as a thing you can hold: a brass piece with a boot on it. */
const Trip = () => <i className="trip24" aria-hidden />

const ICON: Record<Move, string> = { pursuit: 'razor-claw', focus: 'focus-sash', rush: 'power-bracer' }
/** One move a day, charged by the day's work: at the wild one, into your partner, or into the three behind it. All three in a week earn a shard. */
function DayMove({ game, f }: { game: Game; f: DayFacts }) {
  const [pick, setPick] = useState<Move>(), charge = game.moveCharge ?? 0, used = game.today.technique, wild = game.wild, behind = game.team.slice(0, RUSH_TEAM), { moves, shard } = weeklyMoves(game.days, game.today.day)
  const room: Record<Move, number> = { pursuit: wild && !wild.caught ? wild.hp : 0, focus: Infinity, rush: behind.length ? Infinity : 0 }
  const see = (m: Move) => (used?.move === m ? used.amount : Math.min(technique(f.day, charge, m, game.days.at(-2)).amount, room[m]))
  const names = behind.map((x) => nameFor(x)).join(', '), foe = wild ? nameOf(wild.form) : 'Pokémon'
  const does = (m: Move, n: number) => (m === 'focus' ? `+${n} XP for ${nameFor(game.partner)}` : m === 'rush' ? `+${n} XP shared by ${names || 'your team'}` : `${n} HP off the wild ${foe}`)
  /** who it goes to, said on the banner itself */
  const whom: Record<Move, string> = { pursuit: room.pursuit ? `off the wild ${foe}` : 'Nobody wild is here', focus: `for ${nameFor(game.partner)}`, rush: room.rush ? `shared by ${behind.length === 1 ? names : `the ${behind.length} behind`}` : 'Nobody is behind yet' }
  const m = used?.move ?? pick
  return (
    <section className="move24">
      <header><h2>Today’s move</h2><span className="charge24" role="img" aria-label={`${charge} of 4 charged`}>{[1, 2, 3, 4].map((n) => <i key={n} className={charge >= n ? 'on' : ''} />)}</span></header>
      <p className="move-say">{used ? 'A different one tomorrow is stronger.' : charge ? 'Your work has charged one. Where does it go?' : 'Code, training, guitar or Arbor charges it.'}</p>
      <div className="moves3">{MOVES.map((x) => { const n = room[x] ? see(x) : 0; return <button key={x} type="button" className={`mv-${x} ${used?.move === x ? 'spent' : ''}`} aria-pressed={m === x} disabled={Boolean(used) || !charge || !room[x]} onClick={() => { setPick(pick === x ? undefined : x); play('tap') }}><img src={`${import.meta.env.BASE_URL}techniques/${ICON[x]}.png`} alt="" width={72} height={72} className="pix" /><b>{moveNames[x]}</b>{n > 0 && <strong>{x === 'pursuit' ? '−' : '+'}{n}<small>{x === 'pursuit' ? 'HP' : 'XP'}</small></strong>}<span>{whom[x]}</span>{moves.has(x) && <em aria-label="Used this week">✓</em>}</button> })}</div>
      <p aria-live="polite" className="move-does">{m ? `${does(m, see(m))}.` : ''}</p>
      {!used && m && <button type="button" className="big b-red" onClick={() => { if (useItem('', '', 'technique', m)) { play('level'); setPick(undefined) } }}><b>Use {moveNames[m]}</b></button>}
      <p className="week3"><ItemIcon id={shard} size={48} /><span>{moves.size === MOVES.length ? `All three this week: the ${itemName(shard)} is yours.` : `Each once by Sunday earns a ${itemName(shard)}. ${moves.size} of 3.`}</span></p>
    </section>
  )
}
/** A Max day: every pillar and three-quarters of the rest. One gift, chosen. */
function MaxGift({ game }: { game: Game }) {
  if (!game.v23 || game.tier.tier !== 4) return null
  const got = game.today.maxPrize
  return <section className="max24"><h2>A Max day</h2><p>{got ? `${itemName(got.item)}${got.count > 1 ? ` × ${got.count}` : ''} went to Collect.` : 'Everything you set out to do. Choose one.'}</p>{!got && <div className="gifts3">{maxChoices(game.partner.form).map((p) => <button key={p.name} type="button" onClick={() => { if (useItem('', game.partner.uid, 'maxcast', p.name)) play('collect') }}><ItemIcon id={p.item} size={72} /><b>{itemName(p.item)}{p.count > 1 ? ` × ${p.count}` : ''}</b>{p.coins > 0 && <small>+{p.coins} coins</small>}</button>)}</div>}</section>
}
