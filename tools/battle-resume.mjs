// Run with node tools/battle-resume.mjs. Uses a new browser context and a
// synthetic ledger. Reload resets that ledger but keeps the pending trip.
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'
import { createServer } from 'vite'

const server = await createServer({
  root: fileURLToPath(new URL('..', import.meta.url)),
  cacheDir: process.env.ROOM_CACHE || undefined,
  server: { host: '127.0.0.1', port: 0, hmr: false, watch: null },
  logLevel: 'error',
})
let browser
try {
  await server.listen()
  const origin = new URL(server.resolvedUrls.local[0]).origin
  browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || undefined })
  const page = await browser.newPage({ viewport: { width: 375, height: 812 }, serviceWorkers: 'block' })
  await page.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort())
  page.setDefaultTimeout(30000)
  page.setDefaultNavigationTimeout(90000)
  const pending = () => page.evaluate(() => JSON.parse(localStorage.getItem('pokedex.trip.v1')))
  const start = async () => {
    await page.getByText('Set out', { exact: true }).click()
    await page.getByText('Follow it', { exact: true }).click()
    await page.locator('.fight').waitFor()
    return pending()
  }
  const result = async title => {
    await page.getByRole('dialog', { name: title, exact: true }).waitFor()
    assert.equal(await pending(), null)
  }
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  await page.goto(origin + '/?fixture=max&go=map')
  const trip = await start()
  await page.reload()
  await page.getByText('Leave', { exact: true }).click()
  await result('You left it be')

  // Simulate the older client closing after the last choice but before payout.
  for (const [acts, title] of [
    [['run'], 'You left it be'],
    [['m1', 'm1', 'm0', 'm0', 'b:poke-ball'], 'Gotcha!'],
  ]) {
    await page.evaluate(record => localStorage.setItem('pokedex.trip.v1', JSON.stringify(record)), { ...trip, acts })
    await page.reload()
    await result(title)
    await page.getByText('Back to camp', { exact: true }).click()
    await page.locator('.fight').waitFor({ state: 'hidden' })
    assert.equal((await start()).n, trip.n + 1, 'the next trip advances exactly once')
  }
  assert.deepEqual(errors, [])
  console.log('Battle resume passed: pending, left, caught')
} finally {
  await browser?.close()
  await server.close()
}
