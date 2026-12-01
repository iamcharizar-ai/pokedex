// The level gifts of a partner that steps aside: a choice of two every MILESTONE_EVERY levels, the last level too (core/fold.ts gain).
// Fully trained, or at MAX_LEVEL, the next Pokemon takes its place in the same stroke, and the gifts the old one crossed must still wait in Collect.
//   node --test core/lastgift.test.ts
import test from 'node:test'
import assert from 'node:assert/strict'
import { addDays, type DayFacts, type HabitFact, type ItemUse } from './facts.ts'
import { foldGame, type Game } from './fold.ts'
import { LAST_GIFT, MAX_LEVEL, V21_FIX, levelOf, setLastGift, setV22Start } from './rules.ts'

const START = V21_FIX
setV22Start(START) // this file runs in its own process: version 22 is on from the first day
const SHIPPED = LAST_GIFT
setLastGift(START) // and so is the last gift

const H = (id: string, tag: HabitFact['tag'], worth: number, extra: Partial<HabitFact> = {}): HabitFact => ({ id, tag, worth, pillar: worth === 100, frac: 1, done: true, ...extra })
/** A day with all four pillars and the chores done; `more` is one more chore worth that much XP, for a day that crosses many levels at once. */
const day = (i: number, more = 0, uses: Omit<ItemUse, 'day'>[] = []): DayFacts => ({
  day: addDays(START, i),
  habits: [
    H('sleep-before-10', 'sleep', 100, { frac: 0.9, measured: true }), H('leetcode-coding', 'code', 100), H('gym', 'fitness', 100), H('arbor-morning', 'arbor', 100),
    ...Array.from({ length: 8 }, (_, k) => H(`chore-${k}`, 'routine', 1)),
    ...(more ? [H('marathon', 'routine', more)] : []),
  ],
  body: { sleepScore: 90, steps: 5000 },
  marks: { workouts: 1, records: 0, clean: 0, owned: 0, gear: [] },
  live: ['sleep', 'code', 'fitness', 'arbor', 'routine'],
  uses: uses.map((u) => ({ ...u, day: addDays(START, i) })),
})
const days = (n: number): DayFacts[] => Array.from({ length: n }, (_, i) => day(i))
/** the shortest run of full days after which `when` is true */
function until(when: (g: Game) => boolean): { facts: DayFacts[]; g: Game } {
  for (let n = 1; n <= 200; n++) {
    const facts = days(n), g = foldGame(facts)
    if (when(g)) return { facts, g }
  }
  throw new Error('not within 200 days')
}
/** the levels of this Pokemon whose choice is waiting in Collect */
const waiting = (g: Game, uid: string): number[] => g.held.filter((h) => h.key.startsWith(`level:${uid}:`)).map((h) => Number(h.key.split(':')[2])).sort((a, b) => a - b)

test('the day a partner is fully trained, the choice for its last level waits in Collect', () => {
  const { g } = until((x) => x.moments.some((m) => m.kind === 'graduate'))
  const done = g.graduates[0]
  assert.notEqual(g.partner.uid, done.uid, 'the next one has stepped up')
  const last = levelOf(done.xp)
  assert.ok(waiting(g, done.uid).includes(last), `no choice for Lv ${last}: ${JSON.stringify(waiting(g, done.uid))}`)
  assert.equal(g.held.find((h) => h.key === `level:${done.uid}:${last}`)!.choice?.length, 2)
})

test('every level gift crossed on the way out is held, not only the last', () => {
  const { facts, g: before } = until((x) => levelOf(x.partner.xp) >= 40)
  const uid = before.partner.uid
  assert.ok(levelOf(before.partner.xp) < 45)
  const g = foldGame([...facts, day(facts.length, 7000)])
  assert.ok(g.graduates.some((m) => m.uid === uid), 'fully trained in one day')
  assert.deepEqual(waiting(g, uid).filter((lv) => lv > 40), [45, 50])
})

test('a fully trained Pokemon that led again gets the choice for the last level of all as it steps aside', () => {
  setV22Start(addDays(START, 40)) // only before version 22 could a fully trained Pokemon lead again
  try {
    const { facts, g: first } = until((x) => x.moments.some((m) => m.kind === 'graduate'))
    const uid = first.graduates[0].uid
    const led = [...facts, day(facts.length, 0, [{ what: 'lead', uid, item: '' }])]
    while (led.length < 42) led.push(day(led.length))
    const before = foldGame(led)
    assert.equal(before.partner.uid, uid, 'it is the partner again')
    assert.ok(levelOf(before.partner.xp) < MAX_LEVEL - 5)
    const g = foldGame([...led, day(led.length, 60000)])
    assert.ok(g.moments.some((m) => m.kind === 'master' && m.uid === uid))
    const from = levelOf(before.partner.xp)
    assert.deepEqual(waiting(g, uid).filter((lv) => lv > from), Array.from({ length: MAX_LEVEL / 5 }, (_, k) => (k + 1) * 5).filter((lv) => lv > from))
  } finally { setV22Start(START) }
})

test('the day before it starts, a partner stepping aside folds as it always did; from the day itself it is paid', () => {
  assert.equal(SHIPPED, '2026-12-01')
  const { facts, g: paid } = until((x) => x.moments.some((m) => m.kind === 'graduate'))
  const uid = paid.graduates[0].uid, on = facts[facts.length - 1].day
  const at = (start: string): Game => { setLastGift(start); return foldGame(facts) }
  try {
    const never = at('2099-01-01'), later = at(addDays(on, 1))
    assert.deepEqual(waiting(later, uid), [], 'nothing for a day before it starts')
    assert.equal(JSON.stringify(later), JSON.stringify(never))
    const onTheDay = at(on)
    assert.deepEqual(waiting(onTheDay, uid), [50])
    // the choice waiting in Collect is the only difference
    assert.deepEqual({ ...onTheDay, held: onTheDay.held.filter((h) => h.key !== `level:${uid}:50`) }, never)
  } finally { setLastGift(START) }
})
