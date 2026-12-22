// The Forge: a room with one unfinished stone in it. The stone hangs over the altar, its Pokemon behind it, and what is missing can be seen to be missing.
// Each shard you set becomes a third of the stone, there and then, and is still there tomorrow; when all three are in, the Key Stone finishes it.
//
// What is true lives in the ledger (core/facets.ts): a facet is written before its shard leaves the shelf, the forging before the light begins. The show
// (show.ts) only plays it, so closing the app in the middle costs nothing but the ending.
import { mine } from '../../lib/mine.ts'
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { COMET_SHARD, FORGE_COINS, itemName, MARKS, MARK_TAGS } from '../../../core/economy.ts'
import { emptyFacets, facetKey, facetsFull, FACETS } from '../../../core/facets.ts'
import { nameOf, type Game, type Mon } from '../../../core/fold.ts'
import { graduateAt, HEART_CAP, levelOf } from '../../../core/rules.ts'
import { SPECIES } from '../../../core/species.ts'
import { recipeOf } from '../../../core/v23.ts'
import { KeyStone, megaStoneName } from '../../Ball.tsx'
import { ItemIcon } from '../../Item.tsx'
import { fmtDay } from '../../lib/art.ts'
import { MEGASTONE_ART } from '../../lib/megastone-art.ts'
import { play } from '../../lib/sfx.ts'
import { tellNew, useItem } from '../../lib/store.ts'
import { told } from '../../lib/told.ts'
import { shardHex } from '../../screens/forge/look.ts'
import { typeColor } from '../../screens/types.ts'
import { flushSync } from 'react-dom'
import { TopLine } from '../bits.tsx'
import { called } from '../outing.ts'
import { Figure } from '../Place.tsx'
import type { Nav } from '../Shell.tsx'
import { paintChamber } from './chamber.ts'
import { Show } from './show.ts'
import { paintStone, SIDE, stoneArt, type Look, type StoneArt } from './stone.ts'

interface Slot { m: Mon; mega: string }
const PIN = 'pokedex.forge.target'
const keyOf = (s: Slot): string => `${s.m.uid}:${s.mega}`
const SKILL: Record<string, string> = { code: 'Code', fitness: 'Gym', guitar: 'Guitar', arbor: 'Arbor' }
/** The altar as sprites/forge/altar.json has it: its three wells and its middle, as shares of the picture. */
const WELLS: [number, number][] = [[0.5, 0.174], [0.736, 0.59], [0.266, 0.59]], MIDDLE: [number, number] = [0.501, 0.469]
const reduced = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches

const slotsOf = (g: Game): Slot[] => {
  const seen = new Set<string>()
  return [g.partner, ...g.graduates, ...g.queue].flatMap((m) => (seen.has(m.uid) ? [] : (seen.add(m.uid), (SPECIES[m.form]?.m ?? []).map((mega) => ({ m, mega })))))
}
const made = (s: Slot): boolean => Boolean(s.m.megas?.includes(s.mega))
const setIn = (s: Slot): (string | null)[] => (s.m.facets?.[s.mega] ?? emptyFacets()).map((f) => f?.kind ?? null)
const hearts = (m: Mon): number => Math.min(HEART_CAP, (m.together ?? 0) + (m.fed ?? 0))
interface Need { icon: string; name: string; ok: boolean; say: string }
const needsOf = (g: Game, m: Mon): Need[] => [
  { icon: 'key-stone', name: 'Key Stone', ok: Boolean(g.keyStone), say: 'Any one pillar, seven days running, brings the Key Stone.' },
  { icon: 'rare-candy', name: m.graduated ? 'Trained' : `Lv ${levelOf(m.xp)}/${graduateAt(SPECIES[m.base]?.x ?? 1)}`, ok: Boolean(m.graduated), say: `${nameOf(m.form)} has to be fully trained: trips teach it, and it finishes as your partner.` },
  { icon: 'soothe-bell', name: `${hearts(m)}/${HEART_CAP} ♥`, ok: hearts(m) >= HEART_CAP, say: `${nameOf(m.form)} has to be your Best Friend: ${HEART_CAP - hearts(m)} hearts to go. Berries, wins and days together.` },
  { icon: 'coin', name: FORGE_COINS.toLocaleString('en-IN'), ok: g.wallet.coins >= FORGE_COINS, say: `The Forge asks ${FORGE_COINS.toLocaleString('en-IN')} coins; you have ${Math.floor(g.wallet.coins).toLocaleString('en-IN')}.` },
]

/** The stone's art, once it has been read. */
function useArt(mega: string | undefined): StoneArt | null {
  const [got, set] = useState<{ mega: string; art: StoneArt } | null>(null)
  useEffect(() => { if (!mega) return; let live = true; void stoneArt(mega, typeColor, (m) => MEGASTONE_ART.has(m)).then((art) => { if (live) set({ mega, art }) }); return () => { live = false } }, [mega])
  return got && got.mega === mega ? got.art : null
}
function Stone({ art, look, px }: { art: StoneArt | null; look: Look; px: number }) {
  const ref = useRef<HTMLCanvasElement>(null), id = JSON.stringify(look)
  useLayoutEffect(() => { const g = ref.current?.getContext('2d'); if (g && art) paintStone(g, art, look) }, [art, id])
  return <canvas ref={ref} width={SIDE} height={SIDE} className="fg-px" style={{ width: SIDE * px, height: SIDE * px }} aria-hidden />
}
function OnShelf({ s, on, busy, hide, onPick }: { s: Slot; on: boolean; busy: boolean; /** a facet still on its way to the pedestal */ hide: number | null; onPick: () => void }) {
  const art = useArt(s.mega), set = setIn(s).map((k, i) => (i === hide ? null : k)), n = set.filter(Boolean).length, done = made(s)
  return (
    <button type="button" role="radio" aria-checked={on} disabled={busy} className={`fg-item ${on ? 'on' : ''} ${done ? 'made' : ''}`} onClick={onPick} aria-label={`${megaStoneName(s.mega)}, for ${nameOf(s.m.form)}: ${done ? 'forged' : `${n} of ${FACETS} facets`}`}>
      <Stone art={art} look={{ set: set.map((k) => (k ? shardHex(k) : null)), want: recipeOf(s.mega).map(shardHex), whole: done }} px={3} />
      <small>{called(s.m, nameOf(s.m.form))}{/x$/.test(s.mega) ? ' X' : /mega-?y$/.test(s.mega) ? ' Y' : ''}</small>
    </button>
  )
}

export function Workshop({ game, nav }: { game: Game; nav: Nav }) {
  const slots = useMemo(() => {
    // what can be finished or is under way first, then the rest, then the forged
    const rank = (s: Slot): number => (made(s) ? 9 : 4 - setIn(s).filter(Boolean).length - (s.m.graduated ? 1 : 0))
    return slotsOf(game).map((s, i) => [s, i] as const).sort((a, b) => rank(a[0]) - rank(b[0]) || a[1] - b[1]).map(([s]) => s)
  }, [game])
  const [pick, setPick] = useState<string | null>(() => { try { return localStorage.getItem(mine(PIN)) } catch { return null } })
  // the order of the shelf changes as stones fill; what is on the pedestal does not
  const now = slots.find((s) => keyOf(s) === pick) ?? slots.find((s) => !made(s)) ?? slots[0] ?? null
  /** a facet on its way: in the ledger already, not yet in the picture */
  // The last glint finishes after the facet appears. Keep input locked until then.
  const [settling, setSettling] = useState(false)
  const [flying, setFlying] = useState<number | null>(null)
  const [stage, setStage] = useState<'bench' | 'key' | 'run' | 'done'>('bench')
  const [focus, setFocus] = useState<number | null>(null), [said, setSaid] = useState<string | null>(null)
  /** what the forging was of: the game has moved on by the time it is seen */
  const [run, setRun] = useState<{ s: Slot; kinds: string[] } | null>(null)
  const sel = run?.s ?? now, art = useArt(sel?.mega)
  const refs = { root: useRef<HTMLDivElement>(null), wall: useRef<HTMLCanvasElement>(null), glow: useRef<HTMLCanvasElement>(null), sparks: useRef<HTMLCanvasElement>(null), air: useRef<HTMLCanvasElement>(null), centre: useRef<HTMLElement>(null), stone: useRef<HTMLDivElement>(null), mon: useRef<HTMLDivElement>(null), pale: useRef<HTMLDivElement>(null), mega: useRef<HTMLDivElement>(null), key: useRef<HTMLButtonElement>(null), beam: useRef<HTMLElement>(null), dark: useRef<HTMLDivElement>(null), flash: useRef<HTMLDivElement>(null), shard: useRef<HTMLDivElement>(null) }
  const wells = useRef<(HTMLElement | null)[]>([]), slotEls = useRef<(HTMLButtonElement | null)[]>([]), show = useRef<Show | null>(null)
  const [[w, h], setSize] = useState<[number, number]>([0, 0])
  useLayoutEffect(() => {
    const el = refs.root.current
    if (!el) return
    const read = () => { setSize([el.clientWidth, el.clientHeight]); show.current?.resize() }
    read()
    const ro = new ResizeObserver(read)
    ro.observe(el)
    const r = refs
    show.current = new Show({ root: el, glow: r.glow.current!, sparks: r.sparks.current!, air: r.air.current!, wells: wells.current, centre: r.centre.current!, stone: r.stone.current!, get mon() { return r.mon.current }, get pale() { return r.pale.current }, get mega() { return r.mega.current }, key: r.key.current!, beam: r.beam.current!, dark: r.dark.current!, flash: r.flash.current!, shard: r.shard.current! }, reduced())
    return () => { ro.disconnect(); show.current?.destroy(); show.current = null }
  }, [])

  const whole = sel ? made(sel) && !run : false
  const kinds = run ? run.kinds : sel ? setIn(sel) : emptyFacets().map(() => null)
  const recipe = sel ? recipeOf(sel.mega) : [], shown = kinds.map((k, i) => (i === flying ? null : k))
  const type = SPECIES[sel?.m.form ?? '']?.t, hue = typeColor(type)
  // everything in the room is sized from the room: the Pokemon at the back, the stone in front of it, the altar under the stone
  const px = Math.max(2, Math.min(8, Math.round(Math.min(w * 0.24, h * 0.21) / 14))), altar = Math.round(Math.min(w * 0.94, h * 0.78)), monSize = Math.round(Math.min(w * 0.58, h * 0.44))
  const flat = 0.5, altarY = h - altar * flat * 0.5 - 8, stoneY = Math.max(px * 11, altarY - altar * flat * 0.06 - px * 7.5)
  useEffect(() => { const g = refs.wall.current?.getContext('2d'); if (g && w && h) paintChamber(g, Math.ceil(w / 3), Math.ceil(h / 3), hue) }, [w, h, hue])
  useEffect(() => { if (stage !== 'run') show.current?.stone(whole || stage === 'done' ? [null, null, null] : kinds, type ?? '', hue) }, [sel && keyOf(sel), kinds.join(), whole, stage, hue])

  const first = shown.findIndex((k) => k === null), at = focus !== null ? focus : first
  const have = (kind: string): number => game.inv[kind] ?? 0
  const wantHere = at >= 0 ? recipe[at] : undefined, setHere = at >= 0 ? kinds[at] : null
  const use = !wantHere || setHere ? null : have(wantHere) > 0 ? wantHere : have(COMET_SHARD) > 0 ? COMET_SHARD : null
  const full = flying === null && sel ? facetsFull(sel.m.facets?.[sel.mega]) : false, needs = sel ? needsOf(game, sel.m) : [], short = needs.find((n) => !n.ok)
  const busy = settling || flying !== null || stage === 'run' || stage === 'key'
  const source = (kind: string): string => {
    const tag = MARK_TAGS.find((t) => MARKS[t].shard === kind), t = tag && game.tracks[tag]
    return tag && t ? `${SKILL[tag]} track, ${t.pips} of ${t.of}` : 'A month reviewed in Life OS'
  }
  const choose = (s: Slot) => { play('tap'); setPick(keyOf(s)); setFocus(null); setSaid(null); setStage('bench'); try { if (!made(s)) localStorage.setItem(mine(PIN), keyOf(s)) } catch { /* it is asked again next time */ } }

  const place = (i: number, kind: string) => {
    if (!sel || !art || busy || show.current?.busy) return
    const from = slotEls.current[i]
    // written first. Refused (used on another device, or the place is taken): nothing moves, and it says so
    if (!from || !useItem(kind, sel.m.uid, 'facet', facetKey(sel.mega, i))) { setSaid('That shard is not in your Bag any more.'); return }
    setSaid(null)
    setSettling(true)
    setFlying(i)
    const last = kinds.every((k, j) => j === i || k !== null)
    show.current!.land24({ from, f: i, kind, last, art, px, landed: () => flushSync(() => setFlying(null)), done: () => { setFocus(null); setSettling(false) } })
  }
  const takeBack = (i: number) => { if (!sel || busy) return; if (useItem('', sel.m.uid, 'unfacet', facetKey(sel.mega, i))) { play('click'); setFocus(i); setSaid(null) } }
  const begin = useCallback((s: Slot, k: string[]) => {
    setRun({ s, kinds: k })
    setStage('run')
    delete refs.root.current!.dataset.whole
    requestAnimationFrame(() => show.current?.start(k, () => { flushSync(() => setStage('done')); delete refs.root.current?.dataset.whole }))
  }, [])
  const forge = () => {
    if (!sel || stage !== 'key') return
    const k = kinds.filter((x): x is string => x !== null)
    told.add(`mega:${sel.mega}`) // this is the telling: nothing tells it again
    if (!useItem('', sel.m.uid, 'forge', sel.mega)) { told.delete(`mega:${sel.mega}`); setStage('bench'); setSaid('The Forge would not light. Look at what it still needs.'); return }
    tellNew(game, ['mega'])
    begin(sel, k)
  }
  const again = () => { if (sel) begin(sel, sel.m.forged?.[sel.mega]?.parts.map((p) => p.kind) ?? recipe) }

  if (!sel) return (
    <div className="room forge24">
      <TopLine title="The Forge" sub="Nothing on the pedestal yet" onBack={nav.back} dark />
      <div className="fg-none"><ItemIcon id="key-stone" size={96} /><p>None of yours has a Mega form yet. Raise one that does, like Charizard, Gengar or Pidgeot, and its stone begins here.</p><button type="button" className="big b-amber" onClick={nav.back}><b>Back</b></button></div>
      <div hidden ref={refs.root} />
    </div>
  )
  const name = megaStoneName(sel.mega), who = called(sel.m, nameOf(sel.m.form)), record = sel.m.forged?.[sel.mega], count = shown.filter(Boolean).length
  const asMega = whole || stage === 'done'
  return (
    <div className={`room forge24 at-${stage}`} style={{ ['--tc' as string]: hue } as CSSProperties}>
      <TopLine title={name} sub={whole || stage === 'done' ? `${who}’s, for good` : `${count} of ${FACETS} facets`} onBack={nav.back} dark />
      <div className="fg-room" ref={refs.root} data-flat={reduced() || undefined}>
        <canvas ref={refs.wall} className="fg-wall" width={Math.max(1, Math.ceil(w / 3))} height={Math.max(1, Math.ceil(h / 3))} aria-hidden />
        <div className="fg-altar" style={{ width: altar, height: altar, left: w / 2, top: altarY, transform: `translate(-50%, -50%) scaleY(${flat})` }} aria-hidden>
          <img src="/sprites/forge/altar.png" alt="" draggable={false} />
          {WELLS.map(([x, y], i) => <i key={i} ref={(el) => { wells.current[i] = el }} className="fg-well" style={{ left: `${x * 100}%`, top: `${y * 100}%`, ['--wc' as string]: shown[i] ? shardHex(shown[i]) : 'transparent' } as CSSProperties} />)}
          <canvas ref={refs.glow} />
          <i ref={refs.centre} className="fg-mark" style={{ left: `${MIDDLE[0] * 100}%`, top: `${MIDDLE[1] * 100}%` }} />
        </div>
        <div className="fg-dark" ref={refs.dark} />
        <div className="fg-mon" style={{ left: w / 2, top: Math.max(monSize * 0.9, stoneY - px * 8.5 - 9) }} role="img" aria-label={asMega ? nameOf(sel.mega) : nameOf(sel.m.form)}>
          <div ref={refs.mon} style={{ opacity: asMega ? 0 : undefined }}><Figure form={sel.m.form} shiny={sel.m.shiny} size={monSize} /></div>
          <div ref={refs.pale} className="pale"><Figure form={sel.m.form} shiny={sel.m.shiny} size={monSize} still /></div>
          <div ref={refs.mega} className={asMega ? 'here' : 'away'}><Figure form={sel.mega} shiny={sel.m.shiny} size={Math.round(monSize * 1.08)} /></div>
        </div>
        <i className="fg-beam" ref={refs.beam} style={{ left: w / 2, bottom: h - altarY }} aria-hidden />
        <div className={`fg-stone ${full && !whole ? 'joined' : ''}`} ref={refs.stone} style={{ left: w / 2, top: stoneY }} role="img" aria-label={`${name}: ${whole ? 'forged' : `${count} of ${FACETS} facets set`}`}>
          <div className="part"><Stone art={art} look={{ set: shown.map((k) => (k ? shardHex(k) : null)), want: recipe.map(shardHex), whole: asMega }} px={px} /></div>
          <div className="all"><Stone art={art} look={{ set: [], want: [], whole: true }} px={px} /></div>
        </div>
        <button type="button" ref={refs.key} className="fg-key" style={{ left: w / 2, top: altarY - altar * flat * 0.03 }} disabled={stage !== 'key'} onClick={forge} aria-label="Set the Key Stone" tabIndex={stage === 'key' ? 0 : -1}><KeyStone size={48} /></button>
        <canvas ref={refs.sparks} className="fg-fx" aria-hidden /><canvas ref={refs.air} className="fg-fx" aria-hidden />
        <div className="fg-shard" ref={refs.shard} aria-hidden>{(flying !== null || use) && <ItemIcon id={(flying !== null ? kinds[flying] : null) ?? use ?? COMET_SHARD} size={24} />}</div>
        <div className="fg-flash" ref={refs.flash} />
        {stage === 'run' && <button type="button" className="fg-skip" onClick={() => show.current?.skip()}>Skip</button>}
      </div>
      <section className="fg-bench" inert={stage === 'run' || undefined}>
        {stage === 'done' ? (
          <div className="fg-say" role="status"><h2>{name}</h2><p>{nameOf(sel.m.form)} can Mega Evolve. The stone is {who}’s, and nothing takes it back.</p>
            <button type="button" className="big b-amber" onClick={() => nav.open({ k: 'mon', uid: sel.m.uid })}><b>See {who}</b></button>
            <button type="button" className="mini wide" onClick={() => { setPick(keyOf(sel)); setRun(null); setStage('bench') }}>Stay in the workshop</button></div>
        ) : stage === 'key' || stage === 'run' ? (
          <div className="fg-say"><h2>The Key Stone</h2><p>The three shards and {FORGE_COINS.toLocaleString('en-IN')} coins become {name}, and it is {who}’s for good.</p>
            <button type="button" className="big b-crystal" onClick={forge}><b>Set the Key Stone</b></button>
            <button type="button" className="mini wide" onClick={() => { play('tap'); setStage('bench') }}>Not yet</button></div>
        ) : whole ? (
          <div className="fg-say"><p>{record ? `Forged ${fmtDay(record.day)}, from ${record.parts.map((p) => itemName(p.kind).replace(/ Shard$/, '').toLowerCase()).join(', ')}. ` : ''}{game.megas.some((x) => x.uid === sel.m.uid && x.form === sel.mega) ? `${who} is a Mega today: double what it does in the party or the Lab.` : `${who} is a Mega on the days your streak puts this stone on the Momentum row.`}</p>
            <button type="button" className="big b-amber" onClick={() => nav.open({ k: 'mon', uid: sel.m.uid })}><b>See {who}</b></button>
            <button type="button" className="mini wide" onClick={again}>Watch the forging again</button>
            {(sel.m.megas?.length ?? 0) > 1 && <button type="button" className="mini wide" aria-pressed={sel.m.preferredMega === sel.mega} onClick={() => useItem('', sel.m.uid, 'attune', sel.m.preferredMega === sel.mega ? 'auto' : sel.mega)}>{sel.m.preferredMega === sel.mega ? 'Preferred form. Take turns instead' : 'Prefer this form'}</button>}</div>
        ) : (
          <>
            <div className="fg-slots" role="group" aria-label="The three shards it is made of">
              {recipe.map((kind, i) => {
                const k = shown[i], ready = !k && (have(kind) > 0 || have(COMET_SHARD) > 0)
                return (
                  <button key={i} type="button" ref={(el) => { slotEls.current[i] = el }} className={`fg-slot ${k ? 'set' : ready ? 'ready' : ''} ${at === i && !busy ? 'on' : ''}`} style={{ ['--sc' as string]: shardHex(k ?? kind) } as CSSProperties} disabled={busy} aria-pressed={at === i} onClick={() => { setFocus(i); setSaid(null); play('tap') }}
                    aria-label={`${itemName(k ?? kind)}: ${k ? 'set' : have(kind) > 0 ? `${have(kind)} in your Bag` : 'none in your Bag'}`}>
                    <ItemIcon id={k ?? kind} size={48} /><small><span className="fg-color">{itemName(k ?? kind).replace(/ Shard$/, '')} </span>{i === flying ? '…' : k ? 'Set' : have(kind) > 0 ? `×${have(kind)}` : have(COMET_SHARD) > 0 ? 'Comet' : 'None'}</small>
                  </button>
                )
              })}
            </div>
            <p className="fg-line" aria-live="polite">{said ?? (flying !== null ? '' : setHere && at >= 0 && flying === null ? `${itemName(setHere)}, set ${fmtDay(sel.m.facets![sel.mega][at]!.day)}. It can come back out until the stone is forged.` : full ? (short ? short.say : 'Three facets, one stone. Only the Key Stone is missing.') : wantHere ? (have(wantHere) > 0 ? 'You can take shards back until you forge the stone.' : `${itemName(wantHere)}: ${source(wantHere)}.${have(COMET_SHARD) > 0 ? ' A Comet fits any place.' : ''}`) : '')}</p>
            {full && focus === null ? <button type="button" className="big b-crystal" disabled={Boolean(short) || busy} onClick={() => { play('click'); setStage('key') }}><b>{short ? 'Not yet' : 'Light the forge'}</b></button>
              : setHere && flying === null ? <button type="button" className="big b-calm" disabled={busy} onClick={() => takeBack(at)}><b>Take it back</b></button>
                : <button type="button" className={`big ${use === COMET_SHARD ? 'b-blue' : 'b-amber'}`} disabled={!use || !art || busy} onClick={() => use && place(at, use)}><b>{flying !== null ? '…' : use ? `Set the ${itemName(use).replace(/ Shard$/, '')}` : 'No shard for it yet'}</b></button>}
            <ul className="fg-needs" aria-label="Needed to forge it">{needs.map((n) => <li key={n.icon} className={n.ok ? 'ok' : ''}>{n.ok ? <><ItemIcon id={n.icon} size={24} /><span>{n.name}</span></> :
                <button type="button" className="fg-missing" disabled={busy} aria-pressed={said === n.say} onClick={() => { play('tap'); setSaid(said === n.say ? null : n.say) }}><ItemIcon id={n.icon} size={24} /><span>{n.name}</span></button>}</li>)}</ul>
          </>
        )}
      </section>
      <div className="fg-shelf" role="radiogroup" aria-label="Your stones" inert={busy || stage === 'done' || undefined}>{slots.map((s) => <OnShelf key={keyOf(s)} s={s} on={keyOf(s) === keyOf(sel)} busy={busy} hide={keyOf(s) === keyOf(sel) ? flying : null} onPick={() => choose(s)} />)}</div>
    </div>
  )
}
