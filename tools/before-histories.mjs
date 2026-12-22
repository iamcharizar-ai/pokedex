// The histories the live game (before the journey) is frozen on: made-up ledgers, one of them every shape of day the old rules know.
import { fixture, FIXTURES } from '../src/lib/fixtures.ts'
export const HISTORIES = [
  // 'fresh' is built around the v24 choice itself and has no legacy ledger.
  // Its mature-history and switch-back checks live in core/adventure.test.ts.
  ...FIXTURES.filter((name) => name !== 'fresh').map((name) => ({ id: name, f: fixture(name, null, null, null, 'off') })),
  { id: 'late with a band and cardio', f: fixture('late', '88', null, 'run', 'off') },
  { id: 'boss with guitar put away', f: fixture('boss', null, 'guitar', null, 'off') },
  { id: 'forge waiting for the night', f: fixture('forge', 'wait', null, 'none', 'off') },
]
/** What this version adds to the game's answer: always there, always empty before the journey. Everything else must be the same to the letter. */
export function asBefore(game) {
  const g = JSON.parse(JSON.stringify(game))
  if (g.trips?.on || g.league?.fight || g.league?.tries) throw new Error('the journey has begun in a history from before it')
  // the berry garden (not live yet either) shows a day's water and food; it gives nothing until something is picked, and nothing here has been
  for (const d of [...g.days, g.today]) { if (d.garden?.berry || d.garden?.picnic) throw new Error('something was picked'); delete d.garden }
  if (g.presets.length) throw new Error('a team was saved before the journey')
  delete g.presets; delete g.trips; delete g.league.fight; delete g.league.n; delete g.league.tries
  return g
}
/** Enough to read when the digest differs. */
export const gist = (g) => ({ days: g.days.length, league: g.league.index, slot: g.league.slot, hp: g.league.hp, coins: g.wallet.coins, gems: g.wallet.gems, partner: g.partner.form, xp: g.partner.xp, caught: g.queue.length + g.graduates.length, held: g.held.length, moments: g.moments.length })
