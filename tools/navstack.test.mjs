// Back, on the phone and on the screen, against a history that answers late, as a browser's does.   node --test tools/navstack.test.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import { navStack } from '../src/world/navstack.ts'

/** A browser's history: go() lands later, and pushing drops whatever was ahead. */
function browser(entries = [null], at = entries.length - 1) {
  const b = { entries: [...entries], at, late: [], nav: null, get state() { return this.entries[this.at] },
    pushState(s) { this.entries = [...this.entries.slice(0, this.at + 1), s]; this.at++ }, replaceState(s) { this.entries[this.at] = s },
    go(n) { this.late.push(n) },
    /** the browser gets round to it */
    settle() { while (this.late.length) { const n = this.late.shift(), to = this.at + n; if (to < 0 || to >= this.entries.length) { this.left = true; continue } this.at = to; this.nav.popped(this.state) } },
    user(n) { this.go(n); this.settle() } }
  return b
}
const start = (b, first = []) => { const s = navStack(b, first, () => {}); b.nav = s; s.begin(); s.begin(); return s }

test('open three, and Back closes them one at a time', () => {
  const b = browser(), n = start(b)
  n.open('trail'); n.open('mon'); n.open('forge')
  b.user(-1); assert.deepEqual(n.get(), ['trail', 'mon'])
  n.back(); b.settle(); assert.deepEqual(n.get(), ['trail'])
  b.user(-1); assert.deepEqual(n.get(), [])
  assert.equal(b.at, 0)
})
test('a tab closes everything and leaves no empty steps behind', () => {
  const b = browser(), n = start(b)
  n.open('mon'); n.open('forge'); n.clear(); b.settle()
  assert.deepEqual(n.get(), [])
  assert.equal(b.at, 0, 'the next Back leaves the app, as it should')
  // and it goes on working afterwards
  n.open('map'); assert.equal(b.at, 1); b.user(-1); assert.deepEqual(n.get(), []); assert.equal(b.at, 0)
})
test('something opened before the browser has gone back waits for it', () => {
  const b = browser(), n = start(b)
  n.open('mon'); n.open('forge'); n.clear(); n.open('trail')
  b.settle()
  assert.deepEqual(n.get(), ['trail'])
  assert.deepEqual([b.at, b.entries.length], [1, 2])
  b.user(-1); assert.deepEqual(n.get(), [])
})
test('two quick taps on Back close one thing', () => {
  const b = browser(), n = start(b)
  n.open('a'); n.open('b'); n.back(); n.back(); b.settle()
  assert.deepEqual(n.get(), ['a'])
})
test('swapping (a fight for its trail) adds no step', () => {
  const b = browser(), n = start(b)
  n.open('trail'); n.swap('battle'); assert.equal(b.at, 1); n.swap('mon')
  b.user(-1); assert.deepEqual([n.get(), b.at], [[], 0])
})
test('a room opened by a link closes by its own Back, and what opens over it by the phone’s', () => {
  const b = browser(), n = start(b, ['garden'])
  n.open('mart'); b.user(-1); assert.deepEqual(n.get(), ['garden'])
  n.back(); b.settle(); assert.deepEqual(n.get(), [])
  assert.equal(b.left, undefined, 'the app is still there')
  const c = browser(), m = start(c, ['garden']); m.open('mart'); m.clear(); c.settle(); assert.deepEqual([m.get(), c.at], [[], 0])
})
test('a reload with things open goes back to where the app began', () => {
  const b = browser([null, { over: 1 }, { over: 2 }]), n = start(b)
  n.open('battle') // a kept fight, asked for at once
  b.settle()
  assert.deepEqual([n.get(), b.at], [['battle'], 1])
  b.user(-1); assert.equal(b.at, 0)
})
test('a reload of a fight in a room that a link opened stays in the app', () => {
  const b = browser(['before the app', null], 1), n = start(b, ['den'])
  n.open('battle'); assert.equal(b.at, 2)
  // the page is loaded again on that entry, with the same link
  const c = browser(b.entries, b.at), m = start(c, ['den']); m.open('battle'); c.settle()
  assert.equal(c.at, 2); assert.deepEqual(m.get(), ['den', 'battle']); c.user(-1); assert.deepEqual([m.get(), c.at], [['den'], 1])
})
test('Forward to something closed comes back by itself', () => {
  const b = browser(), n = start(b)
  n.open('a'); n.open('b'); b.user(-2); assert.deepEqual(n.get(), [])
  b.user(2)
  assert.deepEqual([n.get(), b.at], [[], 0])
})
test('Forward after leaving a linked room does not skip past the app', () => {
  const b = browser(['previous site', null], 1), n = start(b, ['frontier'])
  n.open('factory'); n.open('battle'); n.clear(); b.settle()
  b.user(2)
  assert.deepEqual([n.get(), b.at, b.left], [[], 1, undefined])
  n.open('party'); n.back(); b.settle()
  assert.deepEqual([n.get(), b.at], [[], 1])
})
test('a long press back over several closes several', () => {
  const b = browser(), n = start(b)
  n.open('a'); n.open('b'); n.open('c'); b.user(-2)
  assert.deepEqual(n.get(), ['a'])
})
