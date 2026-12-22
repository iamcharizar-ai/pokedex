// Exact frames of something moving: the page's clock is held still and stepped, so a slow computer cannot blur what is judged.
//   node tools/motion-frames.mjs <out.png> <query> <button to press> <crop css | -> <ms ms ms ...>      env: SIZE=375x812 SCALE=2 BASE=http://localhost:5192 BEFORE="a;b"
import { chromium } from 'playwright'
import { PNG } from 'pngjs'
import fs from 'node:fs'
const [out, query, press, crop, ...at] = process.argv.slice(2), [width, height] = (process.env.SIZE ?? '375x812').split('x').map(Number)
const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] }), c = await b.newContext({ viewport: { width, height }, deviceScaleFactor: Number(process.env.SCALE ?? 1), serviceWorkers: 'block', reducedMotion: process.env.RM ? 'reduce' : 'no-preference' }), p = await c.newPage()
p.on('pageerror', (e) => console.log('page error:', e.message))
await p.clock.install({ time: new Date('2027-01-01T10:00:00') })
await p.goto(`${process.env.BASE ?? 'http://localhost:5192'}/${query}`)
await p.waitForTimeout(2500)
await p.clock.pauseAt(new Date('2027-01-01T10:01:00')) // from here time moves only when it is told to
for (let i = 0; i < 10; i++) { await p.clock.runFor(100); await p.waitForTimeout(40) }
const tap = async (t) => { const ok = await p.evaluate((t) => { const el = /^[.#[]/.test(t) ? document.querySelector(t) : [...document.querySelectorAll('button')].find((x) => (x.getAttribute('aria-label') ?? x.textContent).trim().startsWith(t) || x.textContent.trim().startsWith(t)); el?.click(); return Boolean(el) }, t); if (!ok) console.log('nothing called', t) }
for (const s of (process.env.BEFORE ?? '').split(';').filter(Boolean)) { if (/^\d+$/.test(s)) for (let i = 0; i < +s; i += 50) await p.clock.runFor(50); else await tap(s); await p.waitForTimeout(60) }
if (press !== '-') await tap(press)
const shots = []; let now = 0
for (const t of at.map(Number)) { while (now < t) { const step = Math.min(16, t - now); await p.clock.runFor(step); now += step } shots.push(PNG.sync.read(crop === '-' ? await p.screenshot() : await p.locator(crop).first().screenshot())) }
const W = shots.reduce((n, s) => n + s.width + 4, -4), H = Math.max(...shots.map((s) => s.height)), sheet = new PNG({ width: W, height: H })
let x = 0; for (const s of shots) { PNG.bitblt(s, sheet, 0, 0, s.width, s.height, x, 0); x += s.width + 4 }
fs.writeFileSync(out, PNG.sync.write(sheet)); console.log(shots.length, 'frames', at.join(' ')); await b.close()
