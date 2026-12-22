// The panels from before the journey, inside the new world: only for a game that has no trips, dens or arenas yet. Fetched when one is opened.
import { LeaderCard } from '../App.tsx'
import { BossLog, BossTile } from '../Boss.tsx'
import { FrontierWin, LegendWin } from '../Champion.tsx'
import type { Game } from '../../core/fold.ts'
import { ShopTab } from '../Play.tsx'

export default function OldPanel({ id, game }: { id: string; game: Game }) {
  return id === 'mart' ? <ShopTab game={game} /> : id === 'gym' ? <LeaderCard game={game} /> : id === 'boss' ? <><BossTile game={game} /><BossLog game={game} /></> : id === 'frontier' ? <><FrontierWin game={game} /><LegendWin game={game} /></> : null
}
