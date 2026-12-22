// The rooms you go into from the map or the camp. Each is a place of its own with a way back. The old panels are only for a game whose journey
// has not begun, which has no trips, dens or arenas yet.
import { LeaderCard } from '../App.tsx'
import { BossLog, BossTile } from '../Boss.tsx'
import { FrontierWin, LegendWin } from '../Champion.tsx'
import { ShopTab } from '../Play.tsx'
import type { View as Store } from '../lib/store.ts'
import { TopLine } from './bits.tsx'
import { Workshop } from './forge/Workshop.tsx'
import { Frontier } from './Frontier.tsx'
import { Gym } from './Gym.tsx'
import { GardenRoom } from './Garden.tsx'
import { LabRoom } from './Lab.tsx'
import { Mart } from './Mart.tsx'
import { NurseryRoom } from './Nursery.tsx'
import { TrainerRoom } from './Trainer.tsx'
import { Quests } from './Quests.tsx'
import { Den } from './Raid.tsx'
import { Today } from './Today.tsx'
import { TrialsRoom } from './Trials.tsx'
import type { Nav } from './Shell.tsx'

export type RoomId = 'garden' | 'nursery' | 'forge' | 'lab' | 'mart' | 'gym' | 'boss' | 'trainer' | 'day' | 'frontier' | 'quests' | 'trials'
const NAME: Record<RoomId, [string, string]> = {
  trials: ['Leaders’ challenges', 'A team made a certain way'], garden: ['Berry Garden', 'Water you log grows it'], nursery: ['Nursery', 'Kept warm by your steps'], forge: ['The Forge', 'Three shards, one stone'], lab: ['Professor’s Lab', 'Everyone in storage helps here'],
  mart: ['Poké Mart', 'Everything for the road'], gym: ['The Gym', 'Your pillars fight this one'], boss: ['The Den', 'Something large, until Sunday'], trainer: ['Trainer Card', 'How far you have come'], day: ['Today', 'What your day has done'], quests: ['Rumours', 'Legends, and where they were seen'], frontier: ['Battle Frontier', 'For the long run'],
}

export function Room({ id, view, nav }: { id: RoomId; view: Store; nav: Nav }) {
  // the Forge and the Gym are rooms of their own making
  return id === 'trials' ? <TrialsRoom game={view.game} nav={nav} /> : id === 'day' ? <Today view={view} nav={nav} /> : id === 'mart' && view.game.scenes ? <Mart game={view.game} nav={nav} /> : id === 'lab' ? <LabRoom game={view.game} nav={nav} /> : id === 'trainer' ? <TrainerRoom game={view.game} facts={view.facts} deeds={view.deeds} nav={nav} /> : id === 'nursery' ? <NurseryRoom game={view.game} nav={nav} /> : id === 'garden' && view.game.v23 ? <GardenRoom key={view.game.today.day} game={view.game} nav={nav} /> : id === 'boss' && view.game.trips.on ? <Den game={view.game} nav={nav} /> : id === 'quests' ? <Quests game={view.game} nav={nav} /> : id === 'forge' ? <Workshop game={view.game} nav={nav} /> : id === 'frontier' && view.game.trips.on ? <Frontier game={view.game} nav={nav} /> : id === 'gym' && view.game.league.fight ? <Gym game={view.game} nav={nav} /> : <Panel id={id} view={view} nav={nav} />
}
function Panel({ id, view, nav }: { id: RoomId; view: Store; nav: Nav }) {
  const { game } = view
  return (
    <div className={`room r-${id}`}>
      <TopLine title={NAME[id][0]} sub={NAME[id][1]} onBack={nav.back} dark></TopLine>
      <main className="w-scroll legacy room-in">
        {id === 'mart' && <ShopTab game={game} />}
        {id === 'gym' && <LeaderCard game={game} />}
        {id === 'boss' && <><BossTile game={game} /><BossLog game={game} /></>}
        {id === 'frontier' && <><FrontierWin game={game} /><LegendWin game={game} /></>}
      </main>
    </div>
  )
}
