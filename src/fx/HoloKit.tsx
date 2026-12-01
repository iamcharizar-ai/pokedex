// ?kit: the live finish on made-up cards, in both looks, with what it costs this
// device. The way to judge it on a phone without touching the game.
import { useEffect, useState, type ComponentProps } from 'react'
import { useBoxes } from '../Fit.tsx'
import { KPanel, KRibbon } from '../Kit.tsx'
import { MonCard } from '../MonCard.tsx'
import { holoStats } from './holo.ts'
import { HoloTilt } from './Holo.tsx'

type Card = ComponentProps<typeof MonCard>
const base = { level: 24, into: 0.4, hearts: 7, need: 10 }
const CARDS: [string, Card][] = [
  ['Common: as before', { role: 'party', mon: { ...base, form: 'meowth', name: 'Meowth', type: 'Normal', rarity: 'C' } }],
  ['Uncommon', { role: 'party', mon: { ...base, form: 'charmander', name: 'Charmander', type: 'Fire', rarity: 'U' } }],
  ['Rare', { role: 'party', mon: { ...base, form: 'aerodactyl', name: 'Aerodactyl', type: 'Rock', rarity: 'R' } }],
  ['Legendary', { role: 'party', mon: { ...base, form: 'mewtwo', name: 'Mewtwo', type: 'Psychic', rarity: 'L' } }],
  ['Shiny common', { role: 'party', mon: { ...base, form: 'dratini', name: 'Dratini', type: 'Dragon', rarity: 'C', shiny: true } }],
  ['Partner', { role: 'partner', ribbon: 'Partner', mon: { ...base, form: 'omanyte', name: 'Omanyte', type: 'Water', rarity: 'R' } }],
]

function Readout() {
  const [s, set] = useState(holoStats)
  useEffect(() => { const t = window.setInterval(() => set(holoStats()), 500); return () => window.clearInterval(t) }, [])
  return (
    <p className="kit-note" role="status">
      {s.failed ? 'This device cannot start the finish: the plain cards show instead.' : `${s.live} cards moving · screen at ${Math.round(s.fps)} frames a second · ${s.ms.toFixed(1)} ms of script a frame`}
    </p>
  )
}

export function HoloKit() {
  const [pixel, setPixel] = useState(false)
  const boxes = useBoxes()
  const card = (props: Card, hero = false) => (
    <MonCard {...props} holo pixel={pixel} look="full" size={hero ? 'hero' : undefined} box={props.mon ? boxes?.[props.mon.form] : undefined} />
  )
  return (
    <>
      <KRibbon metal="gold">Live finish: rarity is light</KRibbon>
      <KPanel>
        <div className="kit-row">
          <button type="button" className={`k-btn ${pixel ? '' : 'ok'}`} aria-pressed={!pixel} onClick={() => setPixel(false)}>Smooth (in the game)</button>
          <button type="button" className={`k-btn ${pixel ? 'ok' : ''}`} aria-pressed={pixel} onClick={() => setPixel(true)}>Pixel grid</button>
        </div>
        <Readout />
        <div style={{ display: 'grid', justifyItems: 'center', padding: '14px 0' }}>
          <HoloTilt>{card({ ...CARDS[3][1], disabled: true }, true)}</HoloTilt>
          <span className="k-label">Touch and drag the big card</span>
        </div>
        <div className="mon-grid" style={{ paddingTop: 14 }}>
          {CARDS.map(([label, props]) => (
            <div key={label} style={{ display: 'grid', gap: 8, justifyItems: 'center' }}>
              <div style={{ width: '100%' }}>{card(props)}</div>
              <span className="k-label" style={{ textAlign: 'center' }}>{label}</span>
            </div>
          ))}
        </div>
      </KPanel>
    </>
  )
}
