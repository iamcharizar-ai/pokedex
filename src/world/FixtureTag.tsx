// The label on a made-up game: which one it is, the way out of it, and on ?fixture=fresh the way to its next day.
import { FRESH_DAYS, type Fixture } from '../lib/fixtures.ts'

export function FixtureTag({ f }: { f: Fixture }) {
  if (f.day === undefined) return <a className="fixturetag" href={location.pathname} title={f.note}>Fixture: {f.name} ✕</a>
  const to = (day: number, more = '') => { const u = new URLSearchParams(location.search); u.delete('again'); u.delete('go'); u.set('day', String(day)); return `${location.pathname}?${u}${more}` }
  const link = { color: 'inherit', padding: '0 5px' }
  return (
    <span className="fixturetag" title={f.note} style={{ whiteSpace: 'nowrap', bottom: 'auto', top: 108 }}>
      <a style={link} href={to(f.day ? 1 : 0, '&again')} aria-label="Start over">↺</a>
      {f.day ? `Day ${f.day}` : 'The evening before'}
      {f.day < FRESH_DAYS && <a style={link} href={to(f.day + 1)}>Next day ›</a>}
      <a style={link} href={location.pathname} aria-label="Leave the fixture">✕</a>
    </span>
  )
}
