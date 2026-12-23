// You: your room, the road of hearts, the journal, the badges, and what is nearly earned. Opened from your face at the top of the camp.
import { Fragment, lazy, Suspense, useMemo, useState } from 'react'
import { nameOf, type Game } from '../../core/fold.ts'
import type { DayFacts } from '../../core/facts.ts'
import { itemName } from '../../core/economy.ts'
import { CARES, CONTESTS, RANKS, contestKey, ribbonId } from '../../core/contest.ts'
import { LEAGUES } from '../../core/gyms.ts'
import { TRIAL_BADGES, TRIAL_IDS } from '../../core/trials.ts'
import { feats } from '../Feats.tsx'
import { ItemIcon } from '../Item.tsx'
import { badgeArt, badgeName, badgeWon, leaderArt, still } from '../lib/art.ts'
import { SoundSwitches } from './Sounds.tsx'
import { play } from '../lib/sfx.ts'
import { useView } from '../lib/store.ts'
import { Adventures } from './Adventures.tsx'
import { TopLine } from './bits.tsx'
import { velvet } from './badgecase.ts'
import type { Deed } from './deeds.ts'
import { Dressing } from './Dressing.tsx'
import { Ceremony } from './Evolve.tsx'
import { HeartRoad } from './HeartRoad.tsx'
import { journalOf, search, type Entry, type Kind } from './journal.ts'
import { Card, MyRoom, Thing } from './MyRoom.tsx'
import { Hatching } from './Nursery.tsx'
import { called, monOf } from './outing.ts'
import { arranged, EMPTY, ownedOf, SPOT_NAME } from './room.ts'
import { readBadge, SPOTS } from '../../core/room.ts'
import { Scene } from './Scene.tsx'
import { stage } from './ribbonart.ts'
import type { Nav } from './Shell.tsx'
// the long page of rules is with the older screens: fetched when it is opened
const RulesTab = lazy(() => import('../App.tsx').then((m) => ({ default: m.RulesTab })))

type Page = 'room' | 'road' | 'journal' | 'badges' | 'goals'
const PAGES: [Page, string][] = [['room', 'Room'], ['road', 'Road'], ['journal', 'Journal'], ['badges', 'Badges'], ['goals', 'Goals']]
const date = (day: string, o: Intl.DateTimeFormatOptions) => new Date(day + 'T12:00:00').toLocaleDateString('en-IN', o)

export function TrainerRoom({ game, facts, deeds, nav }: { game: Game; facts: DayFacts[]; deeds: () => Deed[]; nav: Nav }) {
  const [page, setPage] = useState<Page>('room'), [in_, setIn] = useState<'dress' | 'case' | 'rules' | null>(null), [hold, setHold] = useState<string | null>(null), t = game.trainer
  const out = () => { play('tap'); setIn(null) }
  if (in_ === 'dress') return <Dressing game={game} onBack={() => setIn(null)} />
  if (in_ === 'case') return <Case game={game} facts={facts} deeds={deeds} nav={nav} onBack={out} onPlace={(id) => { play('tap'); setHold(id); setPage('room'); setIn(null) }} />
  if (in_ === 'rules') return <div className="me24 rules-in"><header className="me-top"><TopLine title="How it works" onBack={out} dark /></header><main className="w-scroll me-rules"><SoundSwitches /><Rules /><details className="old-rules"><summary>What each day pays, in full</summary><div className="legacy"><Suspense fallback={null}><RulesTab game={game} onTour={() => undefined} /></Suspense></div></details></main></div>
  return (
    <div className={`me24 at-${page}`}>
      <header className="me-top"><TopLine title={`Level ${t.level}`} sub={t.next ? `${(t.next - t.hearts).toLocaleString('en-IN')} hearts to the next` : `${t.hearts.toLocaleString('en-IN')} hearts`} onBack={nav.back} dark><button type="button" className="mini ask24" onClick={() => { play('tap'); setIn('rules') }} aria-label="How it works">?</button></TopLine></header>
      <div className="me-tabs" role="tablist">{PAGES.map(([id, n]) => <button key={id} type="button" role="tab" aria-selected={page === id} onClick={() => { setPage(id); play('tap') }}>{n}</button>)}</div>
      <main className={page === 'room' || page === 'road' ? 'me-page full' : 'w-scroll me-page'} key={page} role="tabpanel">
        {page === 'road' && <HeartRoad game={game} />}
        {page === 'room' && <MyRoom game={game} facts={facts} deeds={deeds} nav={nav} onDress={() => setIn('dress')} onCase={() => setIn('case')} hold={hold} onHeld={() => setHold(null)} />}
        {page === 'journal' && <Journal game={game} facts={facts} deeds={deeds} nav={nav} />}
        {page === 'badges' && <Badges game={game} nav={nav} />}
        {page === 'goals' && <><Goals game={game} /><Adventures nav={nav} /></>}
      </main>
    </div>
  )
}

/** Every keepsake there is, in a glass case: the ones in the room too, with where they stand. */
function Case({ game, facts, deeds, nav, onBack, onPlace }: { game: Game; facts: DayFacts[]; deeds: () => Deed[]; nav: Nav; onBack: () => void; onPlace: (id: string) => void }) {
  const rests = useView().play.resting, owned = useMemo(() => ownedOf(game, facts, deeds()), [game, facts]), all = owned.filter((o) => !readBadge(o.id)), [sel, setSel] = useState<string | null>(null), k = all.find((x) => x.id === sel) ?? all[all.length - 1]
  const seen = arranged(game.room ?? EMPTY, owned, game), at = k && SPOTS.find((s) => seen.at[s]?.id === k.id), rows = Array.from({ length: Math.ceil(all.length / 4) }, (_, i) => all.slice(i * 4, i * 4 + 4))
  return (
    <div className="case24">
      <header className="me-top"><TopLine title="Keepsakes" sub={`${all.length} so far`} onBack={onBack} dark /></header>
      <div className="w-scroll cabinet"><div>{rows.map((r, i) => <div key={i} className="plank">{r.map((x) => <button key={x.id} type="button" className={x.id === k?.id ? 'on' : ''} aria-pressed={x.id === k?.id} onClick={() => { setSel(x.id); play('tap') }} aria-label={x.name}><Thing o={x} k={2} /></button>)}</div>)}</div></div>
      {k && <section className="rm-drawer kept24" key={k.id} aria-live="polite"><header><h2>{k.name}</h2></header><Card o={k} where={at ? SPOT_NAME[at] : 'Here, in the case'} game={game} nav={nav}>{!rests && <button type="button" className="mini" onClick={() => onPlace(k.id)}>{at ? 'Move it' : 'Put it in the room'}</button>}</Card></section>}
    </div>
  )
}

const FILTERS: [Kind | 'big' | null, string][] = [[null, 'All'], ['big', 'To remember'], ['you', 'You'], ['mon', 'Pokémon'], ['fight', 'Battles'], ['find', 'Finds']]
function Journal({ game, facts, deeds, nav }: { game: Game; facts: DayFacts[]; deeds: () => Deed[]; nav: Nav }) {
  const all = useMemo(() => journalOf(game, facts, deeds()), [game, facts]), [kind, setKind] = useState<Kind | 'big' | null>(null), [words, setWords] = useState(''), [n, setN] = useState(20), [again, setAgain] = useState<Entry | null>(null)
  const list = useMemo(() => search(all, { kind, words }), [all, kind, words]), a = again?.again
  return (
    <div className="journal24">
      <input type="search" value={words} onChange={(e) => { setWords(e.target.value); setN(20) }} placeholder="A name, a place, a thing" aria-label="Search the journal" />
      <div className="j-kinds" role="group" aria-label="Show" data-noswipe>{FILTERS.map(([id, name]) => <button key={name} type="button" aria-pressed={kind === id} onClick={() => { setKind(id); setN(20); play('tap') }}>{name}</button>)}</div>
      {list.slice(0, n).map((d, at) => (
        <section key={d.day}>
          {(!at || list[at - 1].day.slice(0, 7) !== d.day.slice(0, 7)) && <p className="j-month">{date(d.day, { month: 'long', year: 'numeric' })}</p>}
          <h2 aria-label={date(d.day, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}><b>{Number(d.day.slice(8))}</b><small>{date(d.day, { weekday: 'short' })}</small></h2>
          <ul>{d.entries.map((e, i) => { const m = e.uid ? monOf(game, e.uid) : undefined, big = e.big && e.form, art = e.form ?? m?.form; return (
            <li key={i} className={big ? 'big-day pasted' : e.big ? 'big-day' : ''}>{!big && <ItemIcon id={e.icon} size={24} />}<p>{e.text}</p>
              {e.again && <button type="button" className="j-again" onClick={() => { play('tap'); setAgain(e) }} aria-label={`See it again: ${e.text}`}>↻</button>}
              {art && (m ? <button type="button" className="j-mon" onClick={() => nav.open({ k: 'mon', uid: m.uid })} aria-label={`To ${called(m, nameOf(m.form))}`}><img src={still(art, e.shiny || m.shiny)} alt="" width={big ? 96 : 64} height={big ? 96 : 64} className="pix" loading="lazy" /></button> : <span className="j-mon"><img src={still(art, e.shiny)} alt="" width={big ? 96 : 64} height={big ? 96 : 64} className="pix" loading="lazy" /></span>)}
            </li>) })}</ul>
        </section>
      ))}
      {list.length === 0 && <p className="j-none">{words || kind ? 'Nothing written about that.' : 'The first page is still empty.'}</p>}
      {list.length > n && <button type="button" className="mini wide" onClick={() => { setN(n + 30); play('tap') }}>Earlier</button>}
      {a?.k === 'evolve' && <Ceremony change={{ from: a.from, to: a.to, lv: 1, name: nameOf(a.from) }} onDone={() => setAgain(null)} />}
      {a?.k === 'hatch' && <Hatching form={a.form} egg={a.egg} line="As it was, that morning." onDone={() => setAgain(null)} />}
    </div>
  )
}

function Badges({ game, nav }: { game: Game; nav: Nav }) {
  const [on, setOn] = useState<string | null>(null), day = new Map<string, string>(game.moments.flatMap((m) => (m.kind === 'gym' ? [[`${m.league}-${m.slot}`, m.day] as const] : []))), won = Object.keys(game.trips.trials.won).length
  const met = LEAGUES.flatMap((l, li) => l.gyms.filter((_, i) => badgeWon(game.league, li, i))).slice(-3)
  return (
    <div className="badges24">
      {LEAGUES.map((l, li) => ({ l, li, got: l.gyms.map((_, i) => badgeWon(game.league, li, i)) })).filter((x) => x.got.some(Boolean) || game.league.index === x.li).reverse().map(({ l, li, got }, at) => {
        const n = got.filter(Boolean).length, cols = 4, rows = Math.ceil(l.gyms.length / cols), sel = on?.startsWith(`${li}-`) ? Number(on.split('-')[1]) : null, full = n === l.gyms.length
        return (
          <Fragment key={l.name}>
          <section aria-label={`${l.name}: ${n} of ${l.gyms.length}`}>
            <Scene className={`b-case rows-${rows}`} k={2} keyed={`${li}/${got.map(Number).join('')}/${sel}`} paint={velvet(li, got, cols, rows, sel, full)}>{() => <div className="b-rows" style={{ gridTemplateRows: `repeat(${rows}, 1fr)` }}>{l.gyms.map((t, i) => { const id = `${li}-${i}`, art = badgeArt(li, i); return got[i] ? <button key={i} type="button" aria-pressed={on === id} aria-label={`${badgeName(t)}, from ${t.name}`} onClick={() => { setOn(on === id ? null : id); play('tap') }}>{art ? <img src={art} alt="" width={48} height={48} className="pix" draggable={false} /> : <Thing o={{ art: `b${li}-${i}` }} k={3} bare />}</button> : <span key={i}>{art && <img src={art} alt="" width={48} height={48} className="pix" draggable={false} />}</span> })}</div>}</Scene>
            <h2>{sel !== null ? <><span>{badgeName(l.gyms[sel])}</span><small>{l.gyms[sel].name}{day.get(on!) ? `, ${date(day.get(on!)!, { day: 'numeric', month: 'short', year: 'numeric' })}` : ''}</small></> : <><span>{l.name}</span><small>{full ? 'Complete' : `${n} of ${l.gyms.length}`}</small></>}</h2>
          </section>
          {/* under the league being played: a side road, not the main one */}
          {at === 0 && <Ribbons game={game} />}
          </Fragment>
        )
      })}
      {game.trips.badges >= TRIAL_BADGES && <button type="button" className="challenge24" onClick={() => nav.open({ k: 'room', id: 'trials' })}><span aria-hidden>{met.map((t) => <img key={t.name} src={leaderArt(t)} alt="" width={80} height={80} className="pix" />)}</span><b>Leaders’ challenges</b><small>{won} of {TRIAL_IDS.length} won</small></button>}
    </div>
  )
}
/** Contests: looking after yourself, one curtain. Only the parts Life OS has ever spoken of hang here. */
function Ribbons({ game }: { game: Game }) {
  const won = new Set(game.feats.map((f) => f.id)), list = CARES.filter((c) => (game.counters[contestKey(c)] ?? 0) > 0).map((c) => ({ c, days: game.counters[contestKey(c)], rank: RANKS.filter((_, i) => won.has(ribbonId(c, i))).length - 1 }))
  const [i, setI] = useState(0), s = list[Math.min(i, list.length - 1)]; if (!s) return null
  const { name, what, days } = CONTESTS[s.c], next = days[s.rank + 1]
  return (
    <section className="contest24" aria-label="Contest ribbons">
      <Scene className="contest-stage" k={2} keyed={list.map((x) => x.c + x.rank).join() + i} paint={stage(list.map((x) => [x.c, x.rank]), Math.min(i, list.length - 1))}>{() => <div style={{ gridTemplateColumns: `repeat(${list.length}, 1fr)` }}>{list.map((x, n) => <button key={x.c} type="button" aria-pressed={n === i} onClick={() => { setI(n); play('tap') }} aria-label={`${CONTESTS[x.c].name} Contest${x.rank >= 0 ? `, ${RANKS[x.rank]} Ribbon` : ''}`} />)}</div>}</Scene>
      <h2><span>{name}</span><small>{s.rank >= 0 ? `${RANKS[s.rank]} Ribbon` : 'No ribbon yet'}</small></h2>
      <p>{what} looked after on {s.days} {s.days === 1 ? 'day' : 'days'}{next ? `. ${RANKS[s.rank + 1]} Ribbon at ${next}.` : '.'}</p>
    </section>
  )
}

/** What is nearly earned, pinned to a board, the nearest first. */
function Goals({ game }: { game: Game }) {
  const { next, earned } = useMemo(() => feats(game), [game]), [n, setN] = useState(6)
  return (
    <section className="aims24">
      <h2>Goals</h2>
      <ul className="board24">{next.slice(0, n).map(({ f, have }) => { const id = Object.keys(f.reward.items ?? {})[0] ?? (f.reward.gems ? 'gem' : 'coin'); return <li key={f.id}><ItemIcon id={id} size={48} /><b>{f.name}</b><small>{f.text}</small><i role="meter" aria-valuemin={0} aria-valuemax={f.n} aria-valuenow={have} aria-label={f.name}><u style={{ width: `${(have / f.n) * 100}%` }} /></i><em>{have.toLocaleString('en-IN')}<s> of {f.n.toLocaleString('en-IN')}</s></em></li> })}</ul>
      {next.length > n && <button type="button" className="mini wide" onClick={() => { setN(n + 12); play('tap') }}>More goals</button>}
      {earned.length > 0 && <details className="earned24"><summary>Earned<span>{earned.length}</span></summary><ul>{earned.map((f) => <li key={f.id}><ItemIcon id={Object.keys(f.reward.items ?? {})[0] ?? 'star-piece'} size={24} /><span><b>{f.name}</b><small>{f.text}{Object.keys(f.reward.items ?? {}).length ? `. ${Object.keys(f.reward.items!).map(itemName).join(', ')}` : ''}</small></span></li>)}</ul></details>}
    </section>
  )
}

/** The journey's rules, in the order you meet them. */
function Rules() {
  const R: [string, string, string][] = [
    ['float-stone', 'Trips', 'Every 5,000 steps earns one, twice a day. So does each pillar, and ticking half your habits. Six wait for you overnight; a day off costs nothing.'],
    ['swift-wing', 'Second wind', '15 minutes of cardio, in Strong or on the band, gives one. Spend it to go far, for rarer Pokémon, or to find every road out of a place.'],
    ['choice-band', 'Battles', 'You see what the foe is about to do. Block a heavy hit and it is left open. A wild one leaves when its turns run out.'],
    ['expert-belt', 'Things to hold', 'There is one of each. Whoever holds it takes it into every fight.'],
    ['scope-lens', 'Your day helps', 'The gym, a long walk, code, Arbor, guitar and good sleep each give your team one small edge for the day.'],
    ['key-stone', 'Gyms', 'A leader’s team and levels never change. If you lose, train and come back: your team still learns from the fight, and only a win moves you on.'],
    ['red-shard', 'The Forge', 'Three shards finish a Mega Stone. Each stays where you set it, and can be taken back until you place the Key Stone.'],
    ['comet-shard', 'Mega Evolution', 'Once in any battle, for three turns on the field: other types, more strength, and it moves first. On a day its stone shines on the Momentum row, it lasts the whole battle.'],
    ['soul-dew', 'Legends', 'A Legend key starts a search. Find its signs where it lives, then face it. What you take off it stays off.'],
    ['power-band', 'Raids', 'A new giant every Monday. Break its walls, block its heavy hits, and Dynamax once when it counts.'],
    ['rainbow-pass', 'The Frontier', 'Seven halls, everyone at level 50, and one trip buys a whole run. Win a hall for silver; it is harder then, and winning it again is gold.'],
    ['expert-belt', 'Challenges', 'With eight badges, ten leaders each ask for a team made a certain way. Yours stand at level 50 and theirs a little above. They are on your Badges page.'],
    ['town-map', 'Walking', 'Tap Walk on the map to go there on foot. Doors open towns, signposts talk, and grass that stirs is a trip waiting there.'],
    ['town-map', 'Towns', 'Somebody in each would like a favour. Your trips do it by themselves, there is no hurry, and the next is asked in the morning.'],
    ['lunar-wing', 'The night', 'Something small is left by the camp every night, however you slept. A good night adds a berry.'],
    ['soothe-bell', 'Contests', 'Looking after yourself in Life OS wins ribbons: skin for Beauty, hair for Coolness, body for Toughness, teeth for Cuteness. A day with all of it is a heart for your partner. None of it changes a battle.'],
    ['mystery-egg', 'Home', 'Steps warm the eggs. Water ripens the garden. A logged meal opens a picnic. More than enough of any of them pays nothing more.'],
  ]
  return <ul className="rules24">{R.map(([icon, name, text]) => <li key={name}><ItemIcon id={icon} size={48} /><div><b>{name}</b><p>{text}</p></div></li>)}</ul>
}
