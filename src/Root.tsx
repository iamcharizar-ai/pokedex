// Which game is on the screen: the world of the journey once it has begun on this ledger (core/journey.ts), and the one from before it until then.
import { useEffect } from 'react'
import App from './App.tsx'
import { start, useView } from './lib/store.ts'
import { Shell } from './world/Shell.tsx'
import { Threshold } from './world/Threshold.tsx'

export function Root() {
  const view = useView()
  useEffect(() => start(), [])
  // while the ledger is read nobody knows yet: the shell has the quiet screen for that
  if (view.game.trips.on || view.status === 'connecting') return <Shell />
  return <><App /><Threshold today={view.today} /></>
}
