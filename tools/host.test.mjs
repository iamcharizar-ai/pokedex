// What the host refuses before it builds anything: a release was lost to the first of these on 23 Dec 2026.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
test('vercel.json stays inside what the host takes', () => {
  const v = JSON.parse(fs.readFileSync(new URL('../vercel.json', import.meta.url), 'utf8'))
  for (const k of ['ignoreCommand', 'buildCommand', 'installCommand']) if (v[k]) assert.ok(v[k].length <= 256, k + ' is ' + v[k].length + ' characters, 256 at most')
})
