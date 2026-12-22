// The Max Den: this week's giant, its three stars, and the fight itself. The engine (core/battle.ts, core/dynamax.ts) decides; this plays what it says.
// Beside the raid, the week's quest: the card of real tasks that wears the other one down by itself.
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { flushSync } from 'react-dom'
import { nameOf, type Game } from '../../core/fold.ts'
import { itemName } from '../../core/economy.ts'
import { asMega, begin, expected, moveNow, statusName, step, usesLeft, type Beat, type Battle as Fight } from '../../core/battle.ts'
import { GIANT_TURNS, WALLS } from '../../core/dynamax.ts'
import { denPlace, giantOf, raidFoe, raidNumber, raidPrize, STARS } from '../../core/raid.ts'
import { setupOf, type TripRecord } from '../../core/trips.ts'
import { SPECIES } from '../../core/species.ts'
import { addDays, mondayOf } from '../../core/facts.ts'
import { ItemIcon } from '../Item.tsx'
import { still } from '../lib/art.ts'
import { ambience, play } from '../lib/sfx.ts'
import { useItem, type View as Store } from '../lib/store.ts'
import { typeColor } from '../screens/types.ts'
import { Hp, TopLine, TypeSign, typesOf } from './bits.tsx'
import { nameFor } from './care.ts'
import { Bar } from './fx/Bar.tsx'
import { aimed, ails, blocks, cast, falls, guards, lands, mends, missed, shifts, shivers, tally, wakes, wall } from './fx/beats.ts'
import { ballOf, comesIn, goesBack } from './fx/ball.ts'
import type { Shot } from './fx/moves.ts'
import { rampOf, STORM } from './fx/pen.ts'
import { giant as grows, mega, settles } from './fx/rise.ts'
import { calm, Show } from './fx/show.ts'
import { entrant, hitsHard, keepTrip, monOf, squadOf } from './outing.ts'
import { stormBattle, stormDen } from './Rift.ts'
import { Place, Stand } from './Place.tsx'
import { Squad } from './Squad.tsx'
import type { Nav } from './Shell.tsx'
import { MegaButton, megaName, MegaSay, someMega } from './MegaChoice.tsx'

const Stars = ({ n, size = 24 }: { n: number; size?: number }) => <span className="stars24" role="img" aria-label={`${n} of ${STARS} stars`} style={{ fontSize: size }}>{Array.from({ length: STARS }, (_, i) => <i key={i} className={i < n ? 'on' : ''}>★</i>)}</span>
/** Into the den with these three. One whose kind has been beaten here, and is fully trained, can take its own giant form. */
function raidTrip(g: Game, squad: string[]): TripRecord {
  const r = g.trips.raid, k = { week: r.week, star: r.stars }
  return { v: 1, n: raidNumber(g.today.day, r.stars, r.tries), place: denPlace(giantOf(r.week)), way: 0, squad: squad.map((id) => { const m = monOf(g, id)!, gm = SPECIES[m.form]?.gm; return { ...entrant(g, m), ...(gm && m.graduated && r.known.includes(m.form) ? { giga: gm } : {}) } }), foes: [raidFoe(k, g.trips.best)], edges: g.trips.edges, acts: [], fair: true }
}

export function Den({ game, nav }: { game: Game; nav: Nav }) {
  const r = game.trips.raid, kind = giantOf(r.week), giant = SPECIES[kind].gm!, all = r.stars >= STARS, k = { week: r.week, star: Math.min(r.stars, STARS - 1) }, prize = raidPrize(k), foe = raidFoe(k, game.trips.best)
  const [squad, setSquad] = useState(() => squadOf(game)), [side, setSide] = useState<'raid' | 'week'>('raid')
  const left = 7 - Math.round((Date.parse(game.today.day) - Date.parse(mondayOf(game.today.day))) / 86400000)
  return (
    <div className="den24">
      <Place scenery={stormDen} place={denPlace(kind)} horizon={0.5} seed={`den${r.week}`} className="den-place">{(v) => <Stand className="den-mon" x={v.w * v.k * 0.5} y={v.h * v.k * 0.96} form={giant} size={Math.min(300, v.h * v.k * 0.7, v.w * v.k * 0.8)} label={nameOf(giant)} />}</Place>
      <TopLine title={`Giant ${nameOf(kind)}`} sub={left === 1 ? 'Gone tomorrow' : `Here for ${left} more days`} onBack={nav.back} dark><Stars n={r.stars} /></TopLine>
      <section className="den-panel">
        <div className="den-tabs" role="tablist"><button type="button" role="tab" aria-selected={side === 'raid'} onClick={() => { setSide('raid'); play('tap') }}>Raid</button><button type="button" role="tab" aria-selected={side === 'week'} onClick={() => { setSide('week'); play('tap') }}>Week’s quest</button></div>
        {side === 'week' ? <Week game={game} /> : all ? <p className="den-done">All three stars. The storm has let go of it until Monday.</p> : (
          <>
            <div className="den-what"><span>{typesOf(giant).map((t) => <TypeSign key={t} t={t} />)}<b>Lv {foe.lv}</b></span><span className="den-prize">{prize.coins > 0 && <><ItemIcon id="coin" size={24} />{prize.coins}</>}{prize.gems > 0 && <><ItemIcon id="gem" size={24} />{prize.gems}</>}{prize.items.map(([id, n]) => <span key={id} title={itemName(id)}><ItemIcon id={id} size={24} />{n}</span>)}</span></div>
            <p>It raises a wall twice. Every hit takes a piece out, a super effective one two. Once a battle, one of yours can Dynamax.</p>
            <Squad game={game} squad={squad} strong={(uid) => { const m = monOf(game, uid); return Boolean(m && hitsHard(m, typesOf(giant))) }} onChange={setSquad} />
            <button type="button" className="big b-red" disabled={game.trips.bank < 1} onClick={() => { const t = raidTrip(game, squad); keepTrip(t); play('throw'); nav.open({ k: 'battle', trip: t }) }}><b>{game.trips.bank < 1 ? 'No trips left' : `Try for star ${r.stars + 1}`}</b><small>{game.trips.bank < 1 ? 'Walk 5,000 steps or finish a pillar' : `Uses 1 of ${game.trips.bank} trips`}</small></button>
          </>
        )}
      </section>
    </div>
  )
}

/** The week's quest: the card, as the tasks it asks for. The work itself is what wears it down. */
function Week({ game }: { game: Game }) {
  const b = game.boss
  if (!b) return <p className="den-done">A new quest comes on Monday, {new Date(addDays(mondayOf(game.today.day), 7) + 'T12:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}, drawn from what you have been working at.</p>
  return (
    <div className="week24">
      <div className="week-h"><img src={still(b.form)} alt="" width={96} height={96} className={`pix ${b.killed ? '' : 'far'}`} /><div><b>{nameOf(b.form)}</b><small>{b.killed ? "It has joined you." : "Finish the tasks and it joins you."}</small>{!b.killed && <Hp hp={Math.round((1 - b.taken) * 100)} max={100} />}</div></div>
      <ul>{b.tasks.map((t, i) => { const p = Math.min(1, t.p); return <li key={i} className={p >= 1 ? 'on' : ''} style={{ ['--p' as string]: p } as CSSProperties}><i aria-hidden>{p >= 1 ? '✓' : ''}</i><span>{t.text}</span><em>{Math.round(p * 100)}%</em></li> })}</ul>
    </div>
  )
}

// ── the fight ──
export function Raid({ view, trip, nav }: { view: Store; trip: TripRecord; nav: Nav }) {
  const { game } = view, setup = useMemo(() => setupOf(trip, true), [trip])
  const first = useMemo(() => { let x = begin(setup); for (const a of trip.acts) x = step(x, a).next; return x }, [setup])
  const [b, setB] = useState(first), [busy, setBusy] = useState(true), [text, setText] = useState(''), [tray, setTray] = useState(first.mustSwitch), [aim, setAim] = useState<string | null>(null), [grow, setGrow] = useState(false), [armed, setArmed] = useState<number | null>(null)
  const [end, setEnd] = useState<null | 'saved' | 'refused'>(null)
  const now = useRef(first), acts = useRef([...trip.acts]), lock = useRef(true), sent = useRef<boolean | null>(null), root = useRef<HTMLDivElement>(null), fx = useRef<HTMLDivElement>(null)
  /** what is in the air: whose, what type, how heavy, and where it was aimed */
  const air = useRef<{ who: 0 | 1; type: string; heavy: boolean; shot: Shot | null } | null>(null)
  const [show] = useState(() => new Show(() => ({ root: root.current, place: root.current?.querySelector<HTMLElement>('.wplace') ?? null, front: root.current?.querySelector<HTMLCanvasElement>('.fx-front') ?? null, back: root.current?.querySelector<HTMLCanvasElement>('.fx-back') ?? null })))
  const wait = (ms: number) => show.wait(ms), [inside, setInside] = useState(() => !(trip.acts.length || first.over || calm()))
  const fig = (who: 0 | 1) => root.current?.querySelector<HTMLElement>(who === 0 ? '.f-me .stand-fig' : '.f-foe .stand-fig') ?? null
  const homeOf = (uid: string): string => { const m = monOf(game, uid); return m?.thrown ?? (m?.ball ? `${m.ball}-ball` : 'poke-ball') }
  const nm = (who: 0 | 1, x: Fight) => { if (who === 1) return nameOf(giantOf(game.trips.raid.week)); const m = monOf(game, x.team[x.ti].uid); return m ? nameFor(m) : nameOf(x.team[x.ti].form) }
  /** Written once, before the last turn is played, so closing the app half way through it loses nothing. What it paid is read from the game after. */
  const commit = (): boolean => {
    if (sent.current === null) { sent.current = useItem('', '', 'trip', JSON.stringify({ ...trip, acts: acts.current })); if (sent.current) keepTrip(null); else setEnd('refused') }
    return sent.current
  }
  useEffect(() => {
    if (first.over) { if (commit()) setEnd('saved'); return }
    let live = true
    void (async () => { setText(trip.acts.length ? 'Where were we?' : `The storm closes behind you. ${nm(1, first)} turns round.`); if (inside) { await wait(420); const out = comesIn(show, () => fig(0), 0, homeOf(first.team[first.ti].uid)); setInside(false); await out; await wait(200) } else { play('throw'); await wait(1100) } if (live) { show.rest(); lock.current = false; setBusy(false); setText('') } })()
    return () => { live = false }
  }, [])
  useEffect(() => { show.open(); void ballOf('poke-ball'); return () => show.close() }, [])
  useEffect(() => { ambience('den'); return () => ambience(null) }, [])
  const beat = async (x: Beat, next: Fight, prev: Fight, after?: Beat) => {
    const change = (f: (d: Fight) => void) => setB((o) => { const d = structuredClone(o); f(d); return d }), at = (d: Fight, who: 0 | 1) => (who === 0 ? d.team[d.ti] : d.foes[0])
    switch (x.b) {
      case 'giant': {
        const turn = () => flushSync(() => change((d) => { const f = d.team[d.ti]; f.form = x.form; f.hp = x.hp; f.max = x.max; if (x.on) f.giant = prev.team[prev.ti].form; else delete f.giant }))
        setText(x.on ? `${nm(0, prev)} grows and grows!` : `${nm(0, prev)} is itself again.`)
        if (!x.on) { await settles(show, () => fig(0), STORM, turn); return wait(240) }
        for (const src of [still(x.form, prev.team[prev.ti].shiny)]) { const i = new Image(); i.src = src }
        return grows({ s: show, host: fx.current, fig: () => fig(0), types: typesOf(x.form), name: `Giant ${nameOf(prev.team[prev.ti].form)}`, swap: turn })
      }
      case 'mega': {
        if (!x.on) { setText(`${nm(0, prev)} is itself again.`); await settles(show, () => fig(0), rampOf(typesOf(x.form)[0]), () => flushSync(() => change((d) => { d.team[d.ti].form = x.form; delete d.team[d.ti].base }))); return wait(320) }
        setText(`${nm(0, prev)} answers the Key Stone!`)
        return mega({ s: show, host: fx.current, fig: () => fig(0), types: typesOf(x.form), name: megaName(x.form), swap: () => flushSync(() => { setText(`${megaName(x.form)}!`); change((d) => { const f = d.team[d.ti]; f.base = f.form; f.form = x.form; f.status = null }) }) })
      }
      case 'mend': change((d) => d.team.forEach((f, i) => { f.hp = x.hp[i] })); setText('Everyone gets some strength back.'); await mends(show, fig(0)); return wait(380)
      case 'move': {
        const m = moveNow(x.who === 0 ? { ...next, team: next.team.map((f, i) => (i === next.ti && prev.team[i].giant ? { ...f, giant: prev.team[i].giant } : f)) } : next, x.who, x.move), damage = Boolean(m.p), grand = x.who === 1 || m.n.startsWith('Max') || Boolean(m.g), miss = after?.b === 'miss'
        const shot = damage || m.kind === 'status' ? aimed(show, fig(x.who), fig((1 - x.who) as 0 | 1), x.who, m.t, grand, miss) : null
        air.current = { who: x.who, type: m.t, heavy: m.kind === 'heavy', shot }
        setText(`${nm(x.who, prev)} used ${m.n}!`); await wait(damage ? 220 : 300)
        return cast(shot, m.t, m.kind === 'heavy', damage ? undefined : x.move, miss)
      }
      case 'hit': {
        const a = air.current?.who !== x.who ? air.current : null, by = (1 - x.who) as 0 | 1
        change((d) => { at(d, x.who).hp = x.hp })
        if (x.eff > 0) tally(show, fx.current, fig(x.who), String(x.dmg), x.eff > 1 || x.crit ? 'super' : x.eff < 1 ? 'weak' : '')
        const type = a?.type ?? 'Steel', over = lands(a?.shot ?? aimed(show, fig(by), fig(x.who), by, type), type, { heavy: a?.heavy ?? false, eff: x.eff, crit: x.crit, share: x.who === 1 ? (x.dmg / prev.foes[0].max) * 2.4 : x.dmg / prev.team[prev.ti].max })
        const say = [x.crit && 'A critical hit!', x.open && 'It was wide open!', x.eff > 1 ? 'Super effective!' : x.eff === 0 ? 'No effect.' : x.eff < 1 ? 'Not very effective.' : ''].filter(Boolean).join(' ')
        if (say) { await wait(160); setText(say); await Promise.all([over, wait(520)]) } else { await over; await wait(130) }
        return
      }
      case 'wall': change((d) => { d.raid!.wall = x.n; if (x.up) d.raid!.raised++ }); if (x.up) setText('It raises a wall!'); else if (x.n === 0) setText('The wall is down! It reels.'); await wall(show, fig(1), Boolean(x.up), x.n); return wait(x.up ? 300 : x.n === 0 ? 420 : 240)
      case 'splash': change((d) => d.team.forEach((f, i) => { f.hp = x.hp[i] })); setText('The whole den shakes. Everyone feels it.'); play('thud'); show.shake(6, 480); return wait(700)
      case 'miss': setText('It missed!'); missed(show, fig((1 - x.who) as 0 | 1), x.who); return wait(520)
      case 'guard': setText(`${nm(x.who, prev)} braces.`); return guards(show, fig(x.who), x.who, x.who === 1)
      case 'block': setText(x.heavy ? `Blocked! ${nm((1 - x.who) as 0 | 1, prev)} is left open.` : 'Blocked!'); await blocks(air.current?.shot ?? null, fig(x.who), fig((1 - x.who) as 0 | 1), show, x.who, x.heavy); return wait(240)
      case 'status': change((d) => { at(d, x.who).status = x.st }); setText(`${nm(x.who, prev)} is ${statusName(x.st)}!`); await ails(show, fig(x.who), x.st); return wait(260)
      case 'steps': setText(`${nm(x.who, prev)}: ${x.by.flatMap((n, i) => (n ? [`${['Attack', 'Defence', 'Speed'][i]} ${n > 0 ? 'up' : 'down'}`] : [])).join(', ')}.`); await shifts(show, fig(x.who), x.by); return wait(300)
      case 'heal': change((d) => { at(d, x.who).hp = x.hp }); tally(show, fx.current, fig(x.who), `+${x.n}`, 'heal'); return mends(show, fig(x.who))
      case 'chip': change((d) => { at(d, x.who).hp = x.hp }); tally(show, fx.current, fig(x.who), String(x.dmg), 'weak'); return ails(show, fig(x.who), x.st, true)
      case 'skip': setText(x.who === 1 ? 'It reels, and does nothing.' : x.why === 'slp' ? `${nm(0, prev)} is fast asleep.` : `${nm(0, prev)} cannot move!`); await (x.why === 'flinch' ? shivers(show, fig(x.who)) : ails(show, fig(x.who), x.why, true)); return wait(260)
      case 'wake': change((d) => { at(d, x.who).status = null }); return wakes(show, fig(x.who))
      case 'faint': setText(x.who === 1 ? 'The storm lets go of it!' : `${nm(0, prev)} is out of the fight.`); await falls(show, fig(x.who)); return wait(320)
      case 'send': {
        const out = prev.team[prev.ti]; setText(`Go, ${nm(0, { ...next, ti: x.i })}!`)
        if (out.hp > 0 && fig(0)?.closest<HTMLElement>('.stand')?.style.opacity !== '0') await goesBack(show, fig(0), 0, homeOf(out.uid))
        flushSync(() => change((d) => { d.ti = x.i })); return comesIn(show, () => fig(0), 0, homeOf(next.team[x.i].uid))
      }
      case 'say': setText(x.text); return wait(700)
      case 'over': if (x.how === 'fled') { setText('The storm closes in and puts you out.'); return wait(900) } return
      default: return
    }
  }
  const act = async (a: string) => {
    if (lock.current) return
    const prev = now.current, s = step(prev, a)
    if (!s.ok) { play('thud'); return }
    lock.current = true; setBusy(true); setTray(false); setAim(null); setGrow(false); setArmed(null)
    acts.current.push(a); keepTrip({ ...trip, acts: acts.current }); now.current = s.next
    if (s.next.over && !commit()) return
    try { show.speed = 1; air.current = null; for (const [i, x] of s.beats.entries()) { if (!root.current) return; await beat(x, s.next, prev, s.beats[i + 1]) } } catch { /* a cut animation never locks the buttons */ }
    if (!root.current) return
    show.rest()
    setB(s.next)
    if (s.next.over) { setEnd('saved'); return }
    lock.current = false; setBusy(false); setText(''); if (s.next.mustSwitch) setTray(true)
  }
  const me = b.team[b.ti], foe = b.foes[0], r = b.raid!, plan = moveNow(b, 1, b.plan), insight = b.setup.edges.includes('code'), view24 = armed === null ? b : asMega(b, armed), ghost = aim ? expected(view24, 0, aim).dmg : 0
  const log = end ? game.trips.log.find((l) => l.n === trip.n) : undefined, won = log?.how === 'won', star = log?.raid ? log.raid.star + 1 : 0, prize = log?.raid ? raidPrize(log.raid) : null
  return (
    <div className={`fight raid24 ${busy ? 'busy' : ''} ${me.giant ? 'mine-giant' : ''}`} ref={root} onPointerDown={() => { if (busy && !end) show.hurry() }}>
      <Place scenery={stormBattle} place={trip.place} horizon={0.4} foe={[0.64, 0.58]} me={[0.24, 0.88]} meType={me.types[0]} seed={`den${foe.form}`} className="den-place">{(v) => <>
        <canvas className="fx-back" aria-hidden />
        <Stand className="f-foe" x={v.lay.foe.x * v.k} y={v.lay.foe.y * v.k + 8} form={foe.form} size={Math.min(250, v.h * v.k * 0.37)} label={nameOf(foe.form)} />
        <Stand key={`${b.ti}${me.giant ? 'g' : ''}`} className={`f-me ${inside ? 'inside' : ''}`} x={v.lay.me.x * v.k} y={v.lay.me.y * v.k + 5} form={me.form} shiny={me.shiny} size={me.giant ? 250 : me.base ? 178 : 156} back label={nameOf(me.form)} />
      </>}</Place>
      <div className="fx" ref={fx} aria-hidden><canvas className="fx-front" /></div>
      <div className="raid-top">
        <div><b>{nm(1, b)}</b><span>{foe.types.map((t) => <TypeSign key={t} t={t} small />)}{foe.status && <i className={`st st-${foe.status}`}>{statusName(foe.status)}</i>}</span></div>
        <span className="raid-hp"><Bar hp={foe.hp} max={foe.max} ghost={ghost} />{WALLS.map((w, i) => <i key={i} className={i < r.raised ? 'gone' : ''} style={{ left: `${w.at * 100}%` }} />)}</span>
        <div className="raid-b">{r.wall > 0 ? <span className="wall24" role="img" aria-label={`A wall, ${r.wall} pieces left`}>{Array.from({ length: WALLS[r.raised - 1]?.n ?? r.wall }, (_, i) => <i key={i} className={i < r.wall ? '' : 'out'} />)}</span> : <span />}<small>{b.stays} {b.stays === 1 ? 'turn' : 'turns'} left</small></div>
      </div>
      <div className="plate p-me">
        <div><b>{nm(0, b)}</b><span>Lv {me.lv}</span></div>
        <Bar key={`${b.ti}${me.max}`} hp={me.hp} max={me.max} num />
        <div className="plate-b">{me.status && <i className={`st st-${me.status}`}>{statusName(me.status)}</i>}{me.giant && <i className="st st-max">Max {r.giant}</i>}{me.base && <i className="st st-mega">{me.mega! < 99 ? `Mega ${me.mega}` : 'Mega'}</i>}<span className="team-dots">{b.team.map((f, i) => <i key={i} className={f.hp > 0 ? '' : 'out'} />)}</span></div>
      </div>
      {!busy && !end && <p className={`intent i-${plan.kind === 'heavy' ? 'heavy' : plan.kind === 'light' ? 'light' : 'other'}`}><i aria-hidden />{insight ? plan.n : plan.kind === 'heavy' ? 'About to shake the den' : plan.kind === 'light' ? 'About to strike' : plan.kind === 'guard' ? 'Bracing itself' : 'Up to something'}{b.open[1] && <em> · open</em>}</p>}
      {!end && (
        <div className="cmd">
          <p className="cmd-say" aria-live="polite">{text || (b.mustSwitch ? 'Who goes in?' : grow ? 'Which move does it grow with?' : armed !== null ? 'Which move does it change with?' : r.wall > 0 ? 'Behind the wall it is hardly hurt. Take it down.' : plan.kind === 'heavy' ? 'Block it, or everyone is shaken.' : `What will ${nm(0, b)} do?`)}</p>
          {tray ? (
            <div className="ftray">
              {b.team.map((f, i) => <button key={f.uid} type="button" className="tray-m" disabled={busy || f.hp <= 0 || i === b.ti} onClick={() => void act(`s${i}`)}><img src={still(f.form, f.shiny)} alt="" width={64} height={64} className="pix" /><span><b>{nm(0, { ...b, ti: i })}</b><Hp hp={f.hp} max={f.max} num /></span></button>)}
              {!b.mustSwitch && <button type="button" className="tray-x" onClick={() => setTray(false)}>Back</button>}
            </div>
          ) : (
            <>
              {armed !== null && !busy && <MegaSay b={b} armed={armed} onArm={setArmed} />}
              <div className={`mvs ${armed !== null ? 'mega-on' : ''}`}>{me.kit.map((id, i) => {
                const m = moveNow(grow ? { ...b, team: b.team.map((f, k) => (k === b.ti ? { ...f, giant: f.giant ?? f.form } : f)) } : b, 0, id), left = usesLeft(b, 0, id), eff = m.p ? expected(view24, 0, id).eff : 1, no = busy || left <= 0 || (m.kind === 'guard' && b.guardedLast[0])
                return <button key={id} type="button" className={`mv k-${m.kind} ${grow || me.giant ? 'maxed' : ''}`} style={{ ['--tc' as string]: m.kind === 'guard' ? '#7c8fb8' : typeColor(m.t) } as CSSProperties} disabled={no} onPointerEnter={() => setAim(id)} onPointerLeave={() => setAim(null)} onClick={() => void act(armed === null ? `${grow ? 'd' : 'm'}${i}` : `g${i}${armed ? `.${armed}` : ''}`)}><img src={`/sprites/types/${m.t}.png`} alt="" width={28} height={28} className="mv-t" /><span><b>{m.n}</b><small>{m.kind === 'light' ? 'Light' : m.kind === 'heavy' ? 'Heavy' : m.kind === 'guard' ? 'Block' : m.kind === 'heal' ? 'Heal' : m.kind === 'setup' ? 'Set up' : 'Trick'}{left !== Infinity && ` · ${left} left`}</small>{m.g && <small className="gmax-say">{m.text}</small>}</span>{m.p && eff !== 1 && <em className={eff > 1 ? 'good' : 'bad'}>{eff === 0 ? '0' : eff >= 4 ? '×4' : eff >= 2 ? '×2' : eff <= 0.25 ? '¼' : '½'}</em>}</button>
              })}</div>
              <div className={`acts no-ball raid-acts ${someMega(b) ? 'has-mega' : ''}`}>
                {someMega(b) && <MegaButton b={b} armed={armed} busy={busy} onArm={(w) => { setArmed(w); setGrow(false) }} />}
                <button type="button" className={`act a-max ${grow ? 'on' : ''}`} disabled={busy || r.used || Boolean(me.base)} aria-pressed={grow} onClick={() => { setGrow(!grow); setArmed(null); play('click') }}><ItemIcon id="power-band" size={24} />{r.used ? 'Used' : 'Dynamax'}{!r.used && <em>{GIANT_TURNS} turns</em>}</button>
                <button type="button" className="act" disabled={busy} onClick={() => { setTray(true); play('tap') }}><ItemIcon id="pal-pad" size={24} />Switch</button>
                <button type="button" className="act" disabled={busy} onClick={() => void act('run')}><ItemIcon id="escape-rope" size={24} />Leave</button>
              </div>
            </>
          )}
        </div>
      )}
      {end && (
        <div className={`result ${won ? 'won' : ''}`} role="dialog" aria-label={won ? 'You won' : 'Back outside'}>
          {end === 'refused' ? <><h2 className="result-h">It could not be saved</h2><p className="result-l">Your game changed on another device while you were in the den. Nothing was spent.</p></> : <>
            <Stars n={won ? star : Math.max(0, star - 1)} size={44} />
            <h2 className="result-h">{won ? `Star ${star}!` : log?.how === 'left' ? 'You turned back' : 'Out in the open again'}</h2>
            <p className="result-l">{won ? 'The storm lifts for a moment, and it looks at you as if it knows you.' : `It had ${Math.max(1, Math.round((now.current.foes[0].hp / now.current.foes[0].max) * 100))}% of its strength left. Everyone learned from it.`}</p>
            {won && prize && <p className="den-prize big24">{prize.coins > 0 && <span><ItemIcon id="coin" size={24} />{prize.coins}</span>}{prize.gems > 0 && <span><ItemIcon id="gem" size={24} />{prize.gems}</span>}{prize.items.map(([id, n]) => <span key={id}><ItemIcon id={id} size={24} />{n} {itemName(id)}</span>)}</p>}
            {won && <p className="result-l">Waiting in Collect.{star === 1 && ` A fully trained ${nm(1, b)} of yours can take this form too.`}</p>}
          </>}
          <button type="button" className="big b-amber" onClick={nav.back}><b>Back to the den</b></button>
        </div>
      )}
    </div>
  )
}
