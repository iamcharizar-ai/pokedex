// The dressing room: you, large, on a step before the mirror, and the wardrobe below. What is on the rail is tried on by tapping; it is worn when you say so.
// What opens each is in core/room.ts, and it is only ever clothes.
import { useMemo, useState } from 'react'
import { lifeOf, OUTFITS, roomRow, STARTS, type RoomRow } from '../../core/room.ts'
import { type Game } from '../../core/fold.ts'
import { play } from '../lib/sfx.ts'
import { useItem as act } from '../lib/store.ts'
import { TopLine } from './bits.tsx'
import { LAMPS, rug } from './Lookout.tsx'
import { EMPTY } from './room.ts'
import { Scene } from './Scene.tsx'
import type { Ctx } from '../screens/stage.ts'
import { brush, disc } from './windows.ts'
import { youName, youOf, youPath } from './you.ts'

/** A curtained corner with a tall mirror, a step to stand on, and the lamp of your room over it. */
function corner(look: RoomRow['look']) {
  return (g: Ctx, w: number, h: number, t: number) => {
    const r = brush(g), lamp = LAMPS[look.lamp ?? 'amber'], floor = Math.round(h * 0.74), x = Math.round(w / 2)
    for (let y = 0, i = 0; y < floor; y += 9, i++) { r(0, y, w, 9, ['#4a2c4c', '#452847', '#402443'][i % 3]); r(0, y, w, 1, '#5d3a5c'); r(0, y + 8, w, 1, '#331b38') }
    for (const [a, k] of [[0.1, 70], [0.12, 48], [0.14, 30]] as const) { g.globalAlpha = a; disc(r, x, floor * 0.45, k, Math.round(k * 0.9), lamp.glow) } g.globalAlpha = 1
    // the mirror, taller than you
    const mw = 36, top = Math.min(38, Math.round(h * 0.22)); for (let y = top; y < floor + 2; y++) { const n = y < top + 14 ? Math.round(mw * Math.sqrt(1 - ((top + 14 - y) / 15) ** 2)) : mw; r(x - n - 4, y, n * 2 + 8, 1, '#291c33'); r(x - n - 3, y, n * 2 + 6, 1, '#c97a4e'); r(x - n - 3, y, 2, 1, '#ffcb7c'); r(x + n + 1, y, 2, 1, '#8f4c42'); r(x - n, y, n * 2, 1, y < floor * 0.3 ? '#7f9cc9' : y < floor * 0.62 ? '#6d86b8' : '#5b70a4') }
    g.globalAlpha = 0.3; for (let y = top + 12; y < floor; y++) { const d = Math.round((y - top) * 0.45); r(x + 14 - d, y, Math.min(7, mw - 14 + d), 1, '#d8ecff'); if (22 - d > -mw + 3) r(x + 24 - d, y, 2, 1, '#d8ecff') } g.globalAlpha = 1
    // curtains drawn back at both sides
    for (let y = 0; y < floor + 5; y++) { const n = Math.round(w * 0.13 + Math.max(0, 1 - y / (floor * 0.62)) ** 2 * w * 0.13 + (y > floor * 0.62 ? (y - floor * 0.62) * 0.12 : 0)); for (let i = 0; i < n; i++) { const c = Math.abs(y - floor * 0.62) < 2 ? '#efac5b' : ['#4f1a3b', '#8b2243', '#b8344a', '#d6504f', '#9a2847'][Math.floor((i * 9) / n + 0.2) % 5]; r(i, y, 1, 1, c); r(w - 1 - i, y, 1, 1, c) } }
    r(0, 0, w, 4, '#291c33'); r(0, 1, w, 2, '#efac5b')
    for (let y = floor, i = 0; y < h; i++) { const q = 5 + i; r(0, y, w, q, ['#8d4c40', '#844639', '#965344'][i % 3]); r(0, y, w, 1, '#b56d4f'); for (let a = (i * 67) % 53; a < w; a += 53) r(a, y, 1, q, '#5f3035'); y += q }
    rug(r, look.rug ?? 'ember', x, Math.round((floor + h) / 2) + 1, Math.min(66, Math.round(w * 0.36)), Math.round((h - floor) * 0.36))
    for (let i = 0; i < 9; i++) if ((t + i * 4) % 17 < 10) r((i * 43 + 21) % w, (i * 29 + 90 - t * 0.3 + h * 40) % floor, 1, 1, lamp.lit)
  }
}
export function Dressing({ game, onBack }: { game: Game; onBack: () => void }) {
  const worn = youOf(game), [on, setOn] = useState(worn), life = useMemo(() => lifeOf(game), [game]), key = OUTFITS.find((o) => o.ids.includes(on))?.key, open = !key || key.have(life) >= key.need, room = game.room ?? EMPTY
  const wear = () => { if (on !== worn && !act('', '', 'room', roomRow({ ...room, you: on }))) return; play('level'); onBack() }
  const Peg = ({ id, ok }: { id: string; ok: boolean }) => <button type="button" className={`peg ${on === id ? 'on' : ''} ${ok ? '' : 'shut'}`} aria-pressed={on === id} aria-label={`${youName(id)}${ok ? '' : ', not open yet'}`} onClick={() => { setOn(id); play('tap') }}><img src={youPath(id)} alt="" width={80} height={80} className="pix" draggable={false} loading="lazy" />{worn === id && <small>Worn</small>}</button>
  return (
    <div className="dress24">
      <TopLine title={youName(on)} sub={on === worn ? 'As you are now' : open ? 'Trying it on' : key!.words} onBack={onBack} dark />
      <Scene className="dress-stage" k={2} keyed={JSON.stringify(room.look)} paint={corner(room.look)}>{({ h }) => { const size = h * 2 > 330 ? 240 : 160; return <img key={on} src={youPath(on)} alt="" width={size} height={size} className={`pix ${open ? '' : 'shut'}`} style={{ bottom: Math.round(h * 0.26) }} draggable={false} /> }}</Scene>
      <main className="w-scroll wardrobe">
        <section><h2>Always yours</h2><div className="rail">{STARTS.map((id) => <Peg key={id} id={id} ok />)}</div></section>
        <section className="earned"><h2>Earned</h2>{[...OUTFITS].map((o) => { const have = o.key.have(life), ok = have >= o.key.need; return <div key={o.ids[0]} className={`bay ${ok ? '' : 'shut'}`}><div className="rail">{o.ids.map((id) => <Peg key={id} id={id} ok={ok} />)}</div><p>{o.key.words}{!ok && o.key.need > 1 && <small>{have.toLocaleString('en-IN')} of {o.key.need.toLocaleString('en-IN')}</small>}</p></div> })}</section>
      </main>
      <footer><button type="button" className="big b-amber" disabled={!open} onClick={wear}><b>{!open ? 'Not open yet' : on === worn ? 'Keep this on' : 'Wear this'}</b></button></footer>
    </div>
  )
}
