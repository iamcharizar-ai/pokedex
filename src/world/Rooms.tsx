// The rooms you go into from the map or the camp. Each has its own look and a way back. What is inside most of them is still the panel it was
// before version 24 (they are rebuilt one at a time, in the plan's later phases); nothing you could do before is gone.
import { useMemo, useState } from 'react'
import type { Game } from '../../core/fold.ts'
import { ITEMS, itemName } from '../../core/economy.ts'
import { SLEEP_HABIT } from '../../core/rules.ts'
import { EDGES } from '../../core/battle.ts'
import { STEPS_PER_TRIP, sumTrips, WIND_WEEK, type TripSource } from '../../core/trips.ts'
import { CARDIO_DAY_MIN, rhythmOf, type Pace as Rhythm } from '../../core/fitness.ts'
import { LeaderCard, Pace, RulesTab, SlipNote, Talk, TrainerTab } from '../App.tsx'
import { BossLog, BossTile } from '../Boss.tsx'
import { FrontierWin, LegendWin } from '../Champion.tsx'
import { ItemIcon } from '../Item.tsx'
import { Bag, IncenseWin, ShopTab } from '../Play.tsx'
import { SleepWin } from '../Sleep.tsx'
import { useItemNews } from '../lib/newitems.ts'
import { bagCounts } from '../Play.tsx'
import { Commands, WeeklyQuest } from '../screens/Commands.tsx'
import { Garden } from '../screens/Garden.tsx'
import { LabV22 } from '../screens/LabV22.tsx'
import { Nursery } from '../screens/Nursery.tsx'
import { MaxPanel } from '../screens/Special.tsx'
import type { View as Store } from '../lib/store.ts'
import { TopLine } from './bits.tsx'
import { Workshop } from './forge/Workshop.tsx'
import { Frontier } from './Frontier.tsx'
import { Gym } from './Gym.tsx'
import type { Nav } from './Shell.tsx'

export type RoomId = 'garden' | 'nursery' | 'forge' | 'lab' | 'mart' | 'gym' | 'boss' | 'trainer' | 'day' | 'frontier'
const NAME: Record<RoomId, [string, string]> = {
  garden: ['Berry Garden', 'Water you log grows it'], nursery: ['Nursery', 'Kept warm by your steps'], forge: ['The Forge', 'Three shards, one stone'], lab: ['Professor’s Lab', 'Everyone in storage helps here'],
  mart: ['Poké Mart', 'Everything for the road'], gym: ['The Gym', 'Your pillars fight this one'], boss: ['The Den', 'Something large, until Sunday'], trainer: ['Trainer Card', 'How far you have come'], day: ['Today', 'What your day has done'], frontier: ['Battle Frontier', 'For the long run'],
}

export function Room({ id, view, nav }: { id: RoomId; view: Store; nav: Nav }) {
  // the Forge and the Gym are rooms of their own making
  return id === 'forge' ? <Workshop game={view.game} nav={nav} /> : id === 'frontier' && view.game.trips.on ? <Frontier game={view.game} nav={nav} /> : id === 'gym' && view.game.league.fight ? <Gym game={view.game} nav={nav} /> : <Panel id={id} view={view} nav={nav} />
}
function Panel({ id, view, nav }: { id: RoomId; view: Store; nav: Nav }) {
  const { game } = view
  const [rules, setRules] = useState(false)
  return (
    <div className={`room r-${id}`}>
      <TopLine title={NAME[id][0]} sub={NAME[id][1]} onBack={nav.back} dark>{id === 'trainer' && <button type="button" className="mini" onClick={() => setRules(!rules)}>{rules ? 'Card' : 'Rules'}</button>}</TopLine>
      <main className="w-scroll legacy room-in">
        {id === 'garden' && <Garden game={game} key={game.today.day} />}
        {id === 'nursery' && <Nursery game={game} onShop={() => nav.swap({ k: 'room', id: 'mart' })} />}
        {id === 'lab' && <LabV22 game={game} onOpen={(uid) => nav.open({ k: 'mon', uid })} />}
        {id === 'mart' && <ShopTab game={game} />}
        {id === 'gym' && <LeaderCard game={game} />}
        {id === 'boss' && <><BossTile game={game} /><BossLog game={game} /></>}
        {id === 'frontier' && <><FrontierWin game={game} /><LegendWin game={game} /></>}
        {id === 'trainer' && (rules ? <RulesTab game={game} onTour={() => undefined} /> : <TrainerTab game={game} />)}
        {id === 'day' && <Day view={view} />}
      </main>
    </div>
  )
}

const FROM: Record<TripSource, [string, string]> = { steps: ['Walking', 'float-stone'], code: ['Code', 'scope-lens'], fitness: ['Gym', 'muscle-band'], arbor: ['Arbor', 'miracle-seed'], guitar: ['Guitar', 'metronome'], chores: ['Half your habits', 'journal'] }
function Day({ view }: { view: Store }) {
  const { game, facts, nights } = view, f = facts[facts.length - 1], habits = f?.habits ?? [], steps = f?.body?.steps
  const got = game.trips.from, wind = game.trips.wind, ran = f?.body?.cardioMin, r = rhythmOf(facts)
  return (
    <>
      <section className="day24">
        <h2>{sumTrips(got) || 'No'} {sumTrips(got) === 1 ? 'trip' : 'trips'} earned today</h2>
        <ul>{(Object.keys(FROM) as TripSource[]).filter((s) => s === 'steps' || s === 'chores' || habits.some((h) => h.pillar && h.tag === s)).map((s) => <li key={s} className={got[s] ? 'on' : ''}><ItemIcon id={FROM[s][1]} size={24} /><span><b>{FROM[s][0]}</b><small>{s === 'steps' ? (typeof steps === 'number' ? `${steps.toLocaleString('en-IN')} steps · one for each ${STEPS_PER_TRIP.toLocaleString('en-IN')}` : 'No reading yet') : got[s] ? 'Done' : s === 'chores' ? `${habits.filter((h) => !h.pillar && h.frac >= 1).length} of ${habits.filter((h) => !h.pillar).length} ticked` : 'Not yet'}</small></span><em>+{got[s] ?? 0}</em></li>)}</ul>
        <h3>Second wind <small>{wind.bank} waiting</small></h3>
        <p className="wind-say"><ItemIcon id="swift-wing" size={48} /><span>{typeof ran !== 'number' ? `No exercise reading for today yet. A run, ride, swim or row of ${CARDIO_DAY_MIN} minutes, recorded on the band or in Google Health, gives one.` : ran >= CARDIO_DAY_MIN ? wind.today ? `${ran} min of cardio today: that is one.` : `${ran} min of cardio today. This week has given its ${WIND_WEEK}: the rest is for you.` : ran > 0 ? `${ran} min of cardio so far. ${CARDIO_DAY_MIN} makes a second wind.` : `No cardio recorded today, and nothing is lost: they wait. Steps do not make one.`}</span></p>
        <h3>Your rhythm</h3>
        <ul className="rhythm">{([['Strength', 'red', r.strength, `${r.strength.week} this week`], ['Endurance', 'blue', r.endurance, r.endurance.word === 'No reading' ? 'Waiting for Google Health' : `${r.endurance.week} this week`], ['Movement', 'green', r.movement, r.movement.word === 'No reading' ? 'Waiting for Google Health' : `${r.movement.week.toLocaleString('en-IN')} steps a day`]] as [string, string, Rhythm, string][]).map(([name, tone, p, note]) => <li key={name}><b>{name}</b><i className={`d-${tone}`}><u style={{ width: `${Math.round(p.share * 100)}%` }} /></i><span>{note}</span></li>)}</ul>
        {game.trips.edges.length > 0 && <><h3>In battle today</h3><ul className="edges">{game.trips.edges.map((e) => <li key={e}><ItemIcon id={EDGES[e].icon} size={24} /><span><b>{EDGES[e].name}</b>{EDGES[e].text}</span></li>)}</ul></>}
      </section>
      <SlipNote game={game} />
      {game.warnings.map((w) => <p key={w} className="notice warn">{w}</p>)}
      <MaxPanel game={game} />
      <div className="encounter"><Commands key={game.today.day} game={game} fact={f} /></div>
      <Talk game={game} pillars={habits.filter((h) => h.pillar)} sleepH={habits.find((h) => h.id === SLEEP_HABIT && !h.measured)} />
      <Pace game={game} />
      {game.sleep.state === 'measured' && <SleepWin game={game} nights={nights} />}
      <WeeklyQuest game={game} />
    </>
  )
}

export function BagTab({ game, nav }: { game: Game; nav: Nav }) {
  const counts = useMemo(() => bagCounts(game), [game])
  const news = useItemNews(counts, game.days.length > 0)
  return (
    <div className="w-scroll bagtab">
      <header className="bag-h"><h1>Bag</h1><button type="button" className="mini" onClick={() => nav.open({ k: 'room', id: 'mart' })}><ItemIcon id="coin" size={24} />To the Mart</button></header>
      <main className="legacy"><Bag game={game} news={news} /><IncenseWin game={game} /></main>
    </div>
  )
}
export { ITEMS, itemName }
