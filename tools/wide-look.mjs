// Every main screen at a computer's size, as pictures to look at.   node tools/wide-look.mjs <folder> [names, by comma]      (made-up data, no network)
import fs from 'node:fs'
import { sealed } from '../core/adventure.ts'
import { addDays } from '../core/facts.ts'
import { newcomer } from './newcomer.mjs'
import { withDevices } from './devices.mjs'
const to = process.argv[2], only = process.argv[3]?.split(','), kept = new URL('./.cache/newcomer-5.json', import.meta.url)
// played once and kept: it is the same every time
const N = fs.existsSync(kept) ? JSON.parse(fs.readFileSync(kept, 'utf8')) : (() => { const { rows, eve, id } = newcomer({ n: 5, starter: 'squirtle', roam: true }), x = { rows, eve, id }; fs.writeFileSync(kept, JSON.stringify(x)); return x })()
const ALL = ['home', 'map', 'party', 'bag', 'dex', 'dewfall', 'halt', 'gym', 'mart', 'garden', 'nursery', 'lab', 'day', 'trainer', 'quests', 'story', 'collect', 'trail', 'battle', 'mon', 'walk']
fs.mkdirSync(to, { recursive: true })
await withDevices('late', 'home', '.home24', async ({ device, rows }) => {
  rows.push(...N.rows.filter((r) => !r.id.startsWith('past-'))); const day = addDays(N.eve, 6)
  const s = sealed(N.id, 'item_use', { uid: '', n: 'o', what: 'story', item: 'oak-start', to: '0' }), at = `${addDays(N.eve, 2)}T04:00:00.000Z`; rows.push({ id: 'o', device: 'fixture', at, inserted_at: at, day: addDays(N.eve, 2), type: s.type, payload: s.payload })
  const v = { id: 'v', device: 'fixture', at: `${day}T03:00:00.000Z`, inserted_at: `${day}T03:00:00.000Z`, day, type: 'vitals', payload: { steps: 11000, waterMl: 2000, foodLogged: 1 } }; rows.push(v)
  const a = await device('reduce', { width: 1440, height: 810 }, `${day}T14:30:00`), p = a.page, go = (x) => p.goto(new URL(`/?go=${x}`, p.url()).href)
  console.log(Math.round(performance.now() / 1000), 'server'); await a.open(); console.log(Math.round(performance.now() / 1000), 'open'); await p.getByRole('button', { name: 'Go on' }).click({ timeout: 3000 }).catch(() => {}); await p.locator('.morning .big').click({ timeout: 3000 }).catch(() => {}); await p.waitForTimeout(500)
  for (const n of ALL.filter((x) => !only || only.includes(x))) {
    await go(['trail', 'battle', 'walk'].includes(n) ? 'map' : n === 'mon' ? 'party' : n); await p.locator('.w-main').waitFor(); await p.waitForTimeout(450)
    if (n === 'trail' || n === 'battle') { await p.getByRole('button', { name: /Set out/ }).click(); await p.locator('.trail').waitFor(); await p.waitForTimeout(400) }
    if (n === 'battle') { await p.locator('.trail-panel .big').last().click(); await p.waitForTimeout(2200) }
    if (n === 'walk') { await p.getByRole('button', { name: 'Walk', exact: true }).click(); await p.waitForTimeout(900) }
    if (n === 'mon') { await p.locator('.pm-1').click({ timeout: 3000 }).catch(() => {}); await p.waitForTimeout(700) }
    if (await p.locator('.gym24 .talk24').count()) { await p.locator('.sy-skip').click(); await p.waitForTimeout(400) }
    console.log(Math.round(performance.now() / 1000), n); await p.screenshot({ path: `${to}/${n}.png` })
  }
  if (a.errors.length) console.log(a.errors)
})
console.log('done')
