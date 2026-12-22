// Teams of three with a name, kept in the ledger so they are the same on every device. One tap takes them at a trail or a gym's door.
import { useState } from 'react'
import { nameOf, type Game } from '../../core/fold.ts'
import { PRESETS } from '../../core/gear.ts'
import { levelOf } from '../../core/rules.ts'
import { ALL_TYPES, effect } from '../../core/types.ts'
import { MOVE_LIST } from '../../core/moves.ts'
import { still } from '../lib/art.ts'
import { play } from '../lib/sfx.ts'
import { useItem } from '../lib/store.ts'
import { nameFor } from './care.ts'
import { everyone, kitNow, monOf, squadOf } from './outing.ts'

const IDEAS = ['Exploring', 'Gym', 'Tower', 'Training', 'Favourites']
/** A saved team made up to three: whoever has left since is replaced by the strongest not in it. */
export function fill(g: Game, uids: readonly string[]): string[] {
  return [...new Set([...uids.filter((id) => monOf(g, id)), ...everyone(g).sort((a, b) => b.xp - a.xp).map((m) => m.uid)])].slice(0, 3)
}
/** How many of the eighteen types these can hit hard, by the moves they take in. */
const reach = (g: Game, uids: string[]): number => { const hits = new Set(uids.flatMap((id) => { const m = monOf(g, id); return m ? kitNow(m).filter((x) => MOVE_LIST[x].p).map((x) => MOVE_LIST[x].t) : [] })); return ALL_TYPES.filter((t) => [...hits].some((h) => effect(h, [t]) > 1)).length }

export function Teams({ game }: { game: Game }) {
  const [edit, setEdit] = useState<{ i: number; name: string; uids: string[]; at: number | null } | null>(null)
  const free = Array.from({ length: PRESETS }, (_, i) => i).find((i) => !game.presets.some((p) => p.i === i))
  const start = (i: number) => { const p = game.presets.find((x) => x.i === i); play('tap'); setEdit(edit?.i === i ? null : { i, name: p?.name ?? IDEAS[i], uids: p ? fill(game, p.uids) : squadOf(game), at: null }) }
  const save = (uids: string[]) => { if (!edit) return; const was = game.presets.find((p) => p.i === edit.i), name = edit.name.trim() || IDEAS[edit.i]; if (!uids.length || was?.name !== name || was.uids.join() !== uids.join()) useItem('', '', 'preset', JSON.stringify({ i: edit.i, name, uids })); play(uids.length ? 'collect' : 'click'); setEdit(null) }
  const put = (uid: string) => { if (!edit || edit.at === null) return; const next = [...edit.uids], was = next.indexOf(uid); if (was >= 0) next[was] = next[edit.at]; next[edit.at] = uid; play('click'); setEdit({ ...edit, uids: next, at: null }) }
  return (
    <section className="teams24">
      <h2>Teams</h2>
      <ul>{game.presets.map((p) => { const three = fill(game, p.uids); return (
        <li key={p.i}><button type="button" aria-expanded={edit?.i === p.i} onClick={() => start(p.i)}><span><b>{p.name}</b><small>Hits {reach(game, three)} of 18 types hard</small></span>{three.map((u) => { const m = monOf(game, u)!; return <img key={u} src={still(m.form, m.shiny)} alt={nameOf(m.form)} width={56} height={56} className="pix" /> })}</button></li>) })}</ul>
      {free !== undefined && edit?.i !== free && <button type="button" className="team-new" onClick={() => start(free)}>＋ {game.presets.length ? 'Another team' : 'Name a team of three'}</button>}
      {edit && (
        <div className="team-edit">
          <input value={edit.name} maxLength={14} onChange={(e) => setEdit({ ...edit, name: e.target.value })} aria-label="Its name" />
          <div className="team-three">{edit.uids.map((u, i) => { const m = monOf(game, u); return m && <button key={u} type="button" aria-pressed={edit.at === i} onClick={() => { play('tap'); setEdit({ ...edit, at: edit.at === i ? null : i }) }} aria-label={`${nameFor(m)}${i === 0 ? ', goes first' : ''}. Change`}><img src={still(m.form, m.shiny)} alt="" width={80} height={80} className="pix" /><b>{nameFor(m)}</b><small>{i === 0 ? 'First' : `Lv ${levelOf(m.xp)}`}</small></button> })}</div>
          {edit.at !== null && <div className="squad-pick" data-noswipe>{everyone(game).sort((a, b) => b.xp - a.xp).map((m) => <button key={m.uid} type="button" className={edit.uids.includes(m.uid) ? 'in' : ''} onClick={() => put(m.uid)} aria-label={`${nameFor(m)}, level ${levelOf(m.xp)}`}><img src={still(m.form, m.shiny)} alt="" width={64} height={64} className="pix" loading="lazy" /><small>{levelOf(m.xp)}</small></button>)}</div>}
          <div className="team-do">{game.presets.some((p) => p.i === edit.i) && <button type="button" className="mini" onClick={() => save([])}>Forget it</button>}<button type="button" className="mini go" onClick={() => save(edit.uids)}>Save</button></div>
        </div>
      )}
    </section>
  )
}
