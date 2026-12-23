// A scene, played by tapping: a painted place, whoever is talking, two lines at a time, an answer now and then. It is written down once, at its end; leaving before that
// leaves it waiting, and it can always be skipped.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { STARTERS, type Starter } from '../../core/adventure.ts'
import { nameOf, type Game } from '../../core/fold.ts'
import { GIFTS } from '../../core/story.ts'
import { itemName, manyOf } from '../../core/economy.ts'
import type { Biome } from '../../core/places.ts'
import type { TownId } from '../../core/towns.ts'
import { still } from '../lib/art.ts'
import { play } from '../lib/sfx.ts'
import { useItem } from '../lib/store.ts'
import { ItemIcon } from '../Item.tsx'
import { useClock } from '../screens/Sky.tsx'
import { lightAt } from '../screens/stage.ts'
import { nightAt } from '../world/Nursery.tsx'
import { Place } from '../world/Place.tsx'
import { Scene as Painted } from '../world/Scene.tsx'
import { paintTown, TOWN_K } from '../world/townart.ts'
import { personOf, type Who } from './cast.ts'
import { figure, type Figure, type Mood } from './figure.ts'
import type { Back, Choice, Scene, Seen, Step } from './kinds.ts'

/** Somebody, as their full picture: standing in a scene, in a street, or just the face for a list. A supplied picture breathes and blinks. */
export function Standing({ who, mood = 'calm', tall, as = 'scene' }: { who: Who; mood?: Mood; /** the room there is, in screen pixels */ tall: number; as?: 'scene' | 'street' | 'face' }) {
  const p = personOf(who), c = useRef<HTMLCanvasElement>(null), [f, setF] = useState<Figure | null | undefined>(p.figure ? undefined : null), [shut, setShut] = useState(false)
  useEffect(() => { if (!p.figure) { setF(null); return } let on = true; setF(undefined); void figure(p.figure).then((x) => { if (on) setF(x) }); return () => { on = false } }, [who])
  useEffect(() => { if (!f || as !== 'scene') return; let t = 0; const blink = () => { t = window.setTimeout(() => { setShut(true); t = window.setTimeout(() => { setShut(false); blink() }, 130) }, 2200 + Math.random() * 3000) }; blink(); return () => clearTimeout(t) }, [f, as])
  const face = as === 'face', side = 26, w = face ? side : f?.w ?? 0, h = face ? side : f?.h ?? 0
  useEffect(() => { const g = c.current?.getContext('2d'); if (!g || !f) return; g.imageSmoothingEnabled = false; g.clearRect(0, 0, w, h); g.drawImage(f.of(mood, shut), face ? (side >> 1) - f.face[0] : 0, face ? 14 - f.face[1] : 0) }, [f, mood, shut, w, h, face])
  if (f === undefined) return null
  // a full figure is cut by the talking box at the thigh; the others stand on the ground
  if (f) { const k = face ? 2 : as === 'street' ? Math.max(1, Math.round(tall / f.h)) : Math.max(3, Math.round((tall * 1.42) / f.h)); return <canvas key={who} ref={c} width={w} height={h} className={`sy-who ${as === 'scene' ? 'full' : ''}`} style={{ width: w * k, height: h * k }} aria-hidden /> }
  // no file with their picture has been opened on this device
  if (!p.art) return face ? <b className="sy-letter" style={{ background: p.tint }} aria-hidden>{p.name[0]}</b> : null
  const k = as === 'scene' ? Math.max(2, Math.floor((tall * 0.82) / 80)) : as === 'street' ? Math.max(1, Math.round(tall / 80)) : 1
  return <img key={who} src={p.art} alt="" width={80} height={80} className="sy-who pix" style={{ width: 80 * k, height: 80 * k, ...(face ? { marginTop: -(p.low ?? 2) } : {}) }} draggable={false} />
}
function Backdrop({ back }: { back: Back }) {
  const now = useClock(), dark = nightAt(now), light = lightAt(now)
  if (back.startsWith('at:')) return <Place place={back.slice(3) as Biome} horizon={0.42} />
  if (back.startsWith('town:')) { const id = back.slice(5) as TownId; return <Painted className="sy-town" k={TOWN_K} keyed={id} paint={(g, w, h, t) => paintTown(g, id, w, h, t, dark, light.warm, null)} /> }
  return <img src={`/scenes/${back}.png`} alt="" className="sy-pic pix" draggable={false} />
}
type Line = Extract<Step, unknown[]>
export function Talk({ scene, seen: s0, game, onDone, onWrite, again = false, must = false }: { /** just before it is written down */ onWrite?: () => void; scene: Scene; seen: Seen; game: Game; onDone: () => void; /** had before: nothing is written */ again?: boolean; /** the first morning: it cannot be put off */ must?: boolean }) {
  // the game moves on when the scene is written down; the scene goes on as it began
  const first = useRef(s0).current, all = useMemo(() => (typeof scene.play === 'function' ? scene.play(first) : scene.play), [scene.id])
  const [line, setLine] = useState<Line | null>(null), [n, setN] = useState(0), [ask, setAsk] = useState<Choice[] | null>(null), [back, setBack] = useState<Back>(`town:dewfall`), [mon, setMon] = useState<string | null>(null), [shake, setShake] = useState(0), [hearts, setHearts] = useState(false), [pick, setPick] = useState(false), [gave, setGave] = useState(false), [box, setBox] = useState(400)
  const todo = useRef<Step[]>([]), said = useRef<number[]>([]), over = useRef(false), who = useRef<string | null>(null), top = useRef<HTMLDivElement>(null)
  const finish = useCallback(() => {
    if (over.current) return
    over.current = true
    if (!again) { onWrite?.(); if (who.current) useItem(who.current, '', 'starter'); useItem(scene.id, '', 'story', said.current.join(',')) }
    if (!again && GIFTS[scene.id] && (GIFTS[scene.id].badges ?? 0) <= first.badges) { setLine(null); setAsk(null); setGave(true); play('item') } else onDone()
  }, [])
  const on = useCallback(() => {
    for (;;) {
      const x = todo.current.shift()
      if (!x) { finish(); return }
      if (Array.isArray(x)) { setLine(x); setN(0); return }
      if ('back' in x) setBack(x.back); else if ('mon' in x) setMon(x.mon === 'partner' ? who.current ?? game.partner.form : x.mon); else if ('shake' in x) { setShake((q) => q + 1); play('hit-heavy') } else if ('hearts' in x) setHearts(x.hearts); else if ('starter' in x) { if (again) continue; setPick(true); return } else { setAsk(x.ask); return }
    }
  }, [])
  useEffect(() => { if (over.current || todo.current.length) return; todo.current = [...all]; on() }, [])
  useEffect(() => { const el = top.current; if (!el) return; const read = () => setBox(el.clientHeight); read(); const ro = new ResizeObserver(read); ro.observe(el); return () => ro.disconnect() }, [])
  const text = line ? line[1].replaceAll('{mon}', who.current ? nameOf(who.current) : nameOf(game.partner.form)) : ''
  useEffect(() => { if (!line || n >= text.length) return; const c = text[n - 1], id = window.setTimeout(() => setN((q) => q + 1), c === '.' || c === '?' || c === '!' ? 120 : c === ',' ? 70 : 16); return () => clearTimeout(id) }, [line, n, text])
  const tap = () => { if (ask || pick) return; if (gave) { onDone(); return } if (n < text.length) { setN(text.length); return } play('tap'); on() }
  const answer = (i: number) => { const c = ask![i]; play('click'); said.current.push(i); setAsk(null); todo.current.unshift(...(c.then ?? [])); on() }
  // skipping still asks what only you can answer
  const skip = () => { if (must) { while (todo.current.length && !(!Array.isArray(todo.current[0]) && 'starter' in todo.current[0])) { const x = todo.current.shift()!; if (!Array.isArray(x) && 'ask' in x) said.current.push(0); if (!Array.isArray(x) && 'back' in x) setBack(x.back) } setAsk(null); setLine(null); if (todo.current.length) on(); else finish(); return } if (again) { onDone(); return } const walk = (steps: Step[]): void => { for (const x of steps) if (!Array.isArray(x) && 'ask' in x) { const i = x.ask.findIndex((c) => !c.when || c.when(first)), j = x.ask.length > 1 && x.ask[x.ask.length - 1].when === undefined ? x.ask.length - 1 : i; said.current.push(j); walk(x.ask[j].then ?? []) } }; if (ask) walk([{ ask }]); walk(todo.current); todo.current = []; finish() }
  const p = line?.[0] ? personOf(line[0]) : null, gift = GIFTS[scene.id], pictured = !back.includes(':')
  return (
    <div className={`talk24 ${pictured ? 'pictured' : ''}`} role="dialog" aria-modal="true" aria-label={scene.title}>
      <div className="sy-top" ref={top} onClick={tap}>
        <div className={`sy-back ${shake ? `shook${shake % 2}` : ''}`} key={back}><Backdrop back={back} /></div>
        {hearts && <span className="sy-hearts" aria-hidden>{[0, 1, 2, 3, 4, 5].map((i) => <i key={i} style={{ animationDelay: `${i * 0.7}s`, left: `${44 + ((i * 37) % 17)}%` }}>♥</i>)}</span>}
        {pick ? <div className="sy-pick" role="group" aria-label="Who do you stay with?">{STARTERS.map((x: Starter) => <button key={x} type="button" onClick={(e) => { e.stopPropagation(); play('level'); who.current = x; setPick(false); setMon(x); on() }}><img src={still(x)} alt="" width={96} height={96} className="pix" /><b>{nameOf(x)}</b><small>{{ bulbasaur: 'Lying over a nest, keeping the rain off it', charmander: 'In a hollow log, holding its flame in both hands', squirtle: 'On a rock in the pond, pretending it meant to be' }[x]}</small></button>)}</div>
          : <>{mon && <img src={still(mon)} alt="" width={96} height={96} className={`sy-mon pix ${p ? 'aside' : ''}`} />}{p && <Standing who={line![0]!} mood={line![2]} tall={box} />}</>}
        <h2 className="sy-title">{scene.title}</h2>
        <button type="button" className="sy-skip" onClick={(e) => { e.stopPropagation(); play('tap'); skip() }}>Skip</button>
        {!must && <button type="button" className="sy-later" onClick={(e) => { e.stopPropagation(); play('tap'); onDone() }}>{again ? 'Close' : 'Later'}</button>}
      </div>
      {gave ? <button type="button" className="sy-box sy-gift" onClick={tap}><small>You were given</small><ul>{gift.items?.map(([x, k]) => <li key={x}><ItemIcon id={x} size={48} />{k > 1 ? manyOf(k, x) : itemName(x)}</li>)}{gift.coins && <li><ItemIcon id="coin" size={48} />{gift.coins} coins</li>}{gift.gems && <li><ItemIcon id="gem" size={48} />{gift.gems} gems</li>}</ul><i className="sy-more" /></button>
        : ask ? <div className="sy-box sy-asks">{ask.map((c, i) => (!c.when || c.when(first)) && <button key={c.t} type="button" onClick={() => answer(i)}>{c.t}</button>)}</div>
        : pick ? <div className="sy-box told"><p>Three of them are out in this. You can only stay with one. Who?</p></div>
        : <button type="button" className={`sy-box ${p ? '' : 'told'}`} onClick={tap} aria-live="polite">{p && <b style={{ background: p.tint }}>{p.name}</b>}<p>{text.slice(0, n)}<span aria-hidden>{text.slice(n)}</span></p>{n >= text.length && <i className="sy-more" aria-hidden />}</button>}
    </div>
  )
}
