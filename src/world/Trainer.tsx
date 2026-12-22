// You: the shelf of what is kept, the journal, the badges, and what is nearly earned. Opened from your face at the top of the camp.
import { useMemo, useState } from 'react'
import { nameOf, type Game } from '../../core/fold.ts'
import type { DayFacts } from '../../core/facts.ts'
import { itemName } from '../../core/economy.ts'
import { LEAGUES } from '../../core/gyms.ts'
import { GymBadge, RulesTab } from '../App.tsx'
import { MegaStone } from '../Ball.tsx'
import { feats } from '../Feats.tsx'
import { ItemIcon } from '../Item.tsx'
import { badgeArt, badgeName, badgeWon, still } from '../lib/art.ts'
import { play } from '../lib/sfx.ts'
import { TopLine } from './bits.tsx'
import { Ceremony } from './Evolve.tsx'
import { journalOf, keepsakesOf, search, type Entry, type Keepsake, type Kind } from './journal.ts'
import type { Deed } from './deeds.ts'
import { Hatching } from './Nursery.tsx'
import { called, monOf } from './outing.ts'
import { Lookout } from './Lookout.tsx'
import { HeartRoad } from './HeartRoad.tsx'
import { Adventures } from './Adventures.tsx'
import { TRIAL_BADGES, TRIAL_IDS } from '../../core/trials.ts'
import type { Nav } from './Shell.tsx'

type Page = 'road' | 'shelf' | 'journal' | 'badges' | 'goals'
const PAGES: [Page, string][] = [['shelf', 'Shelf'], ['road', 'Road'], ['journal', 'Journal'], ['badges', 'Badges'], ['goals', 'Goals']]
const long = (day: string) => new Date(day + 'T12:00:00').toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })
const year = (day: string) => new Date(day + 'T12:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })

export function TrainerRoom({ game, facts, deeds, nav }: { game: Game; facts: DayFacts[]; deeds: () => Deed[]; nav: Nav }) {
  const [page, setPage] = useState<Page>('shelf'), [rules, setRules] = useState(false), t = game.trainer
  return (
    <div className="me24 lookout-room">
      <header className="me-top">
        <TopLine title={`Level ${t.level}`} sub={t.next ? `${(t.next - t.hearts).toLocaleString('en-IN')} hearts to the next` : `${t.hearts.toLocaleString('en-IN')} hearts`} onBack={nav.back} dark><button type="button" className="mini" onClick={() => setRules(!rules)}>{rules ? 'Close' : 'How it works'}</button></TopLine>
        {!rules && <div className="me-stage"><Lookout badges={game.trips.badges} /><img src="/trainers/red.png" alt="" width={160} height={160} className="pix" /><img src={still(game.display, game.partner.shiny)} alt="" width={96} height={96} className="pix me-mon" /><dl><div><dt>Days</dt><dd>{game.days.length}</dd></div><div><dt>Caught</dt><dd>{Object.values(game.dex).filter((e) => e.own).length}</dd></div><div><dt>Badges</dt><dd>{game.trips.badges}</dd></div><div><dt>Trips</dt><dd>{game.trips.log.length}</dd></div></dl></div>}
      </header>
      {rules ? <main className="w-scroll me-rules"><Rules /><details className="old-rules"><summary>What each day pays, in full</summary><div className="legacy"><RulesTab game={game} onTour={() => undefined} /></div></details></main> : (
        <>
          <div className="me-tabs" role="tablist">{PAGES.map(([id, n]) => <button key={id} type="button" role="tab" aria-selected={page === id} onClick={() => { setPage(id); play('tap') }}>{n}</button>)}</div>
          <main className="w-scroll me-page" key={page} role="tabpanel">
            {page === 'road' && <HeartRoad game={game} />}
            {page === 'shelf' && <Shelf game={game} facts={facts} deeds={deeds} nav={nav} />}
            {page === 'journal' && <Journal game={game} facts={facts} deeds={deeds} nav={nav} />}
            {page === 'badges' && <>{game.trips.badges >= TRIAL_BADGES && <button type="button" className="mini wide" onClick={() => nav.open({ k: 'room', id: 'trials' })}>Leaders’ challenges · {Object.keys(game.trips.trials.won).length} of {TRIAL_IDS.length}</button>}<Badges game={game} /></>}
            {page === 'goals' && <div className="goals24"><Adventures nav={nav} /></div>}
            {page === 'goals' && <Goals game={game} />}
          </main>
        </>
      )}
    </div>
  )
}

function Thing({ k, size }: { k: Keepsake; size: 48 | 96 }) {
  if (k.art === 'stone' && k.form) return <MegaStone mega={k.form} size={size} />
  if (k.art === 'mon' && k.form) return <span className="polaroid" style={{ width: size, height: size }}><img src={still(k.form)} alt="" className="pix" /></span>
  return <ItemIcon id={k.icon} size={size} />
}
function Shelf({ game, facts, deeds, nav }: { game: Game; facts: DayFacts[]; deeds: () => Deed[]; nav: Nav }) {
  const all = useMemo(() => keepsakesOf(game, facts, deeds()), [game, facts]), [sel, setSel] = useState<string | null>(null), k = all.find((x) => x.id === sel) ?? all[all.length - 1], rows = Array.from({ length: Math.max(1, Math.ceil(all.length / 4)) }, (_, i) => all.slice(i * 4, i * 4 + 4)), m = k?.uid ? monOf(game, k.uid) : undefined
  return (
    <div className="shelf24">
      <div className="shelf-head">Keepsakes<span>{all.length} collected</span></div>
      <div className="case">{rows.map((r, i) => <div key={i} className="plank">{r.map((x) => <button key={x.id} type="button" className={x.id === k?.id ? 'on' : ''} aria-pressed={x.id === k?.id} onClick={() => { setSel(x.id); play('tap') }} aria-label={x.name}><Thing k={x} size={48} /></button>)}{Array.from({length:4-r.length},(_,j)=><span key={j} className="museum-slot" aria-hidden>✦</span>)}</div>)}</div>
      {k && <article className="kept" key={k.id} aria-live="polite"><span className="kept-art"><Thing k={k} size={96} /></span><div><h2>{k.name}</h2><time>{year(k.day)}</time><p>{k.text}</p>{m && <button type="button" className="mini" onClick={() => nav.open({ k: 'mon', uid: m.uid })}><img src={still(m.form, m.shiny)} alt="" width={32} height={32} className="pix" />{called(m, nameOf(m.form))}</button>}</div></article>}
    </div>
  )
}

const FILTERS: [Kind | 'big' | null, string][] = [[null, 'Everything'], ['big', 'To remember'], ['you', 'You'], ['mon', 'Pokémon'], ['fight', 'Battles'], ['find', 'Finds']]
function Journal({ game, facts, deeds, nav }: { game: Game; facts: DayFacts[]; deeds: () => Deed[]; nav: Nav }) {
  const all = useMemo(() => journalOf(game, facts, deeds()), [game, facts]), [kind, setKind] = useState<Kind | 'big' | null>(null), [words, setWords] = useState(''), [n, setN] = useState(20), [again, setAgain] = useState<Entry | null>(null)
  const list = useMemo(() => search(all, { kind, words }), [all, kind, words]), a = again?.again
  return (
    <div className="journal24">
      <input type="search" value={words} onChange={(e) => { setWords(e.target.value); setN(20) }} placeholder="A name, a place, a thing" aria-label="Search the journal" />
      <div className="j-kinds" role="group" aria-label="Show" data-noswipe>{FILTERS.map(([id, name]) => <button key={name} type="button" aria-pressed={kind === id} onClick={() => { setKind(id); setN(20); play('tap') }}>{name}</button>)}</div>
      {list.slice(0, n).map((d) => (
        <section key={d.day}><h2>{long(d.day)} · {d.day.slice(0,4)}</h2><ul>{d.entries.map((e, i) => { const m = e.uid ? monOf(game, e.uid) : undefined; return (
          <li key={i} className={e.big ? 'big-day' : ''}><ItemIcon id={e.icon} size={24} /><p>{e.text}</p>
            {e.again && <button type="button" className="j-again" onClick={() => { play('tap'); setAgain(e) }} aria-label={`See it again: ${e.text}`}>↻</button>}
            {(m || e.form) && (m ? <button type="button" className="j-mon" onClick={() => nav.open({ k: 'mon', uid: m.uid })} aria-label={`To ${called(m, nameOf(m.form))}`}><img src={still(e.form ?? m.form, e.shiny || m.shiny)} alt="" width={64} height={64} className="pix" loading="lazy" /></button> : <span className="j-mon"><img src={still(e.form!, e.shiny)} alt="" width={64} height={64} className="pix" loading="lazy" /></span>)}
          </li>) })}</ul></section>
      ))}
      {list.length === 0 && <p className="j-none">{words || kind ? 'Nothing written about that.' : 'The first page is still empty.'}</p>}
      {list.length > n && <button type="button" className="mini wide" onClick={() => { setN(n + 30); play('tap') }}>Earlier</button>}
      {a?.k === 'evolve' && <Ceremony change={{ from: a.from, to: a.to, lv: 1, name: nameOf(a.from) }} onDone={() => setAgain(null)} />}
      {a?.k === 'hatch' && <Hatching form={a.form} egg={a.egg} line="As it was, that morning." onDone={() => setAgain(null)} />}
    </div>
  )
}

function Badges({ game }: { game: Game }) {
  return <div className="badges24">{LEAGUES.map((l, li) => { const won = l.gyms.filter((_, i) => badgeWon(game.league, li, i)).length, now = game.league.index === li; return won === 0 && !now ? null : <section key={l.name}><h2>{l.name}<small>{won} of {l.gyms.length}</small></h2><div>{l.gyms.map((t, i) => { const on = badgeWon(game.league, li, i); return <span key={i} className={on ? 'on' : ''} title={on ? badgeName(t) : undefined}><GymBadge art={badgeArt(li, i)} on={on} n={i + 1} size={48} title={on ? `${badgeName(t)}, from ${t.name}` : 'Not won yet'} /></span> })}</div></section> })}</div>
}
function Goals({ game }: { game: Game }) {
  const { next, earned } = useMemo(() => feats(game), [game]), [n, setN] = useState(8)
  return (
    <div className="goals24">
      <ul>{next.slice(0, n).map(({ f, have }) => <li key={f.id}><ItemIcon id={Object.keys(f.reward.items ?? {})[0] ?? (f.reward.gems ? 'gem' : 'coin')} size={48} /><div><b>{f.name}</b><small>{f.text}</small><i role="meter" aria-valuemin={0} aria-valuemax={f.n} aria-valuenow={have} aria-label={f.name}><u style={{ width: `${(have / f.n) * 100}%` }} /></i></div><em>{have.toLocaleString('en-IN')}<s>/{f.n.toLocaleString('en-IN')}</s></em></li>)}</ul>
      {next.length > n && <button type="button" className="mini wide" onClick={() => setN(n + 12)}>More</button>}
      {earned.length > 0 && <><h2>Earned <small>{earned.length}</small></h2><ul className="earned">{earned.map((f) => <li key={f.id}><ItemIcon id={Object.keys(f.reward.items ?? {})[0] ?? 'star-piece'} size={24} /><span><b>{f.name}</b><small>{f.text}{Object.keys(f.reward.items ?? {}).length ? `. ${Object.keys(f.reward.items!).map(itemName).join(', ')}` : ''}</small></span></li>)}</ul></>}
    </div>
  )
}

/** The journey's rules, in the order you meet them. */
function Rules() {
  const R: [string, string, string][] = [
    ['float-stone', 'Trips', 'Every 5,000 steps earns one, twice a day. So does each pillar, and ticking half your habits. Six wait for you overnight; a day off costs nothing.'],
    ['swift-wing', 'Second wind', '15 minutes of cardio gives one. Spend it to go far, for rarer Pokémon, or to find every road out of a place.'],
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
    ['town-map', 'Towns', 'Somebody in each would like a favour. Your trips do it by themselves, there is no hurry, and the next is asked in the morning.'],
    ['lunar-wing', 'The night', 'Something small is left by the camp every night, however you slept. A good night adds a berry.'],
    ['mystery-egg', 'Home', 'Steps warm the eggs. Water ripens the garden. A logged meal opens a picnic. More than enough of any of them pays nothing more.'],
  ]
  return <ul className="rules24">{R.map(([icon, name, text]) => <li key={name}><ItemIcon id={icon} size={48} /><div><b>{name}</b><p>{text}</p></div></li>)}</ul>
}
