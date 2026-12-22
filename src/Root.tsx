// Which game is on the screen: the world of the journey once it has begun on this ledger (core/journey.ts), and the one from before it until then.
import { Fragment, Suspense, useEffect } from 'react'
import { Classic } from './lib/later.ts'
import { start, useView } from './lib/store.ts'
import { Shell } from './world/Shell.tsx'
import { Resting } from './world/Adventures.tsx'
import { Threshold } from './world/Threshold.tsx'

export function Root() {
  const view = useView()
  useEffect(() => start(), [])
  // while the ledger is read nobody knows yet: the shell has the quiet screen for that
  // another adventure is another game: every screen starts again, with nothing left over from the last one
  if (view.game.trips.on || view.status === 'connecting') return <Shell key={view.play.id} />
  return <Fragment key={view.play.id}><Suspense fallback={null}><Classic /></Suspense>{view.play.resting ? <Resting /> : <Threshold today={view.today} />}</Fragment>
}
