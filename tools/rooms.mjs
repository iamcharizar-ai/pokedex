// Every browser check of the world, a few at a time, each with its own Vite cache and its own made-up ledger.
//   node tools/rooms.mjs [how many at once, 3] [only names with this in them]      (no network, nothing real is read)
import { spawn } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
const PARTS = [['adventure-room', '1'], ['adventure-room', '2'], ['arena-room'], ['battle-resume'], ['collect-room'], ['forge-room'], ['gym-room'], ['halls-room', 'pike'], ['halls-room', 'pyramid'], ['halls-room', 'arena'], ['homes-room', '1'], ['homes-room', '2'],
  ['kit-room'], ['loss-room', 'fights'], ['loss-room', 'regions'], ['loss-room', 'apps'], ['mega-room', '1'], ['mega-room', '2'], ['quest-room'], ['story-room', '1'], ['story-room', '2'], ['story-room', '3'], ['raid-room'], ['threshold-room'], ['town-room'], ['walk-room']]
const at = Number(process.argv[2]) || 3, todo = PARTS.filter((p) => !process.argv[3] || p.join(' ').includes(process.argv[3])), here = fileURLToPath(new URL('.', import.meta.url)), bad = []
const one = ([name, ...args], slot) => new Promise((done) => {
  const cache = `${here}.cache/rooms/${slot}`, t = Date.now(); let out = ''; mkdirSync(cache, { recursive: true })
  const p = spawn(process.execPath, [`${here}${name}.mjs`, ...args], { env: { ...process.env, ROOM_CACHE: cache } })
  p.stdout.on('data', (d) => (out += d)); p.stderr.on('data', (d) => (out += d))
  p.on('close', (code) => { const s = Math.round((Date.now() - t) / 1000), who = [name, ...args].join(' '); console.log(code ? `\nFAILED ${who} (${s}s)\n${out.trim()}\n` : `ok ${who} (${s}s)`); if (code) bad.push(who); done() })
})
await Promise.all(Array.from({ length: at }, async (_, slot) => { while (todo.length) await one(todo.shift(), slot) }))
console.log(bad.length ? `${bad.length} failed: ${bad.join(', ')}` : 'every room check passed'); process.exit(bad.length ? 1 : 0)
