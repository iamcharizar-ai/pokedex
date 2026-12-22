// One Pokemon, in its own place: it stands there the whole time, and what you came for (how it is, its moves, how it grows, what you have been
// through together) opens under it.
import { useEffect, useMemo, useRef, useState, type PointerEvent } from 'react'
import { nameOf, type Game, type Mon } from '../../core/fold.ts'
import type { DayFacts } from '../../core/facts.ts'
import { SPECIES } from '../../core/species.ts'
import { MAX_LEVEL, evolveAt, graduateAt, levelOf, xpForLevel } from '../../core/rules.ts'
import { biomeOfForm } from '../../core/places.ts'
import { baseOf } from '../../core/basestats.ts'
import { kitOf, learnset, MOVE_LIST } from '../../core/moves.ts'
import { ALL_TYPES, effect } from '../../core/types.ts'
import { itemName } from '../../core/economy.ts'
import { FACETS, facetsSet } from '../../core/facets.ts'
import { MegaStone, megaStoneName } from '../Ball.tsx'
import { ItemIcon } from '../Item.tsx'
import { fmtDay, still } from '../lib/art.ts'
import { party, react } from '../lib/fx.ts'
import { play } from '../lib/sfx.ts'
import { tellNew, useItem } from '../lib/store.ts'
import { typeColor } from '../screens/types.ts'
import { TypeSign, typesOf } from './bits.tsx'
import { Holds, Stands, Treats } from './Care.tsx'
import { bondOf, candyFor, stonesFor } from './care.ts'
import { Ceremony, type Change } from './Evolve.tsx'
import { called, everyone, monOf } from './outing.ts'
import { Place, Stand } from './Place.tsx'
import type { Nav } from './Shell.tsx'
import { lakeside } from './Lakeside.ts'
import { daysLed, memories, storyOf } from './story.ts'

type Page = 'about' | 'moves' | 'growth' | 'story'
const PAGES: [Page, string][] = [['about', 'About'], ['moves', 'Moves'], ['growth', 'Growth'], ['story', 'Story']]
/** What it is for in a fight, from its own numbers. */
const ROLE: Record<string, [string, string]> = {
  wall: ['Wall', 'Stands and takes it. Let it wear them down.'], fast: ['Fast striker', 'Goes first and hits hard. Do not let it be hit.'], heavy: ['Heavy hitter', 'One good turn is all it needs. Block first, then strike.'],
  scout: ['Scout', 'Nearly always goes first. Use its tricks, then switch.'], all: ['All-rounder', 'No weak side and no great one. A safe one to send first.'],
}
const roleOf = (form: string): [string, string] => { const [hp, atk, def, spe] = baseOf(form); return ROLE[def + hp > atk + spe + 25 ? 'wall' : spe >= 95 && atk >= 80 ? 'fast' : atk >= 95 ? 'heavy' : spe >= 90 ? 'scout' : 'all'] }

export function MonProfile({ game, facts, uid, grow, nav }: { game: Game; facts: DayFacts[]; uid: string; grow?: boolean; nav: Nav }) {
  const m = monOf(game, uid)
  const [page, setPage] = useState<Page>(grow ? 'growth' : 'about'), [rear, setRear] = useState(false), [naming, setNaming] = useState<string | null>(null)
  const [change, setChange] = useState<Change | null>(null)
  const root = useRef<HTMLDivElement>(null), taps = useRef(0), drag = useRef<{ x: number; y: number } | null>(null)
  useEffect(() => { if (!m) nav.back() }, [!m])
  if (!m) return null
  const r = SPECIES[m.form], lv = levelOf(m.xp), types = typesOf(m.form)
  const partner = m.uid === game.partner.uid, inTeam = game.team.some((x) => x.uid === m.uid)
  const evoAt = evolveAt(SPECIES[m.base]?.x ?? 1, r.s), into = r.e ?? [], ready = !partner && evoAt !== null && into.length > 0 && lv >= evoAt
  // the neighbours: the party in its order, then the box
  const all = [game.partner, ...game.team, ...everyone(game).filter((x) => x.uid !== game.partner.uid && !game.team.some((t) => t.uid === x.uid)).sort((a, b) => b.xp - a.xp)]
  const at = all.findIndex((x) => x.uid === uid), turn = (d: number) => { play('tap'); setRear(false); nav.swap({ k: 'mon', uid: all[(at + d + all.length) % all.length].uid }) }
  const down = (e: PointerEvent) => { drag.current = { x: e.clientX, y: e.clientY } }
  const up = (e: PointerEvent) => { const d = drag.current; drag.current = null; if (d && Math.abs(e.clientX - d.x) > 60 && Math.abs(e.clientX - d.x) > Math.abs(e.clientY - d.y) * 1.6) turn(e.clientX < d.x ? 1 : -1) }
  /** Written first, shown after (Evolve.tsx). `item`: a stone used for it, else it has grown into it. */
  const evolve = (to: string, item = '') => {
    const next: Change = { from: m.form, to, shiny: m.shiny, lv, name: called(m, nameOf(m.form)), first: !game.dex[to]?.own }
    if (item ? useItem(item, m.uid, 'evolve', to) : useItem('', m.uid, 'grow', to)) { tellNew(game, ['evolve', 'itemevo']); setRear(false); setChange(next) }
  }
  const shown = partner ? game.display : m.form
  const lo = xpForLevel(lv), hi = xpForLevel(lv + 1), full = lv >= MAX_LEVEL, led = daysLed(game, m), role = roleOf(m.form)
  return (
    <div className={`mon24 ${partner ? 'is-partner' : ''}`} ref={root}>
      <div className="mon-stage" onPointerDown={down} onPointerUp={up}>
        {/* anyone else stands where its kind lives; the partner is at home, by the fire, on the camp's own rug */}
        <Place place={partner ? 'meadow' : biomeOfForm(m.form)} horizon={0.5} seed={m.uid} className="mon-place" scenery={partner ? lakeside : undefined}>
          {(v) => <><Stand key={shown + rear} className="mon-fig" x={v.w * v.k * 0.5} y={v.h * v.k - 57} form={shown} shiny={m.shiny} size={Math.min(188, Math.round((v.h * v.k - 124) / 1.18))} back={rear} asleep={partner && game.asleep} label={`${nameOf(m.form)}. Tap to say hello`} onClick={(el) => { play('tap'); react(el.querySelector('img.sprite'), el, taps.current++, { shiny: m.shiny }) }} /></>}
        </Place>
        <header className="mon-top">
          <button type="button" className="w-back" onClick={nav.back} aria-label="Back"><span aria-hidden>‹</span></button>
          <div className="mon-name">
            {naming !== null
              ? <form className="namer" onSubmit={(e) => { e.preventDefault(); if (naming.trim() !== (m.nick ?? '')) useItem('', m.uid, 'nick', naming.trim()); setNaming(null) }}><input autoFocus maxLength={14} value={naming} onChange={(e) => setNaming(e.target.value)} placeholder={nameOf(m.form)} aria-label="Its name" /><button type="submit">Save</button></form>
              : <button type="button" className="mon-h" onClick={() => setNaming(m.nick ?? '')} aria-label={`${m.nick ?? nameOf(m.form)}. Change its name`}><h1>{m.nick ?? nameOf(m.form)}{m.shiny && <em> ★</em>}</h1><i aria-hidden>✎</i></button>}
            <small>No. {String(r.d).padStart(3, '0')}{m.nick ? ` · ${nameOf(m.form)}` : ''} · {partner ? `Partner for ${led} ${led === 1 ? 'day' : 'days'}` : inTeam ? 'In the party' : 'In storage'}</small>
          </div>
          <span className="mon-lv">Lv<b>{lv}</b></span>
        </header>
        <div className="mon-plate">
          <div className="mon-kind">{types.map((t) => <TypeSign key={t} t={t} />)}<b>{role[0]}</b></div>
          <div className="mon-xp" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={full ? 100 : Math.round(((m.xp - lo) / (hi - lo)) * 100)} aria-label={full ? 'Max level' : `Level ${lv}, on the way to ${lv + 1}`}><i><u style={{ width: `${full ? 100 : Math.max(2, ((m.xp - lo) / (hi - lo)) * 100)}%` }} /></i><span>{full ? 'Max level' : `${Math.round(hi - m.xp).toLocaleString('en-IN')} XP to Lv ${lv + 1}`}</span></div>
        </div>
        <button type="button" className="rotate" onClick={() => { setRear(!rear); play('click') }} aria-label={rear ? 'See its front' : 'See its back'}>⟲</button>
        {all.length > 1 && <><button type="button" className="mon-turn l" onClick={() => turn(-1)} aria-label="The one before">‹</button><button type="button" className="mon-turn r" onClick={() => turn(1)} aria-label="The next one">›</button></>}
      </div>
      <div className="mon-tabs" role="tablist" aria-label="About it" style={{ ['--tc' as string]: typeColor(r.t) }}>{PAGES.map(([id, name]) => <button key={id} type="button" role="tab" aria-selected={page === id} onClick={() => { setPage(id); play('tap') }}>{name}{id === 'growth' && ready && <i className="dot" />}</button>)}</div>
      <div className="mon-page" data-page={page} key={m.uid + page} role="tabpanel">
        {page === 'about' && <About game={game} facts={facts} m={m} nav={nav} stage={() => root.current?.querySelector('.mon-stage')} say={role[1]} onStory={() => { setPage('story'); play('tap') }} />}
        {page === 'moves' && <Moves m={m} lv={lv} />}
        {page === 'growth' && <Growth game={game} m={m} lv={lv} evoAt={evoAt} into={into} ready={ready} partner={partner} busy={change !== null} onEvolve={evolve} onReplay={(from, to) => setChange({ from, to, shiny: m.shiny, lv, name: called(m, nameOf(from)) })} nav={nav} />}
        {page === 'story' && <Story game={game} facts={facts} m={m} />}
      </div>
      {change && <Ceremony key={change.from + change.to} change={change} onDone={() => { setChange(null); party(root.current?.querySelector('.mon-stage'), 24) }} />}
    </div>
  )
}

function About({ game, facts, m, nav, stage, say, onStory }: { game: Game; facts: DayFacts[]; m: Mon; nav: Nav; stage: () => Element | null | undefined; say: string; onStory: () => void }) {
  const past = useMemo(() => memories(storyOf(game, facts, m)), [game, m])
  const base = baseOf(m.form)
  const types = typesOf(m.form), weak = ALL_TYPES.filter((t) => effect(t, types) > 1), tough = ALL_TYPES.filter((t) => effect(t, types) < 1)
  return (
    <>
      <section className="field-notes">
        <div className="field-title"><b>Battle profile</b><span>{m.nature?.name ?? roleOf(m.form)[0]} · {m.trips ?? 0} {m.trips === 1 ? 'trip' : 'trips'}</span></div>
        <p className="lead24">{say}</p>
        <dl className="indices">{(['HP','Attack','Defence','Speed'] as const).map((n,i) => <div key={n}><dt>{n}</dt><dd><b>{base[i]}</b><i><u style={{width:Math.min(100,base[i]*100/150)+'%'}} /></i></dd></div>)}</dl>
      </section>
      <div className="field-title"><b>Care</b><span>Friendship</span></div>
      <Treats game={game} m={m} stage={stage} />
      <Holds game={game} m={m} nav={nav} />

      <div className="field-title"><b>Matchups</b></div>
      <div className="against"><div><small>Weak to</small><span>{weak.map((t) => <TypeSign key={t} t={t} small />)}</span></div><div><small>Shrugs off</small><span>{tough.length ? tough.map((t) => <TypeSign key={t} t={t} small />) : <em>Nothing</em>}</span></div></div>
      <div className="field-title"><b>Shared memories</b></div>
      <button type="button" className="keeps" onClick={onStory} aria-label="Its story">
        {past.map((p, i) => <span key={i}><i><img src={still(p.form, m.shiny)} alt="" width={96} height={96} className="pix" /><ItemIcon id={p.icon} size={24} /></i><time>{fmtDay(p.day)}</time><b>{p.text}</b></span>)}
      </button>
      <Stands game={game} m={m} />
    </>
  )
}

function Moves({ m, lv }: { m: Mon; lv: number }) {
  const all = learnset(m.form), kit = kitOf(m.form, lv, m.kit)
  const [slot, setSlot] = useState<number | null>(null)
  const put = (id: string) => {
    const next = [...kit]
    if (kit.includes(id)) return
    if (slot === null && next.length < 4) next.push(id)
    else if (slot === null) return
    else next[slot] = id
    if (useItem('', m.uid, 'kit', next.join(','))) { play('click'); setSlot(null) }
  }
  return (
    <>
      <p className="lead24">{slot === null ? 'Bring up to four moves. Tap a move to swap it.' : 'Now pick what it learns instead.'}</p>
      <div className="kit24">{Array.from({ length: 4 }, (_, i) => { const id = kit[i], mv = id ? MOVE_LIST[id] : null; return mv
        ? <button key={i} type="button" className={`mv k-${mv.kind} ${slot === i ? 'on' : ''}`} style={{ ['--tc' as string]: mv.kind === 'guard' ? '#7c8fb8' : typeColor(mv.t) }} aria-pressed={slot === i} onClick={() => { setSlot(slot === i ? null : i); play('tap') }}><img src={`/sprites/types/${mv.t}.png`} alt="" width={28} height={28} className="mv-t" /><span><b>{mv.n}</b><small>{mv.kind === 'heavy' ? 'Heavy' : mv.kind === 'light' ? 'Light' : mv.kind === 'guard' ? 'Block' : 'Trick'}{mv.p ? ` · ${mv.p}` : ''}</small></span></button>
        : <span key={i} className="mv empty">Open slot</span> })}</div>
      <ul className="learn">
        {all.map(({ id, at }) => {
          const mv = MOVE_LIST[id], known = lv >= at, inKit = kit.includes(id)
          return (
            <li key={id} className={known ? '' : 'later'}>
              <button type="button" disabled={!known || inKit || (slot === null && kit.length >= 4)} onClick={() => put(id)}>
                <img src={`/sprites/types/${mv.t}.png`} alt={mv.t} width={28} height={28} /><span><b>{mv.n}</b><small>{mv.text}</small></span><em>{!known ? `Lv ${at}` : inKit ? 'Equipped' : mv.p ? mv.p : '—'}</em>
              </button>
            </li>
          )
        })}
      </ul>
    </>
  )
}

function Growth({ game, m, lv, evoAt, into, ready, partner, busy, onEvolve, onReplay, nav }: { game: Game; m: Mon; lv: number; evoAt: number | null; into: string[]; ready: boolean; partner: boolean; busy: boolean; onEvolve: (to: string, item?: string) => void; onReplay: (from: string, to: string) => void; nav: Nav }) {
  const r = SPECIES[m.form], stages = SPECIES[m.base]?.x ?? 1, end = graduateAt(stages)
  const megas = r.m ?? []
  const [pick, setPick] = useState<string | null>(into.length === 1 ? into[0] : m.pick ?? null)
  const [sure, setSure] = useState<string | null>(null)
  const stones = stonesFor(game, m).filter((x, i, l) => l.findIndex((y) => y.form === x.form) === i)
  return (
    <>
      <div className="field-title"><b>Evolution</b><span>{m.path.length} {m.path.length === 1 ? "form" : "forms"} seen</span></div><ol className="line24">
        {m.path.map((f, i) => <li key={f} className={f === m.form ? 'now' : 'was'}><button type="button" className="line-m" disabled={i === 0 || busy} onClick={() => onReplay(m.path[i - 1], f)} aria-label={i ? `${nameOf(f)}. See it evolve again` : nameOf(f)}><img src={still(f, m.shiny)} alt="" width={96} height={96} className="pix" /></button><b>{nameOf(f)}{i > 0 && <i aria-hidden> ↻</i>}</b></li>)}
        {into.length > 0 && <li className={`next ${into.length > 1 ? 'many' : ''}`}><span>{into.map((f) => <button key={f} type="button" className={pick === f ? 'on' : ''} aria-pressed={pick === f} onClick={() => { setPick(f); play('tap'); if (partner && into.length > 1) useItem('', m.uid, 'branch', f) }} aria-label={game.dex[f] ? nameOf(f) : 'Not met yet'}><img src={still(f, m.shiny)} alt="" width={96} height={96} className={`pix ${game.dex[f] ? '' : 'dim'}`} /></button>)}</span><b>{pick && game.dex[pick] ? nameOf(pick) : into.length > 1 ? `${into.length} ways to go` : '?'}</b></li>}
      </ol>
      {into.length > 0 && evoAt !== null ? (
        ready ? (
          <><p className="lead24">{into.length > 1 && !pick ? 'It is ready. Choose what it becomes: this cannot be undone.' : `It is ready to become ${pick && game.dex[pick] ? nameOf(pick) : 'something new'}.`}</p><button type="button" className="big b-crystal" disabled={!pick || busy} onClick={() => pick && onEvolve(pick)}><b>Evolve</b></button></>
        ) : <Goal name={`Evolves at Lv ${evoAt}`} have={lv} need={evoAt} how={partner ? (into.length > 1 ? `Your partner evolves by itself. ${pick ? 'You have chosen how; you can still change it.' : 'Tap a form to choose how, or your work decides.'}` : 'Your partner grows with everything you do, and evolves by itself.') : 'Take it on trips: everyone who goes learns, and whoever fights learns most.'} />
      ) : <p className="lead24">This is its final form.</p>}
      {!ready && stones.map(({ item, form }) => <button key={item} type="button" className={`use24 ${sure === item ? 'sure' : ''}`} disabled={busy} onClick={() => { if (sure === item) onEvolve(form, item); else { setSure(item); play('tap') } }}><ItemIcon id={item} size={48} /><span><b>{sure === item ? 'Tap again to evolve it' : `Use the ${itemName(item)}`}</b><small>{sure === item ? 'The stone is used up, and this cannot be undone.' : `It becomes ${game.dex[form] ? nameOf(form) : 'something new'} at once, whatever its level.`}</small></span></button>)}
      {m.graduated && <p className="lead24">{lv >= MAX_LEVEL ? "Reached the level cap." : "Graduated. Battles still earn XP at half rate."}</p>}
      {!m.graduated && <Goal name={`Graduation at Lv ${end}`} have={lv} need={end} how={partner ? undefined : `Trips take it to Lv ${end - 1}. The last level it reaches as your partner.`} />}
      {candyFor(game, m) && <button type="button" className="use24" onClick={(e) => { const el = e.currentTarget; if (useItem('rare-candy', m.uid, 'candy')) { play('level'); react(el.querySelector('img'), el, 3) } }}><ItemIcon id="rare-candy" size={48} /><span><b>Rare Candy</b><small>One level up. You have {game.inv['rare-candy']}.</small></span></button>}
      {megas.map((f) => {
        const forged = m.megas?.includes(f)
        return (
          <section key={f} className={`mega24 ${forged ? 'has' : ''}`}>
            <span className="mega-art"><img src={still(f, m.shiny)} alt="" width={96} height={96} className={`pix ${forged || game.dex[f] ? '' : 'dim'}`} /><MegaStone mega={f} size={48} /></span>
            <div><h3>{megaStoneName(f)}</h3>{forged ? <><p>Forged, and yours for good. Use it once in any battle.</p>{partner && <button type="button" className="mini" onClick={() => { useItem('', m.uid, 'show', m.show === 'base' ? f : 'base'); play('click') }}>{m.show === 'base' ? 'Show it as a Mega' : 'Show its ordinary self'}</button>}</> : <ul>
              <li className={game.keyStone ? 'ok' : ''}>Key Stone</li><li className={facetsSet(m.facets?.[f]) === FACETS ? 'ok' : ''}>Facets <em>{facetsSet(m.facets?.[f])}/{FACETS}</em></li><li className={m.graduated ? 'ok' : ''}>Fully trained</li><li className={bondOf(m).level >= 5 ? 'ok' : ''}>Best friends</li></ul>}
              {!forged && <button type="button" className="mini" onClick={() => nav.open({ k: 'room', id: 'forge' })}>To the Forge</button>}</div>
          </section>
        )
      })}
      {into.length === 0 && megas.length === 0 && r.gm && <p className="note24">It has a Gigantamax form, seen on a Max day.</p>}
    </>
  )
}
const Goal = ({ name, have, need, how }: { name: string; have: number; need: number; how?: string }) => (
  <div className="goal24"><b>{name}</b><em>{have}/{need}</em><i><u style={{ width: `${Math.min(100, (have / need) * 100)}%` }} /></i>{how && <small>{how}</small>}</div>
)

function Story({ game, facts, m }: { game: Game; facts: DayFacts[]; m: Mon }) {
  const pages = useMemo(() => storyOf(game, facts, m), [game, m])
  const [all, setAll] = useState(false)
  const days = Math.max(1, Math.round((Date.parse(game.today.day) - Date.parse(m.from)) / 86400000))
  return (
    <>
      <div className="memory-cover"><img src={still(m.path[0] ?? m.form,m.shiny)} className="pix" alt="" width={96} height={96}/><div><small>From {fmtDay(m.from)}</small><p className="lead24">{days === 1 ? 'One day' : `${days} days`} together.</p></div></div>
      <ol className="story24">{(all ? pages : pages.slice(0, 12)).map((p, i) => <li key={i} className={p.big ? 'big-day' : ''}><ItemIcon id={p.icon} size={24} /><time>{fmtDay(p.day)}</time><p>{p.text}</p>{p.big && <img className="then pix" src={still(p.form, m.shiny)} alt={`As ${nameOf(p.form)}`} width={96} height={96} loading="lazy" />}</li>)}</ol>
      {!all && pages.length > 12 && <button type="button" className="mini wide" onClick={() => setAll(true)}>Read back to the start ({pages.length - 12} more)</button>}
    </>
  )
}
