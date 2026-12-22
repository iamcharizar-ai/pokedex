import { DOORS } from '../core/doors.ts'
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from 'react'
import { OPEN_COUNTER } from './lib/deeplink.ts'
import { flushSync } from 'react-dom'
import { isGym, isShelved, leaderOf, nameOf, spritePath, type Game, type Mon, type Moment } from '../core/fold.ts'
import type { DayFacts, HabitFact } from '../core/facts.ts'
import { LEAGUES, lineup } from '../core/gyms.ts'
import {
  ADVANTAGE_MULT, GEMS, SEASON_STEP, BALL_MULT, BALL_NAME, GAME_START, GRADUATES_PER_REGION, LEADER_HP, MOMENTUM_WINDOW,
  CLAIM_AUTO, SLEEP_HABIT, HEART_LEVELS, MOMENTUM_LADDER, MOMENTUM_OLD_STEPS, MOMENTUM_WINDOW_STEPS, MOMENTUM_PILLARS, MOMENTUM_STEPS, DAY_COINS, DAY_HEARTS, DAY_HIT_MULT, FIRST_PILLAR, levelOf, LEGENDARY_EVERY_WILD, REGIONS, REPEL_DAYS, SHINY_ODDS, SHINY_ODDS_WORN, SLEEP_AFTER, SLIP, STAKES_FROM, STEPS_GOAL, TEAM_SIZE, TRAIL_EGG_STEPS, WILD_STAY, TIER_XP, WEAK_MULT, evolveAt, graduateAt, xpForLevel,
} from '../core/rules.ts'
import { MARKS, EGG_KINDS, RARE_EGG_GEMS, BOND_STEP, MASTERY_MAX, MASTERY_STEP, SELL, itemName as econName, masteryCost } from '../core/economy.ts'
import { MILESTONE_EVERY, CRIT_MULT, DYNAMAX, LEVEL_POWER, MAX_LEVEL, MEGA_BONUS, MEGA_BOND, RESEARCH_SLOTS, RESEARCH_WILD, RESEARCH_WILD_MAX, TEAM_BONUS, TEAM_LEVEL, TEAM_NATURE, type Tag as TagKind } from '../core/rules.ts'
import { WornTitle } from './screens/Keepsakes.tsx'
import { Garden } from './screens/Garden.tsx'
import { MaxPanel } from './screens/Special.tsx'
import { useBack } from './lib/backs.ts'
import { ForgeLink } from './screens/Forge.tsx'
import { Commands, MoveRecord, WeeklyQuest } from './screens/Commands.tsx'
import { SPECIES } from '../core/species.ts'
import { Ball, BallItem, KeyStone, MegaStone, megaStoneName } from './Ball.tsx'
import { FeatsWin } from './Feats.tsx'
import { RulesV22Body } from './screens/RulesV22.tsx'
import { SleepWin } from './Sleep.tsx'
import type { SleepNight } from '../core/events.ts'
import { ItemIcon } from './Item.tsx'
import { KClose, KPill } from './Kit.tsx'
import { Actions, Coin, Count, Gem, Pop, Quests, ShopTab, TeamTab } from './Play.tsx'
import { Recap } from './Recap.tsx'
import { BossLog, BossTile } from './Boss.tsx'
import { fitOf, useBoxes } from './Fit.tsx'
import { Calendar } from './screens/Calendar.tsx'
import { SIG_CAP, TRAINER_LEVELS } from '../core/bond.ts'
import { reachNote, tabTodo } from './screens/Today.tsx'
import { Nursery } from './screens/Nursery.tsx'
import { HpBar } from './screens/HpBar.tsx'
import { hpTone } from './screens/hp.ts'
import { typeColor } from './screens/types.ts'
import { Sheet } from './screens/Sheet.tsx'
import { Tour } from './screens/Tour.tsx'
import { TOUR_KEY, shouldTour } from './screens/tour.ts'
import { LevelSheet, SeasonRoad } from './Road.tsx'
import { BattlePrep, FrontierWin, LegendWin, TodayEffects } from './Champion.tsx'
import { FACILITIES } from '../core/frontier.ts'
import { BOSS_HEAL, KILL_CAP, THROWS, THROW_AT } from '../core/boss.ts'
import { KIT_SHARD_EVERY, v22On } from '../core/rules.ts'
import { CollectButton } from './Claim.tsx'
import { Toasts } from './Toasts.tsx'
import { PartyAutoFill } from './Team.tsx'
import { FeedSheet, treatsIn } from './Feed.tsx'
import { leaderArt, aBall, badgeArt, badgeWon, badgeName, fmtDay, leagueName, still } from './lib/art.ts'
import { play, setSoundOn, soundOn } from './lib/sfx.ts'
import { LIFEOS_URL, start, useItem, useView } from './lib/store.ts'
import { FIXTURE } from './lib/fixture-boot.ts'
import { dropIn, floatNote, hit, lunge, party, react, ring, stamp, tapPop } from './lib/fx.ts'
import { auraFor, sleepFor, useClock } from './screens/Sky.tsx'
import { Stage } from './screens/Stage.tsx'
import { biomeOfForm, layoutFor, lightAt, litFilter, lookOf } from './screens/stage.ts'
import { Meter } from './Meter.tsx'
import { useAim } from './lib/aim.ts'
import { opensWhen } from './lib/unlock.ts'
import { IcStar } from './lib/icons.tsx'
import { CropSprite, GridSprite, PixelSprite } from './lib/pixel.tsx'
import { ChestOpener, HatchOpener } from './Reveal.tsx'

type Tab = 'partner' | 'team' | 'shop' | 'dex' | 'trainer'
/** The tab bar, left to right. Today sits in the middle, the screen you open on, with two either side to slide to. */
/** Space between two screens while one slides in beside the other. */
const SLIDE_GAP = 24
const TABS: [Tab, string][] = [['shop', 'Shop'], ['team', 'Party'], ['partner', 'Today'], ['dex', 'Pokedex'], ['trainer', 'Journey']]
export const TAG_NAME: Record<string, string> = { code: 'Code', fitness: 'Gym', guitar: 'Guitar', arbor: 'Arbor', sleep: 'Sleep', routine: 'Routine', balanced: 'Balance', health: 'Health tracker' }
const weekday = (day: string, len: 1 | 3 = 1) => new Date(day + 'T12:00:00').toLocaleDateString('en-US', { weekday: len === 1 ? 'narrow' : 'short' })
const clamp01 = (n: number) => Math.max(0, Math.min(1, n))
export const plural = (n: number, one: string, many = one + 's') => `${n.toLocaleString('en-IN')} ${n === 1 ? one : many}`
const dexNo = (n: number) => String(n).padStart(3, '0')
const itemName = (item: string): string => econName(item)
const RARITY: Record<string, string> = { C: 'Common', U: 'Uncommon', R: 'Rare', L: 'Legendary' }
/** Badges won so far, across every league. */
export const badgesWon = (game: Game): number =>
  LEAGUES.reduce((n, l, i) => n + l.gyms.filter((_, s) => badgeWon(game.league, i, s)).length, 0)

/** The size of an element in screen pixels, kept up to date. */
function useBox(ref: { current: HTMLElement | null }): [number, number] {
  const [box, set] = useState<[number, number]>([0, 0])
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const read = () => set((was) => { const n: [number, number] = [Math.round(el.clientWidth), Math.round(el.clientHeight)]; return was[0] === n[0] && was[1] === n[1] ? was : n })
    read()
    const ro = new ResizeObserver(read)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return box
}

/** An animated sprite at a whole-number scale: `size` is the box it should about fill (lib/pixel.tsx). */
function Sprite({ form, shiny, size, up, upMax, className = '' }: { form: string; shiny?: boolean; size: number; up?: boolean; upMax?: number; className?: string }) {
  return <PixelSprite src={spritePath(form, shiny)} box={size} up={up} upMax={upMax} className={className} />
}

export type Tone = '' | 'blue' | 'green' | 'gold' | 'dark' | 'red' | 'purple'
/** A section of a tab: a heading on the page (a coloured mark, the title, a note on the right) and its content under it.
    No frame: the content stands on the page, and only the things you press look like objects. */
export function Win({ title, aside, tone = '', fold, children }: { title: string; aside?: ReactNode; tone?: Tone; fold?: boolean; children: ReactNode }) {
  // `fold`: shut until tapped, for a store that grows (the Bag, My Pokemon) so the tab around it stays short
  if (fold) {
    return (
      <details className="sec drawer" data-tone={tone || 'dark'}>
        <summary className="sec-h"><i className="sec-mark" aria-hidden /><h2>{title}</h2>{aside !== undefined && <span className="sec-aside">{aside}</span>}<i className="chev" aria-hidden /></summary>
        <div className="sec-b">{children}</div>
      </details>
    )
  }
  return (
    <section className="sec" data-tone={tone || 'dark'}>
      <header className="sec-h"><i className="sec-mark" aria-hidden /><h2>{title}</h2>{aside !== undefined && <span className="sec-aside">{aside}</span>}</header>
      <div className="sec-b">{children}</div>
    </section>
  )
}

/** An egg, drawn here pixel by pixel (no artwork is borrowed for it). */
function Egg() {
  return <img className="egg pix" src="/sprites/items/mystery-egg.png" width={72} height={72} alt="An egg" draggable={false} />
}

// ── Partner: the battle screen ──────────────────────────────────────────────
const stateOf = (h: HabitFact): 'done' | 'part' | 'none' => (h.frac >= 1 ? 'done' : h.frac > 0 ? 'part' : 'none')
const label = (h: HabitFact): string => h.name?.trim() || TAG_NAME[h.tag] || h.id

function Scene({ game }: { game: Game }) {
  const { partner, today, wild } = game
  // a fixture can be shown on a Mega or Gigantamax day (?aura=), to see those looks
  const aura = auraFor(game.aura)
  const xpBar = useRef<HTMLDivElement>(null)
  const lastXp = useRef(game.into)
  // the bar flashes when XP lands while you are looking at it
  useEffect(() => {
    if (game.into > lastXp.current && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const el = xpBar.current
      el?.classList.remove('reward-pulse')
      void el?.offsetWidth
      el?.classList.add('reward-pulse')
    }
    lastXp.current = game.into
  }, [game.into])
  // ── battle feel: what just happened is played on the sprite it happened to ──
  const stage = useRef<HTMLElement>(null)
  const was = useRef<{ wild: string | null; hit: number; caught: boolean; perfect: boolean } | null>(null)
  useEffect(() => {
    const el = stage.current
    if (!el) return
    const foe = el.querySelector('.foe-pad img.sprite')
    const now = { wild: wild ? wild.form : null, hit: today.hit, caught: Boolean(wild?.caught), perfect: today.perfect }
    const prev = was.current
    was.current = now
    if (!prev) { dropIn(el.querySelector('.me-pad img.sprite')); return } // sent out as the screen opens
    if (now.wild && now.wild !== prev.wild && !now.caught) dropIn(foe, wild?.rarity === 'L')
    else if (now.hit > prev.hit && !now.caught) { lunge(el.querySelector('.me-pad img.sprite')); window.setTimeout(() => hit(foe), 110) }
    if (now.caught && !prev.caught) { stamp(el, 'GOTCHA!', 'gold'); ring(el.querySelector('.foe-pad')); if (wild?.shiny) party(el) }
    if (now.perfect && !prev.perfect) { stamp(el, 'PERFECT DAY', 'green'); party(el, 36) }
  }, [wild?.form, wild?.caught, today.hit, today.perfect])
  // the sky follows the clock, and the weather follows last night's sleep
  const minutes = useClock()
  const score = sleepFor(game.sleep.state === 'measured' ? game.sleep.score : null)
  // tapping a Pokemon: it answers, nothing is earned
  const taps = useRef({ me: 0, foe: 0, at: 0 })
  const pat = (who: 'me' | 'foe') => {
    const t = taps.current
    if (Date.now() - t.at < 450) return
    t.at = Date.now()
    const pad = stage.current?.querySelector(who === 'me' ? '.me-pad' : '.foe-pad')
    const img = pad?.querySelector('img.sprite')
    play('tap')
    if (who === 'me') react(img, pad, t.me++, { shiny: partner.shiny, asleep: game.asleep })
    else { void img?.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-12px)' }, { transform: 'translateX(6px)' }, { transform: 'translateX(0)' }], { duration: 260, easing: 'ease-out' }) }
  }
  const press = (who: 'me' | 'foe') => (e: React.KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pat(who) } }
  const useAimHp = useAim()
  // ── the stage: its size in screen pixels, the whole number it is enlarged by, and where things stand on it ──
  const [cw, ch] = useBox(stage)
  const k = cw < 480 ? 2 : 3
  const lay = layoutFor(Math.max(1, Math.ceil(cw / k)), Math.max(1, Math.ceil(ch / k)))
  const wildRec = wild ? SPECIES[wild.form] : null
  const meRec = SPECIES[game.display] ?? SPECIES[partner.form]
  const stageState = {
    lay, minutes, score, theme: game.theme, aura: aura,
    biome: wild ? biomeOfForm(wild.form) : 'meadow' as const,
    seed: wild?.form ?? partner.form, partnerTc: typeColor(meRec?.t),
  }
  const look = lookOf({ ...stageState, t: 0 })
  const light = look.cave ? { b: 0.82, s: 0.85, warm: 0 } : lightAt(look.minutes, look.wx.gloom)
  // both Pokemon are drawn on the stage's own pixel grid (every pixel k x k, like the place behind them): each at its own
  // pixel size, so a small one is small, and only one too big for its room is redrawn on a coarser grid (never stretched)
  const boxes = useBoxes()
  const art = (form: string, shiny?: boolean) => {
    const path = spritePath(form, shiny)
    const gif = path.endsWith('.gif')
    return { path, gif, hold: !gif && !boxes, crop: !gif ? boxes?.[form] : undefined }
  }
  const foeArt = wild ? art(wild.form, wild.shiny) : null
  const back = useBack(game.display,partner.shiny)
  const meArt = back ?? art(game.display, partner.shiny)
  // the partner's experience: today's part drawn brighter, and what today paid beside it
  const gained = Math.max(0, game.into - game.intoBeforeToday)
  const at = (sp: { x: number; y: number }) => ({ left: sp.x * k, top: (sp.y + 1) * k })
  // a ball held over it (lib/aim.ts): its throw ghosted on the HP bar
  const aimed = wild && !wild.caught ? Math.min(useAimHp, wild.hp) : 0
  return (
    <section ref={stage} className={`scene v2 ${game.theme} ${aura ? `aura-${aura}` : ''}`} style={{ ['--lit' as string]: litFilter(light) } as CSSProperties} aria-label="Today, as a battle">
      {cw > 0 && <Stage k={k} s={stageState} label={game.theme ? 'The scene' : look.wx.label} />}
      {wild && wildRec && (
        <>
          <div className={`np np-foe r-${wild.rarity}`} title={wild.rarity !== 'C' ? RARITY[wild.rarity] : undefined}>
            <b className="np-name"><span className="sr-only">{wild.caught ? '' : 'Wild '}</span>{nameOf(wild.form)}{wild.shiny && <IcStar size={13} />}<span className="sr-only">{wild.rarity !== 'C' ? `, ${RARITY[wild.rarity]}` : ''}</span></b>
            <span className="np-ball" title={wild.caught ? 'Caught' : `Today's ball: ${BALL_NAME[today.ball]}`}><Ball ball={today.ball} size={24} /></span>
            {wild.caught
              ? <span className="np-note">Caught · in My Pokemon</span>
              : (
                <div className={`np-bar ${aimed > 0 ? 'aimed' : ''} ${aimed >= wild.hp ? 'catches' : ''}`}>
                  <Meter look="game" kind="hp" value={wild.hp} max={wild.max} ghost={-aimed} ghostText={aimed >= wild.hp ? 'this throw catches it' : `${aimed} off with this throw`} name="The wild Pokemon's HP" label={`${wild.hp.toLocaleString('en-IN')} / ${wild.max.toLocaleString('en-IN')}`} size="lg" />
                  {today.hit > 0 && <span className="np-chip hit" title={`${today.hit} taken today`}><span className="sr-only">taken today: </span>−{today.hit.toLocaleString('en-IN')}</span>}
                </div>
              )}
            {!wild.caught && wild.leavesIn !== undefined && wild.leavesIn <= 3 && (
              <span className="np-flee" title={wild.leavesIn === 0 ? 'Gets away tomorrow' : `Gets away in ${wild.leavesIn + 1} days`} aria-label={wild.leavesIn === 0 ? 'Gets away tomorrow' : `Gets away in ${wild.leavesIn + 1} days`}>
                {Array.from({ length: 4 }, (_, i) => <i key={i} className={i <= wild.leavesIn! ? 'on' : ''} />)}
              </span>
            )}
          </div>
          <div className="pad foe-pad" style={at(lay.foe)} role="button" tabIndex={0} aria-label={`Poke the wild ${nameOf(wild.form)}`} onClick={() => pat('foe')} onKeyDown={press('foe')}>
            <span className="lit">
              {foeArt && <GridSprite src={foeArt.path} k={k} maxW={Math.round(cw * 0.4)} maxH={Math.round(ch * 0.5)} crop={foeArt.crop} hold={foeArt.hold} className={wild.caught ? 'got' : ''} />}
            </span>
            {wild.caught && <Ball ball={today.ball} size={34} className="caughtball" />}
            {!wild.caught && <Pop value={today.hit} />}
          </div>
        </>
      )}
      <div className="pad me-pad" style={at(lay.me)} role="button" tabIndex={0} aria-label={`Pat ${nameOf(game.display)}`} onClick={() => pat('me')} onKeyDown={press('me')}>
        {/* a perfect day: a Gigantamax form when it has one, else it Dynamaxes (the same Pokemon, the next whole size up, glowing red) */}
        <span className="lit" onErrorCapture={back?.fail}><GridSprite key={meArt.path} src={meArt.path} k={k} maxW={Math.round(cw * 0.6)} maxH={Math.round(ch * 0.78)} animated={meArt.gif} crop={meArt.crop} hold={meArt.hold} className={`${game.asleep ? 'asleep' : ''} ${aura === 'gmax' && game.display === partner.form ? 'dynamax' : ''}`} /></span>
        {game.asleep && <span className="zzz" aria-hidden>Zzz</span>}
      </div>
      <div className={`np np-me ${aura ?? ''}`}>
        <b className="np-name">
          <span className="np-nm">{nameOf(partner.form)}</span>
          {partner.shiny && <IcStar size={13} />}
          {aura === 'mega' && <span className="np-tag mega">{game.display.endsWith('megax')?'Mega X':game.display.endsWith('megay')?'Mega Y':'Mega'}</span>}
          {aura === 'gmax' && <span className="np-tag gmax">{game.display === partner.form ? 'Dynamax' : 'G-Max'}</span>}
        </b>
        <b className="np-lv">Lv {game.level}</b>
        <div ref={xpBar} className="np-bar" title={`${Math.round(game.into).toLocaleString('en-IN')} of ${game.need.toLocaleString('en-IN')} XP to Lv ${game.level + 1}`}>
          <Meter look="game" kind="xp" value={game.into} max={game.need} today={gained} name="Progress to the next level" label={`${Math.round(game.into).toLocaleString('en-IN')} / ${game.need.toLocaleString('en-IN')}`} size="lg" />
          {today.xp > 0 && <span className="np-chip" title={`${today.xp} XP today`}><span className="sr-only">today: </span>+{today.xp.toLocaleString('en-IN')}</span>}
        </div>
      </div>
    </section>
  )
}

/** A pillar's picture: the mark its kind of work pays, or the journal for one with no mark. */
const pillarIcon = (tag: string): string => (MARKS as Record<string, { icon: string }>)[tag]?.icon ?? 'journal'

/** Under the scene: what the partner says about today, how close a perfect day is, and the pillars as rings that fill. */
export function Talk({ game, pillars, sleepH }: { game: Game; pillars: HabitFact[]; sleepH?: HabitFact }) {
  const { today, wild } = game
  const me = nameOf(game.display)
  const left = today.total - today.done
  // the next thing you can still do: Sleep is the band's, never a next step
  const remaining = pillars.filter(h=>h.frac<1 && h.tag!=='sleep' && !h.measured)
  const next = remaining.find(h=>!game.league.waiting && game.league.weak.includes(h.tag)) ?? remaining[0]
  const say: ReactNode = wild?.caught ? <>Gotcha! {nameOf(wild.form)} was caught!</>
    : game.fled ? <>The wild {nameOf(game.fled)} got away. A new one is here.</>
    : game.asleep ? <>{me} is dozing.</>
    : next ? <>Next: <em>{label(next)}</em> · {Math.round(next.worth * (1 - next.frac))} XP</>
    : pillars.length ? <>Every pillar is done today!</>
    : <>What will {me} do today?</>
  const share = today.total > 0 ? today.done / today.total : 0
  // Sleep as a ring: a measured night is one of the pillars already; otherwise its habit gets a ring of its own
  const showSleep = game.sleep.state !== 'measured' && Boolean(sleepH || game.sleep.band)
  const sleepDone = Boolean(sleepH && sleepH.frac >= 1)
  return (
    <section className="dayboard" aria-label="Today's habits">
      <div className="say2" aria-live="polite">
        <p>{say}</p>
        {today.total > 0 && (
          <div className="perfect" title={left ? `${left} left for a perfect day, which catches the wild Pokemon on the spot` : 'A perfect day'}>
            <span className="perfect-track" role="progressbar" aria-valuemin={0} aria-valuemax={today.total} aria-valuenow={today.done} aria-label="Habits ticked today"><i style={{ width: `${share * 100}%` }} /></span>
            <b>{left ? <span>{left} to a perfect day</span> : 'Perfect day!'}</b>
          </div>
        )}
      </div>
      <ul className="pillars">
        {pillars.map((h) => {
          const st = stateOf(h)
          return (
            <li key={h.id} className={`pillar ${st}`} data-tag={h.tag} style={{ ['--p' as string]: h.frac }} title={`${label(h)}: ${Math.round(h.worth * h.frac)} of ${h.worth} XP`}>
              <span className="pillar-ring"><ItemIcon id={pillarIcon(h.tag)} size={24} />{st === 'done' && <i className="pillar-tick" aria-hidden />}</span>
              <b>{h.tag === 'sleep' ? 'Sleep' : label(h)}</b>
              <small>{st === 'done' ? `+${h.worth}` : st === 'part' ? `${Math.round(h.frac * 100)}%` : `${h.worth} XP`}</small>
            </li>
          )
        })}
        {/* Sleep is always on the board while its habit is on today's list. With a band it is a pillar paid by last night's score; until the reading arrives it waits here (never a miss); with no band it is a habit ticked by hand */}
        {showSleep && (
          <li className={`pillar ${sleepDone ? 'done' : 'waiting'}`} data-tag="sleep" title={game.sleep.band ? "Last night's reading has not arrived. The band syncs about 07:00; a night with no reading is never a zero." : 'No band yet: tick Sleep by hand in Life OS. With a band it is paid by last night\'s score, and a good night pays Bells.'}>
            <span className="pillar-ring"><ItemIcon id={pillarIcon('sleep')} size={24} />{sleepDone && <i className="pillar-tick" aria-hidden />}</span>
            <b>Sleep</b>
            <small>{sleepDone ? `+${sleepH?.worth ?? 30}` : game.sleep.band ? 'Waiting for the band' : `No band · ${sleepH?.worth ?? 30} XP`}</small>
          </li>
        )}
        {pillars.length === 0 && !showSleep && <li className="muted">No pillar habits are on today's list.</li>}
      </ul>
      <a className="lifeos-link" href={LIFEOS_URL} target="_blank" rel="noreferrer">Tick habits in Life OS <span aria-hidden>↗</span></a>
    </section>
  )
}

/** The pace of things: the week's momentum as seven dots and the bonus they make (3 days with two pillars x1.2, 5 x1.35, 7 x1.5), and how far the partner is from its next change. */
/** The pace of things (UI-AUDIT-2026-11-04 T15, T16): momentum as seven pips that fill with the days that counted, its steps
 *  (×1.2 at 3, ×1.35 at 5, ×1.5 at 7) marked on them, the next one ghosted; and the way to the partner's next change as a meter
 *  between the form it is and the form it becomes (or a star for level 100). */
export function Pace({ game }: { game: Game }) {
  const { momentum, partner } = game
  // the steps are the rule's own (core/rules.ts), so this and the Life OS card cannot draw different ones
  const steps: [number, number][] = momentum.steps ?? MOMENTUM_OLD_STEPS
  const next = steps.find(([d]) => d > momentum.days)
  const startXp = xpForLevel(levelOf(partner.xp)), goalXp = xpForLevel(game.next.level)
  const toLevel = Math.max(0, Math.ceil(goalXp - partner.xp))
  const gained = Math.max(0, game.into - game.intoBeforeToday)
  const ahead = game.next.what === 'evolve' ? (SPECIES[partner.form]?.e ?? []) : []
  const boxes = useBoxes()
  return (
    <div className="pace">
      {!momentum.steps ? (
        // version 21 as it first shipped (5 to 9 Nov 2026): momentum slid, a step at a time: four steps, the one it is on lit, the next ghosted
        <div className="pace-cell pace-mo" title={`A day with ${MOMENTUM_PILLARS} pillars moves it up a step, any other day down one, but one rest day a week is free.`}>
          <span className="k-label">Momentum</span>
          <span className="mo-pips mo-steps" role="meter" aria-valuemin={1} aria-valuemax={MOMENTUM_STEPS.length} aria-valuenow={MOMENTUM_STEPS.indexOf(momentum.mult as (typeof MOMENTUM_STEPS)[number]) + 1} aria-label={`Momentum: XP ×${momentum.mult}`}>
            {MOMENTUM_STEPS.map((x, i) => {
              const at = MOMENTUM_STEPS.indexOf(momentum.mult as (typeof MOMENTUM_STEPS)[number])
              return (
                <span key={x} className={`mo-pip ${i <= at ? 'on' : ''} ${i === at + 1 ? 'next' : ''}`}>
                  <i />
                  <b className={i <= at ? 'got' : i === at + 1 ? 'next' : ''}>×{x}</b>
                </span>
              )
            })}
          </span>
        </div>
      ) : (
      <div className="pace-cell pace-mo pace-days" title={momentum.ladder
        ? `Days that counted in the last seven: each adds a little to XP (×1 for none, ×1.5 for six, ×${MOMENTUM_LADDER[MOMENTUM_LADDER.length - 1]} for all seven). A day counts with two pillars; a good night can be one of them, never the only one. Once four have counted, each good day carries a Mega Stone and its Pokemon is a Mega while the day is on the row. It slides back a day at a time, never resets.`
        : `Days that counted in the last seven: ${steps.map(([d, m]) => `${d} make XP ×${m}`).join(', ')}. A day counts with two pillars; a good night can be one of them, never the only one. It slides back a day at a time, never resets.`}>
        <span className="k-label">Momentum</span>
        <b className="pace-big">×{momentum.mult}</b>
        <span className="pace-week" role="group" aria-label={`${momentum.days} of the last ${MOMENTUM_WINDOW} days counted: XP ×${momentum.mult}${next && !momentum.ladder ? `; ${next[0] - momentum.days} more for ×${next[1]}` : ''}${game.megas.length && game.v23 ? `. Mega today: ${game.megas.map((m) => megaStoneName(m.form)).join(', ')}` : ''}`}>
          {game.row.map((d, i) => {
            const day = game.days[game.days.length - 1 - (game.row.length - i)]
            const title = d.day ? `${fmtDay(d.day)}: ${day?.pillars ?? 0} of ${day?.pillarTotal ?? 0} pillars${d.stone ? `, carries ${megaStoneName(d.stone.form)}` : ''}` : 'before the game began'
            return d.stone
              ? <span key={i} className="pace-stone" title={title}><MegaStone mega={d.stone.form} size={24} title="" /></span>
              : <i key={i} className={d.day === '' ? 'none' : d.counts ? 'on' : 'off'} title={title} />
          })}
          {game.ring.stone || game.ring.next
            ? (
              <span className={`pace-now ${game.ring.stone ? 'on' : ''}`} title={game.ring.stone ? `Today carries ${megaStoneName(game.ring.stone.form)}` : `Today: ${megaStoneName(game.ring.next!.form)} joins if today counts`}>
                <span className={game.ring.stone ? '' : 'ghost'}><MegaStone mega={(game.ring.stone ?? game.ring.next)!.form} size={24} title="" /></span>
              </span>
            )
            : <i className={`now ${game.ring.counts ? 'on' : ''}`} title={game.ring.counts ? 'Today counts' : 'Today'} />}
        </span>
      </div>
      )}
      <div className="pace-cell pace-evo" title={`${toLevel.toLocaleString('en-IN')} XP to Lv ${game.next.level}`}>
        <span className="k-label">{game.next.what === 'evolve' ? 'Evolves' : game.next.what === 'master' ? 'Level 100' : 'Fully trained'} at Lv {game.next.level}</span>
        <span className="evo-way">
          <CropSprite src={still(partner.form, partner.shiny)} box={boxes?.[partner.form]} alt={nameOf(partner.form)} className="evo-now" />
          <Meter look="game" kind="xp" value={partner.xp - startXp} max={Math.max(1, goalXp - startXp)} today={Math.min(gained, partner.xp - startXp)} name={`XP to Lv ${game.next.level}`} label={`${toLevel.toLocaleString('en-IN')} to go`} size="lg" />
          {ahead.length > 0
            ? <CropSprite src={still(ahead[0], partner.shiny)} box={boxes?.[ahead[0]]} alt={game.dex[ahead[0]] ? nameOf(ahead[0]) : 'Not seen yet'} className={`evo-next ${game.dex[ahead[0]] ? '' : 'unseen'}`} />
            : <span className="evo-star" aria-hidden>★</span>}
        </span>
      </div>
    </div>
  )
}

/** Under the party's six places: the Feed button (it opens the cards in feed mode, Feed.tsx) and what state the partner is in.
 *  It replaces the old hero on a plinth: the Partner card in the first place is the hero now, and its page has the rest. */
function PartyNotes({ game }: { game: Game }) {
  const { partner } = game
  const treats = treatsIn(game)
  const berries = treats.reduce((n, b) => n + (game.inv[b] ?? 0), 0)
  const [feeding, setFeeding] = useState(false)
  return (
    <div className="party-notes">
      <button type="button" className="party-feed" disabled={!berries} onClick={() => { setFeeding(true); play('tap') }} title={berries ? 'Feed any of your Pokemon: the cards show what a berry gives each' : 'No berries: the Mart and the Garden sell them'}>
        <ItemIcon id={treats[0] ?? 'oran-berry'} size={24} />Feed{berries > 0 && <i>{berries}</i>}
      </button>
      {game.asleep && <p className="notice warn">Dozing after two days without a pillar. Finish one pillar to wake it. Nothing finished is lost{game.today.day >= STAKES_FROM ? '; a day with nothing ticked also costs what is still in progress (see How it works)' : `. From ${fmtDay(STAKES_FROM)} a day with nothing ticked also costs what is still in progress`}.</p>}
      {game.aura === 'mega' && <p className="notice good">{game.v23 ? `Mega form: ${megaStoneName(game.megas.find((x) => x.uid === partner.uid)?.form ?? '')} is on the Momentum row, so ${nameOf(partner.form)} is a Mega today. Choose which form shows in Choices.` : partner.megas?.length ? 'Mega form: registered for good. Choose which form shows in Choices.' : 'Mega form: full momentum and every pillar done today.'}</p>}
      {game.aura === 'gmax' && <p className="notice gmax">{game.display === partner.form ? 'Perfect day: Dynamaxed for today, every strike ×2.' : 'Perfect day: Gigantamax for today, every strike ×2.5.'}</p>}
      {feeding && <FeedSheet game={game} onClose={() => setFeeding(false)} />}
    </div>
  )
}

const pct = (x: number): string => `${Math.round(x * 100)}%`
/** Everything that raises a strike, added (UI-AUDIT-2026-11-04 T24): what applies to all work as one bar, a coloured part for each
 *  source (level, team, bond, Mega, Life Orb) and the total written in it; then a chip for each kind of work's own extra. Added once. */
const POWER_COLOUR: Record<string, string> = { Level: 'var(--tone-gold)', Team: 'var(--tone-blue)', Bond: 'var(--k-pink)', Mega: 'var(--tone-purple)', 'Life Orb': 'var(--tone-red)' }
function PowerLine({ game }: { game: Game }) {
  const { power } = game
  // version 22: one number, the party's power (level, bond, type match-up, Mega, the Trainer's levels), against the leader who is up
  if (game.v22) return <div className="power" aria-label="What raises a strike"><span className="power-bar" role="img" aria-label={`Party power +${pct(game.partyPower)}`} title="Each of the six adds its level and bond, doubled when its type beats the leader's, doubled again with a Mega Stone, the partner's counted twice; the Trainer's levels add on top."><i style={{ flexGrow: 1, background: 'var(--tone-blue)' }} /><b>+{pct(game.partyPower)}</b></span></div>
  const parts: [string, number][] = [['Level', power.level], ['Team', power.team], ['Bond', power.bond], ['Mega', power.mega], ['Life Orb', power.item]]
  const common = parts.reduce((n, [, v]) => n + v, 0)
  const shown = parts.filter(([, v]) => v > 0)
  const kinds = (Object.keys(power.domain) as TagKind[]).map((t) => [t, power.domain[t]] as const).filter(([t, d]) => d.held + d.mastery + d.nature + d.vitamin + d.sig > 0 && !isShelved(game, t))
  return (
    <div className="power" aria-label="What raises a strike">
      <span className="power-bar" role="img" aria-label={`All work +${pct(common)}: ${shown.map(([n, v]) => `${n} +${pct(v)}`).join(', ') || 'nothing yet'}. All added together, once.`} title="All added together, once">
        {shown.map(([n, v]) => <i key={n} style={{ flexGrow: v, background: POWER_COLOUR[n] }} title={`${n} +${pct(v)}`} />)}
        <b>+{pct(common)}</b>
      </span>
      {kinds.map(([t, d]) => (
        <span key={t} className="chip" data-tag={t} title={[['Held item', d.held], ['Mastery', d.mastery], ['Natures on the team', d.nature], ['Vitamins', d.vitamin], ['Signatures', d.sig]].filter(([, v]) => (v as number) > 0).map(([n, v]) => `${n} +${pct(v as number)}`).join(' · ')}>{TAG_NAME[t]} +{pct(d.held + d.mastery + d.nature + d.vitamin + d.sig)}</span>
      ))}
    </div>
  )
}

/** Who is up in the league, with their HP: worn down by the kind of work you do. */
export function LeaderCard({ game }: { game: Game }) {
  const { league } = game
  const t = leaderOf(league.index, league.slot)
  if (!t) return <Win title="League" tone="gold" aside="All beaten"><p className="muted">Every league is beaten.</p></Win>
  const l = LEAGUES[league.index]
  return <LeaderBody game={game} t={t} l={l} />
}
function LeaderBody({ game, t, l }: { game: Game; t: NonNullable<ReturnType<typeof leaderOf>>; l: (typeof LEAGUES)[number] }) {
  const { league, today } = game
  // the leader flinches when today's strike lands
  const row = useRef<HTMLDivElement>(null)
  const lastStrike = useRef(today.strike)
  useEffect(() => {
    if (today.strike > lastStrike.current) { hit(row.current?.querySelector('.foe'), 'left'); floatNote(row.current, `−${today.strike - lastStrike.current}`, 'red') }
    lastStrike.current = today.strike
  }, [today.strike])
  const role = isGym(league.index, league.slot) ? `Gym ${league.slot + 1} of ${l.gyms.length}` : league.slot === lineup(l).length - 1 ? 'Champion' : 'Elite Four'
  return (
    <Win title={`${l.name}: ${t.name}`} tone="gold" aside={role}>
      <div className="leadrow" ref={row}>
        <span className={`foe ${{ '': '', mid: 'hurt', low: 'crit' }[hpTone(league.hp / league.max)]}`}><img src={leaderArt(t)} alt="" width={72} height={72} className="sprite" /><Pop value={league.waiting ? 0 : today.strike} /></span>
        <div className="leadinfo">
          <HpBar variant="game" value={league.hp} max={league.max} name={t.name} />
          <div className="hp-sub"><span>{league.waiting ? 'Waiting' : today.strike > 0 ? <>Today <b className="dmg">−{today.strike}</b></> : ''}{league.slipped > 0 && <b className="leaving"> Won back {league.slipped} HP</b>}</span><b>{league.fight ? `Team at Lv ${league.level}, beaten in battle` : <>{league.hp.toLocaleString('en-IN')} / {league.max.toLocaleString('en-IN')}</>}</b></div>
          <div className="weak">
            <img src={`/sprites/types/${t.type}.png`} alt="" width={16} height={16} /><span>{t.type}</span>
            {league.weak.filter((w) => !isShelved(game, w)).map((w) => <span key={w} className="chip weakchip" data-tag={w}>{TAG_NAME[w] ?? w} ×{WEAK_MULT}</span>)}
            {league.edge && <span className="chip mega">type edge ×{ADVANTAGE_MULT}</span>}
          </div>
        </div>
      </div>
      {league.waiting && <p className="muted">{opensWhen(game, l.region ?? 1, l.name)}</p>}
      {game.team.length > 0 && (
        <div className="backing" title="Your team. Each adds to every strike, and more to the work its nature raised.">
          {game.team.map((m) => <img key={m.uid} src={still(m.form, m.shiny)} alt={nameOf(m.form)} width={40} height={40} className="sprite" />)}
        </div>
      )}
      <TodayEffects game={game} />
      <PowerLine game={game} />
    </Win>
  )
}

/** Nothing has been ticked yet: say where the game comes from, instead of showing a row of zeros. */
/** A game that has not started: the first habit to tick, as the ring it will fill, with a ghost of the tick (UI-AUDIT-2026-11-04 phase 4). */
function FirstRun({ game, first }: { game: Game; first?: HabitFact }) {
  if (game.days.some((d) => d.xp > 0 || d.ticked > 0)) return null
  const tag = first?.tag ?? 'code'
  return (
    <section className="firstrun" aria-label="Your first tick">
      <span className="pillar-ring firstrun-ring" data-tag={tag} style={{ ['--c' as string]: `var(--tag-${tag}, var(--tone-gold))` } as CSSProperties}>
        <ItemIcon id={pillarIcon(tag)} size={24} />
        <i className="firstrun-tick" aria-hidden>✓</i>
      </span>
      <span className="firstrun-txt">
        <b>Tick {first ? label(first) : 'a habit'} in Life OS</b>
        <small>It grows {nameOf(game.display)} and wears down the wild one.</small>
      </span>
      <a className="firstrun-go" href={LIFEOS_URL} target="_blank" rel="noreferrer">Open Life OS <span aria-hidden>↗</span></a>
    </section>
  )
}

/** The morning after an empty day was settled: what it cost, and what can be done about it. */
export function SlipNote({ game }: { game: Game }) {
  const s = game.slip
  if (!s) return null
  const cost = [s.leader ? `the leader won back ${s.leader} HP` : '', s.wild ? `the wild Pokemon ${s.wild}` : '', s.xp ? `${s.xp} XP faded` : ''].filter(Boolean).join(', ')
  const revive = (game.inv['revive'] ?? 0) > 0
  return (
    <p className="notice warn">
      Nothing was ticked on {fmtDay(s.empty)}: {cost}. Nothing finished is lost.{' '}
      {revive ? 'A Revive in your Bag takes the leader\'s HP back.' : 'A Revive from the Mart takes the leader\'s HP back.'}
    </p>
  )
}

/** The leader as a challenge card: who is up and how much HP they have left, against their type's colour. Tap for the whole card. */
function LeaderTile({ game }: { game: Game }) {
  const [open, setOpen] = useState(false)
  const { league, today } = game
  const t = leaderOf(league.index, league.slot)
  if (!t) return <div className="duel static"><span className="duel-txt"><span className="k-label">League</span><b>Every league is beaten</b></span></div>
  const l = LEAGUES[league.index]
  const role = isGym(league.index, league.slot) ? `Gym ${league.slot + 1}` : league.slot === lineup(l).length - 1 ? 'Champion' : 'Elite Four'
  return (
    <>
      <button type="button" className="duel" style={{ ['--tc' as string]: typeColor(t.type) }} onClick={() => setOpen(true)} aria-label={`${t.name}, ${league.fight ? `level ${league.level}` : `${Math.round(league.hp)} HP left`}. Open the leader card`}>
        <span className="duel-art"><img src={leaderArt(t)} alt="" width={72} height={72} className="sprite" /></span>
        <span className="duel-txt">
          <span className="k-label">{l.name} · {role}</span>
          <b>{t.name}</b>
          <HpBar value={league.hp} max={league.max} />
          <small>{league.waiting ? 'Waiting for the region' : league.fight ? `Team at Lv ${league.level}, beaten in battle` : today.strike > 0 ? <>Today <em>−{today.strike}</em></> : 'Weak to ' + (league.weak.filter((w) => !isShelved(game, w)).map((w) => TAG_NAME[w] ?? w).join(' and ') || 'nothing you do now')}</small>
        </span>
      </button>
      {open && <Sheet title={`${l.name}: ${t.name}`} onClose={() => setOpen(false)}><LeaderCard game={game} /></Sheet>}
    </>
  )
}

/** Today: what is happening now, and nothing that belongs to another tab. */
function PartnerTab({ game, facts, nights, onShop, onForge }: { onForge:()=>void; game: Game; facts: DayFacts[]; nights: Record<string, SleepNight>; onShop: () => void }) {
  const habits = facts[facts.length - 1]?.habits ?? []
  return (
    <div className="home daypage">
      <div className="day-main">
        <div className="encounter">
          <div className="enc-head"><WornTitle game={game}/><span>{game.wild?.caught ? 'Captured' : 'Wild encounter'}</span><b>{game.wild ? SPECIES[game.wild.form].t : 'Field'} {game.wild && SPECIES[game.wild.form].t2}</b></div>
          <Scene game={game} />
          <MaxPanel game={game}/>
          <Commands key={game.today.day} game={game} fact={facts.at(-1)} />
          <div className="quick-items">
            <ForgeLink game={game} onOpen={onForge}/>
            <details className="quick-bag" onToggle={e=>{
              const tray=e.currentTarget
              if (tray.open && tray.getBoundingClientRect().bottom>window.innerHeight-90)
                tray.scrollIntoView({block:'nearest',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
            }}>
              <summary>Bag <span>＋</span></summary>
              <div className="tray-label">{reachNote(game) ?? 'Throw, feed and guard'}</div>
              <Actions game={game} onShop={onShop} />
            </details>
          </div>
        </div>
        <FirstRun game={game} first={habits.find((h) => h.pillar && h.tag !== 'sleep')} />
        <SlipNote game={game} />
        {game.warnings.map((w) => <p key={w} className="notice warn">{w}</p>)}
        <Talk game={game} pillars={habits.filter((h) => h.pillar)} sleepH={habits.find((h) => h.id === SLEEP_HABIT && !h.measured)} />
        {/* the pace stays with the day; on a phone it falls where it always was, under the rings */}
        <Pace game={game} />
        {/* on a wide screen Last night stays with the day; on a phone it comes last (today.css). Without a measured night
            the Nursery stands here instead, so the two columns end near each other (UI-AUDIT D4) */}
        {game.sleep.state === 'measured' && <div className="day-late"><SleepWin game={game} nights={nights} /></div>}
        {game.sleep.state !== 'measured' && <div className="day-late"><Nursery game={game} onShop={onShop} /></div>}
      </div>
      <div className="day-side">
      <Garden game={game} key={game.today.day}/>
      <WeeklyQuest game={game} />
      <BattlePrep game={game} />
      <Win title="Challenges" tone="red">
        <div className="duels">
          <LeaderTile game={game} />
          <BossTile game={game} />
        </div>
      </Win>
      {game.sleep.state === 'measured' && <Nursery game={game} onShop={onShop} />}
      </div>
    </div>
  )
}

// ── Choices ─────────────────────────────────────────────────────────────────
// Nothing in here costs anything or is needed for anything: it only changes how
// a registered Mega is drawn and which way a branching Pokemon evolves.
type Choice = 'show' | 'branch'

export function Choices({ game }: { game: Game }) {
  const [what, setWhat] = useState<Choice | null>(null)
  const [uid, setUid] = useState<string | null>(null)
  const [to, setTo] = useState<string | null>(null)
  const kept = game.partner.megas ?? []
  const branching = [game.partner, ...game.queue].filter((m) => (SPECIES[m.form].e?.length ?? 0) > 1)
  const uses: [Choice, string, string][] = [
    ['show', 'Which form shows', game.v23 ? 'Your partner is a Mega on the days its stone is on the Momentum row. Choose whether it is drawn as that or as its ordinary self.' : 'Your partner has a Mega form registered for good. Choose whether it is drawn as that or as its ordinary self.'],
    ['branch', 'Choose a branch', 'Decide which way a branching Pokemon evolves. It still evolves on its own, at its level.'],
  ]
  // who each one can be used on right now
  const can: Record<Choice, Mon[]> = { show: kept.length ? [game.partner] : [], branch: branching }
  const why: Record<Choice, string> = {
    show: game.keyStone ? `${nameOf(game.partner.form)} has no Mega Stone forged yet.` : 'Needs the Key Stone and a forged Mega Stone.',
    branch: 'None of your Pokemon has a branching evolution right now.',
  }
  const solo = what === 'show'
  const mon = what ? (can[what].find((m) => m.uid === uid) ?? (solo ? game.partner : null)) : null
  const choices = !what || !mon ? [] : what === 'show' ? ['base', ...kept] : (SPECIES[mon.form].e ?? [])
  const chosen = choices.length === 1 ? choices[0] : choices.includes(to ?? '') ? to : null
  const ready = Boolean(what && mon && chosen)
  const pick = (w: Choice) => { setWhat(what === w ? null : w); setUid(null); setTo(null) }
  const formOf = (f: string) => (f === 'base' && mon ? mon.form : f)
  const confirm = () => {
    if (!what || !mon || !ready) return
    useItem('', mon.uid, what, chosen ?? undefined)
    setWhat(null); setUid(null); setTo(null)
  }
  const sentence = !what || !mon ? '' : what === 'show' ? `${nameOf(mon.form)} is drawn as ${nameOf(formOf(chosen ?? ''))} from today.`
    : `${nameOf(mon.form)} will evolve into ${nameOf(chosen ?? '')} when its level comes.`
  return (
    <Win title="Choices" tone="blue" aside="Free" fold>
      <div className="uses">
        {uses.map(([id, name, text]) => (
          <button key={id} className={`use ${what === id ? 'on' : ''}`} aria-pressed={what === id} disabled={can[id].length === 0} onClick={() => pick(id)}>
            <b>{name}</b>
            <span>{can[id].length === 0 ? why[id] : text}</span>
          </button>
        ))}
      </div>
      {what && (
        <div className="usebox">
          {!solo && (
            <>
              <p className="muted">Which Pokemon?</p>
              <div className="queue pick">
                {can[what].map((m) => (
                  <button key={m.uid} aria-pressed={mon?.uid === m.uid} className={mon?.uid === m.uid ? 'on' : ''} onClick={() => { setUid(m.uid); setTo(null) }} title={nameOf(m.form)}>
                    <img src={still(m.form, m.shiny)} alt={nameOf(m.form)} width={64} height={64} className="sprite" />
                  </button>
                ))}
              </div>
            </>
          )}
          {mon && choices.length > 1 && (
            <>
              <p className="muted">{what === 'branch' ? 'Into which?' : 'Which form?'}</p>
              <div className="queue pick">
                {choices.map((f) => (
                  <button key={f} aria-pressed={chosen === f} className={chosen === f ? 'on' : ''} onClick={() => setTo(f)} title={nameOf(formOf(f))}>
                    <img src={still(formOf(f), mon.shiny)} alt={nameOf(formOf(f))} width={64} height={64} className={`sprite ${what === 'branch' && !game.dex[f] ? 'unseen' : ''}`} />
                  </button>
                ))}
              </div>
            </>
          )}
          {ready && (
            <div className="confirm">
              <p>{sentence} It costs nothing and can be changed again.</p>
              <button className="go" onClick={confirm}>Confirm</button>
              <button className="plain" onClick={() => setWhat(null)}>Cancel</button>
            </div>
          )}
        </div>
      )}
    </Win>
  )
}

// ── Pokedex ─────────────────────────────────────────────────────────────────
type Show = 'all' | 'own' | 'seen' | 'unseen'
export const regionOf = (id: string): number => SPECIES[SPECIES[id].b ?? '']?.g ?? SPECIES[id].g ?? 0

/** What it was raised on, as its nature says it. */
const natureLine = (m: Mon): string =>
  !m.nature ? '' : m.nature.up && m.nature.down
    ? `${m.nature.name} nature: raised most on ${TAG_NAME[m.nature.up]}, least on ${TAG_NAME[m.nature.down]}.`
    : `${m.nature.name} nature: raised evenly.`

/** A ring that fills with a share, a number in the middle. */
/** A ring in parts (the Pokedex header, UI-AUDIT-2026-11-04 T21): each part an arc in its own colour, the rest the track. */
function SegRing({ parts, total, size = 84, label, children }: { parts: [number, string][]; total: number; size?: number; label: string; children?: ReactNode }) {
  const R = size / 2 - 5, C = 2 * Math.PI * R
  let at = 0
  return (
    <span className="dexring" style={{ width: size, height: size }} role="img" aria-label={label}>
      <svg viewBox={`0 0 ${size} ${size}`} aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={R} className="dexring-track" />
        {parts.map(([n, color], i) => {
          const len = total > 0 ? (C * Math.max(0, n)) / total : 0
          const el = len > 0 ? <circle key={i} cx={size / 2} cy={size / 2} r={R} className="dexring-part" style={{ stroke: color }} strokeDasharray={`${len} ${C}`} strokeDashoffset={-at} transform={`rotate(-90 ${size / 2} ${size / 2})`} /> : null
          at += len
          return el
        })}
      </svg>
      <span className="dexring-in">{children}</span>
    </span>
  )
}

/** One Pokedex entry, opened: when you met it, what it became, its other forms. */
function DexEntry({ game, id, owned, onClose }: { game: Game; id: string; owned: Map<string, Mon>; onClose: () => void }) {
  const sel = SPECIES[id]
  const e = game.dex[id]
  const mon = owned.get(id)
  const forms = [...(sel.m ?? []), ...(sel.gm ? [sel.gm] : [])]
  return (
    <Sheet title={e ? sel.n : `Number ${sel.d}`} onClose={onClose}>
      <div className="entry" style={{ ['--tc' as string]: typeColor(e ? sel.t : null) }}>
        <div className="entry-art">
          {e ? <Sprite form={id} shiny={e.shiny} size={136} /> : <img src={still(id)} alt="" width={112} height={112} className="sprite unseen" />}
        </div>
        <span className="k-label">No. {dexNo(sel.d)}{e?.own ? ' · caught' : e ? ' · seen' : ''}</span>
        <h2 className="entry-name">{e ? sel.n : '???'}{e?.shiny && <span className="tagchip">Shiny</span>}</h2>
        {e && <div className="hero-types">{[sel.t, sel.t2].filter(Boolean).map((t) => <span key={t} className="typechip" style={{ ['--tc' as string]: typeColor(t) }}><img src={`/sprites/types/${t}.png`} alt="" width={14} height={14} />{t}</span>)}</div>}
        <dl className="entry-facts">
          <div><dt>First seen</dt><dd>{e ? fmtDay(e.first) : 'Not yet'}</dd></div>
          <div><dt>Yours since</dt><dd>{e?.own ? fmtDay(e.own) : e ? 'Seen, not caught' : '—'}</dd></div>
          {mon?.graduated && <div><dt>Fully trained</dt><dd>{fmtDay(mon.graduated)}, after {plural(mon.together ?? 0, 'day')}</dd></div>}
          {mon?.ball && <div><dt>Caught in</dt><dd className="ballname">{mon.thrown ? <BallItem id={mon.thrown} size={16} /> : <Ball ball={mon.ball} size={16} />}{mon.thrown ? `a ${itemName(mon.thrown)}` : aBall(mon.ball)}</dd></div>}
        </dl>
        {mon?.nature && <p className="muted">{natureLine(mon)}</p>}
        {sel.e && sel.e.length > 1 && <p className="muted">Branches by what you do most while raising it: {sel.e.map((x, i) => `${game.dex[x] ? SPECIES[x].n : '???'} (${TAG_NAME[sel.bt?.[i] ?? ''] ?? '?'})`).join(', ')}.</p>}
        {forms.length > 0 && (
          <div className="entry-forms">
            {forms.map((f) => (
              <span key={f} title={game.dex[f] ? SPECIES[f].n : 'Not registered yet'}>
                <img src={game.dex[f] ? spritePath(f) : still(f)} alt="" width={72} height={72} className={`sprite ${game.dex[f] ? '' : 'unseen'}`} />
                <small>{SPECIES[f].n.includes('Mega') ? 'Mega' : 'Gigantamax'}</small>
              </span>
            ))}
          </div>
        )}
      </div>
    </Sheet>
  )
}

const DEX_SHOW_KEY = 'pokedex.dexshow.v1'
export function DexTab({ game }: { game: Game }) {
  const [region, setRegion] = useState(1)
  const [open, setOpen] = useState<string | null>(null)
  // the filter is remembered on this device, so a Pokedex of mostly silhouettes can stay on what you have
  const [show, setShowNow] = useState<Show>(() => { try { const v = localStorage.getItem(DEX_SHOW_KEY); return v === 'own' || v === 'seen' || v === 'unseen' || v === 'all' ? v : 'all' } catch { return 'all' } })
  const setShow = (v: Show) => { setShowNow(v); try { localStorage.setItem(DEX_SHOW_KEY, v) } catch { /* only forgotten */ } }
  const owned = useMemo(() => {
    const m = new Map<string, Mon>()
    for (const x of [...game.graduates, game.partner, ...game.queue]) for (const f of x.path) m.set(f, x)
    return m
  }, [game])
  const all = useMemo(() => Object.entries(SPECIES).filter(([, r]) => !r.f), [])
  const perRegion = useMemo(() => {
    const out = REGIONS.map(() => ({ seen: 0, own: 0, total: 0 }))
    for (const [id] of all) {
      const g = regionOf(id) - 1
      if (!out[g]) continue
      out[g].total++
      if (game.dex[id]) out[g].seen++
      if (game.dex[id]?.own) out[g].own++
    }
    return out
  }, [all, game.dex])
  const entries = useMemo(() => all.filter(([id]) => regionOf(id) === region).sort((a, b) => a[1].d - b[1].d), [all, region])
  const [query,setQuery] = useState('')
  const [element,setElement] = useState('')
  const [shiny,setShiny] = useState(false)
  const search = query.trim().toLowerCase().replace(/^#/,'')
  const elements = useMemo(()=>Array.from(new Set(all.flatMap(([,r])=>r.t2 ? [r.t,r.t2] : [r.t]))).sort(), [all])
  const shown = entries.filter(([id,r])=>{
    const entry = game.dex[id]
    if (shiny && !entry?.shiny) return false
    if (element && (r.t!==element && r.t2!==element || !entry)) return false
    if (search && Number(search)!==r.d && !(entry && r.n.toLowerCase().includes(search))) return false
    return show==='all' || (show==='own' ? entry?.own : show==='seen' ? entry : !entry)
  })
  const locked = region > game.regions
  const raisedIn = entries.filter(([id]) => owned.get(id)?.graduated).length
  const seenTotal = Object.keys(game.dex).filter((id) => !SPECIES[id]?.f).length
  const here = perRegion[region - 1]
  // each sprite is sized by what is drawn in it, so a small Pokemon and a large one look alike in the grid
  const boxes = useBoxes()
  const fit = (id: string): CSSProperties | undefined => { const t = boxes ? fitOf(boxes[id], 56, 42) : undefined; return t ? { transform: t } : undefined }
  return (
    <div className="dexpage">
      <div className="regions2" role="tablist" aria-label="Region" data-noswipe>
        {REGIONS.map((name, i) => {
          const r = perRegion[i], shut = i + 1 > game.regions
          return (
            <button key={name} role="tab" aria-selected={region === i + 1} className={`rg ${region === i + 1 ? 'on' : ''} ${shut ? 'lock' : ''}`} onClick={() => { setRegion(i + 1); setOpen(null) }}>
              <b>{name}</b>
              <small>{shut ? 'Locked' : `${r.own} / ${r.total}`}</small>
              <i style={{ width: `${r.total ? (r.own / r.total) * 100 : 0}%` }} />
            </button>
          )
        })}
      </div>

      <header className="dexhead">
        <SegRing size={88} parts={[[here.own, 'var(--dex-own)'], [here.seen - here.own, 'var(--dex-seen)']]} total={here.total} label={`${REGIONS[region - 1]}: ${here.own} caught, ${here.seen - here.own} seen only, ${here.total - here.seen} not seen, ${raisedIn} raised`}>
          <b>{here.total ? Math.round((here.own / here.total) * 100) : 0}%</b>
        </SegRing>
        <div className="dexhead-txt">
          <span className="k-label" title={`${seenTotal} of ${all.length} seen in all`}>Region {region}</span>
          <h2>{REGIONS[region - 1]}</h2>
          {locked
            ? <p>{opensWhen(game, region)}</p>
            : (
              <ul className="dexkey" aria-hidden>
                <li className="k-own"><i />{here.own}</li>
                <li className="k-seen"><i />{here.seen - here.own}</li>
                <li className="k-none"><i />{here.total - here.seen}</li>
                {raisedIn > 0 && <li className="k-raised" title="Fully trained">★{raisedIn}</li>}
              </ul>
            )}
        </div>
      </header>

      <div className="dex-tools" data-noswipe>
        <input type="search" placeholder="Name or #" aria-label="Search this region" value={query} onChange={e=>setQuery(e.target.value)}/>
        <select aria-label="Seen type" value={element} onChange={e=>setElement(e.target.value)}>
          <option value="">All types</option>{elements.map(t=><option key={t}>{t}</option>)}
        </select>
        <button type="button" aria-pressed={shiny} onClick={()=>setShiny(!shiny)}>✦ Shiny</button>
        {(query || shiny || element) && <div>{shown.length} matches in {REGIONS[region-1]} <button type="button" onClick={()=>{setQuery('');setShiny(false);setElement('')}}>Clear search</button></div>}
      </div>
      <div className="seg2" role="group" aria-label="Show">
        {([['all', 'All'], ['own', 'Caught'], ['seen', 'Seen'], ['unseen', 'Not seen']] as [Show, string][]).map(([id, text]) => (
          <button key={id} type="button" aria-pressed={show === id} className={show === id ? 'on' : ''} onClick={() => setShow(id)}>{text}</button>
        ))}
      </div>

      <div className={`dex2 ${locked ? 'locked' : ''}`}>
        {shown.map(([id, r]) => {
          const e = game.dex[id]
          const mon = owned.get(id)
          return (
            <button key={id} type="button" className={`dx ${e ? 'seen' : ''} ${e?.own ? 'own' : ''} ${(r.m ?? []).some((f) => game.dex[f]?.own) ? 'mg' : ''}`} onClick={() => setOpen(id)} title={e ? r.n : `#${r.d}`} aria-label={e ? `${r.n}, number ${r.d}${e.own ? ', caught' : ', seen'}${mon?.graduated ? ', fully trained' : ''}` : `Not seen, number ${r.d}`}>
              <img src={still(id, e?.shiny)} alt="" loading="lazy" decoding="async" width={56} height={56} className={`sprite ${e ? '' : 'unseen'}`} style={fit(id)} />
              <span className="dx-no">{dexNo(r.d)}</span><strong>{e ? r.n : '???'}</strong>
              {e?.own && (mon?.ball ? <Ball ball={mon.ball} size={16} className="dx-ball" /> : <i className="dx-ball plain" aria-hidden />)}
              {mon?.graduated && <i className="dx-star" title="Fully trained" aria-hidden>★</i>}
              {e?.shiny && <i className="dx-shine" title="Shiny" aria-hidden>✦</i>}
            </button>
          )
        })}
        {shown.length === 0 && <p className="muted dex-none">Nothing here with this filter.</p>}
      </div>
      {open && <DexEntry game={game} id={open} owned={owned} onClose={() => setOpen(null)} />}
    </div>
  )
}

// ── Journey (the Trainer tab's old name in the code) ───────────────────────
const KIND: Record<Moment['kind'], string> = { door: 'Open', track: 'Track', level: 'Level', evolve: 'Evolved', graduate: 'Trained', partner: 'Partner', catch: 'Caught', appear: 'Wild', form: 'Form', region: 'Region', gym: 'Gym', league: 'League', use: 'Choice', key: 'Key Stone', review: 'Review', boss: 'Boss', mega: 'Mega', transfer: 'Professor', quest: 'Quest', season: 'Season', hatch: 'Hatched', chest: 'Chest', feat: 'Feat', gear: 'Gear', kit: 'Kit', flee: 'Fled', slip: 'Slipped', pickup: 'Pickup', forage: 'Forage', dream: 'Dream', endure: 'Endured', symbol: 'Frontier', summon: 'Legend', fossil: 'Lab', itemevo: 'Evolved', lap: 'Rematch', research: 'Professor', master: 'Lv 100' }
const aOrAn = (w: string): string => `${/^[AEIOU]/i.test(w) ? 'an' : 'a'} ${w}`
function line(m: Moment): string {
  switch (m.kind) {
    case 'level': return `${nameOf(m.form)} reached level ${m.level}`
    case 'evolve': return `${nameOf(m.from)} evolved into ${nameOf(m.form)}${m.picked ? ' (your choice)' : m.tag ? ` (${TAG_NAME[m.tag] ?? m.tag} led)` : ''}`
    case 'graduate': return `${nameOf(m.form)} was fully trained`
    case 'partner': return `${nameOf(m.form)} became the partner${m.origin === 'egg' ? ' (hatched from an egg)' : ''}`
    case 'catch': return `${m.shiny ? 'Shiny ' : ''}${nameOf(m.form)} was caught${m.how === 'perfect' ? ' on the spot, by a perfect day' : m.how === 'ball' ? ' with a thrown ball' : ''} (#${m.n})`
    case 'appear': return `A wild ${nameOf(m.form)} appeared${m.rarity === 'C' ? '' : ` (${RARITY[m.rarity].toLowerCase()})`}`
    case 'form': return `${nameOf(m.form)} registered (${m.what === 'mega' ? 'Mega' : 'Gigantamax'})`
    case 'region': return `${REGIONS[m.n - 1]} opened`
    case 'gym': {
      const t = leaderOf(m.league, m.slot), l = LEAGUES[m.league]
      if (!t || !l) return 'A leader was beaten'
      return isGym(m.league, m.slot) ? `Beat ${t.name} of ${l.name}: ${badgeName(t)}` : m.slot === lineup(l).length - 1 ? `Beat ${t.name}, ${l.name}'s Champion` : `Beat ${t.name} of the ${l.name} Elite Four`
    }
    case 'league': return `The ${leagueName(m.league)} league is yours: entered in the Hall of Fame`
    case 'use': return m.what === 'branch' ? `Chose ${nameOf(m.to ?? '')} as the branch` : `${nameOf(m.form)} came forward as the partner`
    case 'key': return 'The Key Stone is yours: shards can now forge Mega Stones'
    case 'mega': return `${nameOf(m.form)}: its Mega Stone is forged`
    case 'transfer': return `${nameOf(m.form)} went to the Professor (+${m.coins} coins)`
    case 'quest': return `${m.name}: ${m.coins ? `+${m.coins} coins` : `+${m.gems} gems`}`
    case 'season': return `Season step ${m.step}: ${m.coins ? `+${m.coins} coins` : m.gems ? `+${m.gems} gems` : itemName(m.item)}`
    case 'hatch': return `A Rare Egg hatched into ${nameOf(m.form)}`
    case 'door': return `${DOORS[m.id].name} opened`
    case 'review': return `Month reviewed (${m.n}): a Comet Shard, which fits any Mega`
    case 'boss': {
      const who = `Lv ${m.level} ${nameOf(m.form)}`
      return m.what === 'appear' ? `A boss appeared: ${who}` : m.what === 'kill' ? `Boss beaten: ${who}` : m.what === 'catch' ? `Boss caught: ${m.shiny ? 'a shiny ' : ''}${who}` : m.what === 'miss' ? `${nameOf(m.form)} broke free of throw ${m.n}` : `The boss ${nameOf(m.form)} left`
    }
    case 'flee': return `The wild ${nameOf(m.form)} got away`
    case 'slip': return `An empty day (${fmtDay(m.empty)}): ${[m.leader ? `the leader won back ${m.leader} HP` : '', m.wild ? `the wild Pokemon ${m.wild} HP` : '', m.xp ? `${m.xp} XP faded` : ''].filter(Boolean).join(', ')}`
    case 'chest': return `Chest ${m.n}: ${m.coins ? `${m.coins} coins` : `${itemName(m.item)}${m.count > 1 ? ` ×${m.count}` : ''}`}`
    case 'gear': return v22On(m.day) ? `${itemName(m.item)}: a new routine of Strong's split, one pip on the Gym track` : `${itemName(m.item)} dropped by a Strong workout`
    case 'track': return `${TAG_NAME[m.tag]} track ${m.n} full: ${m.tag === 'sleep' ? 'its egg is' : 'its shard or its egg is'} waiting in Collect`
    case 'kit': return m.shard ? `A full set of gear (set ${m.n}) became a Red Shard` : `A full set of gear (set ${m.n}) paid gems and Iron`
    case 'pickup': return `${nameOf(m.form)} found ${aOrAn(itemName(m.item))} on the day's walk`
    case 'forage': return `Forage: ${aOrAn(itemName(m.item))} found on the Arbor morning`
    case 'dream': return `Dream: after a good night, ${m.n} of your party ${m.n === 1 ? 'is' : 'are'} a heart closer`
    case 'endure': return `An empty day (${fmtDay(m.empty)}) cost nothing: ${m.how === 'endure' ? 'the bond held (Endure)' : m.how === 'sash' ? 'the Focus Sash held' : 'the Guard Spec stood guard'}`
    case 'symbol': {
      const f = FACILITIES.find((x) => x.id === m.facility)
      return `${f?.brain ?? 'A Frontier Brain'} beaten at the ${f?.name ?? 'Battle Frontier'}: the ${m.tier === 'gold' ? 'Gold' : 'Silver'} Symbol`
    }
    case 'summon': return `The ${itemName(m.key)} called ${nameOf(m.form)}: it comes next`
    case 'fossil': return `The Lab brought the ${itemName(m.item)} back: ${nameOf(m.form)}`
    case 'itemevo': return `${nameOf(m.from)} evolved into ${nameOf(m.form)} (${itemName(m.item)})`
    case 'lap': return `Every league beaten: the Rematch begins at rank ★${m.lap + 1}`
    case 'research': return v22On(m.day) ? `The Professor's research reached rank ${m.rank}: his gift is waiting in Collect` : `The Professor's research reached rank ${m.rank}: wild Pokemon come weaker, and he sent a gift`
    case 'master': return `${nameOf(m.form)} reached level 100 and stepped aside for the next partner`
    case 'feat': return `Feat: ${m.name}${[m.gems ? `+${m.gems} gems` : '', m.coins ? `+${m.coins} coins` : '', ...m.items.map(itemName)].filter(Boolean).map((x, i) => (i ? x : ` (${x}`)).join(', ')}${m.gems || m.coins || m.items.length ? ')' : ''}`
  }
}
/** The league being challenged, as a road: one step per leader, a tick on those behind you, a marker where you stand. */
export function Road({ game }: { game: Game }) {
  const { league } = game
  const done = league.index >= LEAGUES.length
  const index = Math.min(league.index, LEAGUES.length - 1)
  const l = LEAGUES[index]
  const all = lineup(l)
  const at = done ? all.length : league.slot
  // the Rematch rule waits in the tip of the league's heading (phase 8)
  const rematch = !game.v13 ? '' : league.lap > 0 ? `Rematch rank ★${league.lap + 1}: every leader has ${Math.round(60 * league.lap)}% more HP, wins pay ${game.v22 ? 'gems' : 'Battle Points'}, and each Champion a Legend key.` : 'After Paldea\'s Champion, every league comes back at Rematch rank ★2, then ★3: the road never ends.'
  return (
    <Win title={`${league.lap > 0 ? `★${league.lap + 1} ` : ''}${l.name} league`} tone="gold" aside={<span title={rematch || undefined}>{done ? 'All beaten' : league.lap > 0 ? `Rematch rank ★${league.lap + 1}` : `${Math.min(at, l.gyms.length)} / ${l.gyms.length} badges`}{rematch && <span className="sr-only">. {rematch}</span>}</span>}>
      <div className="road-win">
        <div className="k-road">
          {at > 0 && <div className="k-road-done"><span className="k-rung past">{at} {at === 1 ? 'leader' : 'leaders'} beaten</span></div>}
          {all.flatMap((t, i) => {
            if (i < at || i > at + 4) return []
            const state = i < at ? 'done' : i === at && !league.waiting ? 'now' : 'ahead'
            const gym = i < l.gyms.length
            const art = gym ? badgeArt(index, i) : null
            const step = (
              <div key={`${t.name}${i}`} className={`k-step ${state}`} data-n={i + 1}>
                <img src={leaderArt(t)} alt="" width={52} height={52} className="sprite" loading="lazy" />
                <div>
                  <span className="name">{t.name}</span>
                  <small>{gym ? badgeName(t) : i === all.length - 1 ? 'Champion' : 'Elite Four'} · {t.type}</small>
                  {state === 'now' && <div style={{ marginTop: 6 }}><HpBar value={league.hp} max={league.max} label={league.fight ? `Team at Lv ${league.level}` : `${league.hp.toLocaleString('en-IN')} HP left`} /></div>}
                </div>
                {gym && <GymBadge art={art} on={state === 'done'} n={i + 1} size={40} title={`${badgeName(t)}: ${state === 'done' ? 'won' : 'not yet'}`} />}
              </div>
            )
            return [step]
          })}
          {all.length - (at + 5) > 0 && <div className="k-road-done"><span className="k-rung past">and {all.length - (at + 5)} more after that</span></div>}
        </div>
      </div>
      {league.waiting && <p className="muted">{l.name} is not open yet.</p>}
    </Win>
  )
}

function HallOfFame({ game }: { game: Game }) {
  // nothing to show until a league is beaten
  if (game.hall.length === 0) return null
  return (
    <Win title="Hall of Fame" tone="gold" fold aside={plural(game.hall.length, 'league')}>
      <ul className="hall">
        {game.hall.map((h) => (
          <li key={h.league}>
            <div><b>{leagueName(h.league)}</b><small>{fmtDay(h.day)} · beat {LEAGUES[h.league].champion.name}</small></div>
            <div className="team">
              <img src={still(h.partner.form, h.partner.shiny)} alt={nameOf(h.partner.form)} title={`${nameOf(h.partner.form)}, the partner`} width={56} height={56} className="sprite lead" />
              {h.team.map((m, i) => <img key={i} src={still(m.form, m.shiny)} alt={nameOf(m.form)} title={nameOf(m.form)} width={44} height={44} className="sprite" />)}
            </div>
          </li>
        ))}
      </ul>
    </Win>
  )
}

/** Journey: where you are going, and what is next to earn. Roads first; the log is folded away at the bottom. */
export function TrainerTab({ game }: { game: Game }) {
  // choosing who leads is your own tap, so it is not news (a branch choice still is)
  const events = [...game.moments].reverse().filter((m) => m.kind !== 'quest' && !(m.kind === 'use' && m.what === 'lead')).filter((m, i, all) => m.kind !== 'level' || all.findIndex((x) => x.kind === 'level' && x.day === m.day) === i).slice(0, 80)
  const grouped = events.reduce<[string, Moment[]][]>((acc, m) => {
    const last = acc[acc.length - 1]
    if (last && last[0] === m.day) last[1].push(m)
    else acc.push([m.day, [m]])
    return acc
  }, [])
  // Journey also gives the Frontier and its Legend keys a common destination.
  const [view, setView] = useState<'roads' | 'goals' | 'history' | 'frontier'>('roads')
  const menu: [typeof view, string, string, ReactNode][] = [
    ['roads', 'Roads', 'town-map', `${badgesWon(game)}`],
    ['frontier','Frontier','rainbow-pass',null],
    ['goals', 'Goals', 'star-piece', null],
    ['history', 'History', 'photo-album', game.hall.length || null],
  ]
  return (
    <div className="journeypage">
      <nav className="pmenu" style={{ ['--n' as string]: menu.length } as CSSProperties} role="tablist" aria-label="Journey" data-noswipe>
        {menu.map(([id, name, icon, badge]) => (
          <button key={id} type="button" role="tab" aria-selected={view === id} className={`pmenu-btn ${view === id ? 'on' : ''}`} onClick={() => { setView(id); play('tap') }}>
            <span className="pmenu-icon"><ItemIcon id={icon} size={24} />{badge !== null && <i className="pmenu-badge">{badge}</i>}</span>
            <b>{name}</b>
          </button>
        ))}
      </nav>
      {view === 'roads' && <WeeklyQuest game={game} />}
      {view === 'history' && <MoveRecord game={game} />}
      <div className="pview two" key={view}>
        {view === 'roads' && (
          <>
            <div className="pcol"><Road game={game} />{!game.v22 && <SeasonRoad game={game} />}</div>
            <div className="pcol"><BossLog game={game} /></div>
          </>
        )}
        {view === 'frontier' && <>
          <div className="pcol"><FrontierWin game={game} /></div>
          <div className="pcol"><LegendWin game={game} /></div>
        </>}
        {view === 'goals' && (
          <>
            <div className="pcol"><Quests game={game} /><FeatsWin game={game} /></div>
            <div className="pcol"><WeeklyQuest game={game} /></div>
          </>
        )}
        {view === 'history' && (
          <>
            <div className="pcol"><Calendar game={game} /></div>
            <div className="pcol">
            <HallOfFame game={game} />
            <details className="sec drawer" data-tone="dark">
              <summary className="sec-h"><i className="sec-mark" aria-hidden /><h2>Adventure log</h2><span className="sec-aside">{plural(events.length, 'thing')}</span><i className="chev" aria-hidden /></summary>
              <div className="sec-b">
                {grouped.length === 0 ? <p className="muted">Nothing yet. Tick a pillar in Life OS and it shows up here.</p> : (
                  <ul className="log">
                    {grouped.flatMap(([day, ms]) => [
                      <li key={day} className="dayhead">{fmtDay(day)} · {weekday(day, 3)}</li>,
                      ...ms.map((m, i) => <li className="ev" key={`${day}-${i}`}><span className={`kind k-${m.kind}`}>{KIND[m.kind]}</span><span>{line(m)}</span></li>),
                    ])}
                  </ul>
                )}
              </div>
            </details>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

export function Rule({ title, tone, pic, children }: { title: string; tone: string; pic: ReactNode; children: ReactNode }) {
  return (
    <div className="rule" data-tone={tone}>
      <div className="rule-pic">{pic}</div>
      <b>{title}</b>
      <p>{children}</p>
    </div>
  )
}
const Arrow = () => <span className="rule-arrow" aria-hidden>▸</span>
export function RulesTab({ onTour, game }: { onTour: () => void; game: Game }) {
  const boxes = useBoxes()
  const [sound, setSound] = useState(soundOn())
  return (
    <section className="k-panel">
      <div className="k-panel-b">
        <h2 className="k-type" style={{ fontSize: 26, marginBottom: 12 }}>How it works</h2>
        {game.v22 ? <RulesV22Body v23={game.v23} /> : <div className="rules">
          <Rule title="Do the day" tone="gold" pic={<>{([[TIER_XP.pillar, 'code'], [TIER_XP.core, 'fitness'], [TIER_XP.standard, 'routine']] as const).map(([xp, tag], i) => <span key={tag} className="rule-ring" style={{ ['--c' as string]: `var(--tag-${tag})`, ['--s' as string]: `${40 - i * 6}px` } as CSSProperties}>{xp}</span>)}</>}>
            Every habit is XP for your partner. Pillars are {TIER_XP.pillar}; chores are small.
          </Rule>
          <Rule title="One day, three hits" tone="blue" pic={<span className="rule-bars"><Meter look="game" kind="xp" value={60} max={100} today={30} name="XP" size="sm" /><Meter look="game" kind="hp" value={55} max={100} ghost={-20} name="The wild Pokemon" size="sm" /><Meter look="game" kind="hp" value={30} max={100} ghost={-12} name="The leader" size="sm" /></span>}>
            How much grows the partner. How many habits you tick hurts the wild Pokemon, so showing up catches. What kind of work hurts the leader.
          </Rule>
          <Rule title="Evolves by itself" tone="green" pic={<span className="rule-line">{([['charmander', `Lv ${evolveAt(3, 1)}`], ['charmeleon', `Lv ${evolveAt(3, 2)}`], ['charizard', `${graduateAt(3)}`]] as const).map(([f, lv]) => <span key={f}><CropSprite src={still(f)} box={boxes?.[f]} /><small>{lv}</small></span>)}</span>}>
            At these levels. At {graduateAt(3)} it is fully trained and the next one steps up.
          </Rule>
          <Rule title="The ball is the day" tone="red" pic={<><Ball ball="poke" size={30} /><Arrow /><Ball ball="great" size={34} /><Arrow /><Ball ball="ultra" size={38} /></>}>
            Half the day's habits ticked: ×{BALL_MULT.great}. Four-fifths: ×{BALL_MULT.ultra}. Every habit ticked catches it on the spot.
          </Rule>
          <Rule title="Coins are not XP" tone="gold" pic={<><Coin size={24} /><Arrow /><ItemIcon id="great-ball" size={24} /></>}>
            A day pays coins by its pillars: {DAY_COINS[1]} for one, {DAY_COINS[2]} for two, {DAY_COINS[3]} for three, {DAY_COINS[4]} for a Max day (every pillar and three-quarters of the chores). Chores alone pay up to 60. So do the weekly quests, the season, chests and the Professor. The Mart sells three deals a day, and two guards always.
          </Rule>
          <Rule title="Each work, its mark" tone="blue" pic={<>{(['code', 'fitness', 'guitar', 'arbor', 'sleep'] as const).map((t) => <ItemIcon key={t} id={{ code: 'machine-part', fitness: 'iron', guitar: 'poke-flute', arbor: 'grn-apricorn', sleep: 'lunar-wing' }[t]} size={26} />)}</>}>
            A day of coding, gym, guitar, Arbor or good sleep pays one mark, spent only in that kind's own shop.
          </Rule>
          <Rule title="Sleep" tone="blue" pic={<><ItemIcon id="lunar-wing" size={24} /><span className="rule-chip sm">80</span><span className="rule-chip sm">90</span></>}>
            A night your band measures is a pillar: its score is the XP, 80 fills it, 80 pays a Bell and 90 two, and 90 minutes of deep sleep one more. No reading is never a zero: tick it by hand for less. Sleep alone does not make a day: it counts as a pillar only next to another one.
          </Rule>
          <Rule title="Balls have conditions" tone="red" pic={<><ItemIcon id="net-ball" size={24} /><ItemIcon id="quick-ball" size={24} /><ItemIcon id="timer-ball" size={24} /></>}>
            A Net Ball hits Water and Bug double. A Quick Ball is best the day it appears. A Timer Ball grows each day it waits.
          </Rule>
          <Rule title="TMs and held items" tone="purple" pic={<><ItemIcon id="tm-water" size={24} /><ItemIcon id="muscle-band" size={24} /></>}>
            Carry three TMs: each counts as one of the partner's types against a leader. Hold one item: it adds to its kind of work. Incense shows three Pokemon and you pick the next wild one.
          </Rule>
          <Rule title="Feats" tone="gold" pic={<><ItemIcon id="key-stone" size={24} /><ItemIcon id="master-ball" size={24} /><ItemIcon id="choice-band" size={24} /></>}>
            Runs of days and lifetime totals pay things no shop sells. One rest day inside a run is forgiven.
          </Rule>
          <Rule title="Mega, forged" tone="purple" pic={<><ItemIcon id="red-shard" size={24} /><ItemIcon id="blue-shard" size={24} /><ItemIcon id="yellow-shard" size={24} /><Arrow /><KeyStone size={48} /></>}>
            The Key Stone is a feat. Three shards of three different colours forge a Mega Stone for one Pokemon, and for one with two Megas the X or Y is yours to choose. A Comet Shard, one for each month-end review in Life OS, fills any socket. A forged stone adds {Math.round(MEGA_BONUS * 100)}% to every strike, and {Math.round(MEGA_BOND * 100)}% more for each bond level.
          </Rule>
          <Rule title="Level is power" tone="gold" pic={<><span className="rule-chip sm">Lv</span><Arrow /><span className="rule-chip">+{Math.round(LEVEL_POWER * 100)}%</span></>}>
            Every level of your partner adds {Math.round(LEVEL_POWER * 100)}% to every strike, and every member of the party {Math.round(TEAM_BONUS * 100)}% plus {(TEAM_LEVEL * 100).toFixed(1)}% a level. Leaders grow too: 15% more HP for every league further on, a quarter more for the Elite Four, 60% more for a Champion.
          </Rule>
          <Rule title="Critical hits and Dynamax" tone="red" pic={<><ItemIcon id="scope-lens" size={24} /><ItemIcon id="dire-hit" size={24} /><span className="rule-chip sm">×{DYNAMAX}</span></>}>
            The more pillars in a day, the harder it strikes the leader: two ×{DAY_HIT_MULT[2]}, three ×{DAY_HIT_MULT[3]}, and a Max day (every pillar and three-quarters of the chores) Dynamaxes your partner: ×{DAY_HIT_MULT[4]}. A Scope Lens or a Dire Hit gives the day a chance of a critical hit: its strike ×{CRIT_MULT}.
          </Rule>
          <Rule title="Battle items" tone="red" pic={<><ItemIcon id="x-attack" size={24} /><ItemIcon id="x-special" size={24} /><ItemIcon id="guard-spec" size={24} /></>}>
            An X item, used any time in the day, makes one kind of work strike the leader harder for the whole day: +20%, +40% or +60% from the Mart, +120% from the Battle Frontier. A Guard Spec stands guard over the next empty day.
          </Rule>
          <Rule title="Pickup and treasures" tone="green" pic={<><ItemIcon id="itemfinder" size={24} /><ItemIcon id="nugget" size={24} /><ItemIcon id="helix-fossil" size={24} /></>}>
            From bond level 1 your partner finds things on days with a pillar: berries, balls, treasures for the Collector, fossils the Lab brings back to life, evolution stones. The further you are in the leagues, the better the finds. The Collector wants three kinds of treasure each day and pays double for them, so a treasure can be worth keeping for its day.
          </Rule>
          <Rule title="Evolution items and vitamins" tone="green" pic={<><ItemIcon id="fire-stone" size={24} /><ItemIcon id="rare-candy" size={24} /><ItemIcon id="calcium" size={24} /></>}>
            A stone or trade item evolves a Pokemon in My Pokemon by one stage when the form it becomes has the item's type. A Rare Candy is a level. A vitamin makes one kind of work strike 3% harder for the Pokemon it is given to, for good: in full while it is your partner, a third while it stands in the party.
          </Rule>
          <Rule title="The Battle Frontier" tone="purple" pic={<><ItemIcon id="rainbow-pass" size={24} /><ItemIcon id="point-card" size={24} /></>}>
            Seven facilities, each a run of one kind of day. Every win pays a Battle Point, every seventh in a row a bonus, and the Frontier Brains hand over Silver and Gold Symbols. BP buy held items, X items, fossils and Legend keys at the Exchange.
          </Rule>
          <Rule title="Legends and Rematch" tone="gold" pic={<><ItemIcon id="red-orb" size={24} /><ItemIcon id="blue-orb" size={24} /><ItemIcon id="jade-orb" size={24} /></>}>
            A Legend key calls one legend as the next wild Pokemon, to catch by your work. After Paldea's Champion every league comes back at Rematch rank ★2, then ★3, stronger each time, and every Rematch Champion hands over a Legend key.
          </Rule>
          <Rule title="Added, not stacked" tone="purple" pic={<><span className="rule-chip sm">+</span><span className="rule-chip sm">+</span><span className="rule-chip sm">+</span><Arrow /><span className="rule-chip">×1</span></>}>
            Level, team, bond, a Mega, the held item, mastery, vitamins, natures and the day's X items are added together and applied once. The leader card shows the sum.
          </Rule>
          <Rule title="Strong's training kit" tone="red" pic={<><ItemIcon id="protector" size={24} /><ItemIcon id="power-band" size={24} /><Arrow /><ItemIcon id="red-shard" size={24} /></>}>
            Each workout in Strong's split drops its own piece of gear. A full set of seven pays gems and Iron, and every {KIT_SHARD_EVERY}rd set a Red Shard as well.
          </Rule>
          <Rule title="Leaders and badges" tone="purple" pic={<><span className="rule-chip">{(LEADER_HP / 1000).toFixed(0)}k</span><Arrow /><img src="/sprites/badges/1-1.png" alt="" width={32} height={32} className="gymbadge pix" /></>}>
            Kanto's gym leaders have {LEADER_HP.toLocaleString('en-IN')} HP, and each league further on more. Each is weak to two kinds of work (×{WEAK_MULT}). Beat one, keep the badge. The Elite Four and the Champions give no badge: each hands over a random Type Plate you do not have yet (hold it for +35% against a leader of its type).
          </Rule>
          <Rule title="Your team" tone="blue" pic={<><img src="/sprites/ui/party-on.png" alt="" width={30} height={30} className="pix" /><img src="/sprites/ui/party-on.png" alt="" width={30} height={30} className="pix" /><img src="/sprites/ui/party-empty.png" alt="" width={30} height={30} className="pix" /><span className="rule-chip sm">+10%</span></>}>
            The partner and up to {TEAM_SIZE} more stand together, a party of six: they fight the leaders and the weekly boss. Each of the {TEAM_SIZE} adds {Math.round(TEAM_BONUS * 100)}% to every strike, more for its level and bond, and {Math.round(TEAM_NATURE * 100)}% more to the work its nature raised. With the bond's Exp. Share they keep growing, up to level {MAX_LEVEL}.
          </Rule>
          <Rule title="The Professor's lab" tone="purple" pic={<><ItemIcon id="journal" size={24} /><Arrow /><span className="rule-chip sm">−{Math.round(RESEARCH_WILD * 100)}% HP</span></>}>
            Everyone not in the party lives with the Professor; nobody is sold. He studies up to {RESEARCH_SLOTS} of them on his desk, on every day with a pillar: ten plus its level, times its rarity, a shiny half again. Each research rank takes {Math.round(RESEARCH_WILD * 100)}% more HP off every wild Pokemon to come (up to {Math.round(RESEARCH_WILD_MAX * 100)}%) and sends a gift: Rare Candy, stones, Honey, balls, and every fifth rank a Mystery Egg. So a strong Pokemon either fights in the party or helps you catch on the desk.
          </Rule>
          <Rule title="Level 100" tone="gold" pic={<span className="rule-bars"><Meter look="game" kind="xp" value={50} max={MAX_LEVEL} name="Level" label={`Lv 50 → ${MAX_LEVEL}`} size="lg" /></span>}>
            Fully trained (level 50, or 30 for a Pokemon that never evolves) is still the milestone: its nature is set, it counts toward {game.league.fight ? 'the boss' : 'new regions and the boss'}, and the next partner steps up. After that it can lead again to go on to level {MAX_LEVEL}; there it steps aside by itself, as it has nothing left to learn.
          </Rule>
          <Rule title="Gems" tone="green" pic={<><Gem size={24} /><span className="rule-chip sm">{GEMS.catch}</span><span className="rule-chip sm">{GEMS.evolve}</span><span className="rule-chip sm">{GEMS.gym}</span></>}>
            A catch, an evolution, a badge, a feat. They buy eggs, incense, chests and scenes, never a ball.
          </Rule>
          <Rule title="The season" tone="gold" pic={<span className="rule-line">{['coin', 'great-ball', 'gem'].map((id, i) => <span key={id}><ItemIcon id={id} size={24} /><small>{i + 1}</small></span>)}</span>}>
            Every {SEASON_STEP.toLocaleString('en-IN')} XP of the month's work is a step, and each step hands something over.
          </Rule>
          <Rule title="Collect" tone="gold" pic={<><Coin size={24} /><Gem size={24} /><Arrow /><ItemIcon id="loot-sack" size={24} /></>}>
            Showing-up pay, weekly quests, season steps, feats and a month reviewed wait in the Collect strip until you tap them. Left alone, each pays itself {CLAIM_AUTO} days later, so nothing is lost. A catch and a chest pay at once.
          </Rule>
          <Rule title="Milestones" tone="gold" pic={<><span className="rule-chip sm">Lv {MILESTONE_EVERY}</span><Arrow /><ItemIcon id="great-ball" size={24} /><span className="rule-chip sm">or</span><ItemIcon id="red-shard" size={24} /></>}>
            Every {MILESTONE_EVERY} levels your partner reaches, Collect offers two rewards and you keep one: balls, a shard in the colour you hold least of, a Rare Candy, coins or gems. Left alone, the first pays itself.
          </Rule>
          <Rule title="Hearts and bond" tone="green" pic={<><ItemIcon id="heart-scale" size={24} /><ItemIcon id="oran-berry" size={24} /><ItemIcon id="sitrus-berry" size={24} /></>}>
            Your partner gets hearts by the pillars in the day: {DAY_HEARTS[1] + FIRST_PILLAR.hearts} for one, {DAY_HEARTS[2] + FIRST_PILLAR.hearts} for two, {DAY_HEARTS[3] + FIRST_PILLAR.hearts} for three, {DAY_HEARTS[4] + FIRST_PILLAR.hearts} for a Max day, and one more after a good night. A party member gets one on each day you do its kind of work. Berries add more to anyone (Oran one, Sitrus three, a friendship berry five), and twice that on a day you did that Pokemon's kind of work. Hearts belong to the Pokemon and only count up, to {HEART_LEVELS[HEART_LEVELS.length - 1]}. At {HEART_LEVELS.join(', ')} hearts a Pokemon's bond steps up: as partner each step adds {Math.round(BOND_STEP * 100)}% to every strike, and its signature grows.
          </Rule>
          <Rule title="Trainer perks" tone="gold" pic={<><ItemIcon id="itemfinder" size={24} /><ItemIcon id="scope-lens" size={24} /><ItemIcon id="exp-share" size={24} /></>}>
            Pickup, the comeback bounty, Endure, Best friends and Sharing are yours, not one Pokemon's. They unlock from every heart across every Pokemon you own, at {TRAINER_LEVELS.join(', ')} hearts, and stay whoever leads. Once all six of the party have {HEART_LEVELS[HEART_LEVELS.length - 1]} hearts, every {HEART_LEVELS[HEART_LEVELS.length - 1]} more is a Ribbon: a choice of two rewards.
          </Rule>
          <Rule title="Signatures" tone="purple" pic={<><ItemIcon id="charcoal" size={24} /><ItemIcon id="twistedspoon" size={24} /><ItemIcon id="miracle-seed" size={24} /><ItemIcon id="blackglasses" size={24} /></>}>
            Every Pokemon has a signature from its first type, in one of six families, one for each kind of work. Power (gym) makes gym work strike harder; Insight (code) studies for the Professor; Charm (guitar) wears the wild Pokemon down; Forage (Arbor) finds berries; Dream (sleep) turns a good night into hearts for the party; Flow (routine) pays routine habits more. Its strength is its bond level as partner and half that in the party, and one family adds up to {SIG_CAP}. A party is a deck: mix the families you want behind you.
          </Rule>
          <Rule title="Momentum" tone="blue" pic={<><span className="rule-chip sm">×1.2</span><span className="rule-chip sm">×1.35</span><span className="rule-chip">×1.5</span></>}>
            Of the last seven days, {MOMENTUM_WINDOW_STEPS.map(([d, m]) => `${d} that counted make XP ×${m}`).join(', ')}. A day counts with two pillars, and a good night can be one of them but never the only one. It slides back one day at a time, never resets. {SLEEP_AFTER} days with no pillar at all and the partner dozes off until you finish one.
          </Rule>
          <Rule title="Quests and the week" tone="gold" pic={<><span className="rule-chip sm">5</span><Arrow /><Coin size={24} /><Gem size={24} /></>}>
            Only the week has quests: five days with two pillars, and catch a Pokemon. The day itself pays its own coins, and a perfect day pays {GEMS.perfect} gems.
          </Rule>
          <Rule title="Eggs and chests" tone="blue" pic={<><ItemIcon id="rare-egg" size={24} /><ItemIcon id="loot-sack" size={24} /></>}>
            An egg is warmed by the steps the band counts, every one of them, and one is kept warm at a time (with two kinds waiting you choose). A Mystery Egg ({EGG_KINDS['rare-egg'].steps.toLocaleString()} steps, a rare Pokemon) comes from a boss, every fifth research rank or {RARE_EGG_GEMS} gems. Walking finds a Trail Egg for every {TRAIL_EGG_STEPS.toLocaleString()} steps ({EGG_KINDS['trail-egg'].steps.toLocaleString()} steps, an uncommon Pokemon that starts with {EGG_KINDS['trail-egg'].hearts} hearts), and each kind of work's shop sells its own egg for marks ({EGG_KINDS['egg-code'].steps.toLocaleString()} steps, a Pokemon of that work). An Old Charm takes a fifth off every egg. A day with no band reading adds nothing. A chest opens on the spot.
          </Rule>
          <Rule title="Regions, legendaries, shiny" tone="purple" pic={<><ItemIcon id="star-piece" size={24} /><span className="rule-chip sm">1/{SHINY_ODDS}</span></>}>
            {game.league.fight ? 'Beating a Champion opens the next region.' : `Every ${GRADUATES_PER_REGION} fully trained Pokemon open the next region once the league before it is beaten.`} Every {LEGENDARY_EVERY_WILD}th wild Pokemon is a legendary. A catch on a perfect day is shiny one time in {SHINY_ODDS}; one worn down, one in {SHINY_ODDS_WORN}.
          </Rule>
          <Rule title="Natures" tone="purple" pic={<><span className="rule-chip sm">▲</span><span className="rule-chip sm">▼</span></>}>
            When a partner is fully trained, the work it did most raises its nature and the work it did least lowers it. In your party it adds {Math.round(TEAM_NATURE * 100)}% on the work its nature raised.
          </Rule>
          <Rule title="Mastery" tone="blue" pic={<><ItemIcon id="machine-part" size={24} /><ItemIcon id="iron" size={24} /><Arrow /><span className="rule-chip sm">+{Math.round(MASTERY_STEP * 100)}%</span></>}>
            Spend a kind of work's own marks to raise its mastery: each level makes that work strike {Math.round(MASTERY_STEP * 100)}% harder, up to level {MASTERY_MAX}. The next level costs {masteryCost(0)} marks, then {masteryCost(1)}, and so on.
          </Rule>
          <Rule title="My Pokemon and the Professor" tone="gold" pic={<><Ball ball="poke" size={30} /><Arrow /><Coin size={24} /></>}>
            A caught Pokemon waits in My Pokemon until it is raised. Send one to the Professor instead and he pays coins: {SELL.C} for a common, {SELL.U} uncommon, {SELL.R} rare, {SELL.L} legendary.
          </Rule>
          <Rule title="Guards" tone="red" pic={<><ItemIcon id="max-repel" size={24} /><ItemIcon id="revive" size={24} /></>}>
            Max Repel keeps the wild Pokemon {REPEL_DAYS} days longer, once. A Revive takes back the HP a leader regained on empty days. Both are always on the Mart's shelf.
          </Rule>
          <Rule title="Ten thousand steps" tone="green" pic={<><span className="rule-chip sm">10k</span><Arrow /><ItemIcon id="iron" size={24} /></>}>
            A day of {STEPS_GOAL.toLocaleString('en-IN')} steps on your band pays an extra Iron mark.
          </Rule>
          <Rule title="The weekly boss" tone="purple" pic={<><ItemIcon id="master-ball" size={24} /><span className="rule-chip sm">6</span><Arrow /><span className="rule-chip">5</span></>}>
            Once your party is three or more, a boss comes each Monday for the week. Its card has up to five tasks, from Strong, Arbor, Woodshed, your sleep and your days, each a share of its HP. A kind of work with no habit on your Life OS list gets no task, and the others share its HP. It is levelled to your party, and how hard you hit depends on how strong the six are: their levels, how rare their lines are, their Megas, the bond, and whose type beats its type. Without every task done its last {Math.round((1 - KILL_CAP) * 100)}% never falls, and a day the card does not move heals it {Math.round(BOSS_HEAL * 100)}%. At {Math.round(THROW_AT * 100)}% HP or less you get {THROWS} throws: a chance, never a sure thing, and better the weaker it is.
          </Rule>
          <Rule title="An empty day costs" tone="red" pic={<span className="rule-chip">0</span>}>
            Since {fmtDay(STAKES_FROM)}, a day with nothing ticked is settled two days later, so a late tick still saves it. The leader wins back {SLIP.leader} HP, the wild Pokemon {SLIP.wild}, and a tenth of the XP into your current level fades. A wild Pokemon that stays {WILD_STAY.C} days gets away. Levels, evolutions, trained and caught Pokemon, badges, feats and items are never taken back.
          </Rule>
          <Rule title="A day's list" tone="red" pic={<><span className="rule-dot" /><span className="rule-dot" /><span className="rule-dot" style={{ opacity: 0.3 }} /></>}>
            The game reads the list Life OS shows, at once: a habit you take off is off today. A kind of work with no habit left on it (say you shelve Guitar) is shelved here too: its shop, unfinished feats, Frontier facility and boss task are hidden, and come back, with everything you kept, when the habit does.
          </Rule>
        </div>}
        <div className="kit-row" style={{ marginTop: 14 }}>
          <button type="button" className="pill-btn" onClick={onTour}>Show the tour</button>
          <button type="button" className={`k-btn ${sound ? 'ok' : ''}`} aria-pressed={sound} onClick={() => { setSoundOn(!sound); setSound(!sound); if (!sound) play('buy') }}>Sound and buzz: {sound ? 'on' : 'off'}</button>
          <span className="muted">Rules version {game.v23 ? 23 : game.v22 ? 22 : 11}. The game began {fmtDay(GAME_START)}.</span>
        </div>
      </div>
    </section>
  )
}

// ── the frame every tab shares ──────────────────────────────────────────────
/** Tab icons, drawn here as plain shapes. */
/** A gym badge: the sprite itself, nothing behind it. One that is not won yet is its dark outline; a region with no sprite yet is an empty numbered place. */
export function GymBadge({ art, on, title, n, size = 48 }: { art: string | null; on: boolean; title: string; n: number; size?: number }) {
  return art
    ? <img src={art} alt={title} title={title} width={size} height={size} className={`gymbadge pix ${on ? '' : 'off'}`} draggable={false} />
    : <span className={`badgeslot ${on ? 'on' : ''}`} title={title} style={{ width: size, height: size }}>{n}</span>
}
/** The bottom bar: sprites from the item sheet, nothing drawn. */
const TAB_SPRITE: Record<Tab, string> = { partner: 'poke-ball', team: 'tm-case', shop: 'coin-case', dex: 'journal', trainer: 'member-card' }
const ICON: Record<Tab, ReactNode> = Object.fromEntries(
  (Object.keys(TAB_SPRITE) as Tab[]).map((t) => [t, <img key={t} src={`/sprites/items/${TAB_SPRITE[t]}.png`} width={48} height={48} alt="" className="tabicon pix" draggable={false} />]),
) as Record<Tab, ReactNode>

/** 16,510 → 16.5k: for a pill on a narrow screen. Below 10,000 the number is shown as it is. */
const short = (n: number): string => (n < 10_000 ? n.toLocaleString('en-IN') : n < 1_000_000 ? `${(n / 1000).toFixed(n < 100_000 ? 1 : 0).replace(/\.0$/, '')}k` : `${(n / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`)

/** Always in view: the level ring (tap it for the level road), the two things you spend, Collect, and the season. */
function TopBar({ game, today, status, loading, onHelp }: { game: Game; today: string; status: string[]; loading: boolean; onHelp: () => void }) {
  const seen = Object.keys(game.dex).filter((id) => !SPECIES[id]?.f).length
  const v5 = !loading
  const nx = game.season.next
  // version 22: no season ladder; the ring is the partner's way to its next level
  const into = clamp01(game.v22 ? game.into / game.need : game.season.into / game.season.need)
  const prize = nx.coins ? `${nx.coins} coins` : nx.gems ? `${nx.gems} gems` : nx.item ? itemName(nx.item) : 'a prize'
  const R = 27, C = 2 * Math.PI * R
  const [road, setRoad] = useState(false)
  const closeRoad = useCallback(() => setRoad(false), [])
  const ring = (
    <>
      <svg viewBox="0 0 64 64" aria-hidden>
        <circle cx="32" cy="32" r={R} className="track" />
        <circle cx="32" cy="32" r={R} className="fill" strokeDasharray={`${C * into} ${C}`} transform="rotate(-90 32 32)" />
      </svg>
      {v5 ? (game.v22 ? <img className="sprite ring-partner" alt="" width={36} height={36} src={still(game.display,game.partner.shiny)}/> : nx.coins ? <Coin size={30} /> : nx.gems ? <Gem size={30} /> : nx.item ? <ItemIcon id={nx.item} size={24} /> : <Ball ball="poke" size={32} />) : <Ball ball="poke" size={32} />}
      {v5 && <b className="tb-lv">{game.v22 ? `Lv ${game.level}` : `Step ${game.season.step}`}</b>}
    </>
  )
  return (
    <header className="topbar tb">
      {v5 && game.v22
        ? <button type="button" className="tb-ring" onClick={() => { play('tap'); setRoad(true) }} aria-haspopup="dialog" aria-label={`${nameOf(game.partner.form)}, level ${game.level}, ${Math.round(into * 100)} percent to the next. Open the level road`} title={`Level ${game.level}: ${Math.round(game.into).toLocaleString('en-IN')} of ${game.need.toLocaleString('en-IN')} XP to the next. Tap for the level road`}>{ring}</button>
        : <span className="tb-ring" title={`Season step ${game.season.step}: ${game.season.into.toLocaleString('en-IN')} of ${game.season.need.toLocaleString('en-IN')} XP of the month's work, then ${prize}`} role="img" aria-label={`Season step ${game.season.step}, ${Math.round(into * 100)} percent to the next, which pays ${prize}`}>{ring}</span>}
      {road && <LevelSheet game={game} onClose={closeRoad} />}
      <div className="tb-main">
        <div className="tb-row">
          {v5
            ? <><KPill icon={<Coin size={28} />}><span data-reward-target="coins" title={`${game.wallet.coins.toLocaleString('en-IN')} coins: for showing up, quests, the season, chests and the Professor`}><span className="num-full"><Count value={game.wallet.coins} /></span><span className="num-short">{short(game.wallet.coins)}</span></span></KPill><KPill icon={<Gem size={28} />}><span data-reward-target="gems" title={`${game.wallet.gems.toLocaleString('en-IN')} gems: from feats, milestones and weekly quests`}><span className="num-full"><Count value={game.wallet.gems} /></span><span className="num-short">{short(game.wallet.gems)}</span></span></KPill><CollectButton game={game} today={today} /></>
            : <KPill icon={<Ball ball="poke" size={28} />}><span title="Pokemon seen">{seen}</span></KPill>}
          <span className="tb-gap" />
          <button type="button" className="k-btn help" aria-label="How it works" onClick={onHelp}>?</button>
          <span className={`sync s-${status[0]}`} role="status" aria-label={status[1]} title={status[1]} />
        </div>
      </div>
    </header>
  )
}

/** A swipe started on something that scrolls sideways, or in a field, is that thing's, not the tab bar's. */
function swipeable(el: EventTarget | null): boolean {
  for (let n = el as HTMLElement | null; n && n !== document.body; n = n.parentElement) {
    if (n.matches('input, textarea, select, [data-noswipe]')) return false
    if (n.scrollWidth > n.clientWidth + 2 && /(auto|scroll)/.test(getComputedStyle(n).overflowX)) return false
  }
  return true
}

export default function App() {
  const view = useView()
  const [tab, setTab] = useState<Tab>(OPEN_COUNTER ? 'shop' : 'partner')
  const [help, setHelp] = useState(false)
  const [tourOpen, setTourOpen] = useState<boolean | null>(null)
  useEffect(() => start(), [])
  // ── the screens are side by side: a drag pulls the next one in under the finger, a tap on the tab bar slides to it ──
  const track = useRef<HTMLDivElement>(null)
  /** the screen being pulled in: which, from which side, and how far down the page it is drawn (so it arrives at its own top) */
  const [peek, setPeek] = useState<{ id: Tab; side: 1 | -1; sy: number; auto: boolean } | null>(null)
  const drag = useRef<{ x: number; y: number; t: number; id: number; dir: 0 | 1 | -1; dx: number } | null>(null)
  const sliding = useRef(false)
  const indexOf = (id: Tab) => TABS.findIndex(([t]) => t === id)
  const width = () => (track.current?.offsetWidth ?? window.innerWidth) + SLIDE_GAP
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches
  /** the slide is over: the screen that came in is the tab now, at the top of the page, with nothing seen to jump */
  const settle = (to: Tab | null) => {
    const el = track.current
    flushSync(() => { if (to) setTab(to); setPeek(null) })
    if (el) { el.style.transition = ''; el.style.transform = '' }
    if (to) window.scrollTo({ top: 0 })
    sliding.current = false
  }
  /** glide the track to rest: onto the screen that came in, or back */
  const glide = (commit: boolean, p = peek) => {
    const el = track.current
    if (!el || !p) return settle(null)
    sliding.current = true
    el.style.transition = `transform ${commit ? 280 : 220}ms cubic-bezier(0.2, 0.8, 0.2, 1)`
    el.style.transform = commit ? `translateX(${-p.side * width()}px)` : 'translateX(0px)'
    const done = () => { el.removeEventListener('transitionend', done); window.clearTimeout(t); settle(commit ? p.id : null) }
    const t = window.setTimeout(done, 450)
    el.addEventListener('transitionend', done)
  }
  /** a tab tapped: slide to it from its side */
  const [openForge,setOpenForge] = useState(false)
  useEffect(()=>{ if(tab==='team') setOpenForge(false) },[tab])
  const slideTo = (id: Tab) => {
    if (id === tab || sliding.current || peek) return
    play('tap')
    if (reduced()) { setTab(id); window.scrollTo({ top: 0 }); return }
    setPeek({ id, side: indexOf(id) > indexOf(tab) ? 1 : -1, sy: window.scrollY, auto: true })
  }
  // a tapped tab's screen is drawn first, then the track glides
  useLayoutEffect(() => {
    if (!peek?.auto || !track.current) return
    void track.current.offsetWidth
    glide(true, peek)
  }, [peek])
  const dragStart = (e: PointerEvent<HTMLElement>) => {
    if (e.pointerType === 'mouse' || sliding.current || peek || !swipeable(e.target) || document.querySelector('.sheet, .capsule, .recap')) return
    drag.current = { x: e.clientX, y: e.clientY, t: e.timeStamp, id: e.pointerId, dir: 0, dx: 0 }
  }
  const dragMove = (e: PointerEvent<HTMLElement>) => {
    const d = drag.current
    if (!d || e.pointerId !== d.id) return
    // a card is being carried (Team screen): the page stays where it is
    if (document.body.classList.contains('dragging')) { drag.current = null; return }
    const dx = e.clientX - d.x, dy = e.clientY - d.y
    if (d.dir === 0) {
      // a mostly upright drag is a scroll, and the page keeps it
      if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) { drag.current = null; return }
      if (Math.abs(dx) < 10) return
      d.dir = dx < 0 ? 1 : -1
      const next = TABS[indexOf(tab) + d.dir]?.[0]
      if (next) setPeek({ id: next, side: d.dir, sy: window.scrollY, auto: false })
      e.currentTarget.setPointerCapture(e.pointerId)
    }
    // past the last screen it gives a little and no more; otherwise it follows the finger, one way only
    const edge = !TABS[indexOf(tab) + d.dir]
    d.dx = edge ? dx * 0.25 : d.dir === 1 ? Math.min(0, dx) : Math.max(0, dx)
    const el = track.current
    if (el) { el.style.transition = 'none'; el.style.transform = `translateX(${d.dx}px)` }
  }
  const dragEnd = (e: PointerEvent<HTMLElement>) => {
    const d = drag.current
    drag.current = null
    if (!d || d.dir === 0 || e.pointerId !== d.id) return
    // far enough, or flicked: it goes; otherwise it springs back
    const fast = Math.abs(d.dx) / Math.max(1, e.timeStamp - d.t) > 0.5
    const far = Math.abs(d.dx) > width() * 0.3
    if (peek) { if ((far || fast) && Math.abs(d.dx) > 24) { play('tap'); glide(true) } else glide(false) }
    else { const el = track.current; if (el) { el.style.transition = 'transform 200ms ease-out'; el.style.transform = '' } }
  }
  const screen = (id: Tab) => (
    <>
      {id === 'partner' && <PartnerTab game={view.game} facts={view.facts} nights={view.nights} onForge={()=>{setOpenForge(true);slideTo('team')}} onShop={() => slideTo('shop')} />}
      {id === 'team' && <TeamTab openForge={openForge} game={view.game} under={<PartyNotes game={view.game} />} choices={<Choices game={view.game} />} />}
      {id === 'shop' && <ShopTab game={view.game} />}
      {id === 'dex' && <DexTab game={view.game} />}
      {id === 'trainer' && <TrainerTab game={view.game} />}
    </>
  )
  const { game } = view
  const todo = useMemo(() => tabTodo(game), [game])
  // the first-run tour: for a game that has not started, once on this device (or when asked for, from the help window)
  const fresh = !game.days.some((d) => d.xp > 0 || d.ticked > 0)
  const tourDone = (() => { try { return localStorage.getItem(TOUR_KEY) === '1' } catch { return false } })()
  const tour = tourOpen ?? shouldTour(new URLSearchParams(location.search).get('tour'), tourDone, fresh)
  const closeTour = () => { setTourOpen(false); try { localStorage.setItem(TOUR_KEY, '1') } catch { /* it would only show again */ } }
  // the first read has not landed yet: do not draw an empty day as if it were real
  const loading = view.status === 'connecting'
  const status = view.status === 'live' ? ['live', 'Synced'] : view.status === 'connecting' ? ['connecting', 'Loading'] : view.status === 'error' ? ['error', 'Offline'] : ['off', 'Local only']
  return (
    <div className="shell" data-tab={tab}>
      {FIXTURE && <a className="fixturetag" href={location.pathname} title={`${FIXTURE.note} Nothing here is your game, and nothing is saved. Tap to leave.`}>Fixture: {FIXTURE.name} · {fmtDay(FIXTURE.today)} · not your game ✕</a>}
      <TopBar game={game} today={view.today} status={status} loading={loading} onHelp={() => setHelp(true)} />
      {!loading && <Toasts game={game} today={view.today} toldKeys={view.told} />}
      {!loading && <PartyAutoFill game={game} />}
      {!loading && <ChestOpener game={game} toldKeys={view.told} />}
      {!loading && <HatchOpener game={game} />}
      {!loading && tour && <Tour onClose={closeTour} />}
      <main className="pager" onPointerDown={dragStart} onPointerMove={dragMove} onPointerUp={dragEnd} onPointerCancel={dragEnd}>
        {loading && (
          <Win title="Loading" tone="dark">
            <div className="care"><Egg /><p>Reading your Life OS ledger...<span className="muted" style={{ display: 'block' }}>Your partner appears as soon as it arrives.</span></p></div>
          </Win>
        )}
        {!loading && (
          <div className="pager-track" ref={track}>
            {[tab, ...(peek ? [peek.id] : [])].map((id) => {
              const away = peek !== null && id === peek.id
              return (
                <div key={id} className={`pane ${away ? 'peek' : ''}`} style={away ? { ['--side' as string]: peek.side, ['--sy' as string]: `${peek.sy}px` } as CSSProperties : undefined} aria-hidden={away || undefined} inert={away || undefined}>
                  {screen(id)}
                </div>
              )
            })}
          </div>
        )}
      </main>
      {help && (
        <div className="recap helpwin" role="dialog" aria-modal="true" aria-label="How it works" onClick={() => setHelp(false)}>
          <div className="helpbody" onClick={(e) => e.stopPropagation()}>
            <KClose onClick={() => setHelp(false)} />
            <RulesTab game={game} onTour={() => { setHelp(false); setTourOpen(true) }} />
          </div>
        </div>
      )}
      <nav className="navbar" role="tablist" aria-label="Sections">
        {TABS.map(([id, text]) => {
          // a dot when another tab has something waiting on you (screens/Today.tsx)
          const why = loading || tab === id ? null : (todo as Record<string, string | null>)[id] ?? null
          return <button key={id} role="tab" aria-selected={tab === id} aria-label={text} aria-description={why ?? undefined} title={why ?? undefined} data-reward-target={id === 'team' ? 'bag' : undefined} className={`${tab === id ? 'on' : ''} ${why ? 'todo' : ''}`} onClick={(e) => { tapPop(e.currentTarget.querySelector('.tabicon')); slideTo(id) }}>{ICON[id]}{text}</button>
        })}
      </nav>
      {!loading && <Recap game={game} today={view.today} toldKeys={view.told} />}
    </div>
  )
}
