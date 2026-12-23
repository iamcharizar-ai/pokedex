// Things too small to tap, without a name, wider than the screen, or cut off, on every screen of the world.   node tools/a11y-world.mjs [url] [part/of, as 1/3] [only screens with this in their name]
// Needs the fixture server running (npm run dev with ?fixture=). Nothing real is read. Contrast and reading order still want eyes.
import { chromium } from 'playwright'
const base = process.argv[2] ?? 'http://localhost:5192', b = await chromium.launch(), found = new Map(), [part, of] = (process.argv[3] ?? '1/1').split('/').map(Number)
const SCREENS = [['fresh', 'story'], ['fresh', 'home'], ['late', 'home'], ['late', 'party'], ['late', 'map'], ['kit', 'bag'], ['kit', 'bag', '.pocket:nth-of-type(3) .thing'], ['late', 'dex'], ['late', 'dex', '.dex-grid .own'], ['kit', 'party', '.pm-1'], ['kit', 'party', '.team-new'], ['late', 'gym'], ['late', 'frontier'], ['mega', 'frontier', '.h-tower|.hall-card .big'], ['mega', 'frontier', '.h-factory|.hall-card .big'], ['mega', 'frontier', '.h-palace|.hall-card .big'], ['mega', 'frontier', '.h-pike|.hall-card .big'], ['mega', 'frontier', '.h-pyramid|.hall-card .big'], ['forge', 'forge'], ['late', 'day'], ['late', 'garden'], ['late', 'nursery'], ['late', 'boss'], ['late', 'lab'], ['late', 'mart'], ['late', 'trainer'], ['late', 'trainer', '.me-tabs button:nth-child(2)'], ['late', 'trainer', '.me-tabs button:nth-child(3)'], ['late', 'trainer', '.me-tabs button:nth-child(4)'], ['late', 'mart', '.goods button'], ['late', 'garden', '.gard-tabs button:nth-child(2)'], ['kit', 'nursery'], ['kit', 'quests'], ['lair', 'quests'], ['mega', 'frontier', '.h-dome|.hall-card .big'], ['mega', 'frontier', '.h-arena|.hall-card .big'], ['late', 'dewfall'], ['late', 'halt'], ['late', 'gate'], ['late', 'home', '.morning .big'], ['late', 'garden', '.gard-tabs button:nth-child(1)|.bed-1'], ['mega', 'gym', '.gym-panel .big|.a-mega:not([disabled])'], ['mega', 'boss', '.den-panel .big|.a-mega:not([disabled])'], ['kit', 'trials'], ['kit', 'trials', '.hang'], ['late', 'collect'], ['fresh', 'collect'], ['fresh', 'home'], ['fresh', 'mart'], ['fresh', 'gate'], ['fresh&day=0', 'trainer', '.me-tabs button:last-child'], ['fresh&day=0', 'trainer', '.me-tabs button:last-child|button:has-text("Begin a new one")'], ['fresh', 'trainer', '.me-tabs button:last-child']]
const look = async (p, [fx, go, click], size) => {
  await p.goto(`${base}/?fixture=${fx}&go=${go}&screen=${click ?? go}`)
  await p.waitForFunction(() => document.querySelector('.w-shell') && !document.querySelector('.w-load'), null, { timeout: 20000 })
  await p.waitForTimeout(500)
  // the Professor comes first on a first morning; the opening itself is looked at as `fresh, home`
  if (fx === 'fresh' && go !== 'home') { await p.waitForTimeout(700); if (await p.locator('.sy-skip').count()) { await p.locator('.sy-skip').click(); await p.locator('.sy-pick button').first().click(); await p.locator('.sy-skip').click(); await p.locator('.sy-gift').click(); await p.waitForTimeout(400) } }
  for (const c of (click ?? '').split('|').filter(Boolean)) { await p.locator(c).first().click(); await p.waitForTimeout(500) }
  const bad = await p.evaluate(() => {
    const out = [], root = [...document.querySelectorAll('.w-over')].at(-1) ?? document.querySelector('.w-shell'), W = innerWidth
    for (const el of root.querySelectorAll('button, a, input, select, [role=tab], [role=radio]')) {
      const r = el.getBoundingClientRect(); if (!r.width || el.closest('[inert], .fixturetag') || getComputedStyle(el).visibility === 'hidden') continue
      const who = `${el.tagName.toLowerCase()}.${String(el.className).split(' ')[0]}`
      // a touch area drawn past the edge (::before, inset below nothing) counts as part of the thing
      const pad = getComputedStyle(el, '::before'), more = pad.position === 'absolute' && pad.content !== 'none' ? [parseFloat(pad.width) || 0, parseFloat(pad.height) || 0] : [0, 0]
      if (Math.max(r.width, more[0]) < 43.5 || Math.max(r.height, more[1]) < 43.5) out.push(`small ${who} ${Math.round(r.width)}x${Math.round(r.height)}`)
      const name = el.getAttribute('aria-label') || el.textContent.trim() || el.getAttribute('title') || [...el.querySelectorAll('img')].map((i) => i.alt).join('')
      if (!name) out.push(`unnamed ${who}`)
    }
    if (root.scrollWidth > W + 1) out.push(`wide ${root.scrollWidth}`)
    const btn = [...root.querySelectorAll('.big')].at(-1)?.getBoundingClientRect(), scrolls = [...root.querySelectorAll('.w-scroll')].some((e) => e.scrollHeight > e.clientHeight)
    if (btn && !scrolls && btn.bottom > innerHeight + 1) out.push('main button below the screen')
    return [...new Set(out)]
  })
  for (const x of bad) { const k = `${go}${click ?? ''}`; (found.get(k) ?? found.set(k, new Set()).get(k)).add(`${x} @${size}`) }
}
// two sizes at a time and a new page for every screen, so a slow computer is not asked for everything at once
for (const pair of [[[320, 568], [375, 667]], [[375, 812], [430, 932]]]) await Promise.all(pair.map(async ([width, height]) => {
  const c = await b.newContext({ viewport: { width, height }, reducedMotion: 'reduce', serviceWorkers: 'block' })
  for (const s of SCREENS.filter((x) => !process.argv[4] || x.join().includes(process.argv[4])).filter((_, i) => i % of === part - 1)) { const p = await c.newPage(); p.on('pageerror', (e) => (found.get('errors') ?? found.set('errors', new Set()).get('errors')).add(e.message)); await look(p, s, `${width}x${height}`); await p.close() }
}))
await b.close()
for (const [k, v] of found) console.log(k.padEnd(20), [...v].join('\n' + ' '.repeat(21)))
console.log(found.size ? `${[...found.values()].reduce((n, s) => n + s.size, 0)} found` : 'nothing found')
