// The Forge: a room with one unfinished stone in it. The stone hangs over the altar, its Pokemon behind it, and what is missing can be seen to be missing.
// Each shard you set becomes a third of the stone, there and then, and is still there tomorrow; when all three are in, the Key Stone finishes it. What cannot be
// done yet lies on the bench as a tag or two, each a way to the next shard (sources.ts), and each leads there.
//
// What is true lives in the ledger (core/facets.ts): a facet is written before its shard leaves the tray, the forging before the light begins. The show
// (show.ts) only plays it, so closing the app in the middle costs nothing but the ending.
import { mine } from '../../lib/mine.ts'
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent as Press } from 'react'
import { COMET_SHARD, FORGE_COINS, itemName } from '../../../core/economy.ts'
import { emptyFacets, facetKey, facetsFull, FACETS } from '../../../core/facets.ts'
import { nameOf, type Game } from '../../../core/fold.ts'
import { SPECIES } from '../../../core/species.ts'
import { recipeOf } from '../../../core/v23.ts'
import { KeyStone, megaStoneName } from '../../Ball.tsx'
import { ItemIcon } from '../../Item.tsx'
import { fmtDay, still } from '../../lib/art.ts'
import { MEGASTONE_ART } from '../../lib/megastone-art.ts'
import { play } from '../../lib/sfx.ts'
import { LIFEOS_URL, tellNew, useItem } from '../../lib/store.ts'
import { told } from '../../lib/told.ts'
import { shardHex } from '../../screens/forge/look.ts'
import { typeColor } from '../../screens/types.ts'
import { flushSync } from 'react-dom'
import { TopLine } from '../bits.tsx'
import { called } from '../outing.ts'
import { Figure } from '../Place.tsx'
import type { Nav } from '../Shell.tsx'
import { paintChamber } from './chamber.ts'
import { setGoal, useGoalKey } from './goal.ts'
import { Show } from './show.ts'
import { growStep, keyOf, made, needsOf, slotsOf, waysTo, type Go, type Slot, type Step } from './sources.ts'
import { paintStone, SIDE, stoneArt, type Look, type StoneArt } from './stone.ts'

const PIN = 'pokedex.forge.target'
/** The altar as sprites/forge/altar.json has it: its three wells and its middle, as shares of the picture. */
const WELLS: [number, number][] = [[0.5, 0.174], [0.736, 0.59], [0.266, 0.59]], MIDDLE: [number, number] = [0.501, 0.469]
const reduced = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches
const setIn = (s: Slot): (string | null)[] => (s.m.facets?.[s.mega] ?? emptyFacets()).map((f) => f?.kind ?? null)
const colour = (kind: string): string => itemName(kind).replace(/ Shard$/, '')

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
/** The pennant of the stone being worked towards. */
const Flag = ({ on, size = 22 }: { on: boolean; size?: number }) => <svg className="fg-flag" width={size} height={size} viewBox="0 0 11 11" shapeRendering="crispEdges" aria-hidden><path d="M2 0h1v11H2z" fill="#c68d4d" /><path d="M2 0h1v1H2zM1 10h3v1H1z" fill="#ffe09a" /><path d="M3 1h6v1h1v1H9v1H8v1h1v1h1v1H3z" fill={on ? '#ff5a4a' : '#6a5a78'} /><path d="M3 1h6v1H3z" fill={on ? '#ffa07a' : '#8d7c9c'} /></svg>
function OnShelf({ s, n: place, on, busy, hide, goal, onPick }: { s: Slot; /** how-many-th along */ n: number; on: boolean; busy: boolean; /** a facet still on its way to the pedestal */ hide: number | null; goal: boolean; onPick: () => void }) {
  const art = useArt(s.mega), set = setIn(s).map((k, i) => (i === hide ? null : k)), n = set.filter(Boolean).length, done = made(s), el = useRef<HTMLButtonElement>(null)
  useEffect(() => { if (on) el.current?.scrollIntoView({ block: 'nearest', inline: 'nearest' }) }, [on, place])
  return (
    <button ref={el} type="button" role="radio" aria-checked={on} disabled={busy} className={`fg-item ${on ? 'on' : ''} ${done ? 'made' : ''}`} onClick={onPick} aria-label={`${megaStoneName(s.mega)}, for ${nameOf(s.m.form)}: ${done ? 'forged' : `${n} of ${FACETS} facets`}${goal ? ', the one you work towards' : ''}`}>
      <Stone art={art} look={{ set: set.map((k) => (k ? shardHex(k) : null)), want: recipeOf(s.mega).map(shardHex), whole: done }} px={3} />
      <small>{s.later ? nameOf(s.later) : called(s.m, nameOf(s.m.form))}{/x$/.test(s.mega) ? ' X' : /mega-?y$/.test(s.mega) ? ' Y' : ''}</small>
      {goal && <Flag on size={22} />}
    </button>
  )
}
/** A thing to do next, on a tag of its own: what it is, how far along, and what it pays. A tap goes there. */
function Tag({ s, gives, onGo }: { s: Step; gives?: string; onGo: (go: Go) => void }) {
  return (
    <button type="button" className="fg-tag" onClick={() => onGo(s.go)}>
      <span className="fg-tag-i">{s.mon ? <img src={still(s.mon)} alt="" width={96} height={96} className="pix" draggable={false} /> : <ItemIcon id={s.icon} size={48} />}{gives && gives !== s.icon && <ItemIcon id={gives} size={24} className="fg-pays" />}</span>
      <span className="fg-tag-t"><b>{s.what}</b><small>{s.how}</small>
        {s.of > 1 && (s.of <= 10 ? <span className="fg-beads" aria-hidden>{Array.from({ length: s.of }, (_, i) => <i key={i} className={i < s.have ? 'on' : ''} />)}</span> : <span className="fg-fill" aria-hidden><i style={{ width: `${Math.round((s.have / s.of) * 100)}%` }} /></span>)}</span>
    </button>
  )
}

export function Workshop({ game, nav }: { game: Game; nav: Nav }) {
  const any = useMemo(() => slotsOf(game).length > 0, [game])
  return any ? <Room game={game} nav={nav} /> : <Cold nav={nav} />
}
/** Nobody here will ever have a Mega: the room as it waits, and who to look for. */
function Cold({ nav }: { nav: Nav }) {
  const ref = useRef<HTMLCanvasElement>(null), root = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => { const c = ref.current, r = root.current, g = c?.getContext('2d'); if (c && r && g) { c.width = Math.ceil(r.clientWidth / 3); c.height = Math.ceil(r.clientHeight / 3); paintChamber(g, c.width, c.height, '#8a7cc8', { panes: [null, null, null], level: 0 }) } }, [])
  return (
    <div className="room forge24">
      <TopLine title="The Forge" onBack={nav.back} dark />
      <div className="fg-room" ref={root}><canvas ref={ref} className="fg-wall" aria-hidden /><div className="fg-cold" aria-hidden><img src="/sprites/forge/altar.png" alt="" /></div></div>
      <section className="fg-bench fg-say"><h2>The fire is waiting</h2><p>Some Pokémon have a second shape, and its stone is made here. Charizard, Gengar and Pidgeot are three of them. Bring one home.</p><button type="button" className="big b-amber" onClick={() => nav.go('dex')}><b>Look in the Dex</b></button></section>
    </div>
  )
}

function Room({ game, nav }: { game: Game; nav: Nav }) {
  const slots = useMemo(() => {
    // what can be finished or is under way first, then the rest, then the forged
    const rank = (s: Slot): number => (made(s) ? 9 : 4 - setIn(s).filter(Boolean).length - (s.m.graduated ? 1 : 0))
    return slotsOf(game).map((s, i) => [s, i] as const).sort((a, b) => rank(a[0]) - rank(b[0]) || a[1] - b[1]).map(([s]) => s)
  }, [game])
  const goal = useGoalKey()
  // it opens on the stone being worked towards, then on the one looked at last
  const [pick, setPick] = useState<string | null>(() => { if (goal && slots.some((s) => keyOf(s) === goal && !made(s))) return goal; try { return localStorage.getItem(mine(PIN)) } catch { return null } })
  // the order of the shelf changes as stones fill; what is on the pedestal does not
  const now = slots.find((s) => keyOf(s) === pick) ?? slots.find((s) => !made(s)) ?? slots[0]
  // The last glint finishes after the facet appears. Keep input locked until then.
  const [settling, setSettling] = useState(false)
  /** a facet on its way: in the ledger already, not yet in the picture */
  const [flying, setFlying] = useState<number | null>(null)
  /** a shard out of the tray: in the hand, or on its way back to it */
  const [away, setAway] = useState<{ i: number; kind: string } | null>(null)
  const [stage, setStage] = useState<'bench' | 'key' | 'run' | 'done'>('bench')
  const [focus, setFocus] = useState<number | null>(null), [said, setSaid] = useState<string | null>(null), [asked, setAsked] = useState<string | null>(null)
  /** what the forging was of: the game has moved on by the time it is seen */
  const [run, setRun] = useState<{ s: Slot; kinds: string[] } | null>(null)
  const sel = run?.s ?? now, art = useArt(sel.mega)
  const refs = { outer: useRef<HTMLDivElement>(null), root: useRef<HTMLDivElement>(null), cam: useRef<HTMLDivElement>(null), wall: useRef<HTMLCanvasElement>(null), old: useRef<HTMLCanvasElement>(null), lamps: useRef<HTMLCanvasElement>(null), glow: useRef<HTMLCanvasElement>(null), sparks: useRef<HTMLCanvasElement>(null), air: useRef<HTMLCanvasElement>(null), centre: useRef<HTMLElement>(null), stone: useRef<HTMLDivElement>(null), mon: useRef<HTMLDivElement>(null), mega: useRef<HTMLDivElement>(null), key: useRef<HTMLButtonElement>(null), beam: useRef<HTMLElement>(null), dark: useRef<HTMLDivElement>(null), bloom: useRef<HTMLDivElement>(null), shard: useRef<HTMLDivElement>(null) }
  const wells = useRef<(HTMLElement | null)[]>([]), slotEls = useRef<(HTMLButtonElement | null)[]>([]), show = useRef<Show | null>(null), dragged = useRef(false)
  const [[w, h], setSize] = useState<[number, number]>([0, 0])
  useLayoutEffect(() => {
    const el = refs.root.current
    if (!el) return
    const read = () => { setSize([el.clientWidth, el.clientHeight]); show.current?.resize() }
    read()
    const ro = new ResizeObserver(read)
    ro.observe(el)
    const r = refs
    show.current = new Show({ outer: r.outer.current!, root: el, cam: r.cam.current!, lamps: r.lamps.current!, glow: r.glow.current!, sparks: r.sparks.current!, air: r.air.current!, wells: wells.current, centre: r.centre.current!, stone: r.stone.current!, get mon() { return r.mon.current }, get mega() { return r.mega.current }, key: r.key.current!, beam: r.beam.current!, dark: r.dark.current!, bloom: r.bloom.current!, shard: r.shard.current! }, reduced())
    return () => { ro.disconnect(); show.current?.destroy(); show.current = null }
  }, [])

  const whole = made(sel) && !run, asMega = whole || stage === 'done'
  const kinds = run ? run.kinds : setIn(sel)
  const recipe = recipeOf(sel.mega), shown = kinds.map((k, i) => (i === flying ? null : k)), count = shown.filter(Boolean).length, level = asMega ? 4 : count
  const type = SPECIES[sel.later ?? sel.m.form]?.t, hue = typeColor(type)
  // everything in the room is sized from the room: the Pokemon at the back, the stone in front of it, the altar under the stone
  const px = Math.max(3, Math.min(9, Math.round(Math.min(w * 0.25, h * 0.23) / 14))), altar = Math.round(Math.min(w * 0.92, h * 0.76)), monSize = Math.round(Math.min(w * 0.62, h * 0.5) * (reduced() ? 0.78 : 1)) // the still picture has no room round it, as the moving one has
  const flat = 0.5, altarY = h - altar * flat * 0.5 - 8, stoneY = Math.max(px * 11, altarY - altar * flat * 0.06 - px * 7)
  // the room is a step brighter with every facet: the new light comes up over the old
  const glass = shown.map((k) => (k ? shardHex(k) : null)), lit = `${level} ${glass.join()} ${hue}`, was = useRef('')
  useEffect(() => {
    const c = refs.wall.current, g = c?.getContext('2d'), old = refs.old.current
    if (!c || !g || !w || !h) return
    if (old && was.current && was.current !== lit && !reduced()) { old.width = c.width; old.height = c.height; old.getContext('2d')!.drawImage(c, 0, 0); old.style.transition = 'none'; old.style.opacity = '1'; void old.offsetWidth; old.style.transition = 'opacity 0.8s'; old.style.opacity = '0' }
    was.current = lit
    paintChamber(g, Math.ceil(w / 3), Math.ceil(h / 3), hue, { panes: glass, level })
  }, [w, h, lit])
  useEffect(() => { if (stage !== 'run') show.current?.stone(asMega ? [null, null, null] : kinds, type ?? '', hue, level) }, [keyOf(sel), kinds.join(), asMega, level, stage, hue])

  const first = shown.findIndex((k) => k === null), at = focus !== null ? focus : first
  const have = (kind: string): number => game.inv[kind] ?? 0
  const fits = (i: number): string | null => (sel.later ? null : have(recipe[i]) > 0 ? recipe[i] : have(COMET_SHARD) > 0 ? COMET_SHARD : null)
  const wantHere = at >= 0 ? recipe[at] : undefined, setHere = at >= 0 ? shown[at] : null, use = wantHere && !setHere ? fits(at) : null
  const full = flying === null && facetsFull(sel.m.facets?.[sel.mega]), needs = needsOf(game, sel.m), short = needs.filter((n) => !n.ok)
  const busy = settling || flying !== null || away !== null || stage === 'run' || stage === 'key'
  const choose = (s: Slot) => { play('tap'); setPick(keyOf(s)); setFocus(null); setSaid(null); setAsked(null); setStage('bench'); setRun(null); try { if (!made(s)) localStorage.setItem(mine(PIN), keyOf(s)) } catch { /* it is asked again next time */ } }
  const aim = () => { play('click'); setGoal(goal === keyOf(sel) ? null : keyOf(sel)) }
  const go = (g: Go) => { if (g.k === 'tab') nav.go(g.id); else if (g.k === 'lifeos') window.open(LIFEOS_URL, '_blank', 'noopener'); else nav.open(g) }

  // what lies on the bench: a requirement asked about, how it grows into the one the stone is for, what the forging still needs, or the ways to the next shard
  const ways = useMemo(() => (wantHere && !setHere && !use && have(wantHere) === 0 ? waysTo(wantHere, game).slice(0, 2) : []), [game, wantHere, setHere, use])
  const want = needs.find((n) => n.id === asked && !n.ok), tags: (Step & { gives?: string })[] = want ? [want] : sel.later && focus === null ? [growStep(sel), ...ways.slice(0, 1)] : full && focus === null ? short.slice(0, 2) : ways
  const head = want ? 'Before it can be forged' : sel.later && focus === null ? `${megaStoneName(sel.mega)} is for a ${nameOf(sel.later)}` : full && focus === null ? 'Before it can be forged' : wantHere ? `The next ${itemName(wantHere)}` : ''

  const place = (i: number, kind: string, inHand = false) => {
    if (!art || busy && !inHand || show.current?.busy && !inHand) return
    const from = slotEls.current[i]
    // written first. Refused (used on another device, or the place is taken): nothing moves, and it says so
    if (!from || !useItem(kind, sel.m.uid, 'facet', facetKey(sel.mega, i))) { setSaid('That shard is not in your Bag any more.'); show.current?.drop(true); return }
    if (!goal) setGoal(keyOf(sel)) // the first stone anybody puts a shard in is the one they are working towards
    setSaid(null)
    setAsked(null)
    setSettling(true)
    setFlying(i)
    const last = kinds.every((k, j) => j === i || k !== null)
    show.current!.land24({ from, f: i, kind, want: recipe, last, art, px, landed: () => flushSync(() => setFlying(null)), done: () => { setFocus(null); setSettling(false) } })
  }
  const takeBack = (i: number) => {
    const kind = kinds[i], to = slotEls.current[i]
    if (busy || !kind || !to || !art || show.current?.busy || !useItem('', sel.m.uid, 'unfacet', facetKey(sel.mega, i))) return
    setFocus(i); setSaid(null); setAway({ i, kind })
    show.current!.take24({ to, f: i, kind, want: recipe, art, px, done: () => setAway(null) })
  }
  /** A shard can be picked up out of the tray and carried to its place. A tap still only chooses it. */
  const grab = (e: Press, i: number, kind: string | null) => {
    if (!kind || !art || busy || show.current?.busy || e.button > 0) return
    const { clientX: x0, clientY: y0, pointerId } = e, slot = e.currentTarget as HTMLElement
    let up = false
    const move = (m: PointerEvent) => {
      if (m.pointerId !== pointerId) return
      if (!up && Math.hypot(m.clientX - x0, m.clientY - y0) > 9) { up = true; dragged.current = true; setFocus(i); setAsked(null); setAway({ i, kind }); show.current?.hold({ slot, f: i, kind, want: recipe, art, px, x: m.clientX, y: m.clientY }) }
      if (up) show.current?.move(m.clientX, m.clientY)
    }
    const end = (m: PointerEvent) => {
      if (m.pointerId !== pointerId) return
      window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', end); window.removeEventListener('pointercancel', end)
      if (!up) return
      window.setTimeout(() => { dragged.current = false }, 60)
      const there = show.current?.drop(m.type === 'pointercancel')
      if (there) place(i, kind, true)
      window.setTimeout(() => setAway(null), there ? 0 : 270)
    }
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', end); window.addEventListener('pointercancel', end)
  }
  const begin = useCallback((s: Slot, k: string[]) => {
    setRun({ s, kinds: k })
    setStage('run')
    delete refs.root.current!.dataset.whole
    requestAnimationFrame(() => show.current?.start(k, () => { flushSync(() => setStage('done')); delete refs.root.current?.dataset.whole }))
  }, [])
  const forge = () => {
    if (stage !== 'key') return
    const k = kinds.filter((x): x is string => x !== null)
    told.add(`mega:${sel.mega}`) // this is the telling: nothing tells it again
    if (!useItem('', sel.m.uid, 'forge', sel.mega)) { told.delete(`mega:${sel.mega}`); setStage('bench'); setSaid('The Forge would not light. Look at what it still needs.'); return }
    tellNew(game, ['mega'])
    if (goal === keyOf(sel)) setGoal(null)
    begin(sel, k)
  }
  const again = () => begin(sel, sel.m.forged?.[sel.mega]?.parts.map((p) => p.kind) ?? recipe)

  const name = megaStoneName(sel.mega), who = called(sel.m, nameOf(sel.m.form)), record = sel.m.forged?.[sel.mega], aimed = goal === keyOf(sel), out = away?.i ?? flying
  const line = said ?? (flying !== null ? '' : setHere ? `${itemName(setHere)}, set ${fmtDay(sel.m.facets![sel.mega][at]!.day)}. It can come back out until the stone is forged.` : full ? 'Three facets, one stone. Only the Key Stone is missing.' : sel.later ? `In your Bag. It waits for ${nameOf(sel.later)}.` : use === COMET_SHARD ? `No ${colour(wantHere!)} yet. A Comet fits any place.` : count === 0 ? 'Carry it up to its place, or tap. You can take it back until the stone is forged.' : count === 2 ? 'The last one.' : 'Carry it up to its place, or tap.')
  return (
    <div className={`room forge24 at-${stage} ${settling || away ? 'at-work' : ''}`} ref={refs.outer} style={{ ['--tc' as string]: hue } as CSSProperties}>
      <TopLine title={name} sub={asMega ? `${who}’s, for good` : `${count} of ${FACETS} facets`} onBack={nav.back} dark>
        {!asMega && stage === 'bench' && <button type="button" className="fg-goal" aria-pressed={aimed} aria-label={aimed ? 'You are working towards this stone' : 'Work towards this stone'} onClick={aim}><Flag on={aimed} size={33} /><small>{aimed ? 'My goal' : 'Set goal'}</small></button>}
      </TopLine>
      <div className="fg-room" ref={refs.root} data-flat={reduced() || undefined}>
        <div className="fg-cam" ref={refs.cam}>
          <canvas ref={refs.wall} className="fg-wall" width={Math.max(1, Math.ceil(w / 3))} height={Math.max(1, Math.ceil(h / 3))} aria-hidden />
          <canvas ref={refs.old} className="fg-wall fg-old" aria-hidden /><canvas ref={refs.lamps} className="fg-wall" aria-hidden />
          <div className="fg-altar" style={{ width: altar, height: altar, left: w / 2, top: altarY, transform: `translate(-50%, -50%) scaleY(${flat})` }} aria-hidden>
            <img src="/sprites/forge/altar.png" alt="" draggable={false} />
            {WELLS.map(([x, y], i) => <i key={i} ref={(el) => { wells.current[i] = el }} className="fg-well" style={{ left: `${x * 100}%`, top: `${y * 100}%`, ['--wc' as string]: shown[i] && !asMega ? shardHex(shown[i]) : 'transparent' } as CSSProperties} />)}
            <canvas ref={refs.glow} />
            <i ref={refs.centre} className="fg-mark" style={{ left: `${MIDDLE[0] * 100}%`, top: `${MIDDLE[1] * 100}%` }} />
          </div>
          <div className="fg-dark" ref={refs.dark} /><div className="fg-bloom" ref={refs.bloom} />
          <canvas ref={refs.sparks} className="fg-fx fg-behind" aria-hidden />
          <div className="fg-mon" style={{ left: w / 2, top: Math.max(monSize * 0.9, stoneY - px * 8 - 6) }} role="img" aria-label={asMega ? nameOf(sel.mega) : nameOf(sel.m.form)}>
            <div ref={refs.mon} style={{ opacity: asMega ? 0 : undefined }}><Figure form={sel.m.form} shiny={sel.m.shiny} size={monSize} /></div>
            <div ref={refs.mega} className={asMega ? 'here' : 'away'}><Figure form={sel.mega} shiny={sel.m.shiny} size={Math.round(monSize * 1.08)} /></div>
          </div>
          <i className="fg-beam" ref={refs.beam} style={{ left: w / 2, bottom: h - altarY }} aria-hidden />
          <button type="button" ref={refs.key} className="fg-key" style={{ left: w / 2, top: altarY - altar * flat * 0.03 }} disabled={stage !== 'key'} onClick={forge} aria-label="Set the Key Stone" tabIndex={stage === 'key' ? 0 : -1}><KeyStone size={48} /></button>
          <div className={`fg-stone ${full && !whole ? 'joined' : ''}`} ref={refs.stone} style={{ left: w / 2, top: stoneY }} role="img" aria-label={`${name}: ${whole ? 'forged' : `${count} of ${FACETS} facets set`}`}>
            <div className="part"><Stone art={art} look={{ set: shown.map((k) => (k ? shardHex(k) : null)), want: recipe.map(shardHex), whole: asMega }} px={px} /></div>
            <div className="all"><Stone art={art} look={{ set: [], want: [], whole: true }} px={px} /></div>
          </div>
          <canvas ref={refs.air} className="fg-fx" aria-hidden />
        </div>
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
          <div className="fg-say"><p>{record ? `Forged ${fmtDay(record.day)}, from ${record.parts.map((p) => colour(p.kind).toLowerCase()).join(', ')}. ` : ''}{game.megas.some((x) => x.uid === sel.m.uid && x.form === sel.mega) ? `${who} is a Mega today: double what it does in the party or the Lab.` : `${who} is a Mega on the days your streak puts this stone on the Momentum row.`}</p>
            <button type="button" className="big b-amber" onClick={() => nav.open({ k: 'mon', uid: sel.m.uid })}><b>See {who}</b></button>
            <div className="fg-two"><button type="button" className="mini wide" onClick={again}>Watch it again</button>
            {(sel.m.megas?.length ?? 0) > 1 && <button type="button" className="mini wide" aria-pressed={sel.m.preferredMega === sel.mega} onClick={() => useItem('', sel.m.uid, 'attune', sel.m.preferredMega === sel.mega ? 'auto' : sel.mega)}>{sel.m.preferredMega === sel.mega ? 'Take turns instead' : 'Prefer this form'}</button>}</div></div>
        ) : (
          <>
            <div className="fg-slots" role="group" aria-label="The three shards it is made of">
              {recipe.map((kind, i) => {
                const k = shown[i], ready = !k && fits(i) !== null, n = have(kind)
                return (
                  <button key={i} type="button" ref={(el) => { slotEls.current[i] = el }} className={`fg-slot ${k ? 'set' : ready ? 'ready' : ''} ${at === i && !busy ? 'on' : ''} ${out === i ? 'out' : ''}`} style={{ ['--sc' as string]: shardHex(k ?? kind) } as CSSProperties} disabled={busy && out !== i} aria-pressed={at === i}
                    onPointerDown={(e) => { if (ready) grab(e, i, fits(i)) }} onClick={() => { if (dragged.current || busy) return; setFocus(i); setSaid(null); setAsked(null); play('tap') }}
                    aria-label={`${itemName(k ?? kind)}: ${k ? 'set' : n > 0 ? `${n} in your Bag` : 'none in your Bag'}`}>
                    <ItemIcon id={k ?? kind} size={48} /><small><span className="fg-color">{colour(k ?? kind)} </span>{i === flying ? '…' : k ? 'Set' : n > 0 ? `×${n}` : have(COMET_SHARD) > 0 && !sel.later ? 'Comet' : 'None'}</small>
                  </button>
                )
              })}
            </div>
            <div className={`fg-act ${tags.length && !said ? 'has-tags' : ''}`}>
              <p className="fg-line" aria-live="polite">{said ?? (tags.length ? head : line)}</p>
              {tags.length > 0 && !busy ? <div className="fg-tags">{tags.map((s) => <Tag key={s.id} s={s} gives={s.gives} onGo={go} />)}</div>
                : full && focus === null ? <button type="button" className="big b-crystal" disabled={busy} onClick={() => { play('click'); setStage('key') }}><b>Light the forge</b></button>
                : setHere && flying === null ? <button type="button" className="big b-calm" disabled={busy} onClick={() => takeBack(at)}><b>Take it back</b></button>
                : sel.later ? null : <button type="button" className={`big ${use === COMET_SHARD ? 'b-blue' : 'b-amber'}`} disabled={!use || !art || busy} onClick={() => use && place(at, use)}><b>{flying !== null || away ? '…' : `Set the ${colour(use ?? wantHere ?? '')}`}</b></button>}
            </div>
            <ul className="fg-needs" aria-label="Needed to forge it">{needs.map((n) => <li key={n.icon} className={n.ok ? 'ok' : ''}>{n.ok ? <><ItemIcon id={n.icon} size={24} /><span>{n.name}</span></> :
                <button type="button" className="fg-missing" disabled={busy} aria-pressed={asked === n.id} onClick={() => { play('tap'); setSaid(null); setAsked(asked === n.id ? null : n.id) }}><ItemIcon id={n.icon} size={24} /><span>{n.name}</span></button>}</li>)}</ul>
          </>
        )}
      </section>
      <div className="fg-shelf" role="radiogroup" aria-label="Your stones" inert={busy || stage === 'done' || undefined}>{slots.map((s, n) => <OnShelf key={keyOf(s)} s={s} n={n} on={keyOf(s) === keyOf(sel)} busy={busy} hide={keyOf(s) === keyOf(sel) ? flying : null} goal={goal === keyOf(s)} onPick={() => choose(s)} />)}</div>
      <div className="fg-shard" ref={refs.shard} aria-hidden><ItemIcon id={(flying !== null ? kinds[flying] : null) ?? away?.kind ?? use ?? COMET_SHARD} size={24} /></div>
    </div>
  )
}
