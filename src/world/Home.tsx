// The camp: where the game opens. One scene, your partner in the middle of it, whatever is near the camp standing where it stands, and one
// big button that is always the next thing worth doing. Nothing here scrolls and nothing here has to be read.
import { Suspense, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { SPECIES } from '../../core/species.ts'
import { evolveAt, levelOf } from '../../core/rules.ts'
import { leaderOf, nameOf, type Game, type Mon } from '../../core/fold.ts'
import type { Biome } from '../../core/places.ts'
import { ROUTES, STEPS_PER_TRIP, STEP_TRIPS, sumTrips } from '../../core/trips.ts'
import { rhythmOf } from '../../core/fitness.ts'
import { CollectButton } from '../Claim.tsx'
import { MegaStone } from '../Ball.tsx'
import { useForgeGoal } from './forge/goal.ts'
import { ItemIcon } from '../Item.tsx'
import { Count } from '../Common.tsx'
import { dropIn, react } from '../lib/fx.ts'
import { play } from '../lib/sfx.ts'
import { mine } from '../lib/mine.ts'
import { markTold, type View as Store } from '../lib/store.ts'
import { newsKey } from '../../core/events.ts'
import { addDays } from '../../core/facts.ts'
import { signText } from '../../core/quests.ts'
import { Ceremony, type Change } from './Evolve.tsx'
import { mix } from '../screens/stage.ts'
import { paintFire, paintFireflies, paintPath, paintPost, paintTent } from './camp.ts'
import { campLayout, type CampLayout } from './layout.ts'
import { called, everyone, whereNext } from './outing.ts'
import { Place, Stand, type View } from './Place.tsx'
import type { Nav } from './Shell.tsx'
import { Morning, nightKey } from './Morning.tsx'
import { storied } from '../story/first.ts'
import { Caller } from '../story/near.ts'
import { faceAt, youArt, youOf } from './you.ts'

const SOIL: Partial<Record<Biome, string>> = { shore: '#efcf93', snow: '#cfd9ec', volcano: '#6a5450', ruins: '#a39db4', steel: '#8a7a68', cave: '#8a7fae', canyon: '#c98a55', pass: '#b8a08c', marsh: '#7d7a4c', plain: '#c9ab62' }
/** Is there a dirt path? The cliffs have a chalk one of their own, and the ruins are paved. */
export const trodden = (b: Biome): boolean => b !== 'cliff' && b !== 'ruins'
export const soilOf = (b: Biome): string => SOIL[b] ?? '#c79a63'

export const paintCamp = (place: Biome, at?: (w: number, h: number) => Pick<CampLayout, 'tent' | 'post' | 'fire'>) => (g: Parameters<typeof paintFire>[0], v: View, t: number): void => {
  const s = { w: v.w, h: v.h, horizon: v.lay.horizon, dark: v.dark, warm: v.warm, t, soil: soilOf(place) }
  if (trodden(place)) paintPath(g, s)
  const c = (at ?? campLayout)(v.w * v.k, v.h * v.k), px = (n: number) => Math.round(n / v.k)
  paintTent(g, px(c.tent.x), px(c.tent.y), v.dark, v.dark > 0.35)
  if (c.post) paintPost(g, px(c.post.x), px(c.post.y), v.dark)
  paintFire(g, px(c.fire.x), px(c.fire.y), t, v.dark)
  paintFireflies(g, v.w, v.h, v.lay.horizon, t, v.dark)
}

/** Who has the level to evolve and is waiting to be told (not the partner: it does it by itself). */
export const readyToGrow = (g: Game) => everyone(g).filter((m) => {
  if (m.uid === g.partner.uid) return false
  const r = SPECIES[m.form], at = evolveAt(SPECIES[m.base]?.x ?? 1, r?.s ?? 1)
  return at !== null && Boolean(r?.e?.length) && levelOf(m.xp) >= at
})

/** What the partner has to say, once, as you walk up: about you, never a chore. */
const GROW_KEY = 'pokedex.grow.v1'
const growAsked = (): string[] => { try { const v = JSON.parse(localStorage.getItem(mine(GROW_KEY)) ?? '[]'); return Array.isArray(v) ? v : [] } catch { return [] } }
const askGrow = (m: Mon): string[] => { const all = [...growAsked(), `${m.uid}:${m.form}`].slice(-60); try { localStorage.setItem(mine(GROW_KEY), JSON.stringify(all)) } catch { /* asked again next time */ } return all }

function greeting(g: Game, name: string, steps: number): string {
  const last = g.trips.log[g.trips.log.length - 1], quiet = g.days.slice(-8, -1).every((d) => d.pillars === 0)
  if (!g.days.some((d) => d.xp > 0 || d.ticked > 0)) return `This is ${name}. It has been waiting to meet you.`
  if (g.wild?.caught) return `${nameOf(g.wild.form)} came with us today!`
  if (last?.day === g.today.day && last.sign) return signText(last.place, last.sign)
  if (g.trips.wind.today) return `You ran, and ${name} has its second wind. We could go far.`
  if (last?.day === g.today.day && last.how === 'fled') return 'That one was quick. There will be another.'
  if (g.today.pillars > 0) return `${name} can tell you worked today.`
  if (steps >= 8000) return `${steps.toLocaleString('en-IN')} steps! ${name} is still catching up.`
  if (quiet && g.trips.n === 0) return `${name} kept the fire going. Good to see you.`
  if (g.trips.bank > 0) return `${name} is ready when you are.`
  return `${name} is happy you are here.`
}

export function Home({ view, place, nav, covered }: { view: Store; place: Biome; nav: Nav; covered: boolean }) {
  const { game, facts } = view
  const { partner, wild, trips } = game
  const name = called(partner, nameOf(partner.form))
  const steps = facts[facts.length - 1]?.body?.steps ?? 0
  const rhythm = rhythmOf(facts)
  const stage = useRef<HTMLDivElement>(null)
  const taps = useRef(0)
  const [said, setSaid] = useState(true)
  useEffect(() => { dropIn(stage.current?.querySelector('.st-partner img.sprite')) }, [])
  useEffect(() => { if (covered) return; const id = window.setTimeout(() => setSaid(false), 7000); return () => clearTimeout(id) }, [covered, said])
  // your partner evolves by itself, with the day's work: the first time you are back at the camp, you see it
  const since = facts.find((f) => f.journey)?.day
  const grew = since ? game.moments.filter((m) => (m.kind === 'evolve' || m.kind === 'itemevo') && m.uid === partner.uid && m.day >= since && m.day >= addDays(game.today.day, -3) && !view.told.has(newsKey(m))).pop() : undefined
  const [seeing, setSeeing] = useState<Change | null>(null)
  useEffect(() => { if (!view.play.resting && !covered && !seeing && grew && (grew.kind === 'evolve' || grew.kind === 'itemevo')) { setSeeing({ from: grew.from, to: grew.form, shiny: partner.shiny, lv: levelOf(partner.xp), name: called(partner, nameOf(grew.from)) }); markTold([newsKey(grew)]) } }, [covered, grew && newsKey(grew)])
  // whoever can evolve is said once; after that it is on their own page, and the day goes on
  const [asked, setAsked] = useState(growAsked), grow = readyToGrow(game).filter((m) => !asked.includes(`${m.uid}:${m.form}`))
  // the first look at the camp this morning
  const night = trips.night, morning = !view.play.resting && !covered && !seeing && !grew && night?.day === game.today.day && !view.told.has(nightKey(night.day)) ? night : null
  const standing = wild && !wild.caught ? wild : null
  const leader = leaderOf(game.league.index, game.league.slot)
  const next = useMemo(() => whereNext(game, place), [game, place])
  const act = grow[0] ? { word: 'Evolve', note: nameOf(grow[0].form), tone: 'crystal', go: () => { setAsked(askGrow(grow[0])); nav.open({ k: 'mon', uid: grow[0].uid, grow: true }) } }
    : trips.bank > 0 && standing ? { word: 'Encounter', note: `Wild ${nameOf(standing.form)}`, tone: 'red', go: () => nav.open({ k: 'trail', place, here: true }) }
    // a leader you have grown level with is the day's main thing, until they have been tried today
    : trips.bank > 0 && leader && game.league.fight && !game.league.waiting && trips.best >= (game.league.level ?? 0) && trips.doors?.gym.open !== false && !trips.log.some((x) => x.gym && x.day === game.today.day) ? { word: 'Challenge', note: `${leader.name} · Lv ${game.league.level}`, tone: 'red', go: () => nav.open({ k: 'room', id: 'gym' }) }
    : trips.bank > 0 ? { word: 'Explore', note: ROUTES[next.place].name, tone: 'amber', go: () => nav.open({ k: 'trail', place: next.place }) }
    : { word: 'Rest', note: nextTrip(steps, trips.from.steps ?? 0), tone: 'calm', go: () => nav.open({ k: 'room', id: 'day' }) }
  const egg = game.egg, goal = useForgeGoal(game)
  // two of the others rest by the fire: the ones who were out with it last, then whoever is next in the party
  const out = trips.log[trips.log.length - 1]?.squad ?? [], mates = everyone(game).filter((m) => m.uid !== partner.uid).sort((a, b) => Number(out.includes(b.uid)) - Number(out.includes(a.uid))).slice(0, 2)
  return (
    <div className="home24" ref={stage}>
      {seeing && <Ceremony change={seeing} onDone={() => setSeeing(null)} />}
      {morning && <Morning game={game} facts={facts} deeds={view.deeds} onDone={() => markTold([nightKey(morning.day), ...game.moments.filter((m) => m.kind === 'door' && m.day === morning.day).map(newsKey)])} />}
      <Place place={place} horizon={(w, h) => campLayout(w, h).horizon} paint={paintCamp(place)}>
        {(v) => {
          const c = campLayout(v.w * v.k, v.h * v.k)
          return (
            <>
              {standing && (
                <Stand className="st-wild" x={c.wild.x} y={c.wild.y} z={1} form={standing.form} shiny={standing.shiny} size={c.wild.size} label={`A wild ${nameOf(standing.form)} near the camp`} onClick={() => nav.open({ k: 'trail', place, here: true })}>
                  <span className={`wild-tag r-${standing.rarity}`}><b>{nameOf(standing.form)}</b><i><u style={{ width: `${(standing.hp / standing.max) * 100}%` }} /></i></span>
                </Stand>
              )}
              {mates.map((m, i) => c.mates[i] && <Stand key={m.uid} className={`st-mate m${i}`} x={c.mates[i].x} y={c.mates[i].y} z={2} form={m.form} shiny={m.shiny} size={c.mates[i].size} label={called(m, nameOf(m.form))} onClick={() => nav.open({ k: 'mon', uid: m.uid })} />)}
              <Stand className="st-partner" x={c.partner.x} y={c.partner.y} z={3} form={game.display} shiny={partner.shiny} size={c.partner.size} asleep={game.asleep} label={`Say hello to ${name}`} onClick={(el) => { play('tap'); react(el.querySelector('img.sprite'), el, taps.current++, { shiny: partner.shiny, asleep: game.asleep }); setSaid(true) }}>
                {said && <span className="bubble aside" role="status" style={{ ['--bx' as string]: `${c.bubble.l - c.partner.x}px`, maxWidth: c.bubble.w } as CSSProperties}>{greeting(game, name, steps)}</span>}
              </Stand>
              {egg && (
                <button type="button" className="spot" style={{ left: c.egg.x, top: c.egg.y }} onClick={() => nav.open({ k: 'room', id: 'nursery' })} aria-label={`The nursery: ${Math.round((egg.have / egg.need) * 100)} percent warm, ${Math.max(0, egg.need - egg.have).toLocaleString('en-IN')} steps to go`}>
                  <span className={`egg-wobble s${Math.min(4, Math.floor((egg.have / egg.need) * 5))}`}><ItemIcon id={egg.kind} size={48} /></span>
                  <b>{Math.round((egg.have / egg.need) * 100)}%</b>
                </button>
              )}
              {leader && !game.league.waiting && (
                <button type="button" className="spot post" style={{ left: c.post.x, top: c.post.y }} onClick={() => nav.open({ k: 'room', id: 'gym' })} aria-label={`The gym: ${leader.name}, level ${game.league.level}`}>
                  <b>{leader.name}</b>
                </button>
              )}
            </>
          )
        }}
      </Place>
      <Hud view={view} nav={nav} />
      {storied(game) && !view.play.resting && !covered && <Suspense fallback={null}><Caller game={game} nav={nav} /></Suspense>}
      <h1 className="placard"><span>{ROUTES[place].name}</span></h1>
      {goal && (
        <button type="button" className="aim24" onClick={() => { play('tap'); nav.open({ k: 'room', id: 'forge' }) }} aria-label={`The stone you are working towards: ${nameOf(goal.form)}, ${goal.have} of ${goal.need} shards set${goal.next ? `. ${goal.next.what}, ${goal.next.how}` : ''}`}>
          <MegaStone mega={goal.form} size={52} /><span>{Array.from({ length: goal.need }, (_, i) => <i key={i} className={i < goal.have ? 'on' : ''} />)}</span>
        </button>
      )}
      <div className="cdeck">
        <Dial name="Strength" icon="muscle-band" tone="red" share={rhythm.strength.share} word={rhythm.strength.word} onClick={() => nav.open({ k: 'room', id: 'day' })} />
        <div className="cdeck-mid">
          <button type="button" className={`big b-${act.tone}`} onClick={() => { play('press'); act.go() }}><b>{act.word}</b><small>{act.note}</small></button>
          <Boots n={trips.bank} wind={trips.wind.bank} />
        </div>
        <Dial name="Endurance" icon="swift-wing" tone="blue" share={rhythm.endurance.share} word={rhythm.endurance.word} onClick={() => nav.open({ k: 'room', id: 'day' })} />
      </div>
      {act.word === 'Encounter' && <button type="button" className="elsewhere" onClick={() => nav.open({ k: 'trail', place: next.place })}>Explore {ROUTES[next.place].name.split(' ')[0]} instead ›</button>}
    </div>
  )
}

const nextTrip = (steps: number, got: number): string => (got >= STEP_TRIPS ? 'More trips tomorrow' : `${(STEPS_PER_TRIP - (steps % STEPS_PER_TRIP)).toLocaleString('en-IN')} steps to a trip`)

/** Trips waiting, as boots: the ones you have lit, up to six, then a number. */
export function Boots({ n, wind = 0 }: { n: number; wind?: number }) {
  return (
    <span className="boots" role="img" aria-label={`${n} ${n === 1 ? 'trip' : 'trips'} ready${wind ? `, ${wind} second ${wind === 1 ? 'wind' : 'winds'}` : ''}`}>
      {Array.from({ length: Math.max(3, Math.min(6, n)) }, (_, i) => <i key={i} className={i < n ? 'on' : ''} />)}
      <b>{n === 1 ? '1 trip' : `${n} trips`}</b>
      {wind > 0 && <span className="winds" title="Second wind: go far, or find every road"><img src="/sprites/items/swift-wing.png" alt="" width={24} height={24} className="pix" />{wind}</span>}
    </span>
  )
}

/** A brass gauge: how steady one kind of training has been, never a score of your body. */
function Dial({ name, icon, tone, share, word, onClick }: { name: string; icon: string; tone: string; share: number; word: string; onClick: () => void }) {
  return (
    <button type="button" className={`dial d-${tone}`} onClick={onClick} aria-label={`${name}: ${word}`} style={{ ['--p' as string]: Math.round(share * 100) } as CSSProperties}>
      <span className="dial-face"><ItemIcon id={icon} size={24} /></span>
      <b>{name}</b><small>{word}</small>
    </button>
  )
}

export function Hud({ view, nav }: { view: Store; nav: Nav }) {
  const { game } = view, t = game.trainer
  const level = t.level
  return (
    <header className="hud">
      <button type="button" className="hud-me" onClick={() => nav.open({ k: 'room', id: 'trainer' })} aria-label={`Your trainer card, level ${level}`}>
        <span className="hud-face"><img src={youArt(game)} alt="" width={160} height={160} className="pix" style={{ ...faceAt(youOf(game), 160, 52), translate: 'none' }} /></span>
        <b className="hud-lv">{level}</b>
      </button>
      <span className="hud-gap" />
      <CollectButton game={game} today={view.today} onOpen={() => { play('tap'); nav.open({ k: 'room', id: 'collect' }) }} />
      <span className="hud-coin" data-reward-target="coins"><ItemIcon id="coin" size={24} /><Count value={game.wallet.coins} /></span>
      <span className="hud-coin" data-reward-target="gems"><ItemIcon id="gem" size={24} /><Count value={game.wallet.gems} /></span>
    </header>
  )
}
export { mix, sumTrips }
