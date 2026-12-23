// A gym: the leader in their own place, their team behind them, and everything you can know before you walk in. Their team and its
// levels never change (core/gymfight.ts): you train, come back, and beat the ones who beat you. Losing costs a trip, still teaches your team, and leaves you knowing more.
import { Suspense, useEffect, useState, type CSSProperties } from 'react'
import { nameOf, isGym, leaderOf, type Game } from '../../core/fold.ts'
import { gymFoes, gymPlace, leaderTeam, lessonOf, LESSONS, readGymNumber } from '../../core/gymfight.ts'
import { LEAGUES, lineup } from '../../core/gyms.ts'
import { levelOf } from '../../core/rules.ts'
import { opensWhen } from '../lib/unlock.ts'
import { SPECIES } from '../../core/species.ts'
import { ALL_TYPES, effect } from '../../core/types.ts'
import { ItemIcon } from '../Item.tsx'
import { badgeArt, badgeName, badgeWon, leaderArt, still } from '../lib/art.ts'
import { play } from '../lib/sfx.ts'
import { typeColor } from '../screens/types.ts'
import { TopLine, TypeSign, typesOf } from './bits.tsx'
import { gymTrip, hitsHard, keepTrip, monOf, squadOf } from './outing.ts'
import { lineupHall } from './Stadium.ts'
import { Place } from './Place.tsx'
import { Squad } from './Squad.tsx'
import { TalkOver, useWaiting } from '../story/near.ts'
import type { Nav } from './Shell.tsx'

export function Gym({ game, nav }: { game: Game; nav: Nav }) {
  const { league, trips } = game, t = leaderOf(league.index, league.slot), l = LEAGUES[league.index]
  const [squad, setSquad] = useState(() => squadOf(game))
  // why they stand here is told the first time you come
  const meet = useWaiting(game).get('gym'), [told, setTold] = useState<string | null>(null), [scene, setScene] = useState<string | null>(null)
  // not at once: the last rows of the ledger may still be on their way, and it may have been told already
  useEffect(() => { if (!meet || told === meet.id) { setScene(null); return } const id = window.setTimeout(() => setScene(meet.id), 350); return () => clearTimeout(id) }, [meet?.id, told])
  if (!t || !l) return <div className="room gym24"><TopLine title="The Gym" sub="Every league is beaten" onBack={nav.back} dark /><p className="gym-none">They are all back tomorrow, one rank stronger.</p></div>
  const key = readGymNumber(league.n)!, team = leaderTeam(league.index, league.slot), foes = gymFoes(key)
  const lesson = LESSONS[lessonOf(league.index, league.slot)], mine = Math.max(1, ...squad.map((u) => { const m = monOf(game, u); return m ? levelOf(m.xp) : 1 }))
  const gym = isGym(league.index, league.slot), role = gym ? `Gym ${league.slot + 1} of ${l.gyms.length}` : league.slot === lineup(l).length - 1 ? 'Champion' : 'Elite Four'
  const known = (form: string) => Boolean(game.dex[SPECIES[form]?.f ?? form])
  /** what beats the leader's own type */
  const beats = ALL_TYPES.filter((x) => effect(x, [t.type]) > 1)
  const strong = (uid: string): boolean => { const m = monOf(game, uid); return Boolean(m && hitsHard(m, [t.type])) }
  // the last try at this leader: how near it was
  const last = [...trips.log].reverse().find((x) => x.gym && x.n < league.n && readGymNumber(x.n)!.lap === key.lap && x.gym.league === league.index && x.gym.slot === league.slot)
  const nearly = last?.gym && last.form ? `Last time ${last.gym.down === 0 ? 'none' : last.gym.down} of ${last.gym.of} fell, and ${nameOf(last.form)} had ${Math.max(1, Math.round(last.gym.left * 100))}% left. It is weak to ${ALL_TYPES.filter((x) => effect(x, typesOf(last.form!)) > 1).slice(0, 4).join(', ')}.` : null
  /** what has changed since then: only ever your side of it */
  const grown = last?.gym?.best && mine > last.gym.best ? ` Your best was Lv ${last.gym.best} then, and is Lv ${mine} now.` : ''
  const go = () => {
    if (trips.bank < 1 || league.waiting) return
    const trip = gymTrip(game, squad)
    keepTrip(trip)
    play('throw')
    nav.swap({ k: 'battle', trip })
  }
  const n = foes.length
  return (
    <div className="room gym24" style={{ ['--tc' as string]: typeColor(t.type) } as CSSProperties}>
      {scene && <Suspense fallback={null}><TalkOver game={game} id={scene} onDone={() => setTold(scene)} /></Suspense>}
      <TopLine title={t.name} sub={`${l.name} · ${role}`} onBack={nav.back} dark><TypeSign t={t.type} /></TopLine>
      <div className="gym-hall">
        <Place scenery={lineupHall(t.type)} place={gymPlace(t)} horizon={0.46} seed={`gym${league.index}${league.slot}`}>
          {(v) => {
            const W = v.w * v.k, H = v.h * v.k, big = Math.min(192, Math.round(H * (gym ? .69 : .82))), side = Math.min(96, Math.min(W*.24,big*.7,H*.4))
            // the one they are known for stands beside them; the others wait on the far side
            const at: [number, number, number][] = n === 2 ? [[0.17, 0.78, 1], [0.83, 0.76, 1.5]] : [[0.13, 0.82, 1], [0.27, 0.6, 1], [0.83, 0.76, 1.5]]
            return (
              <>
                {team.map((form, i) => <img key={form} src={still(form)} alt={known(form) ? nameOf(form) : 'Not seen yet'} width={96} height={96} className={`gym-mon pix ${known(form) ? '' : 'dark'}`} style={{ left: W * at[i][0], top: H * at[i][1], width: side * at[i][2], height: side * at[i][2] }} />)}
                <img src={leaderArt(t)} alt={t.name} className="gym-lead pix" style={{ left: W / 2, top: H * 0.92, width: Math.max(68, big), height: Math.max(68, big) }} />
              </>
            )
          }}
        </Place>
        {gym && <ol className="gym-badges" aria-label={`${l.gyms.filter((_, i) => badgeWon(league, league.index, i)).length} of ${l.gyms.length} badges`}>{l.gyms.map((x, i) => { const art = badgeArt(league.index, i), won = badgeWon(league, league.index, i); return <li key={x.name} className={`${won ? 'won' : ''} ${i === league.slot ? 'next' : ''}`} title={badgeName(x)}>{art ? <img src={art} alt="" width={32} height={32} /> : <i />}</li> })}</ol>}
      </div>
      <div className="gym-panel">
        {league.waiting ? <p className="gym-wait">{opensWhen(game, l.region ?? 1, l.name)}</p> : <>
          <div className="gym-guard">
            <div><b>Lv {foes.map((f) => f.lv).join(' · ')}</b><span><small>your best </small>Lv {mine}</span></div>
            <p>{league.tries ? 'The same team as last time.' : 'This team never changes.'} {mine < foes[foes.length - 1].lv ? 'Trips and finished habits make yours stronger.' : 'You are strong enough to try.'}</p>
          </div>
          <div className="gym-lesson"><ItemIcon id={lesson.icon} size={48} /><p><b>{lesson.name}</b>{lesson.text} {lesson.tip}</p></div>
          {nearly ? <p className="gym-last">{nearly}{grown}</p> : <div className="gym-beats"><span>Strong against {t.type}</span>{beats.map((x) => <TypeSign key={x} t={x} small />)}</div>}
          <Squad game={game} squad={squad} strong={strong} onChange={setSquad} />
          <button type="button" className="big b-red" disabled={trips.bank < 1} onClick={go}><b>{trips.bank < 1 ? 'No trips left today' : league.tries ? 'Challenge again' : 'Challenge'}</b><small>{trips.bank < 1 ? 'Walk 5,000 steps or finish a pillar' : `Uses 1 of ${trips.bank} trips`}</small></button>
        </>}
      </div>
    </div>
  )
}
