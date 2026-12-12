// Production browser regression. The deal is repeatable, all moves go through the UI.
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { preview } from 'vite'
import { mkdir, writeFile, unlink, readFile } from 'node:fs/promises'

// A tiny valid GLB for the replaceable prop slot (flat-shaded octahedron).
function sample() {
  const positions = [
    [1, 0, 0],
    [0, 0, 1],
    [-1, 0, 0],
    [0, 0, -1],
  ]
  const bytes = Buffer.from(
    new Float32Array(
      positions.flatMap((a, i) => {
        const b = positions[(i + 1) % 4]
        return [0, 1, 0, ...b, ...a, 0, -1, 0, ...a, ...b]
      })
    ).buffer
  )
  const json = JSON.stringify({
    asset: { version: '2.0' },
    scene: 0,
    scenes: [{ nodes: [0] }],
    nodes: [{ mesh: 0 }],
    meshes: [{ primitives: [{ attributes: { POSITION: 0 } }] }],
    accessors: [
      { bufferView: 0, componentType: 5126, count: 24, type: 'VEC3', min: [-1, -1, -1], max: [1, 1, 1] },
    ],
    bufferViews: [{ buffer: 0, byteLength: bytes.length }],
    buffers: [{ byteLength: bytes.length }],
  })
  const doc = Buffer.from(json.padEnd(Math.ceil(json.length / 4) * 4))
  const ints = (...v) => Buffer.from(new Uint32Array(v).buffer)
  return Buffer.concat([
    ints(0x46546c67, 2, doc.length + bytes.length + 28, doc.length, 0x4e4f534a),
    doc,
    ints(bytes.length, 0x004e4942),
    bytes,
  ])
}
const path = 'dist/assets/models/sake_cup.glb'
const temp = sample()
let placed = false,
  browser
const server = await preview({ preview: { host: '127.0.0.1', port: 4317, strictPort: false } })
try {
  await mkdir('tmp', { recursive: true })
  await mkdir('dist/assets/models', { recursive: true })
  try {
    await writeFile(path, temp, { flag: 'wx' })
    placed = true
  } catch (e) {
    if (e.code !== 'EEXIST') throw e
  }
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
    await p.screenshot({ path: 'tmp/' + name + '.png' })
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
  await p.waitForSelector('canvas[data-sake_cup=glb]')
  assert.equal(await p.locator('.arena.flat').count(), 0)
  await use('狐の客')
  for (let i = 0; i < 3; i++) await use('花うさぎ')
  await btn('大将札 桜吹雪').click()
  await click('発動する')
  await use('暁の鳥居')
  await use('千年亀')
  await use('桜と番傘')
  await use('桜と番傘')
  await p.waitForTimeout(750)
  await shot('board')
  assert.equal(await p.locator('.self strong').innerText(), '59')
  assert.equal(await p.locator('.enemy strong').innerText(), '57')
  assert.equal(await p.locator('.enemy .koi-tag').innerText(), 'あがり ＋2')
  await p.locator('.pass').click()
  await click('次の局へ')
  await use('大雪')
  await shot('snow')
  await use('梅に鶯')
  await p.locator('.pass').click()
  await p.waitForSelector('.reveal')
  await p.waitForTimeout(1500)
  await shot('reward')
  const { owned, wins } = await save()
  assert.equal(wins, 1)
  assert.ok(owned.length === 32 || owned.length === 33)
  const id = owned[31]
  assert.ok([30, 31].includes(id))
  await click('デッキ編成')
  await btn((id === 30 ? '桜の姫' : '梅に白鳩') + 'を追加').click()
  await btn('千年亀を外す').click()
  await shot('deck')
  const deck = (await save()).decks.spring
  assert.ok(deck.includes(id) && deck.length === 18)
  await p.reload({ waitUntil: 'networkidle' })
  assert.deepEqual((await save()).decks.spring, deck)
  await click('対局開始')
  await btn('春のCPU').click()
  if (placed && temp.equals(await readFile(path))) {
    await unlink(path)
    placed = false
  }
  await click('対局へ')
  await p.locator('.deal-hand button').first().click()
  await click('1枚交換して開始')
  await myTurn()
  await shot('again')
  assert.equal(await p.locator('canvas[data-sake_cup=glb],.arena.flat').count(), 0)
  assert.equal(await p.locator('.hand button').count(), 8)
  await click('退出')
  await click('退出する')
  await btn('設定').click()
  await click('進捗をリセット')
  await click('リセットする')
  await p.waitForTimeout(100)
  assert.equal((await save()).wins, 0)
  await click('対局開始')
  await btn('春のCPU').click()
  await p.evaluate(() => {
    let n = 8
    Math.random = () => (n = (n * 1664525 + 1013904223) >>> 0) / 2 ** 32
    document.querySelector('.selection .action').click()
  })
  await click('この手札で開始')
  await use('暁の鳥居')
  await btn('手札 梅に鶯').click()
  await click('札を出す')
  await btn('こいこい').waitFor()
  await shot('koi-choice')
  await btn('こいこい').click()
  await myTurn()
  assert.equal(await p.locator('.self .koi-tag').innerText(), 'こいこい中')
  await use('梅に鶯')
  assert.equal(await p.locator('.self strong').innerText(), '27')
  assert.equal(await p.locator('.enemy strong').innerText(), '25')
  assert.equal(await p.locator('.koi-tag.success').count(), 2)
  await p.waitForTimeout(650)
  await shot('koi-win')
  assert.deepEqual(errors, [])
  console.log('Passed: WebGL, GLB, victory, prize, deck, reload, replay, fallback, reset, agari, koikoi')
} finally {
  await browser?.close()
  await server.close()
  if (placed && temp.equals(await readFile(path))) await unlink(path)
}
