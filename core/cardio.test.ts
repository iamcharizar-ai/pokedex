import test from 'node:test'
import assert from 'node:assert/strict'
import { bodyOf, exerciseOf, type GameEvent } from './events.ts'
import { cardioDays } from './cardio.ts'
import { CARDIO_DAY_MIN, ranOn } from './fitness.ts'
const D = '2027-01-05', ev = (type: string, payload: Record<string, unknown>, day = D): GameEvent => ({ type, day, at: `${day}T10:00:00Z`, payload })
const did = (id: string, min: number, kind = 'cycle', day = D) => ev('cardio', { id, min, kind }, day)

test('a session Strong and the band both saw is one: the larger reading, in either order', () => {
  for (const rows of [[did('a', 30), ev('vitals', { cardioMin: 28, cardioN: 1, cardioKinds: 'cycle' })], [ev('vitals', { cardioMin: 28, cardioN: 1, cardioKinds: 'cycle' }), did('a', 30)]]) {
    assert.equal(bodyOf(rows)[D].cardioMin, 30); assert.deepEqual(exerciseOf(rows)[D], { cardioMin: 30, cardioN: 1, cardioKinds: 'cycle' })
  }
  assert.equal(bodyOf([did('a', 30), ev('vitals', { cardioMin: 55, cardioN: 2 })])[D].cardioMin, 55, 'the band also saw a run')
})
test('the band read the day and saw no cardio, or was never heard from: Strong’s word counts', () => {
  assert.equal(bodyOf([ev('vitals', { steps: 4000, cardioMin: 0 }), did('a', 20)])[D].cardioMin, 20)
  const only = bodyOf([did('a', 20)]); assert.deepEqual(only, { [D]: { cardioMin: 20 } }); assert.equal(ranOn({ body: only[D] }), true); assert.ok(20 >= CARDIO_DAY_MIN)
  assert.equal(bodyOf([ev('vitals', { cardioMin: 25 }), did('a', 20), ev('vitals', { cardioMin: null })])[D].cardioMin, 20)
})
test('two on a day add up, a row twice is one, a deleted one is gone, and nonsense is nothing', () => {
  assert.deepEqual(cardioDays([did('a', 20), did('a', 20), did('b', 10, 'run')])[D], { min: 30, n: 2, kinds: ['cycle', 'run'], at: `${D}T10:00:00Z` })
  assert.deepEqual(bodyOf([did('a', 20), ev('cardio_delete', { id: 'a' }, '2027-01-06')]), {})
  assert.deepEqual(bodyOf([ev('cardio', { id: 'x', min: 'lots' }), ev('cardio', { min: 20 }), ev('cardio', { id: 'y', min: -5 })]), {})
})
