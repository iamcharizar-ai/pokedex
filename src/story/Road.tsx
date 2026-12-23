// The way between two places: you and whoever is with you, through everywhere in between. It costs nothing; a tap hurries it along.
import { useEffect, useMemo, useState, type CSSProperties } from 'react'
import { nameOf, type Game } from '../../core/fold.ts'
import { ROUTES, type Biome } from '../../core/trips.ts'
import { still } from '../lib/art.ts'
import { play } from '../lib/sfx.ts'
import { paintPath } from '../world/camp.ts'
import { soilOf, trodden } from '../world/Home.tsx'
import { Place } from '../world/Place.tsx'
import { youArt } from '../world/you.ts'
import { flies, roadTo } from './first.ts'
import { useWaiting } from './near.ts'
import { personOf } from './cast.ts'
const SAID = ['{mon} finds a stick. {mon} drops the stick. {mon} has found a better stick.', 'The road bends for no reason anyone remembers.', 'Somebody has left a row of small stones along the wall, sorted by size.', 'You walk. It is easier than it was last week.', 'A gate, held shut with a very old shoelace. You tie it again behind you.', '{mon} walks ahead, and stops, and looks back to see that you are coming.', 'Two people pass the other way. They nod. There were no people on this road in the spring.', 'Rain, for about a minute. Then the smell of it, for an hour.', 'The wall has been mended here, not long ago, and not very well.', 'You hum something. {mon} joins in, a bit flat.']
const MS = 2300
export default function Road({ game, from, to, onArrive }: { game: Game; from: Biome; to: Biome; onArrive: () => void }) {
  const wing = flies(game, from, to), legs = useMemo(() => { const w = roadTo(from, to, game.trips.open) ?? [to]; return wing ? [to] : w.length > 1 ? w.slice(1) : w }, []), [i, setI] = useState(0), who = useWaiting(game)
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, at = legs[Math.min(i, legs.length - 1)], waits = who.get(at)
  const on = () => { if (i + 1 >= legs.length) onArrive(); else { play('nav'); setI(i + 1) } }
  useEffect(() => { const id = window.setTimeout(on, MS); return () => clearTimeout(id) }, [i])
  const line = wing ? 'Fennimore goes over the edge without asking whether you are ready. The whole valley tips up to look at you.' : i < legs.length - 1 && waits ? `${personOf(waits.who).name} is here, and waves you on. “Later!”` : SAID[(game.trips.n * 3 + i * 7 + at.length) % SAID.length].replaceAll('{mon}', nameOf(game.partner.form))
  return (
    <button type="button" className={`roadway24 ${wing ? 'wing' : ''}`} onClick={on} aria-label={`On the way to ${ROUTES[to].name}. Tap to go on.`} style={{ ['--ms' as string]: `${MS + 400}ms` } as CSSProperties}>
      <Place key={at} place={at} horizon={wing ? 0.72 : 0.5} seed={`road${at}`} paint={(g, v, t) => { if (!wing && trodden(at)) paintPath(g, { w: v.w, h: v.h, horizon: v.lay.horizon, dark: v.dark, warm: v.warm ?? 0, t, soil: soilOf(at) }) }} />
      <span className="way-pair" key={`p${i}`} style={calm ? { left: '34%', animation: 'none' } : undefined}>{wing ? <><img src={still('pidgeot')} alt="" width={144} height={144} /><img src={youArt(game)} alt="" width={80} height={80} className="rider" /></> : <><img src={still(game.partner.form, game.partner.shiny)} alt="" width={96} height={96} /><img src={youArt(game)} alt="" width={96} height={96} /></>}</span>
      <span className="way-say"><b>{ROUTES[at].name}</b><span>{line}</span></span>
    </button>
  )
}
