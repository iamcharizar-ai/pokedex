// The bag, opened: one pocket for each kind of thing, all of them sewn into the same cloth. Tap a thing to take it out and see what it is for.
import { BALL_SAYS } from './ball-words.ts'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { nameOf, type Game, type Mon } from '../../core/fold.ts'
import { ITEMS, itemName, LEGEND_KEYS } from '../../core/economy.ts'
import { GEAR, gearHelps, isGear } from '../../core/gear.ts'
import { LEAGUES } from '../../core/gyms.ts'
import { RUMOUR } from '../../core/quests.ts'
import { levelOf } from '../../core/rules.ts'
import { GymBadge } from '../App.tsx'
import { MegaStone, megaStoneName } from '../Ball.tsx'
import { ItemIcon } from '../Item.tsx'
import { bagCounts, forgedStones, perkOf, SCENE_MEADOW, STONE, stoneOrder } from '../Play.tsx'
import { badgeArt, badgeName, still } from '../lib/art.ts'
import { loadLayout, moveTo, reconcile, storeLayout } from '../lib/baglayout.ts'
import { useItemNews } from '../lib/newitems.ts'
import { play } from '../lib/sfx.ts'
import { tellNew, useItem } from '../lib/store.ts'
import { candyFor, gearOf, nameFor, stonesFor, treat } from './care.ts'
import { Ceremony, type Change } from './Evolve.tsx'
import { everyone } from './outing.ts'
import type { Nav } from './Shell.tsx'

const kindOf = (id: string) => ITEMS[id]?.kind
/** A scene is a place whose Pokemon come by the camp. How the camp looks is where you are camped. */
const sceneId = (id: string) => id === SCENE_MEADOW || kindOf(id) === 'theme'
const POCKETS: [string, (id: string) => boolean][] = [
  ['Balls', (id) => kindOf(id) === 'ball'], ['Berries', (id) => kindOf(id) === 'berry'], ['To hold', (id) => isGear(id)],
  ['To grow', (id) => kindOf(id) === 'evo' || id === 'rare-candy'], ['For the Forge', (id) => kindOf(id) === 'shard' || id === 'key-stone' || id === 'comet-shard'],
  ['To call one', (id) => id === 'full-incense' || id in LEGEND_KEYS], ['Mega Stones', (id) => id.startsWith(STONE)], ['Badges', (id) => id.startsWith('badge:')],
  ['Scenes', sceneId], ['Keepsakes', () => true],
]
const badgeAt = (id: string) => { const [l, i] = id.split(':').slice(1).map(Number); return { l, i, gym: LEAGUES[l].gyms[i] } }
export const thingName = (id: string): string => perkOf(id)?.name ?? (id.startsWith(STONE) ? megaStoneName(id.slice(STONE.length)) : id.startsWith('badge:') ? badgeName(badgeAt(id).gym) : itemName(id))
function Art({ id, size }: { id: string; size: 48 | 96 }): ReactNode {
  if (id.startsWith(STONE)) return <MegaStone mega={id.slice(STONE.length)} size={size} />
  if (id.startsWith('badge:')) { const b = badgeAt(id); return <GymBadge art={badgeArt(b.l, b.i)} on n={b.i + 1} size={size} title="" /> }
  return <ItemIcon id={perkOf(id)?.icon ?? id} size={size} />
}

export function BagTab({ game, nav }: { game: Game; nav: Nav }) {
  const counts = useMemo(() => bagCounts(game), [game]), news = useItemNews(counts, game.days.length > 0)
  const [open, setOpen] = useState<string | null>(null), [arrange, setArrange] = useState(false), [carry, setCarry] = useState<string | null>(null), [change, setChange] = useState<Change | null>(null)
  const pockets = useMemo(() => {
    const gear = gearOf(game).map((x) => x.id), loose = Object.keys(counts).filter((id) => !id.startsWith(STONE)), scenes = game.scenes && !loose.includes(SCENE_MEADOW) ? [SCENE_MEADOW] : []
    const left = new Set([...loose, ...gear, ...scenes, ...stoneOrder(forgedStones(game)).map((f) => STONE + f)])
    return POCKETS.map(([name, test]) => { const ids = [...left].filter(test); ids.forEach((id) => left.delete(id)); return [name, ids] as const }).filter(([, ids]) => ids.length > 0)
  }, [game, counts])
  const [query, setQuery] = useState('')
  const needle = arrange ? '' : query.trim().toLowerCase()
  const visible = needle ? pockets.map(([name, ids]) => [
    name, name.toLowerCase().includes(needle) ? ids : ids.filter(id => thingName(id).toLowerCase().includes(needle)),
  ] as const).filter(([, ids]) => ids.length) : pockets
  // where each thing lies is how you left it, on this device
  const [saved, setSaved] = useState(loadLayout), layout = useMemo(() => reconcile(saved, pockets.flatMap(([, ids]) => ids)), [saved, pockets])
  const place = (id: string, there: string) => { const next = moveTo(layout, id, layout.indexOf(there)); setSaved(next); storeLayout(next); setCarry(null); play('click') }
  const tap = (id: string, mates: readonly string[]) => {
    if (!arrange) { news.see(id); setOpen(id); play('tap'); return }
    if (carry && carry !== id && mates.includes(carry)) place(carry, id); else { setCarry(carry === id ? null : id); play('tap') }
  }
  return (
    <div className="w-scroll bag24">
      <header className="bag-top"><h1>Bag</h1><button type="button" className="mini" aria-pressed={arrange} onClick={() => { setArrange(!arrange); setCarry(null); play('tap') }}>{arrange ? 'Done' : 'Arrange'}</button><button type="button" className="mini to-mart" onClick={() => nav.open({ k: 'room', id: 'mart' })}><ItemIcon id="coin" size={24} />Mart</button></header>
      {arrange && <p className="bag-say">{carry ? 'Tap another in the same pocket to trade places.' : 'Tap the one to move.'}</p>}
      {!arrange && pockets.length > 0 && <div className="bag-find">
        <input type="search" aria-label="Find an item or pocket" placeholder="Find an item or pocket" value={query} onChange={e => setQuery(e.target.value)} />
        {query && <button type="button" onClick={() => setQuery('')} aria-label="Clear search">×</button>}
      </div>}
      {!visible.length && <p className="bag-say" role="status">{needle ? 'Nothing in your bag matches.' : 'Your pockets are empty.'}</p>}
      {visible.map(([name, ids]) => (
        <section key={name} className="pocket"><h2>{name}</h2>
          <div>{[...ids].sort((a, b) => layout.indexOf(a) - layout.indexOf(b)).map((id) => {
            const n = counts[id] ?? 0, by = isGear(id) ? everyone(game).find((m) => m.held === id) : undefined
            return (
              <button key={id} type="button" className={`thing ${carry === id ? 'carry' : ''}`} onClick={() => tap(id, ids)} aria-label={`${thingName(id)}${n > 1 ? `, ${n}` : ''}${by ? `, held by ${nameFor(by)}` : ''}${news.isNew(id) ? ', new' : ''}`}>
                <Art id={id} size={48} />{n > 1 && <b>{n}</b>}{by && <img className="pix by" src={still(by.form, by.shiny)} alt="" width={48} height={48} />}{news.isNew(id) && <u aria-hidden />}<span className="item-caption">{thingName(id)}</span>
              </button>
            )
          })}</div>
        </section>
      ))}
      {open && <Out key={open} game={game} id={open} n={counts[open] ?? 0} nav={nav} onClose={() => setOpen(null)} onChange={setChange} />}
      {change && <Ceremony change={change} onDone={() => setChange(null)} />}
    </div>
  )
}

/** A thing taken out: what it is, and everything it can be used for from here. */
function Out({ game, id, n, nav, onClose, onChange }: { game: Game; id: string; n: number; nav: Nav; onClose: () => void; onChange: (c: Change) => void }) {
  const box = useRef<HTMLDivElement>(null), kind = kindOf(id), all = everyone(game).sort((a, b) => b.xp - a.xp)
  const [pick, setPick] = useState<string | null>(null)
  useEffect(() => { const was = document.activeElement as HTMLElement | null; box.current?.focus(); const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }; window.addEventListener('keydown', esc); return () => { window.removeEventListener('keydown', esc); was?.focus?.({ preventScroll: true }) } }, [])
  // the last one used up: back to the bag
  useEffect(() => { if (n === 0 && !isGear(id) && !sceneId(id)) onClose() }, [n])
  const who = (mons: Mon[], note: (m: Mon) => string, act: (m: Mon) => void, none: string) => mons.length ? (
    <div className="who24">{mons.map((m) => <button key={m.uid} type="button" onClick={() => act(m)} aria-label={`${nameFor(m)}, ${note(m)}`}><img src={still(m.form, m.shiny)} alt="" width={72} height={72} className="pix" loading="lazy" /><b>{nameFor(m)}</b><small>{note(m)}</small></button>)}</div>
  ) : <p className="muted24">{none}</p>
  const call = (what: 'wish', forms: string[]) => game.wish.chosen ? <p className="muted24">{nameOf(game.wish.chosen)} is already on its way.</p> : (
    <><div className="who24">{forms.map((f, i) => <button key={f + i} type="button" className={pick === f ? 'on' : ''} aria-pressed={pick === f} onClick={() => { setPick(f); play('tap') }}><img src={still(f)} alt="" width={72} height={72} className={`pix ${game.dex[f] ? '' : 'dim'}`} /><b>{game.dex[f] ? nameOf(f) : '?'}</b><small>{game.dex[f]?.own ? 'Caught' : 'Not caught'}</small></button>)}</div>
      <button type="button" className="big b-red" disabled={!pick} onClick={() => { if (pick && useItem(id, '', what, pick)) { play('collect'); onClose() } }}><b>Call it</b><small>It comes to the camp next. This uses one up.</small></button></>
  )
  const holder = isGear(id) ? all.find((m) => m.held === id) : undefined
  const use = (): ReactNode => {
    if (kind === 'berry') return who(all.map((m) => ({ m, t: treat(game, m, id) })).filter((x) => x.t.hearts > 0).sort((a, b) => Number(b.t.likes) - Number(a.t.likes)).map((x) => x.m), (m) => { const t = treat(game, m, id); return `+${t.hearts} ♥${t.likes ? ' likes it' : ''}` }, (m) => { if (useItem(id, m.uid, 'feed')) play('feed') }, 'Everyone is your best friend already.')
    if (isGear(id)) return <>{holder && <button type="button" className="mini wide" onClick={() => { useItem('', holder.uid, 'equip', ''); play('click') }}>Take it back from {nameFor(holder)}</button>}{who(all.filter((m) => m.uid !== holder?.uid && gearHelps(id, m.form, Boolean(m.graduated))), (m) => m.held ? `has ${itemName(m.held)}` : `Lv ${levelOf(m.xp)}`, (m) => { if (useItem('', m.uid, 'equip', id)) { play('collect'); onClose() } }, 'Nobody could use it now.')}</>
    if (id === 'rare-candy') return who(all.filter((m) => candyFor(game, m)), (m) => `Lv ${levelOf(m.xp)}`, (m) => { if (useItem(id, m.uid, 'candy')) play('level') }, 'Everyone is fully trained.')
    if (kind === 'evo') return who(all.filter((m) => stonesFor(game, m).some((x) => x.item === id)), (m) => { const f = stonesFor(game, m).find((x) => x.item === id)!.form; return `into ${game.dex[f] ? nameOf(f) : '?'}` }, (m) => { if (pick !== m.uid) { setPick(m.uid); play('tap') } }, 'Nobody in storage changes with this stone.')
    if (id === 'full-incense') return call('wish', game.wish.options[id] ?? [])
    if (id in LEGEND_KEYS) return <button type="button" className="big b-crystal" onClick={() => { onClose(); nav.open({ k: 'room', id: 'quests' }) }}><b>Follow the rumour</b></button>
    if (kind === 'shard' || id === 'key-stone' || id.startsWith(STONE)) return <button type="button" className="mini wide" onClick={() => nav.open({ k: 'room', id: 'forge' })}>To the Forge</button>
    if (kind === 'egg') return <button type="button" className="mini wide" onClick={() => nav.open({ k: 'room', id: 'nursery' })}>To the Nursery</button>
    return null
  }
  const chosen = kind === 'evo' && pick ? all.find((m) => m.uid === pick) : undefined, into = chosen && stonesFor(game, chosen).find((x) => x.item === id)?.form
  const words = BALL_SAYS[id] ?? perkOf(id)?.text ?? (id.startsWith(STONE) ? `Forged for ${(forgedStones(game)[id.slice(STONE.length)] ?? []).map(nameFor).join(' and ')}, and kept for good.` : id.startsWith('badge:') ? `Won from ${badgeAt(id).gym.name}, ${LEAGUES[badgeAt(id).l].name}.` : isGear(id) ? GEAR[id].battle : id in LEGEND_KEYS ? RUMOUR[id] : sceneId(id) ? `Pokémon of the ${thingName(id)} can come by your camp.` : kind === 'evo' ? 'Evolves one in storage at once, whatever its level.' : ITEMS[id]?.text)
  return (
    <div className="out-back" onClick={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <div className="out24" ref={box} role="dialog" aria-modal="true" aria-label={thingName(id)} tabIndex={-1}>
        <header><Art id={id} size={96} /><div><h2>{thingName(id)}</h2>{n > 1 && <small>You have {n}</small>}</div><button type="button" className="x24" onClick={onClose} aria-label="Put it back">✕</button></header>
        <p>{words}</p>
        {isGear(id) && <p className="muted24">Held by your partner, all day: {ITEMS[id].text.replace(/^Hold: /, '')}</p>}
        {use()}
        {chosen && into && <button type="button" className="big b-crystal" onClick={() => { const c: Change = { from: chosen.form, to: into, shiny: chosen.shiny, lv: levelOf(chosen.xp), name: nameFor(chosen), first: !game.dex[into]?.own }; if (useItem(id, chosen.uid, 'evolve', into)) { tellNew(game, ['itemevo']); onClose(); onChange(c) } }}><b>Evolve {nameFor(chosen)}</b><small>The stone is used up. This cannot be undone.</small></button>}
      </div>
    </div>
  )
}
