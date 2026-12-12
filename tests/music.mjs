import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright-core'
import { preview } from 'vite'
import { mkdir } from 'node:fs/promises'

const server = await preview({ preview: { host: '127.0.0.1', port: 4360 } })
let browser
try {
  await mkdir('tmp', { recursive: true })
  browser = await chromium.launch({
    channel: process.env.BROWSER || 'chrome',
    args: ['--enable-unsafe-swiftshader'],
  })
  for (const url of [server.resolvedUrls.local[0], pathToFileURL('花ノ陣.html').href]) {
    const standalone = url.startsWith('file:')
    const p = await browser.newPage({ viewport: { width: 390, height: 844 } })
    p.setDefaultTimeout(10000)
    const errors = []
    p.on('pageerror', (e) => errors.push(e.message))
    p.on('request', (r) => {
      if (standalone && /^https?:/.test(r.url())) errors.push(r.url())
    })
    // Sample Web Audio after the music gain, independent of sound effects.
    await p.addInitScript(() => {
      window.tracks = []
      const connect = MediaElementAudioSourceNode.prototype.connect
      MediaElementAudioSourceNode.prototype.connect = function (gain) {
        const analyser = this.context.createAnalyser()
        gain.connect(analyser)
        window.tracks.push({ audio: this.mediaElement, gain, analyser })
        return connect.call(this, gain)
      }
    })
    const audible = (index, volume) =>
      p.waitForFunction(
        ([i, level]) => {
          const track = window.tracks[i]
          if (
            !track ||
            track.audio.paused ||
            !track.audio.loop ||
            Math.abs(track.gain.gain.value - level) > 0.01
          )
            return false
          const data = new Float32Array(track.analyser.fftSize)
          track.analyser.getFloatTimeDomainData(data)
          return (
            data.some((v) => Math.abs(v) > 0.001) &&
            window.tracks.every((t, k) => k === i || t.audio.paused)
          )
        },
        [index, volume]
      )
    const silent = () => p.waitForFunction(() => window.tracks.every((t) => t.audio.paused))
    const click = (name) => p.getByRole('button', { name, exact: true }).click()
    const shot = async (name) => {
      if (!standalone) return
      await p.waitForTimeout(480)
      await p.screenshot({ path: 'tmp/phone-' + name + '.png' })
    }
    await p.goto(url, { waitUntil: 'networkidle' })
    await shot('home')
    assert.equal(await p.evaluate(() => window.tracks.length), 0)
    await click('設定')
    await audible(0, 0.3)
    await shot('audio')
    const slider = p.getByRole('slider', { name: 'BGM音量' })
    await slider.press('Home')
    await silent()
    for (let n = 0; n < 4; n++) await slider.press('ArrowRight')
    await audible(0, 0.2)
    await click('閉じる')
    await click('ミュート')
    await silent()
    await p.reload({ waitUntil: 'networkidle' })
    await click('四季巡り')
    assert.equal(await p.evaluate(() => window.tracks.length), 0)
    await shot('journey')
    await click('音をオン')
    await audible(0, 0.2)
    await click('玄武の詳細')
    await shot('guardian')
    await click('閉じる')
    await click('夏の陣で冬に挑む')
    assert.ok(await p.getByRole('button', { name: '冬のCPU', pressed: true }).count())
    assert.match(await p.locator('.choice.selected').innerText(), /夏祭り/)
    await click('対局へ')
    await audible(1, 0.2)
    assert.ok(await p.evaluate(() => window.tracks[0].audio.src !== window.tracks[1].audio.src))
    await click('この手札で開始')
    await p.waitForSelector('canvas[data-board_frame=glb]')
    await click('退出')
    await click('退出する')
    await audible(0, 0.2)
    await click('札図鑑')
    await p.waitForFunction(
      () =>
        document.querySelectorAll('.gallery img').length === 54 &&
        [...document.querySelectorAll('.gallery img')].every((img) => img.naturalWidth > 0)
    )
    await shot('book')
    assert.deepEqual(errors, [])
    console.log(
      standalone ? 'Standalone' : 'Preview',
      'passed: playback, gain, mute, persistence, scene switch, 54 illustrations'
    )
    await p.close()
  }
} finally {
  await browser?.close()
  await server.close()
}
