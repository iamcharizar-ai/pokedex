// The way about, in a real browser: Back, tabs, reload and reduced motion, on made-up games only.   node tools/journey.mjs
// (Fights cut short are tools/battle-resume.mjs; the rules behind Back are tools/navstack.test.mjs.)
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'
import { createServer } from 'vite'

const server = await createServer({ root: fileURLToPath(new URL('..', import.meta.url)), server: { host: '127.0.0.1', port: 0 }, logLevel: 'error' })
let browser
try {
  await server.listen()
  const origin = new URL(server.resolvedUrls.local[0]).origin
  browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || undefined })
  const run = async (name, reducedMotion, size, f) => {
    const ctx = await browser.newContext({ viewport: size, serviceWorkers: 'block', reducedMotion }), page = await ctx.newPage(), errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    await page.route('**/*', (r) => (new URL(r.request().url()).origin === origin ? r.continue() : r.abort()))
    const open = async (q) => { await page.goto(`${origin}/?fixture=late&cardio=run${q}`, { timeout: 60000 }); const hello = page.locator('.morning .big'); if (!q && await hello.waitFor({ timeout: 8000 }).then(() => true, () => false)) { await hello.click(); await page.locator('.morning').waitFor({ state: 'detached' }) } }
    const over = async (n) => { await page.waitForFunction((n) => document.querySelectorAll('.w-over').length === n, n, { timeout: 8000 }) }
    const tab = (t) => page.locator('.w-nav button', { hasText: t }).click()
    await f({ page, open, over, tab })
    assert.deepEqual(errors, [], name)
    await ctx.close()
    console.log('ok', name)
  }
  const small = { width: 320, height: 568 }, phone = { width: 375, height: 812 }
  await Promise.all([
    run('Back closes what is open, one at a time, then leaves', 'no-preference', phone, async ({ page, open, over, tab }) => {
      await page.goto('about:blank'); await open('')
      await tab('Party'); await page.locator('.pm-1').click(); await over(1)
      await page.locator('.mon-turn.r').click(); await page.goBack(); await over(0)
      await page.locator('.pm-2').click(); await over(1); await page.locator('.w-back').click(); await over(0)
      for (const t of ['Map', 'Bag', 'Camp']) await tab(t)
      await page.goBack(); assert.equal(page.url(), 'about:blank', 'no empty steps left behind')
    }),
    run('a reload in a room starts at the camp, and one Back leaves', 'no-preference', phone, async ({ page, open, over, tab }) => {
      await page.goto('about:blank'); await open('')
      await tab('Party'); await page.locator('.pm-1').click(); await over(1); await page.reload(); await over(0)
      await page.locator('.home24').waitFor(); await page.waitForTimeout(300)
      await page.goBack(); assert.equal(page.url(), 'about:blank')
    }),
    run('a link opens its room, and its own Back closes it', 'reduce', phone, async ({ page, open, over }) => { await open('&go=garden'); await over(1); await page.locator('.w-back').click(); await over(0); await page.locator('.home24').waitFor() }),
    run('a second wind is spent once, and a road found stays found', 'reduce', small, async ({ page, open, over }) => {
      await open('')
      const winds = async () => Number(await page.locator('.home24 .winds').textContent().catch(() => 0))
      const had = await winds(); assert.ok(had > 0)
      await page.getByText(/Explore .* instead/).click(); await over(1)
      await page.getByRole('button', { name: /All roads/ }).click()
      await page.locator('.lead.glint').click(); await page.getByRole('button', { name: /Pick it up/ }).click()
      await page.locator('.tfound').getByText(/you know the way to/).waitFor()
      await page.getByRole('button', { name: 'Back to camp' }).click(); await over(0)
      assert.equal(await winds(), had - 1)
      await page.locator('.w-nav button', { hasText: 'Map' }).click()
      assert.ok((await page.locator('.pin.s-open').count()) >= 4)
    }),
    run('nothing moves with reduced motion', 'reduce', phone, async ({ page, open }) => {
      await open(''); await page.waitForTimeout(600)
      const moving = await page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').length)
      assert.equal(moving, 0)
    }),
  ])
} finally { await browser?.close(); await server.close() }
