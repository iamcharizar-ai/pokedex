// When a new adventure's first two badges come, and in how many tries, for one starter over a number of made-up lives.
//   node tools/first-badges.mjs charmander [lives] [days]        nothing read or written
import { newcomer } from './newcomer.mjs'
import { rng } from '../core/economy.ts'
const [who = 'charmander', lives = '8', n = '16'] = process.argv.slice(2), rows = []
for (let s = 0; s < Number(lives); s++) {
  const r = rng(`life:${s}`), pace = 0.35 + (s % 4) * 0.18 // from light to full
  const life = (() => { const days = Array.from({ length: Number(n) }, () => (r() < 0.16 ? { p: [], c: 0, steps: 2500 } : { p: [1, 2, 3, 4].filter(() => r() < pace), c: Math.round(2 + r() * 6), steps: Math.round(4000 + r() * 7000) })); return (i) => days[i] })()
  const { days } = newcomer({ life, starter: who, n: Number(n), past: 'empty' }), end = days.at(-1).game, won = end.moments.filter((m) => m.kind === 'gym').map((m) => days.findIndex((d) => d.day === m.day) + 1), gyms = end.trips.log.filter((x) => x.gym), tries = gyms.findIndex((x) => x.how === 'won') + 1
  rows.push({ pace, first: won[0] ?? null, second: won[1] ?? null, tries: tries || `lost ${gyms.length}` })
}
for (const r of rows) console.log(who.padEnd(11), `pillars on ${Math.round(r.pace * 100)}% of chances`.padEnd(29), `first badge ${r.first ? 'day ' + r.first : 'not yet'}`.padEnd(24), `tries ${r.tries}`.padEnd(12), r.second ? `second day ${r.second}` : '')
