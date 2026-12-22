// The Forge across interruptions and two devices, in real browsers against a made-up ledger.   node tools/forge-room.mjs
import assert from 'node:assert/strict'
import { withDevices } from './devices.mjs'

await withDevices('forge', 'forge', '.forge24', async ({ device, did, fold }) => {
  const a = await device(), b = await device('reduce', undefined, '16:00:00')
  for (const d of [a, b]) {
    d.facets = (n) => d.page.getByText(`${n} of 3 facets`, { exact: true }).waitFor({ timeout: 15000 })
    d.button = (name) => d.page.locator('.fg-bench').getByRole('button', { name })
  }
  await Promise.all([a.open(), b.open()])
  await Promise.all([a.facets(2), b.facets(2)])
  // the second device loses the network here, still believing two are set
  b.cut = true

  // two taps at once, and the app closed while the shard is in the air
  await a.page.locator('.fg-bench .big:enabled').waitFor() // it waits for the stone's picture
  await a.page.evaluate(() => { const x = [...document.querySelectorAll('.fg-bench button')].find((e) => e.textContent.startsWith('Set the')); x.click(); x.click() })
  await a.page.waitForTimeout(350)
  assert.equal(await a.page.getByText('2 of 3 facets', { exact: true }).count(), 1, 'the picture waits for the shard')
  await a.reload(); await a.facets(3)
  assert.equal(did('facet').length, 1, 'one tap’s worth in the ledger')
  console.log('ok a facet is kept though the app was closed in mid-air, and two taps are one')

  // the other device sets the same place without knowing
  await b.button(/^Set the/).click(); await b.facets(3)
  b.cut = false
  await b.reload(); await b.facets(3)

  // the last step has to be asked for, and can be refused
  await a.button('Light the forge').click(); await a.button('Not yet').click(); await a.facets(3)
  assert.equal(did('forge').length, 0)
  await a.button('Light the forge').click(); await a.button('Set the Key Stone').click()
  await a.page.waitForTimeout(1500)
  assert.equal(did('forge').length, 1)
  await a.reload()
  await a.page.locator('.fg-item.made').first().click()
  await a.page.getByText('Charizard’s, for good').waitFor()
  await a.page.getByText(/^Forged 31 May, from green, green, red/).waitFor()
  console.log('ok forged though the app was closed in the middle of it')

  // the other device, not yet told, forges it again
  await b.button('Light the forge').click(); await b.button('Set the Key Stone').click(); await b.button(/^See /).waitFor({ timeout: 15000 })
  await a.page.waitForTimeout(500); await a.reload()
  const was = fold(true), now = fold(), shards = (g) => Object.entries(g.inv).reduce((n, [k, v]) => n + (/-shard$/.test(k) ? v : 0), 0)
  assert.equal(shards(now), shards(was) - 1, 'one shard, whoever set it')
  assert.equal(now.wallet.coins, was.wallet.coins - 1500, 'one fee')
  assert.deepEqual([now.partner, ...now.queue, ...now.graduates].filter((m) => m.megas?.includes('charizard-megax')).length, 1)
  console.log('ok two devices, one shard, one fee, one stone')
  assert.deepEqual([a.errors, b.errors], [[], []])
})
