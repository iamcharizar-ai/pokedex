// The journal and the shelf, from made-up histories.   node --test tools/journal.test.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import { fixture } from '../src/lib/fixtures.ts'
import { ingest } from '../src/lib/ingest.ts'
import { buildFacts } from '../core/facts.ts'
import { foldGame } from '../core/fold.ts'
import { journalOf, keepsakesOf, search } from '../src/world/journal.ts'
const made = (n) => { const f = fixture(n), facts = buildFacts(ingest(f.events, f.config, f.today)); return { g: foldGame(facts), facts } }
const { g, facts } = made('lair'), all = journalOf(g, facts)
test('newest day first, each day once, nothing empty and no undefined in a sentence', () => {
  assert.ok(all.length > 60)
  all.slice(1).forEach((d, i) => assert.ok(d.day < all[i].day))
  for (const d of all) { assert.ok(d.entries.length); for (const e of d.entries) { assert.ok(e.text.length > 5 && !/undefined|NaN|null/.test(e.text), e.text); assert.ok(e.icon) } }
})
test('the fight in the lair is there, and a catch is told once', () => {
  assert.ok(all.some((d) => d.entries.some((e) => /You faced Kyogre at Saltglass Coast/.test(e.text))))
  for (const d of all) { const who = d.entries.filter((e) => /joined you|came with you/.test(e.text)).map((e) => e.uid); assert.equal(new Set(who).size, who.length, d.day) }
})
test('asked for one kind, a word, or the days to remember', () => {
  assert.ok(search(all, { kind: 'big' }).every((d) => d.entries.every((e) => e.big)))
  assert.ok(search(all, { words: 'kyogre' }).length >= 1); assert.equal(search(all, { words: 'zzzz' }).length, 0)
  assert.deepEqual(search(all, {}), all)
})
test('every keepsake happened on a day of the game, once', () => {
  for (const n of ['week', 'late', 'forge', 'lair', 'empty']) { const m = made(n), k = keepsakesOf(m.g, m.facts); assert.equal(new Set(k.map((x) => x.id)).size, k.length); for (const x of k) { assert.ok(x.day && x.day <= (m.g.today.day || '9999'), `${n} ${x.id} ${x.day} ${m.g.today.day}`); assert.ok(!/undefined|NaN/.test(x.text + x.name), x.text) } }
  const ids = keepsakesOf(g, facts).map((x) => x.id); for (const id of ['start', 'badge', 'star']) assert.ok(ids.includes(id), `${id} of ${ids}`)
})
test('what Arbor and Woodshed say is told as theirs, and a milestone is kept', async () => {
  const { deedsFrom } = await import('../src/world/deeds.ts'), f = fixture('late'), day = facts[40].day
  const row = (i, payload) => ({ type: 'skill', at: `${facts[40 + i].day}T09:00:00.000Z`, day: facts[40 + i].day, payload, device: 'fixture' })
  const input = ingest([...f.events, row(0, { skillId: 'pushup', got: 12, done: true }), row(3, { skillId: 'pushup', got: 22, done: true }), row(9, { skillId: 'pushup', got: 41, done: true })], f.config, f.today), deeds = deedsFrom(input), m = made('late')
  assert.ok(deeds.some((d) => d.source === 'arbor' && d.subject === 'pushup' && d.size === 3), JSON.stringify(deeds.slice(0, 3))); assert.ok(day)
  const j = journalOf(m.g, m.facts, deeds); assert.ok(j.some((d) => d.entries.some((e) => /^Push-Up\. Full standard/.test(e.text) && e.big)))
  assert.ok(keepsakesOf(m.g, m.facts, deeds).some((k) => k.id === 'chalk')); assert.ok(!keepsakesOf(m.g, m.facts).some((k) => k.id === 'chalk')); assert.deepEqual(deedsFrom(null), [])
})
