// How the story comes, day by day, to somebody living an ordinary life: a simulated newcomer plays, and every scene waiting is had the day it can be.
//   node tools/story-pace.mjs [light|steady|full] [days]      nothing real is read or written
import { newcomer } from './newcomer.mjs'
import { seen, waiting } from '../src/story/index.ts'
const [life = 'steady', n = '28'] = process.argv.slice(2), { days } = newcomer({ life, n: Number(n), starter: 'squirtle', roam: true })
const done = { 'oak-start': '0' }, on = { 'oak-start': days[0].day }; let quiet = 0, k = 0
days.forEach(({ day, game: g }, i) => {
  const had = []
  for (let more = true; more;) { more = false; const now = { ...g, story: { done, on } }, all = waiting(now, seen(now, true)); const c = all[k++ % Math.max(1, all.length)]; if (c) { done[c.id] = '0,0,0'; on[c.id] = day; had.push(c.id); more = true } }
  if (!had.length) quiet++
  console.log(`day ${String(i + 1).padEnd(3)} badges ${g.trips.badges} trips ${String(g.trips.n).padEnd(4)} places ${String(g.trips.open.length).padEnd(3)} ${had.join(', ')}`)
})
console.log(`${Object.keys(done).length} scenes, ${quiet} days with none`)
