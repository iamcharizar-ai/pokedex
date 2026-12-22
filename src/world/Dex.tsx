// The Dex: a field guide. The region's pages, each species on its own page with its family, where it lives, and how well you know it.
import { useEffect, useMemo, useRef, useState } from 'react'
import { nameOf, type Game, type Mon } from '../../core/fold.ts'
import { ROUTES } from '../../core/trips.ts'
import { SPECIES } from '../../core/species.ts'
import { biomeOfForm } from '../../core/places.ts'
import { GRADUATES_PER_REGION, REGIONS, levelOf } from '../../core/rules.ts'
import { LEGEND_KEYS, itemName } from '../../core/economy.ts'
import { useBoxes, fitOf } from '../Fit.tsx'
import { ItemIcon } from '../Item.tsx'
import { fmtDay, still } from '../lib/art.ts'
import { regionOf } from '../App.tsx'
import { play } from '../lib/sfx.ts'
import { typeColor } from '../screens/types.ts'
import { TypeSign, typesOf } from './bits.tsx'
import { nameFor } from './care.ts'
import { everyone } from './outing.ts'
import { Place, Stand } from './Place.tsx'
import type { Nav } from './Shell.tsx'

type Show = 'all' | 'own' | 'seen' | 'unseen' | 'shiny'
const SHOW: [Show, string][] = [['all', 'All'], ['own', 'Caught'], ['seen', 'Only seen'], ['unseen', 'Not met'], ['shiny', 'Shiny']]
const KEY = 'pokedex.dexshow.v1', no = (n: number) => String(n).padStart(3, '0')
const LIST = Object.entries(SPECIES).filter(([, r]) => !r.f).sort((a, b) => a[1].d - b[1].d)
const PARENT = new Map<string, string>(LIST.flatMap(([id, r]) => (r.e ?? []).map((x) => [x, id] as const)))
/** Its family, stage by stage, from whichever of them is asked about. */
export function familyOf(id: string): string[][] {
  let root = id; while (PARENT.has(root)) root = PARENT.get(root)!
  const out: string[][] = []; let row = [root]
  while (row.length && out.length < 4) { out.push(row); row = row.flatMap((f) => SPECIES[f].e ?? []) }
  return out
}
/** How well it is known: met, caught, its family complete, one fully trained. */
export function knownOf(g: Pick<Game, 'dex' | 'graduates'>, id: string): [string, boolean][] {
  return [['Met', Boolean(g.dex[id])], ['Caught', Boolean(g.dex[id]?.own)], ['Family complete', familyOf(id).flat().every((f) => g.dex[f]?.own)], ['Fully trained', g.graduates.some((m) => m.path.includes(id))]]
}

export function DexTab({ game, nav }: { game: Game; nav: Nav }) {
  const [region, setRegion] = useState(1), [open, setOpen] = useState<string | null>(null), [find, setFind] = useState('')
  const [show, setShowNow] = useState<Show>(() => { try { const v = localStorage.getItem(KEY); return SHOW.some(([s]) => s === v) ? (v as Show) : 'all' } catch { return 'all' } })
  const setShow = (v: Show) => { setShowNow(v); play('tap'); try { localStorage.setItem(KEY, v) } catch { /* only forgotten */ } }
  const boxes = useBoxes(), top = useRef<HTMLDivElement>(null)
  const count = useMemo(() => REGIONS.map((_, i) => { const l = LIST.filter(([id]) => regionOf(id) === i + 1); return { total: l.length, own: l.filter(([id]) => game.dex[id]?.own).length } }), [game.dex])
  const q = find.trim().toLowerCase().replace(/^#/, ''), here = count[region - 1], shut = region > game.regions
  const list = LIST.filter(([id, r]) => {
    const e = game.dex[id]
    // looking for something looks through every region; what has not been met is found by its number only
    if (q ? !(Number(q) === r.d || (e && (r.n.toLowerCase().includes(q) || typesOf(id).some((t) => t.toLowerCase().startsWith(q))))) : regionOf(id) !== region) return false
    return show === 'all' || (show === 'own' ? e?.own : show === 'seen' ? e && !e.own : show === 'shiny' ? e?.shiny : !e)
  })
  const turn = (i: number) => { setRegion(i); setFind(''); play('tap'); top.current?.scrollTo({ top: 0 }) }
  return (
    <div className="w-scroll dex24" ref={top}>
      <header className="dex-top">
        <button type="button" className="dex-turn" disabled={region === 1} onClick={() => turn(region - 1)} aria-label="The region before">‹</button>
        <div><h1>{REGIONS[region - 1]}</h1><i role="meter" aria-valuemin={0} aria-valuemax={here.total} aria-valuenow={here.own} aria-label="Caught here"><u style={{ width: `${here.total ? (here.own / here.total) * 100 : 0}%` }} /></i><small>{here.own} of {here.total} caught</small></div>
        <button type="button" className="dex-turn" disabled={region === REGIONS.length} onClick={() => turn(region + 1)} aria-label="The next region">›</button>
      </header>
      <div className="dex-find"><input type="search" value={find} onChange={(e) => setFind(e.target.value)} placeholder="Name, number or type" aria-label="Find in every region" /></div>
      <div className="dex-show" role="group" aria-label="Show" data-noswipe>{SHOW.map(([id, n]) => <button key={id} type="button" aria-pressed={show === id} onClick={() => setShow(id)}>{n}</button>)}</div>
      {shut && !q && <p className="dex-shut">Opens when the {REGIONS[region - 2]} league is beaten and {(region - 1) * GRADUATES_PER_REGION} Pokémon are fully trained. You have {game.graduates.length}.</p>}
      <div className="dex-grid">
        {list.map(([id, r]) => { const e = game.dex[id]; return (
          <button key={id} type="button" className={e?.own ? 'own' : e ? 'seen' : ''} onClick={() => { setOpen(id); play('tap') }} aria-label={`Number ${r.d}, ${e ? r.n : 'not met'}${e?.own ? ', caught' : e ? ', only seen' : ''}`}>
            <small>{no(r.d)}</small><img src={still(id, e?.shiny)} alt="" width={64} height={64} loading="lazy" decoding="async" className={`pix ${e ? '' : 'dim'}`} style={{ transform: fitOf(boxes?.[id], 64, 54) }} /><b>{e ? r.n : '???'}</b>{e?.shiny && <i aria-hidden>★</i>}
          </button>) })}
      </div>
      {list.length === 0 && <p className="dex-shut">{q ? 'Nothing you have met goes by that.' : 'Nobody here with this mark.'}</p>}
      {open && <Page key={open} game={game} id={open} nav={nav} onOpen={setOpen} onClose={() => setOpen(null)} />}
    </div>
  )
}

function Page({ game, id, nav, onOpen, onClose }: { game: Game; id: string; nav: Nav; onOpen: (id: string) => void; onClose: () => void }) {
  const r = SPECIES[id], e = game.dex[id], place = biomeOfForm(id), box = useRef<HTMLDivElement>(null), [form, setForm] = useState(id)
  const mine: Mon[] = everyone(game).filter((m) => m.form === id), key = Object.keys(LEGEND_KEYS).find((k) => LEGEND_KEYS[k].forms.includes(id))
  const at = LIST.findIndex(([x]) => x === id), go = (d: number) => { const n = LIST[at + d]; if (n) { play('tap'); onOpen(n[0]) } }
  const forms = [id, ...(r.m ?? []), ...(r.gm ? [r.gm] : [])], family = familyOf(id)
  useEffect(() => { box.current?.focus({ preventScroll: true }); const esc = (x: KeyboardEvent) => { if (x.key === 'Escape') onClose(); else if (x.key === 'ArrowRight') go(1); else if (x.key === 'ArrowLeft') go(-1) }; window.addEventListener('keydown', esc); return () => window.removeEventListener('keydown', esc) }, [])
  return (
    <div className="dexpage24" ref={box} role="dialog" aria-modal="true" aria-label={e ? r.n : `Number ${r.d}`} tabIndex={-1}>
      <div className="dexp-stage">
        <Place place={place} horizon={0.5} seed={id}>{(v) => <Stand key={form} className={e ? '' : 'unmet'} x={v.w * v.k * 0.5} y={v.h * v.k - 34} form={form} shiny={form === id && e?.shiny} size={Math.min(176, v.h * v.k * 0.58)} label={e ? nameOf(form) : 'Not met yet'} />}</Place>
        <header><button type="button" className="w-back" onClick={onClose} aria-label="Back to the list"><span aria-hidden>‹</span></button><div><h2>{e ? r.n : '???'}</h2><small>No. {no(r.d)}</small></div>{e && <span className="dexp-types">{typesOf(id).map((t) => <TypeSign key={t} t={t} />)}</span>}</header>
        <button type="button" className="mon-turn l" disabled={at === 0} onClick={() => go(-1)} aria-label="The one before">‹</button><button type="button" className="mon-turn r" disabled={at === LIST.length - 1} onClick={() => go(1)} aria-label="The next one">›</button>
      </div>
      <div className="dexp-page" style={{ ['--tc' as string]: typeColor(e ? r.t : 'Normal') }}>
        <ol className="known">{knownOf(game, id).map(([n, on]) => <li key={n} className={on ? 'on' : ''}><i aria-hidden>{on ? '✓' : ''}</i>{n}<span className="sr-only">{on ? ': yes' : ': not yet'}</span></li>)}</ol>
        <p className="lead24">{key && !e?.own ? <><ItemIcon id={key} size={24} /> Answers to the {itemName(key)}.</> : <>Lives around {ROUTES[place].name}{game.trips.open.includes(place) ? '.' : ', which you have not reached yet.'}</>}{e && <> First met {fmtDay(e.first)}{e.own ? e.own === e.first ? ', and caught that day.' : `, caught ${fmtDay(e.own)}.` : '.'}</>}</p>
        {family.length > 1 && <section><h3>Family</h3><div className="family">{family.map((row, i) => <div key={i} className={row.length > 2 ? 'many' : ''}>{row.map((f) => <button key={f} type="button" className={f === id ? 'on' : ''} disabled={f === id} onClick={() => { play('tap'); onOpen(f) }} aria-label={game.dex[f] ? nameOf(f) : 'Not met yet'}><img src={still(f)} alt="" width={72} height={72} className={`pix ${game.dex[f] ? '' : 'dim'}`} /><b>{game.dex[f] ? nameOf(f) : '?'}</b></button>)}</div>)}</div></section>}
        {forms.length > 1 && e && <section><h3>Forms</h3><div className="who24">{forms.map((f) => <button key={f} type="button" className={f === form ? 'on' : ''} aria-pressed={f === form} disabled={!game.dex[f]} onClick={() => { setForm(f); play('tap') }}><img src={still(f)} alt="" width={72} height={72} className={`pix ${game.dex[f] ? '' : 'dim'}`} /><b>{f === id ? 'Ordinary' : SPECIES[f].n.includes('Mega') ? SPECIES[f].n.replace(r.n, '').trim() || 'Mega' : 'Gigantamax'}</b></button>)}</div></section>}
        {mine.length > 0 && <section><h3>Yours</h3><div className="who24">{mine.map((m) => <button key={m.uid} type="button" onClick={() => nav.open({ k: 'mon', uid: m.uid })}><img src={still(m.form, m.shiny)} alt="" width={72} height={72} className="pix" /><b>{nameFor(m)}</b><small>Lv {levelOf(m.xp)}</small></button>)}</div></section>}
      </div>
    </div>
  )
}
