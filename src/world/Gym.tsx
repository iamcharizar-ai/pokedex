// A gym: the leader in their own place, their team behind them, and everything you can know before you walk in. Your work through the week lowers their guard
// (their levels); the badge is won here, in a battle (core/gymfight.ts). Losing costs a trip and nothing else, and leaves you knowing more.
import { useState, type CSSProperties } from 'react'
import { nameOf, isGym, leaderOf, type Game } from '../../core/fold.ts'
import { GUARD_LV, gymFoes, gymPlace, leaderTeam, lessonOf, LESSONS, readGymNumber } from '../../core/gymfight.ts'
import { LEAGUES, lineup } from '../../core/gyms.ts'
import { GRADUATES_PER_REGION, WEAK_MULT } from '../../core/rules.ts'
import { SPECIES } from '../../core/species.ts'
import { ALL_TYPES, effect } from '../../core/types.ts'
import { ItemIcon } from '../Item.tsx'
import { badgeArt, badgeName, badgeWon, still } from '../lib/art.ts'
import { play } from '../lib/sfx.ts'
import { TAG_NAME } from '../App.tsx'
import { typeColor } from '../screens/types.ts'
import { TopLine, TypeSign, typesOf } from './bits.tsx'
import { gymTrip, hitsHard, keepTrip, monOf, squadOf } from './outing.ts'
import { Place } from './Place.tsx'
import { Squad } from './Squad.tsx'
import type { Nav } from './Shell.tsx'

/** The Orange Crew have no pictures of their own: someone from the road stands in. */
const STAND_IN: Record<string, string> = { Cissy: 'lass', Danny: 'pokemonranger', Rudy: 'acetrainer', Luana: 'veteranf', Drake: 'blackbelt' }

export function Gym({ game, nav }: { game: Game; nav: Nav }) {
  const { league, trips } = game, t = leaderOf(league.index, league.slot), l = LEAGUES[league.index]
  const [squad, setSquad] = useState(() => squadOf(game))
  if (!t || !l) return <div className="room gym24"><TopLine title="The Gym" sub="Every league is beaten" onBack={nav.back} dark /><p className="gym-none">They are all back tomorrow, one rank stronger.</p></div>
  const key = readGymNumber(league.n)!, share = league.hp / league.max, team = leaderTeam(league.index, league.slot), foes = gymFoes(key, trips.best, share)
  const lesson = LESSONS[lessonOf(league.index, league.slot)], top = foes[foes.length - 1].lv, mark = gymFoes(key, trips.best, 0).at(-1)!.lv
  const gym = isGym(league.index, league.slot), role = gym ? `Gym ${league.slot + 1} of ${l.gyms.length}` : league.slot === lineup(l).length - 1 ? 'Champion' : 'Elite Four'
  const known = (form: string) => Boolean(game.dex[SPECIES[form]?.f ?? form])
  /** what beats the leader's own type */
  const beats = ALL_TYPES.filter((x) => effect(x, [t.type]) > 1)
  const strong = (uid: string): boolean => { const m = monOf(game, uid); return Boolean(m && hitsHard(m, [t.type])) }
  // the last try at this leader: how near it was
  const last = [...trips.log].reverse().find((x) => x.gym && x.n < league.n && readGymNumber(x.n)!.lap === key.lap && x.gym.league === league.index && x.gym.slot === league.slot)
  const nearly = last?.gym && last.form ? `Last time ${last.gym.down === 0 ? 'none' : last.gym.down} of ${last.gym.of} fell, and ${nameOf(last.form)} had ${Math.max(1, Math.round(last.gym.left * 100))}% left. It is weak to ${ALL_TYPES.filter((x) => effect(x, typesOf(last.form!)) > 1).slice(0, 4).join(', ')}.` : null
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
      <TopLine title={t.name} sub={`${l.name} · ${role}`} onBack={nav.back} dark><TypeSign t={t.type} /></TopLine>
      <div className="gym-hall">
        <Place place={gymPlace(t)} horizon={0.46} seed={`gym${league.index}${league.slot}`}>
          {(v) => {
            const W = v.w * v.k, H = v.h * v.k, big = Math.min(192, Math.floor((H * 0.62) / 48) * 48), side = Math.min(96, Math.floor(big / 48) * 24 + 24)
            // the one they are known for stands beside them; the others wait on the far side
            const at: [number, number, number][] = n === 2 ? [[0.17, 0.78, 1], [0.83, 0.76, 1.5]] : [[0.13, 0.82, 1], [0.27, 0.6, 1], [0.83, 0.76, 1.5]]
            return (
              <>
                {team.map((form, i) => <img key={form} src={still(form)} alt={known(form) ? nameOf(form) : 'Not seen yet'} width={96} height={96} className={`gym-mon pix ${known(form) ? '' : 'dark'}`} style={{ left: W * at[i][0], top: H * at[i][1], width: side * at[i][2], height: side * at[i][2] }} />)}
                {t.sprite || STAND_IN[t.name] ? <img src={t.sprite ? `/sprites/trainers/${t.sprite}.png` : `/trainers/${STAND_IN[t.name]}.png`} alt={t.name} className="gym-lead pix" style={{ left: W / 2, top: H * 0.92, width: Math.max(96, big), height: Math.max(96, big) }} /> : <span className="gym-lead gym-anon" style={{ left: W / 2, top: H * 0.92 }}>{t.name[0]}</span>}
              </>
            )
          }}
        </Place>
        {gym && <ol className="gym-badges" aria-label={`${l.gyms.filter((_, i) => badgeWon(league, league.index, i)).length} of ${l.gyms.length} badges`}>{l.gyms.map((x, i) => { const art = badgeArt(league.index, i), won = badgeWon(league, league.index, i); return <li key={x.name} className={`${won ? 'won' : ''} ${i === league.slot ? 'next' : ''}`} title={badgeName(x)}>{art ? <img src={art} alt="" width={32} height={32} /> : <i />}</li> })}</ol>}
      </div>
      <div className="gym-panel">
        {league.waiting ? <p className="gym-wait">{l.name} opens with {((l.region ?? 1) - 1) * GRADUATES_PER_REGION} fully trained Pokemon. You have {game.graduates.length}.</p> : <>
          <div className="gym-guard">
            <div><b>{share <= 0 ? 'Guard down' : 'Guard'}</b><span>Lv {top}{top > mark && <small> · {mark} with it down</small>}</span></div>
            <span className="gym-bar" role="meter" aria-label="Guard" aria-valuemin={0} aria-valuemax={GUARD_LV} aria-valuenow={Math.round(share * GUARD_LV)}>{Array.from({ length: GUARD_LV }, (_, i) => <i key={i}><u style={{ width: `${Math.max(0, Math.min(1, share * GUARD_LV - i)) * 100}%` }} /></i>)}</span>
            {share > 0 && <p>Finished pillars lower it. {league.weak.filter((w) => !game.shelved.includes(w as never)).length > 0 && <>{league.weak.filter((w) => !game.shelved.includes(w as never)).map((w) => TAG_NAME[w] ?? w).join(' and ')} count{league.weak.length === 1 ? 's' : ''} {WEAK_MULT}×.</>}{game.today.strike > 0 && <b> Today took {Math.round((game.today.strike / league.max) * 100)}%.</b>}</p>}
          </div>
          <div className="gym-lesson"><ItemIcon id={lesson.icon} size={48} /><p><b>{lesson.name}</b>{lesson.text} {lesson.tip}</p></div>
          {nearly ? <p className="gym-last">{nearly}</p> : <div className="gym-beats"><span>Strong against {t.type}</span>{beats.map((x) => <TypeSign key={x} t={x} small />)}</div>}
          <Squad game={game} squad={squad} strong={strong} onChange={setSquad} />
          <button type="button" className="big b-red" disabled={trips.bank < 1} onClick={go}><b>{trips.bank < 1 ? 'No trips left today' : league.tries ? 'Challenge again' : 'Challenge'}</b><small>{trips.bank < 1 ? 'Walk 5,000 steps or finish a pillar' : `Uses 1 of ${trips.bank} trips`}</small></button>
        </>}
      </div>
    </div>
  )
}
