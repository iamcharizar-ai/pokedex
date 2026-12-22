import assert from 'node:assert/strict'
import { test } from 'node:test'
import { asMega, begin, canMega, MEGA_TURNS, replay, step, type Setup } from './battle.ts'
import { GMAX, GMAX_TEXT, maxMove } from './dynamax.ts'
import { MOVE_LIST } from './moves.ts'
import { SIGNATURE } from './special.ts'
import { SPECIES } from './species.ts'
import { readTrip } from './trips.ts'

const setup = (more = {}, over: Partial<Setup> = {}): Setup => ({ kind: 'trainer', seed: 'mega', edges: [], foes: [{ uid: 'f', form: 'blissey', lv: 60 }, { uid: 'g', form: 'blissey', lv: 60 }], squad: [{ uid: 'c', form: 'charizard', lv: 40, megas: ['charizard-megax', 'charizard-megay'], ...more }, { uid: 'p', form: 'pidgeot', lv: 40, megas: ['pidgeot-mega'] }], ...over })
const X = SPECIES.charizard.m![0], Y = SPECIES.charizard.m![1]
const own = (over = {}) => setup({ megas: [X, Y], ...over })

test('one of the three may Mega Evolve, once a battle, with the move it makes', () => {
  const b = begin(own()), a = step(b, 'g0')
  assert.ok(a.ok); assert.equal(a.next.team[0].form, X); assert.equal(a.next.team[0].base, 'charizard')
  assert.equal(a.beats[0].b, 'mega'); assert.ok(a.beats.some((x) => x.b === 'move' && x.who === 0))
  assert.equal(step(a.next, 'g0').ok, false)
  const s = step(a.next, 's1'); assert.equal(canMega(s.next), false)
  assert.equal(step(b, 'g1.1').next.team[0].form, Y); assert.equal(step(b, 'g0.2').ok, false); assert.equal(step(b, 'g9').ok, false)
})
test('its turns run only while it stands there, and then it is itself again', () => {
  let b = step(begin(own()), 'g0').next
  assert.equal(b.team[0].mega, MEGA_TURNS - 1)
  b = step(b, 's1').next; b = step(b, 'm0').next
  assert.equal(b.team[0].mega, MEGA_TURNS - 1); assert.equal(b.team[0].form, X)
  b = step(b, 's0').next
  assert.equal(b.team[0].mega, MEGA_TURNS - 2)
  const last = step(b, 'm0')
  assert.equal(last.next.team[0].form, 'charizard'); assert.equal(last.next.team[0].base, undefined)
  assert.ok(last.beats.some((x) => x.b === 'mega' && !x.on))
  assert.deepEqual([last.next.team[0].atk, last.next.team[0].types], [begin(own()).team[0].atk, begin(own()).team[0].types])
})
test('on the day its stone is on the Momentum row it lasts the battle', () => {
  let b = step(begin(own({ lit: true })), 'g0').next
  for (let i = 0; i < 5 && !b.over && b.team[0].hp > 0; i++) b = step(b, 'm0').next
  if (b.team[0].hp > 0) assert.equal(b.team[0].form, X)
})
test('when is a choice: it moves first, and shakes off a status and what was lowered, but keeps what was built', () => {
  const b = begin(own({ lv: 60 }))
  b.foes[0].spe = 999; b.plan = 'body-slam'; b.team[0].status = 'burn'; b.team[0].steps = [2, -2, -1]
  const s = step(b, 'g0'), first = s.beats.find((x) => x.b === 'move')
  assert.equal(first && 'who' in first && first.who, 0)
  const see = asMega(b).team[0]
  assert.equal(see.status, null); assert.deepEqual(see.steps, [2, 0, 0]); assert.equal(b.team[0].status, 'burn')
})
test('a battle from before the choice plays as it did: a Mega that walked in stays one, and nobody can change', () => {
  const old = own({ form: X, megas: undefined }), b = begin(old)
  assert.equal(b.team[0].form, X); assert.equal(canMega(b), false); assert.equal(step(b, 'g0').ok, false)
  assert.equal(replay(old, ['m0', 'm0', 'm0']).team[0].form, X)
})
test('a record may only name the Megas of that very form', () => {
  const t = (megas: unknown) => readTrip(JSON.stringify({ v: 1, n: 1, place: 'meadow', way: 0, foes: [], edges: [], acts: [], squad: [{ uid: 'c', form: 'charizard', lv: 9, megas }] }))
  assert.ok(t([X, Y])); assert.equal(t(['gengar-mega']), null); assert.equal(t('x'), null)
})
test('in the den it is one or the other: a giant cannot Mega Evolve, a Mega cannot grow', () => {
  const den = own({ giga: SPECIES.charizard.gm }); den.foes = [{ uid: 'raid', form: 'snorlax-gmax', lv: 30 }]; den.rule = { id: 'raid', type: '' }
  const g = step(begin(den), 'd0').next, m = step(begin(den), 'g0').next
  assert.equal(step(g, 'g0').ok, false); assert.equal(step(m, 'd0').ok, false)
  const later = step(m, 's1').next; if (!later.mustSwitch) assert.ok(step(later, 'd0').ok)
})
test('every giant form does one thing that growing alone does not', () => {
  const of = Object.keys(SIGNATURE).filter((id) => SPECIES[id]?.gm)
  for (const id of of) {
    assert.ok(GMAX[id], `${id} has no effect of its own`)
    const m = Object.values(MOVE_LIST).find((x) => x.p && x.t === SPECIES[id].t); if (!m) continue
    const mine = maxMove(m, id, SPECIES[id].t), plain = maxMove(m, null, SPECIES[id].t)
    assert.equal(mine.n, `G-Max ${SIGNATURE[id]}`); assert.equal(mine.text, GMAX_TEXT[GMAX[id]]); assert.equal(plain.g, undefined); assert.notEqual(mine.n, plain.n)
    if (GMAX[id] === 'ail') assert.ok(mine.st, id)
  }
  assert.equal(new Set(of.map((id) => GMAX[id])).size, 6)
})
test('the six effects do what they say', () => {
  const den = (form: string): Setup => ({ kind: 'trainer', seed: 'gm', edges: [], rule: { id: 'raid', type: '' }, foes: [{ uid: 'raid', form: 'blissey', lv: 60 }], squad: [{ uid: 'a', form, lv: 60, giga: SPECIES[form].gm }, { uid: 'b', form: 'pidgeot', lv: 60 }] })
  const own1 = (form: string) => { const b = begin(den(form)); b.foes[0].atk = 1; const k = b.team[0].kit.findIndex((id) => MOVE_LIST[id].p && MOVE_LIST[id].t === b.team[0].types[0]); return { b, k } }
  const c = own1('charizard'); let x = step(c.b, `d${c.k}`); assert.equal(x.next.raid!.linger, 3); assert.ok(x.beats.some((q) => q.b === 'chip' && q.who === 1))
  const s = own1('snorlax'); s.b.team[1].hp = 10; x = step(s.b, `d${s.k}`); assert.ok(x.next.team[1].hp > 10)
  const d = own1('drednaw'); d.b.raid!.wall = 4; d.b.raid!.raised = 1; x = step(d.b, `d${d.k}`); assert.equal(x.next.raid!.wall, 0)
})
test('a turn never changes the battle it came from', () => {
  for (const rule of [undefined, 'raid', 'judge', 'mood'] as const) {
    const s = own({ mood: 'steady', giga: SPECIES.charizard.gm }); if (rule) s.rule = { id: rule, type: '' }
    let b = begin(s)
    for (const act of ['g0', 'd0', 'm1', 'o0', 's1', 'm0', 'o1', 'm2']) { const was = JSON.stringify(b), n = step(b, act); assert.equal(JSON.stringify(b), was, `${rule} ${act}`); b = n.next }
  }
})
