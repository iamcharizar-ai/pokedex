import { test } from 'node:test'
import assert from 'node:assert/strict'
import { CONTESTS, RIBBONS, caredFor, readCare, ribbonId, wellKept } from './contest.ts'
import { careOf } from './events.ts'
import { addDays, buildFacts, type FactsInput } from './facts.ts'
import { foldGame } from './fold.ts'

const FROM = '2026-12-23', HABIT = { id: 'leetcode-coding', tier: 'pillar', name: 'LeetCode', spans: [{ from: '2026-08-01', to: null }] }
const play = (n: number, care?: (i: number) => Record<string, number>) => {
  const days = Array.from({ length: n }, (_, i) => addDays(FROM, i)), input = { habits: [HABIT], ticks: Object.fromEntries(days.map((d) => [d, { [HABIT.id]: `${d}T10:00:00.000Z` }])), today: days[n - 1], journey: FROM, save: { spans: [{ from: FROM, to: null }], starter: 'charmander' }, ...(care ? { care: Object.fromEntries(days.map((d, i) => [d, care(i)])) } : {}) } as unknown as FactsInput
  return foldGame(buildFacts(input))
}
test('what Life OS says of a day is read, not trusted, and the last word stands', () => {
  assert.deepEqual(readCare('{"skin":1,"hair":2,"nose":1,"body":"x"}'), { skin: 1 }); assert.equal(readCare('['), null); assert.equal(readCare('{}'), null); assert.equal(readCare(null), null)
  const row = (care: unknown, at: string) => ({ type: 'day_list', day: FROM, at, payload: { habits: '[]', care } }) as never
  assert.deepEqual(careOf([row('{"skin":0.5}', '1'), { type: 'day_list', day: FROM, at: '2', payload: { habits: '[]' } } as never]), { [FROM]: { skin: 0.5 } }, 'a list with no word on it changes nothing')
  assert.deepEqual(careOf([row('{"skin":0.5}', '1'), row('{}', '2')]), {})
})
test('a day counts from most of it, and only for the parts there were', () => {
  assert.deepEqual(caredFor({ skin: 0.6, smile: 0.59 }), ['skin']); assert.equal(wellKept({ skin: 1, smile: 0.5 }), false); assert.equal(wellKept({ skin: 1 }), true); assert.equal(wellKept({}), false); assert.equal(wellKept(undefined), false)
})
test('ribbons come with the days, all told, and a missed day costs only itself', () => {
  const g = play(9, (i) => ({ skin: i === 3 ? 0 : 1, hair: i % 3 ? 0 : 1 })); assert.equal(g.counters['contest:skin'], 8); assert.ok(g.feats.some((f) => f.id === ribbonId('skin', 0))); assert.ok(g.feats.some((f) => f.id === ribbonId('hair', 0))); assert.ok(!g.feats.some((f) => f.id === ribbonId('skin', 1)))
  assert.equal(new Set(RIBBONS.map((r) => r.id)).size, 16); for (const c of Object.values(CONTESTS)) assert.deepEqual([...c.days].sort((a, b) => a - b), c.days)
})
test('a day of all of it is one heart, and it never helps in a battle or touches a game without it', () => {
  const a = play(5), b = play(5, () => ({ skin: 1, smile: 1 })), hearts = (g: ReturnType<typeof play>) => (g.partner.fed ?? 0) + (g.partner.together ?? 0)
  assert.equal(hearts(b) - hearts(a), 5); assert.equal(b.partner.lv, a.partner.lv); assert.equal(b.today.groomed, b.partner.form); assert.equal(a.today.groomed, undefined); assert.ok(!Object.keys(a.counters).some((k) => k.startsWith('contest')))
  assert.equal(hearts(play(5, () => ({ skin: 1, smile: 0 }))), hearts(a))
})
