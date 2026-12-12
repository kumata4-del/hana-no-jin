// Production browser regression. The deal is repeatable, all moves go through the UI.
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { preview } from 'vite'
import { mkdir } from 'node:fs/promises'

let browser
const guardian = process.argv.includes('--guardian')
const server = await preview({ preview: { host: '127.0.0.1', port: 4317, strictPort: false } })
try {
  await mkdir('tmp', { recursive: true })
  browser = await chromium.launch({
    channel: process.env.BROWSER || 'chrome',
    args: ['--enable-unsafe-swiftshader'],
  })
  const p = await browser.newPage({ viewport: { width: 1366, height: 768 } })
  const errors = []
  p.setDefaultTimeout(12000)
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  const click = (text) => p.getByText(text, { exact: true }).first().click()
  const btn = (name) => p.getByRole('button', { name, exact: true }).first()
  const shot = async (name) => {
    await p.mouse.move(4, 4)
    await p.waitForTimeout(650)
    await p.screenshot({ path: 'tmp/' + (guardian ? 'guardian-' : '') + name + '.png' })
  }
  const save = () => p.evaluate(() => JSON.parse(localStorage.getItem('hana-no-jin-v1')))
  const myTurn = () => p.waitForSelector('.pass:not([disabled])')
  const use = async (name) => {
    await myTurn()
    await btn('手札 ' + name).click()
    await click('札を出す')
    await myTurn()
  }
  await p.goto(server.resolvedUrls.local[0], { waitUntil: 'networkidle' })
  if (guardian) {
    const profile = await save()
    profile.stamps.spring = ['summer', 'autumn', 'winter']
    profile.wins = 3
    await p.evaluate((data) => localStorage.setItem('hana-no-jin-v1', JSON.stringify(data)), profile)
    await p.reload({ waitUntil: 'networkidle' })
  }
  await p.waitForTimeout(900)
  await shot('title')
  await click('対局開始')
  await btn('春のCPU').click()
  await p.evaluate(() => {
    let n = 41
    Math.random = () => (n = (n * 1664525 + 1013904223) >>> 0) / 2 ** 32
    document.querySelector('.selection .action').click()
  })
  await click('この手札で開始')
  await p.waitForSelector(
    'canvas[data-sake_cup=glb][data-board_frame=glb][data-gem_token=glb][data-season_prop_spring=glb]'
  )
  assert.equal(await p.locator('.arena.flat').count(), 0)
  await use('狐の客')
  await p.waitForSelector('canvas[data-card_body=glb]')
  for (let i = 0; i < 3; i++) await use('花うさぎ')
  await btn('大将札 桜吹雪').click()
  await click('発動する')
  await use('暁の鳥居')
  await btn('手札 桜に揚羽').click()
  await shot('wind')
  await click('地の列 ＋7')
  await myTurn()
  await p.waitForSelector('[aria-label="自分の桜に揚羽 戦力7"]')
  await use('桜と番傘')
  await use('桜と番傘')
  await p.waitForTimeout(750)
  await shot('board')
  assert.equal(await p.locator('.self strong').innerText(), '59')
  assert.equal(await p.locator('.enemy strong').innerText(), '55')
  await p.locator('.pass').click()
  await click('次の局へ')
  await use('大雪')
  await shot('snow')
  await use('梅に鶯')
  await p.locator('.pass').click()
  await p.waitForSelector('.reveal')
  if (guardian) await p.setViewportSize({ width: 375, height: 667 })
  await p.waitForTimeout(1500)
  await shot('reward')
  if (guardian) {
    assert.ok(await p.getByText('四神札「青龍」獲得').isVisible())
    assert.equal(await p.locator('.result').evaluate((el) => el.scrollWidth - el.clientWidth), 0)
    await p.setViewportSize({ width: 1366, height: 768 })
  }
  const { owned, wins, stamps, bestScore, streak } = await save()
  assert.equal(wins, guardian ? 4 : 1)
  assert.equal(streak, 1)
  assert.equal(bestScore, 59)
  assert.deepEqual(stamps.spring, guardian ? ['summer', 'autumn', 'winter', 'spring'] : ['spring'])
  assert.equal(owned.includes(50), guardian)
  assert.ok([36, 37].includes(owned.length - Number(guardian)))
  const id = owned[35]
  const names = { 30: '桜の姫', 31: '梅に白鳩', 46: '白木蓮' }
  assert.ok(names[id])
  await click('デッキ編成')
  await btn(names[id] + 'を追加').click()
  await btn('桜に揚羽を外す').click()
  await shot('deck')
  const deck = (await save()).decks.spring
  assert.ok(deck.includes(id) && deck.length === 18)
  await p.reload({ waitUntil: 'networkidle' })
  assert.deepEqual((await save()).decks.spring, deck)
  await click('四季巡り')
  await shot('journey')
  await btn(guardian ? '称号 3 / 8' : '称号 2 / 8').click()
  await click('百花繚乱')
  await shot('titles')
  await click('戻る')
  assert.equal(await p.locator('.kicker').innerText(), '百花繚乱')
  await click('四季巡り')
  await btn('春の陣で春に挑む（勝利済み）').click()
  await btn('春のCPU').click()
  // Simulate a missing prop without changing the game files.
  await p.route('**/assets/models/sake_cup.glb', (route) =>
    route.fulfill({ status: 200, contentType: 'text/html', body: '<html></html>' })
  )

  await click('対局へ')
  await p.locator('.deal-hand button').first().click()
  await click('1枚交換して開始')
  await myTurn()
  await shot('again')
  assert.equal(await p.locator('canvas[data-sake_cup=glb],.arena.flat').count(), 0)
  assert.equal(await p.locator('.hand button').count(), 8)
  await click('退出')
  await click('退出する')
  assert.equal((await save()).streak, 1)
  await btn('設定').click()
  await click('進捗をリセット')
  await click('リセットする')
  await p.waitForTimeout(100)
  assert.equal((await save()).wins, 0)
  assert.deepEqual((await save()).stamps.spring, [])
  assert.deepEqual(errors, [])
  console.log('Passed: WebGL, GLB, victory, prize, deck, reload, replay, fallback, reset')
} finally {
  await browser?.close()
  await server.close()
}
