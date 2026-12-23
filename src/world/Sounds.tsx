// The two switches for sound, and what is heard behind each screen. Both are kept on this device and are off until somebody turns them on.
import { useEffect, useState } from 'react'
import { darkAt } from '../screens/sky.ts'
import { useClock } from '../screens/Sky.tsx'
import { ambience, ambienceOn, play, setAmbienceOn, setSoundOn, soundOn } from '../lib/sfx.ts'
import type { Over } from './Shell.tsx'

export function SoundSwitches() {
  const [on, setOn] = useState(soundOn), [air, setAir] = useState(ambienceOn)
  const row = (name: string, line: string, is: boolean, flip: () => void) => <button type="button" role="switch" aria-checked={is} className="sw24" onClick={flip}><span><b>{name}</b><small>{line}</small></span><i aria-hidden /></button>
  return (
    <section className="sws" aria-label="Sound">
      {row('Sound', 'Moves, catches and rewards, with a buzz', on, () => { setSoundOn(!on); setOn(!on); setAir(ambienceOn()); if (!on) play('collect') })}
      {row('Places', 'Wind, water and a fire behind the scenes', air, () => { setAmbienceOn(!air); setAir(!air) })}
    </section>
  )
}

const TOWN_AIR: Record<string, string> = { dewfall: 'meadow', halt: 'canyon', gate: 'volcano' }, ROOM_AIR: Record<string, string> = { garden: 'garden', nursery: 'fire', trainer: 'fire', forge: 'forge', gym: 'gym', boss: 'den' }
/** What the place on the screen sounds like. A battle sets its own (Battle.tsx, Raid.tsx). */
export function useAir(camp: string, top: Over | undefined): void {
  const dark = darkAt(useClock()) > 0.5
  const at = !top ? camp : top.k === 'battle' ? null : top.k === 'trail' || top.k === 'look' ? top.place : top.k === 'road' ? top.to : top.k === 'town' ? TOWN_AIR[top.id] ?? null : top.k === 'room' ? ROOM_AIR[top.id] ?? '' : ''
  useEffect(() => { if (at !== null) ambience(at || null, dark) }, [at, dark])
}
