// The fight. The engine (core/battle.ts) decides; this plays what it says and offers the choices it allows. When it is over the trip is written
// to the ledger once, and what it paid is read back from the game, never worked out here.
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { nameOf, type Game } from '../../core/fold.ts'
import { itemName, BALLS, BERRY_OF } from '../../core/economy.ts'
import { levelOf, xpForLevel } from '../../core/rules.ts'
import { knows, MOVE_LIST } from '../../core/moves.ts'
import { asMega, begin, catchChance, EDGES, expected, statusName, step, TRIP_BALLS, usesLeft, type Battle as Fight, type Beat } from '../../core/battle.ts'
import { leadsOf, setupOf, type TripRecord } from '../../core/trips.ts'
import { ItemIcon } from '../Item.tsx'
import { still } from '../lib/art.ts'
import { ambience, play } from '../lib/sfx.ts'
import { tellNew, useItem, type View as Store } from '../lib/store.ts'
import { typeColor } from '../screens/types.ts'
import { Hp, TypeSign, typesOf } from './bits.tsx'
import { Bar } from './fx/Bar.tsx'
import { aimed, ails, blocks, cast, falls, guards, lands, mends, missed, shifts, shivers, tally, wakes, wearsOut } from './fx/beats.ts'
import { ballOf, comesIn, fedTo, goesBack, throwIt } from './fx/ball.ts'
import type { Shot } from './fx/moves.ts'
import { rampOf } from './fx/pen.ts'
import { mega, settles } from './fx/rise.ts'
import { calm, Show } from './fx/show.ts'
import { ARENAS, readArenaNumber, ROUNDS } from '../../core/arena.ts'
import { lakeside } from './Lakeside.ts'
import { sceneryOf } from './scenes/index.ts'
import { hallScenery } from './scenes/halls.ts'
import { stadium } from './Stadium.ts'
import { isTrialTrip } from '../../core/trials.ts'
import { gymLeader, readGymNumber, LESSONS } from '../../core/gymfight.ts'
import { called, campStands, everyone, keepTrip, monOf, stillHeld } from './outing.ts'
import { Place, Stand } from './Place.tsx'
import type { Nav } from './Shell.tsx'
import { posePath } from './poses.ts'
import { MegaButton, MegaSay, megaName, someMega } from './MegaChoice.tsx'
import { Asks, JudgeStrip, Verdict } from './HallBits.tsx'
import { ASK_NAME, FINDS, type Find } from '../../core/halls.ts'

const STEP_WORD = ['Attack', 'Defence', 'Speed']
/** The balls in the Bag, the plain ones the trip packed first. */
const ballsOf = (g: Game, b: Fight): [string, number][] => {
  const spent = (id: string) => b.spent.filter((x) => x === id).length
  return [['poke-ball', TRIP_BALLS - spent('poke-ball')] as [string, number], ...Object.keys(BALLS).filter((id) => id !== 'poke-ball').map((id) => [id, (g.inv[id] ?? 0) - spent(id)] as [string, number])].filter(([, n]) => n > 0)
}

/** Below this height the wild one stands lower and what it is about to do is said under its feet (battle24.css has the same number): nothing over anybody. */
const SHORT = 641

export function Battle({ view, trip, nav }: { view: Store; trip: TripRecord; nav: Nav }) {
  const { game } = view
  const before = useRef(game).current
  const lead = useMemo(() => (trip.way === 'here' ? null : leadsOf(trip.place, trip.n, { regions: game.regions, badges: 0, own: () => false, best: 1 }, trip.pace === 'far')[trip.way]), [trip])
  const trainer = lead?.kind === 'trainer' ? lead.trainer! : null
  const setup = useMemo(() => setupOf(trip, Boolean(trainer)), [trip, trainer])
  const arena = readArenaNumber(trip.n)
  const court = useMemo(() => {
    if (arena) return hallScenery(arena.id, arena.round)
    const gym = readGymNumber(trip.n)
    return gym || isTrialTrip(trip.n) || readArenaNumber(trip.n)
      ? stadium((gym && gymLeader(gym)?.type) || typesOf(trip.foes[0].form)[0])
      : trip.place === 'meadow' ? lakeside : sceneryOf(trip.place)
  }, [trip.n, trip.place])
  const judged = setup.rule?.id === 'judge', moody = setup.rule?.id === 'mood'
  const prompt = judged ? 'Three turns, and then the judges.' : moody ? 'Ask, and it does as its temper lets it.' : setup.rule && setup.rule.id in LESSONS ? LESSONS[setup.rule.id as keyof typeof LESSONS].text : arena ? `${ARENAS[arena.id].name} · Floor ${arena.round + 1} of ${ROUNDS}` : ''
  const [b, setB] = useState<Fight>(() => trip.acts.reduce((x, a) => step(x, a).next, begin(setup)))
  const now = useRef(b)
  const acts = useRef([...trip.acts])
  const [busy, setBusy] = useState(true)
  const [tray, setTray] = useState<'ball' | 'team' | 'berry' | null>(null)
  const [text, setText] = useState('')
  const [aim, setAim] = useState<string | null>(null)
  const [done, setDone] = useState(false)
  const [verdict, setVerdict] = useState<Extract<Beat, { b: 'judge' }> | null>(null)
  /** the Mega Stone held ready: which of its forms, or none */
  const [armed, setArmed] = useState<number | null>(null)
  // what is drawn: it lags the engine while a turn is played
  const [seen, setSeen] = useState(() => ({ me: b.ti, form: b.team[b.ti].form, foe: b.fi, mine: b.team.map((f) => f.hp), theirs: b.foes.map((f) => f.hp), st: [b.team[b.ti].status, b.foes[b.fi].status] }))
  const root = useRef<HTMLDivElement>(null), fx = useRef<HTMLDivElement>(null)
  const [show] = useState(() => new Show(() => ({ root: root.current, place: root.current?.querySelector<HTMLElement>('.wplace') ?? null, front: root.current?.querySelector<HTMLCanvasElement>('.fx-front') ?? null, back: root.current?.querySelector<HTMLCanvasElement>('.fx-back') ?? null })))
  const wait = (ms: number) => show.wait(ms)
  /** not out of its ball yet: yours, and a trainer's */
  const [off, setOff] = useState<[boolean, boolean]>(() => (trip.acts.length || b.over || calm() ? [false, false] : [true, Boolean(trainer)]))
  const fig = (who: 0 | 1) => root.current?.querySelector<HTMLElement>(who === 0 ? '.f-me .stand-fig' : '.f-foe .stand-fig') ?? null
  /** the ball one of yours lives in */
  const homeOf = (uid: string): string => { const m = monOf(before, uid); return m?.thrown ?? (m?.ball ? `${m.ball}-ball` : 'poke-ball') }
  const nm = (who: 0 | 1, x: Fight = now.current) => { const f = who === 0 ? x.team[x.ti] : x.foes[x.fi]; const m = who === 0 ? monOf(before, f.uid) : null; return m ? called(m, nameOf(f.base ?? f.form)) : `${trainer ? '' : 'The wild '}${nameOf(f.form)}` }

  // Record the last turn before playing it. Older clients can leave a completed
  // fight in storage, so a resumed fight uses the same one-shot commit.
  const committed = useRef<boolean | null>(null)
  const [rejected, setRejected] = useState(false)
  const commitTrip = useCallback(() => {
    if (committed.current === null) {
      // A sync can replace the encounter or spend the last item mid-turn.
      // In that case the local outcome no longer matches what can be saved.
      if (!campStands(game, trip) || stillHeld(game, acts.current).length !== acts.current.length) {
        committed.current = false
        setRejected(true)
        return false
      }
      committed.current = useItem('', '', 'trip', JSON.stringify({ ...trip, acts: acts.current }))
      if (committed.current) keepTrip(null)
      else setRejected(true)
    }
    return committed.current
  }, [trip, game])

  // walking up
  useEffect(() => {
    if (now.current.over) {
      if (commitTrip()) setDone(true)
      return
    }
    let live = true
    void (async () => {
      setText(trip.acts.length ? 'Where were we?' : trainer ? `${trainer.name} wants to battle!` : `A wild ${nameOf(b.foes[0].form)} looks up.`)
      if (trip.acts.length || calm()) { play('throw'); await wait(1000) }
      else { // the trainer's first comes out of its ball; a wild one was already there. Yours follows
        await wait(200)
        const theirs = trainer ? comesIn(show, () => fig(1), 1) : wait(120)
        setOff([true, false])
        await Promise.all([theirs, wait(380).then(() => { const mine = comesIn(show, () => fig(0), 0, homeOf(b.team[b.ti].uid)); setOff([false, false]); return mine })])
        await wait(120)
      }
      if (live) { show.rest(); setBusy(false); setText('') }
    })()
    return () => { live = false }
  }, [])
  useEffect(() => { show.open(); void ballOf('poke-ball'); return () => show.close() }, [])
  // what the place sounds like, as long as the fight lasts
  useEffect(() => { ambience(readGymNumber(trip.n) || isTrialTrip(trip.n) || arena ? 'stadium' : trip.place, Boolean(root.current?.querySelector('.wplace')?.hasAttribute('data-dark'))); return () => ambience(null) }, [trip.n, trip.place])

  // Only suppress the separate catch announcement once the result is visible.
  useEffect(() => {
    if (done && b.over === 'caught') tellNew(before, ['catch'])
  }, [done, b.over, before])

  /** what is in the air: the move, whose it is, and where it was aimed */
  const air = useRef<{ move: string; who: 0 | 1; shot: Shot | null } | null>(null)
  const hpNow = (who: 0 | 1, hp: number) => setSeen((s) => ({ ...s, ...(who === 0 ? { mine: s.mine.map((h, i) => (i === s.me ? hp : h)) } : { theirs: s.theirs.map((h, i) => (i === s.foe ? hp : h)) }) }))
  /** One thing that happened, played. `after`: what comes of it next, so that a blow which will miss is thrown wide. */
  const beat = async (x: Beat, next: Fight, prev: Fight, after?: Beat) => {
    const who = 'who' in x ? x.who : 1
    switch (x.b) {
      case 'move': {
        const m = MOVE_LIST[x.move], not = (1 - who) as 0 | 1, damage = Boolean(m.p), shot = damage || (m.kind === 'status' && after?.b !== 'skip') ? aimed(show, fig(who), fig(not), who, m.t, false, after?.b === 'miss') : null
        air.current = { move: x.move, who, shot }
        setText(`${nm(who, prev)} used ${m.n}!`)
        await wait(damage ? 230 : 300)
        if (damage || shot) await cast(shot, m.t, m.kind === 'heavy', damage ? undefined : x.move, after?.b === 'miss')
        return
      }
      case 'hit': {
        const a = air.current, own = a && a.who !== x.who, m = own ? MOVE_LIST[a.move] : null, type = m?.t ?? 'Steel', heavy = m?.kind === 'heavy', f = x.who === 0 ? prev.team[prev.ti] : prev.foes[prev.fi]
        hpNow(x.who, x.hp)
        if (x.eff > 0) tally(show, fx.current, fig(x.who), String(x.dmg), x.eff > 1 || x.crit ? 'super' : x.eff < 1 ? 'weak' : '')
        // a hit with no move of the other's behind it is the helmet's answer
        const shot = own ? a.shot ?? aimed(show, fig(a.who), fig(x.who), a.who, type) : aimed(show, fig((1 - x.who) as 0 | 1), fig(x.who), (1 - x.who) as 0 | 1, type)
        const say = [x.crit && 'A critical hit!', x.open && 'It was wide open!', x.eff === 0 ? 'It has no effect.' : x.eff > 1 ? 'It’s super effective!' : x.eff < 1 ? 'Not very effective.' : ''].filter(Boolean).join(' ')
        const over = lands(shot, type, { heavy, eff: x.eff, crit: x.crit, share: x.dmg / f.max })
        if (say) { await wait(160); setText(say); await Promise.all([over, wait(620)]) } else { await over; await wait(140) }
        return
      }
      case 'miss': setText('It missed!'); missed(show, fig((1 - who) as 0 | 1), who); return wait(560)
      case 'guard': setText(`${nm(who, prev)} braces.`); return guards(show, fig(who), who)
      case 'block': setText(x.heavy ? `Blocked! ${nm((1 - who) as 0 | 1, prev)} is left open.` : 'Blocked!'); await blocks(air.current?.shot ?? null, fig(who), fig((1 - who) as 0 | 1), show, who, x.heavy); return wait(x.heavy ? 240 : 300)
      case 'status': setSeen((s) => ({ ...s, st: who === 0 ? [x.st, s.st[1]] : [s.st[0], x.st] })); setText(`${nm(who, prev)} is ${statusName(x.st)}!`); await ails(show, fig(who), x.st); return wait(320)
      case 'steps': setText(x.by.flatMap((n, i) => (n ? [`${STEP_WORD[i]} ${n > 1 ? 'rose sharply' : n > 0 ? 'rose' : n < -1 ? 'fell sharply' : 'fell'}`] : [])).join(', ') + '.'); await shifts(show, fig(who), x.by); return wait(380)
      case 'heal': hpNow(who, x.hp); tally(show, fx.current, fig(who), `+${x.n}`, 'heal'); return mends(show, fig(who))
      case 'chip': setText(`${nm(who, prev)} is hurt by ${x.st === 'burn' ? 'its burn' : 'poison'}.`); hpNow(who, x.hp); tally(show, fx.current, fig(who), String(x.dmg), 'weak'); await ails(show, fig(who), x.st, true); return wait(200)
      case 'skip': setText(x.why === 'slp' ? `${nm(who, prev)} is fast asleep.` : x.why === 'par' ? `${nm(who, prev)} cannot move!` : `${nm(who, prev)} flinched!`); await (x.why === 'flinch' ? shivers(show, fig(who)) : ails(show, fig(who), x.why, true)); return wait(340)
      case 'wake': setSeen((s) => ({ ...s, st: who === 0 ? [null, s.st[1]] : [s.st[0], null] })); setText(`${nm(who, prev)} woke up!`); await wakes(show, fig(who)); return wait(300)
      case 'faint': setText(`${nm(who, prev)} is out of the fight.`); await falls(show, fig(who)); return wait(320)
      case 'send': {
        const f = who === 0 ? next.team[x.i] : next.foes[x.i], out = who === 0 ? prev.team[prev.ti] : null
        setText(who === 0 ? `Go, ${nm(0, { ...next, ti: x.i })}!` : `${trainer?.name ?? ''} sends out ${nameOf(f.form)}.`)
        if (out && out.hp > 0 && fig(0)?.closest<HTMLElement>('.stand')?.style.opacity !== '0') await goesBack(show, fig(0), 0, homeOf(out.uid))
        setSeen((s) => ({ ...s, ...(who === 0 ? { me: x.i, form: next.team[x.i].form, st: [f.status, s.st[1]] } : { foe: x.i, st: [s.st[0], f.status] }) }))
        await new Promise((r) => { window.setTimeout(r, 30) })
        await comesIn(show, () => fig(who), who, who === 0 ? homeOf(f.uid) : 'poke-ball'); return wait(180)
      }
      case 'own': setText(`You ask it to ${ASK_NAME[x.ask].toLowerCase()}. ${nm(0, prev)} would rather ${ASK_NAME[x.did].toLowerCase()}!`); return wait(900)
      case 'judge': setText(x.out === 1 ? 'The judges raise your flag!' : 'The judges raise the other flag.'); setVerdict(x); play(x.out === 1 ? 'level' : 'thud'); await wait(2100); setVerdict(null); return
      case 'mega': {
        if (!x.on) { setText(`${nm(0, prev)} is itself again.`); await settles(show, () => fig(0), rampOf(typesOf(x.form)[0]), () => setSeen((s) => ({ ...s, form: x.form }))); return wait(320) }
        setText(`${nm(0, prev)} answers the Key Stone!`)
        const shiny = !!prev.team[prev.ti].shiny
        for (const src of [posePath(x.form, true, shiny), still(x.form, shiny)]) if (src) { const sprite = new Image(); sprite.src = src; void sprite.decode().catch(() => undefined) }
        return mega({ s: show, host: fx.current, fig: () => fig(0), types: typesOf(x.form), name: megaName(x.form), swap: () => { setText(megaName(x.form) + '!'); flushSync(() => setSeen((s) => ({ ...s, form: x.form, st: [null, s.st[1]] }))) } })
      }
      case 'worn': setText(`${nm(1, prev)} is worn out. Any ball will hold it now!`); await wearsOut(show, fig(1)); return wait(620)
      case 'berry': setText(`It sniffs at the ${itemName(x.item)}... and settles.`); await fedTo(show, fig(1), x.item); return wait(260)
      case 'ball':
        setText(`You throw a ${itemName(x.ball)}!`)
        await throwIt(show, fig(1), x.ball, x.shakes, x.caught)
        setText(x.caught ? 'Gotcha!' : x.shakes >= 2 ? 'So close!' : x.shakes === 1 ? 'It almost held.' : 'It burst straight out!')
        return wait(x.caught ? 600 : 560)
      case 'over': if (x.how === 'fled') { const f = fig(1); setText(trip.way === 'here' ? 'It backs away to the edge of the camp.' : 'It slips away into the grass.'); play('miss'); await show.move(420, (p) => show.pose(f, { x: 60 * p * p, y: -8 * Math.abs(Math.sin(p * 9)), hide: p > 0.96 })); return wait(480) } else return wait(x.how === 'left' ? 100 : 400)
      default: return
    }
  }
  const act = useCallback(async (a: string) => {
    if (busyRef.current) return
    const prev = now.current, s = step(prev, a)
    if (!s.ok) { play('thud'); return }
    busyRef.current = true
    setBusy(true); setTray(null); setAim(null); setArmed(null)
    acts.current.push(a)
    keepTrip({ ...trip, acts: acts.current })
    now.current = s.next
    if (s.next.over && !commitTrip()) return
    try {
      show.speed = 1; air.current = null
      for (const [i, x] of s.beats.entries()) {
        if (!root.current) return
        await beat(x, s.next, prev, s.beats[i + 1])
      }
    } catch (error) {
      // A cancelled animation must never leave the controls locked.
      if (!root.current) return
      console.warn('Battle animation interrupted', error)
    }
    if (!root.current) return
    show.rest()
    setB(s.next)
    setSeen({ me: s.next.ti, form: s.next.team[s.next.ti].form, foe: s.next.fi, mine: s.next.team.map((f) => f.hp), theirs: s.next.foes.map((f) => f.hp), st: [s.next.team[s.next.ti].status, s.next.foes[s.next.fi].status] })
    if (s.next.over) {
      setDone(true)
      return
    }
    busyRef.current = false
    setBusy(false); setText('')
    if (s.next.mustSwitch) setTray('team')
  }, [trip, commitTrip])
  const busyRef = useRef(false)
  useLayoutEffect(() => { if (b.mustSwitch) setTray('team') }, [])

  const me = b.team[seen.me], foe = b.foes[seen.foe], plan = MOVE_LIST[b.plan]
  const insight = b.setup.edges.includes('code')
  const intent = b.worn ? { k: 'worn', t: 'Worn out' } : plan.kind === 'heavy' ? { k: 'heavy', t: insight ? plan.n : 'Winding up a heavy hit' } : plan.kind === 'light' ? { k: 'light', t: insight ? plan.n : 'About to strike' } : plan.kind === 'guard' ? { k: 'guard', t: 'Bracing itself' } : { k: 'plot', t: insight ? plan.n : 'Planning something' }
  const balls = ballsOf(game, b), wild = b.setup.kind === 'wild'
  const best = balls.reduce<[string, number] | null>((x, y) => (!x || catchChance(b, y[0]) > catchChance(b, x[0]) + 1e-9 ? (y[0] === 'master-ball' && x ? x : y) : x), null)
  const berries = Object.values(BERRY_OF).filter((id) => (game.inv[id] ?? 0) > 0)
  /** the fight as it would be with the stone used: what the moves show while it is held ready */
  const view24 = armed === null ? b : asMega(b, armed)
  const ghost = aim ? expected(view24, 0, aim).dmg : 0
  const maxStay = b.setup.kind === 'wild' ? begin(b.setup).stays : 0
  return (
    <div className={`fight ${busy ? 'busy' : ''}`} ref={root} onPointerDown={() => { if (busy && !done) show.hurry() }}>
      <Place place={trip.place} scenery={court} horizon={0.36} foe={innerHeight < SHORT ? [0.76, 0.5] : [0.72, 0.455]} me={[0.27, 0.86]} meType={me.types[0]} seed={foe.form}>
        {(v) => (
          <>
            <canvas className="fx-back" aria-hidden />
            <Stand key={`f${seen.foe}`} className={`f-foe ${off[1] ? 'inside' : ''}`} x={v.lay.foe.x * v.k} y={v.lay.foe.y * v.k + 3} form={foe.form} shiny={foe.shiny} size={Math.min(148, v.lay.foe.y * v.k - 8)} label={nameOf(foe.form)} />
            <Stand key={`m${seen.me}`} className={`f-me ${off[0] ? 'inside' : ''}`} x={v.lay.me.x * v.k} y={v.lay.me.y * v.k + 5} form={seen.form} shiny={me.shiny} size={seen.form === me.form && !me.base ? 186 : 204} back label={nameOf(seen.form)} />
          </>
        )}
      </Place>
      <div className="fx" ref={fx} aria-hidden><canvas className="fx-front" /></div>
      <div className="plate p-foe">
        <div><b>{nameOf(foe.form)}{foe.shiny && ' ★'}</b><span>{wild ? 'Wild' : `Lv ${foe.lv}`}</span></div>
        <Bar key={seen.foe} hp={seen.theirs[seen.foe]} max={foe.max} ghost={ghost} />
        <div className="plate-b">{foe.types.map((t) => <TypeSign key={t} t={t} small />)}{seen.st[1] && <i className={`st st-${seen.st[1]}`}>{statusName(seen.st[1])}</i>}
          {b.foes.length > 1 && <span className="team-dots">{b.foes.map((_, i) => <i key={i} className={seen.theirs[i] > 0 ? '' : 'out'} />)}</span>}
          {wild && !b.worn && <span className="stays" role="img" aria-label={`Leaves in ${b.stays} turns`}>{Array.from({ length: maxStay }, (_, i) => <i key={i} className={i < b.stays ? 'on' : ''} />)}</span>}
        </div>
      </div>
      <div className="plate p-me">
        <div><b>{nm(0, { ...b, ti: seen.me })}</b><span>Lv {me.lv}</span></div>
        <Bar key={seen.me} hp={seen.mine[seen.me]} max={me.max} num />
        <div className="plate-b">{me.base && !busy && <i className="st st-mega">{me.mega! < 99 ? `Mega ${me.mega}` : 'Mega'}</i>}{seen.st[0] && <i className={`st st-${seen.st[0]}`}>{statusName(seen.st[0])}</i>}{b.open[0] && <i className="st st-open">open</i>}{me.steps.map((n, i) => n !== 0 && <i key={i} className={`stp ${n > 0 ? 'up' : 'down'}`}>{STEP_WORD[i].slice(0, 3)} {n > 0 ? '+' : ''}{n}</i>)}
          <span className="team-dots">{b.team.map((_, i) => <i key={i} className={seen.mine[i] > 0 ? '' : 'out'} />)}</span></div>
      </div>
      {b.judge && !done && <JudgeStrip b={b} />}
      {verdict && <Verdict v={verdict} />}
      {!busy && !done && <p className={`intent i-${intent.k}`}><i aria-hidden />{intent.t}{b.open[1] && <em> · open</em>}</p>}
      {rejected && <div className="result" role="alert">
        <h2 className="result-h">Trip couldn’t be saved</h2>
        <p className="result-l">Your game may have changed on another device. Check your party before setting out again.</p>
        <button type="button" className="big b-amber" onClick={nav.back}><b>{arena ? 'Back to ' + ARENAS[arena.id].name : 'Back to camp'}</b></button>
      </div>}
      {!done && !rejected && (
        <div className="cmd">
          <p className="cmd-say" aria-live="polite">{text || (b.mustSwitch ? 'Who goes in?' : b.worn ? 'Throw a ball: it cannot get away.' : (armed !== null ? 'Which move does it change with?' : prompt) || `What will ${nm(0, b)} do?`)}</p>
          {tray === 'team' ? (
            <div className="ftray">
              {b.team.map((f, i) => { const m = monOf(before, f.uid); return (
                <button key={f.uid} type="button" className="tray-m" disabled={busy || f.hp <= 0 || i === b.ti} onClick={() => void act(`s${i}`)}><img src={still(f.form, f.shiny)} alt="" width={64} height={64} className="pix" /><span><b>{m ? called(m, nameOf(f.form)) : nameOf(f.form)}</b><small>Lv {f.lv}</small><Hp hp={f.hp} max={f.max} /></span></button>
              ) })}
              {!b.mustSwitch && <button type="button" className="tray-x" onClick={() => setTray(null)}>Back</button>}
            </div>
          ) : tray === 'ball' ? (
            <div className="ftray">
              {balls.map(([id, n]) => <button key={id} type="button" className="tray-i" disabled={busy} onClick={() => void act(`b:${id}`)}><ItemIcon id={id} size={48} /><span><b>{itemName(id)}</b><small>{n} left</small></span><em>{Math.round(catchChance(b, id) * 100)}%</em></button>)}
              {balls.length === 0 && <p className="cmd-none">No balls left. The Mart sells more.</p>}
              <button type="button" className="tray-x" onClick={() => setTray(null)}>Back</button>
            </div>
          ) : tray === 'berry' ? (
            <div className="ftray">
              {berries.map((id) => <button key={id} type="button" className="tray-i" disabled={busy || b.calm > 1} onClick={() => void act(`e:${id}`)}><ItemIcon id={id} size={48} /><span><b>{itemName(id)}</b><small>Calms it: easier to catch, once</small></span><em>×{game.inv[id]}</em></button>)}
              {berries.length === 0 && <p className="cmd-none">No berries in the Bag. Each pillar you finish drops one.</p>}
              <button type="button" className="tray-x" onClick={() => setTray(null)}>Back</button>
            </div>
          ) : (
            <>
              {armed !== null && !busy && <MegaSay b={b} armed={armed} onArm={setArmed} />}
              {moody ? <Asks b={b} busy={busy} onAsk={(i) => void act(`o${i}`)} /> : !b.worn && <div className={`mvs ${armed !== null ? 'mega-on' : ''}`}>
                {b.team[b.ti].kit.map((id, i) => {
                  const m = MOVE_LIST[id], left = usesLeft(b, 0, id), e = m.p ? expected(view24, 0, id).eff : 1, no = busy || left <= 0 || (id === 'protect' && b.guardedLast[0])
                  return (
                    <button key={id} type="button" className={`mv k-${m.kind}`} style={{ ['--tc' as string]: m.kind === 'guard' ? '#7c8fb8' : typeColor(m.t) }} disabled={no} title={m.text} onPointerEnter={() => setAim(id)} onPointerLeave={() => setAim(null)} onFocus={() => setAim(id)} onClick={() => void act(armed === null ? `m${i}` : `g${i}${armed ? `.${armed}` : ''}`)}>
                      <img src={`/sprites/types/${m.t}.png`} alt="" width={28} height={28} className="mv-t" />
                      <span><b>{m.n}</b><small>{m.kind === 'light' ? 'Light' : m.kind === 'heavy' ? 'Heavy' : m.kind === 'guard' ? 'Block' : m.kind === 'heal' ? 'Heal' : m.kind === 'setup' ? 'Set up' : 'Trick'}{left !== Infinity && <> · {left} left</>}</small></span>
                      {m.p && e !== 1 && <em className={e > 1 ? 'good' : 'bad'}>{e === 0 ? '0' : e >= 4 ? '×4' : e >= 2 ? '×2' : e <= 0.25 ? '¼' : '½'}</em>}
                    </button>
                  )
                })}
              </div>}
              <div className={`acts ${wild ? '' : 'no-ball'} ${someMega(b) && !b.worn && !moody ? 'has-mega' : ''} ${judged ? 'judged' : ''}`}>
                {someMega(b) && !b.worn && !moody && <MegaButton b={b} armed={armed} busy={busy} onArm={setArmed} />}
                {wild && <button type="button" className={`act a-ball ${!best ? 'none' : b.worn ? 'now' : ''}`} disabled={busy} onClick={() => { setTray('ball'); play('tap') }}><ItemIcon id={best?.[0] ?? 'poke-ball'} size={24} />Ball{best && <em>{Math.round(catchChance(b, best[0]) * 100)}%</em>}</button>}
                {!b.worn && !judged && <button type="button" className="act" disabled={busy} onClick={() => { setTray('team'); play('tap') }}><ItemIcon id="pal-pad" size={24} />Switch{b.freeSwitch && <em>free</em>}</button>}
                {wild && !b.worn && <button type="button" className="act" disabled={busy || b.calm > 1} onClick={() => { setTray('berry'); play('tap') }}><ItemIcon id="razz-berry" size={24} />Berry</button>}
                <button type="button" className="act" disabled={busy} onClick={() => void act('run')}><ItemIcon id="escape-rope" size={24} />Leave</button>
              </div>
            </>
          )}
        </div>
      )}
      {done && <Result view={view} before={before} trip={trip} fight={b} trainer={trainer?.name} nav={nav} />}
    </div>
  )
}

/** A fight not won, in a line or two: what it taught them, and why when it was nothing (core/fold.ts byDamage). */
const unwon = (how: string, turn: number, log?: { xp: number; lair?: object }): string =>
  how === 'left' && !log?.xp ? turn < 2 ? 'You turned back before it began.' : log?.lair ? 'No XP for leaving, but the damage you did stays.' : 'No XP for leaving: they learn from a fight seen through.'
  : log?.lair ? log.xp ? 'They learned from it, and the damage you did stays.' : 'They did too little damage to learn from it, but it stays.'
  : log && !log.xp ? 'Nobody is hurt, but they did too little damage to learn from it.'
  : how === 'lost' ? 'Everyone is tired and nobody is hurt. They learned from it.' : 'Nothing lost. They learned from it all the same.'

/** What the trip came to: read from the game after the fold has run the fight again. */
function Result({ view, before, trip, fight, trainer, nav }: { view: Store; before: Game; trip: TripRecord; fight: Fight; trainer?: string; nav: Nav }) {
  const { game } = view, log = game.trips.log.find((l) => l.n === trip.n), how = log?.how ?? fight.over ?? 'left'
  const arena = log?.arena
  const form = fight.foes[0].form, caught = how === 'caught', won = caught || how === 'won'
  const got = caught && log?.uid ? monOf(game, log.uid) : undefined
  const twin = got && everyone(before).some((m) => m.uid === got.uid)
  const isNew = caught && !before.dex[form]?.own
  const [naming, setNaming] = useState(false), [name, setName] = useState('')
  useEffect(() => { if (won && !caught) play(log?.gym && game.trips.badges > before.trips.badges ? 'badge' : 'victory') }, [])
  const pot = arena?.out ?? 0
  // a sprite can come out a fifth larger than asked for (layout.ts GROW), and the words below begin where its place ends (.result-hero)
  const hero = innerHeight > 700 ? 172 : 110
  const head = arena?.id === 'pyramid' && !won && log?.how !== 'left' ? 'The sand takes you' : arena ? (won ? arena.round + 1 === ROUNDS ? 'Run complete!' : 'Floor cleared!' : 'Run ended') : caught ? 'Gotcha!' : how === 'won' ? 'You won!' : how === 'lost' ? 'Back to camp' : how === 'fled' ? 'It got away' : 'You left it be'
  const line = arena?.id === 'pyramid'
    ? won ? (arena.round + 1 === ROUNDS ? `You stand at the very bottom, and carry ${pot} coins back up.` : arena.finds?.length ? `You find ${arena.finds.map((f) => `a ${FINDS[f as Find].name}`).join(' and ')}. The stairs go on down.` : 'The stairs go on down.') : `They carry you out. Half of what you had found is still in your hands: ${pot} coins.`
    : arena
    ? `${ARENAS[arena.id].name} · ${arena.round + Number(won)} of ${ROUNDS} floors cleared. ${won && arena.round + 1 < ROUNDS ? 'Your next fight is ready.' : 'Best run: ' + game.trips.arena[arena.id].best + '.'}`
    : log?.trial ? won ? 'Challenge cleared! Your reward is in Collect.' : `Your team earned no XP. You can challenge ${trainer} again for one trip.`
    : log?.gym && won ? `You defeated ${trainer}. ${game.trips.badges > before.trips.badges ? 'Badge earned!' : 'League progress saved.'}`
    : log?.gym && how === 'lost' ? `${log.gym.down} of ${log.gym.of} down. ${trainer} will be here with the same team. Train, and come back stronger.`
    : caught ? (twin ? `Another ${nameOf(form)}. It became 20 hearts for the one you have.` : `${nameOf(form)} joins you at Lv ${got ? levelOf(got.xp) : 5}.`)
    : how === 'won' ? `${trainer} shakes your hand.` : trip.way === 'here' && how !== 'lost' ? 'It still stands by the camp, and the damage stays.' : unwon(how, fight.turn, log)
  return (
    <div className={`result ${won ? 'won' : ''}`} role="dialog" aria-label={head}>
      {won && <i className="wrays" aria-hidden />}
      <h2 className="result-h">{head}</h2>
      {isNew && <b className="result-new">New to your Dex</b>}
      <div className="result-hero">{caught ? <Stand x={0} y={0} form={form} shiny={fight.foes[0].shiny} size={hero} label={nameOf(form)} /> : <Stand x={0} y={0} form={fight.team[0].form} shiny={fight.team[0].shiny} size={hero} label="" />}</div>
      {caught && <div className="result-t">{typesOf(form).map((t) => <TypeSign key={t} t={t} />)}</div>}
      <p className="result-l">{line}</p>
      {log?.coins ? <p className="result-c"><ItemIcon id="coin" size={24} />+{log.coins}</p> : null}
      {!arena && <ul className="gains">
        {trip.squad.map((e) => {
          const was = monOf(before, e.uid), is = monOf(game, e.uid)
          if (!was || !is) return null
          const a = levelOf(was.xp), z = levelOf(is.xp), lo = xpForLevel(z), hi = xpForLevel(z + 1), learnt = knows(is.form, z).filter((id) => !knows(was.form, a).includes(id))
          return <li key={e.uid}><img src={still(is.form, is.shiny)} alt="" width={48} height={48} className="pix" /><span><b>{called(is, nameOf(is.form))}</b><i className="xp"><u style={{ width: `${((is.xp - lo) / (hi - lo)) * 100}%`, ['--from' as string]: a === z ? `${((was.xp - lo) / (hi - lo)) * 100}%` : '0%' }} /></i>{learnt.length > 0 && <small>Can learn {learnt.map((id) => MOVE_LIST[id].n).join(', ')}</small>}</span><em className={z > a ? 'up' : ''}>{z > a ? `Lv ${a} → ${z}` : `+${Math.round(is.xp - was.xp)} XP`}</em></li>
        })}
      </ul>}
      {got && !twin && (naming
        ? <form className="namer" onSubmit={(e) => { e.preventDefault(); if (name.trim()) useItem('', got.uid, 'nick', name.trim()); setNaming(false) }}><input autoFocus maxLength={14} value={name} onChange={(e) => setName(e.target.value)} placeholder={nameOf(form)} aria-label="Its name" /><button type="submit">Save</button></form>
        : <div className="result-a"><button type="button" className="mini" onClick={() => setNaming(true)}>{got.nick ? `“${got.nick}”` : 'Give it a name'}</button><button type="button" className="mini" onClick={() => nav.swap({ k: 'mon', uid: got.uid })}>Meet {got.nick ?? nameOf(form)}</button></div>)}
      <button type="button" className="big b-amber" onClick={nav.back}><b>{arena ? 'Back to ' + ARENAS[arena.id].name : 'Back to camp'}</b></button>
    </div>
  )
}
export { EDGES }
