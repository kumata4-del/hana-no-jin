import { chromium } from 'playwright-core'
import { preview } from 'vite'
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'

const hosted = process.argv[2]
const server = hosted
  ? null
  : await preview({ preview: { host: '127.0.0.1', port: 4330, strictPort: false } })
const url = hosted || server.resolvedUrls.local[0]
const b = await chromium.launch({
  channel: process.env.BROWSER || 'chrome',
  args: ['--enable-unsafe-swiftshader'],
})
try {
  await mkdir('tmp', { recursive: true })
  const p = await b.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 })
  p.setDefaultTimeout(16000)
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('response', (r) => {
    if (r.status() >= 400) errors.push([r.status(), r.url()])
  })
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 190))
  })
  const click = (t) => p.getByText(t, { exact: true }).first().click()
  const seasons = ['spring', 'summer', 'autumn', 'winter']
  await p.goto(url, { waitUntil: 'networkidle' })
  for (const [index, season] of seasons.entries()) {
    await click('対局開始')
    await p.locator('.choice').nth(index).click()
    await click('対局へ')
    await click('この手札で開始')
    await p.waitForSelector(
      'canvas[data-board_frame=glb][data-gem_token=glb][data-sake_cup=glb][data-season_prop_' +
        season +
        '=glb]'
    )
    await p
      .locator('.hand button')
      .filter({ has: p.locator('.loc') })
      .first()
      .click()
    if (await p.locator('dialog .k風').count())
      await p.locator('dialog .row-actions button').first().click()
    else await click('札を出す')
    await p.waitForSelector('canvas[data-card_body=glb]')
    await p.waitForSelector('.pass:not([disabled])')
    await p.mouse.move(2, 2)
    await p.waitForTimeout(1320)
    assert.equal(await p.locator('.arena.flat').count(), 0)
    console.log(season, await p.locator('.board-hit').count(), 'cards')
    await p.screenshot({ path: 'tmp/' + season + '.png' })
    if (season === 'winter') {
      await p.setViewportSize({ width: 390, height: 844 })
      await p.waitForTimeout(1350)
      await p.waitForSelector('canvas[data-board_frame=glb][data-card_body=glb]')
      await p.screenshot({ path: 'tmp/phone-glb.png' })
    }
    await click('退出')
    await click('退出する')
  }
  assert.deepEqual(errors, [])
  console.log('Passed all seasons and compact layout.')
} finally {
  await b.close()
  await server?.close()
}
