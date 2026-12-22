// The leaders' challenges (core/trials.ts): ten people you have beaten, each asking for a team made a certain way. They hang in a hall, painted, a lamp over
// each one you could answer and a seal on each you have; the one you walk up to steps out of the frame.
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { nameOf, type Game } from '../../core/fold.ts'
import { threeFor, TRIAL_BADGES, TRIAL_IDS, TRIAL_LV, trialPrize, TRIALS, winnersOf, type TrialId } from '../../core/trials.ts'
import { itemName } from '../../core/economy.ts'
import { ItemIcon } from '../Item.tsx'
import { fmtDay, still } from '../lib/art.ts'
import { play } from '../lib/sfx.ts'
import { TopLine, TypeSign, typesOf } from './bits.tsx'
import { country, hallFloor, roomView } from './listart.ts'
import { called, everyone, keepTrip, monOf, squadOf, trialMon, trialTrip } from './outing.ts'
import { Place, Stand } from './Place.tsx'
import { Scene } from './Scene.tsx'
import { sceneryOf } from './scenes/index.ts'
import { Squad } from './Squad.tsx'
import type { Nav } from './Shell.tsx'

/** How they hang: two to a floor, or one alone in a wide frame with who fights for them. */
const FLOORS: TrialId[][] = [['kin', 'small'], ['motley'], ['friends', 'neighbours'], ['wind'], ['plain', 'fresh'], ['raised'], ['council']]
/** Where a face is in its sprite: the middle of the head, and the top of it. */
const HEAD: Record<TrialId, [number, number]> = { kin: [38, 13], small: [37, 4], motley: [40, 0], friends: [41, 5], neighbours: [38, 5], plain: [40, 2], wind: [44, 0], fresh: [42, 0], raised: [41, 8], council: [38, 1] }
const portrait = (id: TrialId) => `/sprites/trainers/${TRIALS[id].who.art}.png`

export function TrialsRoom({ game, nav }: { game: Game; nav: Nav }) {
  const { trials, badges, bank } = game.trips, [open, setOpen] = useState<TrialId | null>(null), won = Object.keys(trials.won).length, shut = badges < TRIAL_BADGES
  const w = useMemo(() => ({ winners: winnersOf(trials) }), [trials]), all = useMemo(() => everyone(game).sort((a, b) => b.xp - a.xp).map(trialMon), [game])
  // a lamp burns over the ones you have three for
  const can = useMemo(() => new Set(shut ? [] : TRIAL_IDS.filter((id) => trials.won[id] || threeFor(id, all, w))), [all, w, shut])
  // back out of the frame, the hall is where you left it
  const hall = useRef<HTMLElement>(null), at = useRef(0)
  useEffect(() => { if (!open && hall.current) hall.current.scrollTop = at.current }, [open])
  if (open) return <One key={open} id={open} game={game} nav={nav} nth={won + 1} bank={bank} onBack={() => { play('tap'); setOpen(null) }} />
  return (
    <div className="hall24">
      <TopLine title="Leaders’ challenges" sub={shut ? undefined : `${won} of ${TRIAL_IDS.length} won`} onBack={nav.back} dark />
      <main className={`w-scroll hall-in ${shut ? 'shut' : ''}`} ref={hall}>
        {shut && <p className="hall-say">They will talk to you when you have {TRIAL_BADGES} badges. You have {badges}.</p>}
        {FLOORS.map((ids, n) => (
          <Floor key={n} n={n} ids={ids} lit={ids.map((id) => can.has(id))}>
            {ids.map((id) => {
              const t = TRIALS[id], done = trials.won[id], by = done?.by.flatMap((u) => monOf(game, u) ?? []) ?? [], wide = ids.length === 1
              const inside = <>
                <Picture id={id} wide={wide} />
                {!shut && <span className="hang-plate"><b>{t.who.name}</b><small>{t.ask}</small>{done ? <small className="sr-only">Won {fmtDay(done.day)}, by {by.map((m) => called(m, nameOf(m.form))).join(', ')}</small> : !can.has(id) && <small className="hang-none">You do not have three yet</small>}</span>}
                {done && <><span className="seal24" aria-hidden><b>Won</b><small>{fmtDay(done.day)}</small></span><span className="hang-by" aria-hidden>{by.map((m) => <img key={m.uid} src={still(m.form, m.shiny)} alt="" width={96} height={96} className="pix" />)}</span></>}
              </>
              const cls = `hang ${wide ? 'wide' : ''} ${done ? 'won' : ''} ${can.has(id) ? '' : 'unlit'}`
              return done || shut ? <div key={id} className={cls} aria-hidden={shut || undefined}>{inside}</div>
                : <button key={id} type="button" className={cls} onClick={() => { play('tap'); at.current = hall.current?.scrollTop ?? 0; setOpen(id) }}>{inside}</button>
            })}
          </Floor>
        ))}
      </main>
    </div>
  )
}
function Floor({ n, ids, lit, children }: { n: number; ids: TrialId[]; lit: boolean[]; children: React.ReactNode }) {
  const key = lit.join(), paint = useMemo(() => hallFloor(ids.length > 1 ? [0.27, 0.73] : [0.5], lit, n), [key])
  return <section className="hall-floor"><Scene keyed={key} paint={(g, w, h, t) => paint(g, roomView(w, h, 0), t)} />{children}</section>
}
/** A leader from the waist up against their own country, in a gilt frame; alone on a wall, the one they fight with last is beside them. */
function Picture({ id, wide }: { id: TrialId; wide: boolean }) {
  const t = TRIALS[id], back = useMemo(() => country(t.place), [t.place]), box = useRef<HTMLCanvasElement>(null), [x, y] = HEAD[id], ace = t.foes[2]
  const w = wide ? 104 : 50, h = wide ? 52 : 50
  useEffect(() => { const g = box.current?.getContext('2d'); if (g) back(g, roomView(w, h, 0), 0) }, [back, w, h])
  return (
    <span className="frame24" style={{ ['--hx']: x, ['--hy']: y } as CSSProperties} aria-hidden>
      <span className="canvas24"><canvas ref={box} width={w} height={h} />{wide && <img src={still(ace)} alt="" width={192} height={192} className="pix ace" />}<img src={portrait(id)} alt="" width={240} height={240} className="pix who" /></span>
    </span>
  )
}

function One({ id, game, nav, nth, bank, onBack }: { id: TrialId; game: Game; nav: Nav; nth: number; bank: number; onBack: () => void }) {
  const t = TRIALS[id], w = useMemo(() => ({ winners: winnersOf(game.trips.trials) }), [game.trips.trials]), of = (uid: string) => trialMon(monOf(game, uid)!), all = useMemo(() => everyone(game).sort((a, b) => b.xp - a.xp).map(trialMon), [game])
  // everyone stands even here: nothing from today's work goes in with them
  const even = useMemo(() => ({ ...game, trips: { ...game.trips, edges: [] } }), [game])
  const can = useMemo(() => threeFor(id, all, w), [id, all, w]), [squad, setSquad] = useState(() => can ?? squadOf(game)), ok = squad.length === 3 && t.ok(squad.map(of), w), prize = trialPrize(nth)
  // who fits: by themselves where the rule is about each, else beside two of the three standing here
  const put = (uid: string) => { const next = (i: number) => squad.map((u, k) => (k === i ? uid : u)); const i = [2, 1, 0].find((k) => t.ok(next(k).map(of), w)) ?? (t.one ? [2, 1, 0].find((k) => !t.one!(of(squad[k]), w)) : undefined); return i === undefined ? null : next(i) }
  const fits = (uid: string) => (t.one ? t.one(of(uid), w) : squad.includes(uid) ? ok : [0, 1, 2].some((i) => t.ok(squad.map((u, k) => of(k === i ? uid : u)), w)))
  const others = useMemo(() => all.filter((m) => !squad.includes(m.uid) && fits(m.uid)), [all, squad]), scenery = sceneryOf(t.place)
  return (
    <div className="stage24">
      <div className="st-hall">
        <Place place={t.place} scenery={scenery} horizon={0.56} seed={`trial${id}`}>{(v) => { const W = v.w * v.k, H = v.h * v.k, big = H > 290; return <>
          <img src={portrait(id)} alt={t.who.name} width={big ? 240 : 160} height={big ? 240 : 160} className="pix st-who" style={{ left: W * 0.5, bottom: big ? Math.max(8, Math.min(62, H - 298)) : 40 }} />
          {t.foes.map((f, i) => <Stand key={f} form={f} size={big ? 104 : 76} x={W * [0.17, 0.5, 0.83][i]} y={H - [16, 6, 16][i]} z={3} />)}
        </> }}</Place>
        <TopLine title={t.who.name} sub={t.name} onBack={onBack} dark />
      </div>
      <ul className="st-foes" aria-label="Who you would face">{t.foes.map((f) => <li key={f}><b>{nameOf(f)}</b><span>{typesOf(f).map((x) => <TypeSign key={x} t={x} small />)}</span></li>)}</ul>
      <main className="st-panel">
        <h2>{t.ask}</h2>
        <p className="st-lv">Yours stand at level {TRIAL_LV}, theirs at {TRIAL_LV + t.up}.</p>
        <Squad game={even} squad={squad} strong={fits} onChange={setSquad} />
        <p role="status" className={ok ? 'yes' : ''}>{ok ? 'These three will do.' : can ? 'These three are not what they asked for.' : 'You do not have three like that yet.'}</p>
        {others.length > 0 && <div className="st-fit"><h3>{t.one || !ok ? 'These fit too' : 'These would fit with them'}</h3><div data-noswipe>{others.slice(0, 24).map((m) => { const x = monOf(game, m.uid)!; return <button key={m.uid} type="button" aria-label={`Send ${called(x, nameOf(x.form))} instead`} onClick={() => { const next = put(m.uid); if (next) { setSquad(next); play('click') } }}><img src={still(x.form, x.shiny)} alt="" width={64} height={64} className="pix" loading="lazy" /></button> })}</div></div>}
        <div className="st-go">
          <p className="st-pay"><span><ItemIcon id="coin" size={24} />{prize.coins}</span><span><ItemIcon id="gem" size={24} />{prize.gems}</span>{prize.items.map(([x]) => <span key={x}><ItemIcon id={x} size={24} />{itemName(x)}</span>)}</p>
          <button type="button" className="big b-red" disabled={!ok || bank < 1} onClick={() => { const trip = trialTrip(game, id, squad); keepTrip(trip); play('throw'); nav.swap({ k: 'battle', trip }) }}><b>{bank < 1 ? 'No trips left today' : 'Challenge'}</b>{bank > 0 && <small>Uses 1 of {bank} trips</small>}</button>
        </div>
      </main>
    </div>
  )
}
