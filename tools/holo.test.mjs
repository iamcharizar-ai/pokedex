// What a card's finish is: a finish means something, so a plain card stays plain.
//   node --test tools/holo.test.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import { GOLD_EDGE, PRISM, finishFor, paletteFor, revealFinish, tagsFor, toHex, toHsl } from '../src/fx/finish.ts'

const FIRE = '#ee8130'
const of = (t) => finishFor({ type: 'Fire', rarity: 'C', ...t }, FIRE)

test('a common Pokemon in the party keeps the plain card', () => {
  assert.equal(of({}), null)
})

test('each step of rarity adds a layer', () => {
  const layers = (f) => [f.flow > 0, f.streak > 0, f.spark > 0, f.rim > 0]
  assert.deepEqual(layers(of({ rarity: 'U' })), [true, false, false, false])
  assert.deepEqual(layers(of({ rarity: 'R' })), [true, true, false, false])
  assert.deepEqual(layers(of({ rarity: 'L' })), [true, true, true, true])
  assert.ok(of({ rarity: 'R' }).flow > of({ rarity: 'U' }).flow)
})

test('shiny sparkles, a Mega wears the prism, the partner a gold edge', () => {
  assert.equal(of({ shiny: true }).spark, 1)
  assert.deepEqual(of({ mega: true }).colours, PRISM)
  assert.equal(of({ mega: true }).rim, 1)
  const partner = of({ partner: true })
  assert.deepEqual(partner.edge, GOLD_EDGE)
  assert.equal(partner.flow, 0, 'a common partner gains the edge and keeps its own art field')
})

test('the card you open is alive whatever its rarity', () => {
  assert.ok(of({ hero: true }).flow > 0)
  assert.equal(of({ hero: true }).spark, 0)
})

test('a Pokemon arriving is lit whatever its rarity, and rarity still shows', () => {
  const reveal = (t) => revealFinish('ordinary', { type: 'Fire', rarity: 'C', ...t }, FIRE)
  assert.ok(reveal({}).flow >= 0.9 && reveal({}).streak === 1)
  assert.deepEqual([reveal({}).spark, reveal({}).rim], [0, 0])
  assert.deepEqual([reveal({ rarity: 'L' }).spark, reveal({ rarity: 'L' }).rim], [1, 1])
  assert.equal(reveal({ shiny: true }).spark, 1)
})

test('news with no Pokemon is lit only when it is big or rare', () => {
  assert.equal(revealFinish('ordinary'), null)
  assert.deepEqual(revealFinish('big').edge, GOLD_EDGE)
  assert.deepEqual(revealFinish('rare').colours, PRISM)
})

test('the tags say why it glows', () => {
  assert.deepEqual(tagsFor({ rarity: 'C' }), ['Common'])
  assert.deepEqual(tagsFor({ rarity: 'L', shiny: true, mega: true }), ['Legendary', 'Shiny', 'Mega'])
})

test('a palette is four colours made from the type, readable even for a dull one', () => {
  for (const type of ['#a8a77a', '#705746', '#b7b7ce', '#f7d02c', '#000000', '#ffffff']) {
    const p = paletteFor(type, 40)
    assert.equal(p.length, 4)
    for (const c of p) assert.match(c, /^#[0-9a-f]{6}$/)
    assert.ok(toHsl(p[1])[1] > 0.45, `${type} stays coloured`)
  }
  assert.equal(toHex(...toHsl(FIRE)), FIRE)
})
