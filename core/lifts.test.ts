// Records counted from Strong: the old reading for every day before the journey, Strong's own from its first day.
import test from 'node:test'
import assert from 'node:assert/strict'
import { strongMarks } from './strong.ts'
import { buildFacts } from './facts.ts'
const w = (id: string, day: string, exerciseId: string, type: string, sets: [number | null, number][]) => ({ type: 'workout', day, payload: { gear: JSON.stringify({ id, finishedAt: `${day}T12:00:00Z`, exercises: [{ exerciseId, sets: sets.map(([kg, reps]) => ({ kg, reps })) }] }), lib: JSON.stringify({ [exerciseId]: { type } }) } })
const more = [w('a', '2027-01-01', 'assisted-pull-up', 'assisted', [[20, 8]]), w('b', '2027-01-03', 'assisted-pull-up', 'assisted', [[30, 14]]), w('c', '2027-01-05', 'assisted-pull-up', 'assisted', [[15, 6]])]
test('more reps with more help was a record and is not one from the journey on; less help was not and is', () => {
  const old = strongMarks(more); assert.equal(old['2027-01-03'].records, 1); assert.equal(old['2027-01-05'].records, undefined)
  const now = strongMarks(more, '2027-01-02'); assert.equal(now['2027-01-03'].records, undefined); assert.equal(now['2027-01-05'].records, 1)
})
test('days before the journey keep what they were paid, whenever it opens', () => {
  const old = strongMarks(more)
  for (const from of ['2027-01-04', '2027-01-05', '2027-01-06', '2099-01-01']) for (const day of ['2027-01-01', '2027-01-03', '2027-01-05']) if (day < from) assert.deepEqual(strongMarks(more, from)[day], old[day], `${from} ${day}`)
  assert.deepEqual(strongMarks(more, null), old)
})
test('one lift is one record a session, as Strong shows it', () => { const l = [w('a', '2027-01-01', 'bench-press', 'weight', [[60, 8]]), w('b', '2027-01-03', 'bench-press', 'weight', [[62.5, 9]])]; assert.equal(strongMarks(l, '2027-01-01')['2027-01-03'].records, 1) })
test('a finished lesson is the whole of the day’s Arbor practice, before Life OS has ticked it; the old share of the list still counts without one', () => {
  const day = '2026-12-22', at = `${day}T06:00:00.000Z`, plans = { [day]: { morning: ['a', 'b', 'c', 'd'] } }, practice = { [day]: { a: { done: true, at } } }
  const habits = [{ id: 'arbor-morning', tier: 'pillar', name: 'Arbor', spans: [{ from: '2026-01-01', to: null }] }]
  const frac = (lessons?: Record<string, Record<string, { done: boolean; at: string }>>) => buildFacts({ habits, ticks: {}, arbor: { plans, practice, ...(lessons ? { lessons } : {}) }, today: day } as never).find((f) => f.day === day)!.habits.find((h) => h.id === 'arbor-morning')!.frac
  assert.equal(frac(), 0.25); assert.equal(frac({ [day]: { L: { done: true, at } } }), 1); assert.equal(frac({ [day]: { L: { done: false, at } } }), 0.25)
})
