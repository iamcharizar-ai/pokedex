// A month and a half of the long audit (tools/long-audit.mjs), and what two phones can do to it. All made up.   node --test tools/long-audit.test.mjs
// The whole ninety days for every life: node tools/long-audit.mjs <life>
import test from 'node:test'
import assert from 'node:assert/strict'
import { sealed } from '../core/adventure.ts'
import { addDays } from '../core/facts.ts'
import { leadsOf } from '../core/trips.ts'
import { gymTrip, tripTo } from '../src/world/outing.ts'
import { audit } from './long-audit.mjs'
import { foldAt } from './long-player.mjs'
import { lived, newcomer, NO_PAST, pastOf, row } from './newcomer.mjs'

const last = (a) => a.rows.at(-1).day
for (const [life, n] of [['ill', 32], ['switches', 34], ['runner', 30], ['bandless', 30]]) test(`${life}, ${n} days: nothing lost, paid twice or owed, and somewhere new to go`, () => {
  const a = audit(life, n), t = a.game.trips
  assert.deepEqual(a.bad, []); assert.ok(a.first.dewfall <= 3 && a.first.gym <= 8, JSON.stringify(a.first)); assert.ok(t.badges >= 1, 'a badge'); assert.ok(t.open.length >= (life === 'bandless' ? 1 : 3), 'and roads to go')
  const day = last(a), whole = foldAt(a.rows, a.config, day), again = a.rows.flatMap((r) => { if (r.payload?.what !== 'save') return []; const p = JSON.parse(r.payload.row); return ['claim', 'trip', 'favour', 'harvest', 'picnic', 'grow'].includes(p.what) ? [{ ...r, id: `${r.id}-again`, device: 'second', at: r.at.replace('.000Z', '.500Z'), inserted_at: r.at.replace('.000Z', '.500Z') }] : [] })
  assert.ok(again.length > 10); assert.deepEqual(foldAt([...a.rows, ...again], a.config, day), whole, 'everything sent a second time is nothing')
  let x = 7; const mixed = a.rows.map((r) => [(x = (x * 1103515245 + 12345) & 0x7fffffff), r]).sort((p, q) => p[0] - q[0]).map((p) => p[1]); assert.deepEqual(foldAt(mixed, a.config, day), whole, 'in any order')
})
test('the made-up past ends when a new adventure could really begin', () => { assert.equal(pastOf('empty').today, NO_PAST); assert.ok(pastOf('late').today > NO_PAST); assert.throws(() => pastOf('week')) })

// Two phones that were offline can make more trips than there were, and a watch can take steps back. What was made still happened; the next morning should
// start from nothing, not from less than nothing. It does not yet: the count is only shown as 0. The change is two words in core/fold.ts (PROGRESS-V24.md).
test('nobody wakes up owing trips', { todo: 'core/fold.ts: Math.max(0, …) where the morning reads trips.bank and wind.bank' }, () => {
  const { rows, config, days, id } = newcomer({ life: 'steady', n: 5, past: 'empty' }), d = (n) => addDays(days[4].day, n), one = (n) => lived(d(n), { p: [], c: 0, steps: 5200 }), week = [...rows, ...one(1), ...one(2)]
  const g = foldAt(week, config, d(1)), three = [g.partner, ...g.queue].slice(0, 3).map((m) => m.uid), lead = leadsOf('meadow', g.trips.n, { regions: 1, badges: 0, own: () => false, best: g.trips.best })[0]
  const put = (t, k) => { const s = sealed(id, 'item_use', { uid: '', what: 'trip', to: JSON.stringify(t), n: k }); return { ...row(s.type, d(1), s.payload, 800), id: k, device: k } }
  const both = [...week, put({ ...tripTo(g, three, 'meadow', 0, lead), acts: ['run'] }, 'a'), put({ ...gymTrip(g, three), acts: ['run'] }, 'b')]
  assert.equal(g.trips.bank, 1); assert.equal(foldAt(both, config, d(1)).trips.bank, 0); assert.equal(foldAt(both, config, d(2)).trips.bank, 1, 'a day with one trip in it has one trip')
})
