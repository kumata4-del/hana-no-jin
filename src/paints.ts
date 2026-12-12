import { CanvasTexture, SRGBColorSpace } from 'three'
import { cards, art } from './cards'

function sheet(w: number, h: number) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  return canvas.getContext('2d')!
}
function texture(c: CanvasRenderingContext2D) {
  const t = new CanvasTexture(c.canvas)
  t.colorSpace = SRGBColorSpace
  t.anisotropy = 4
  return t
}
function gradient(c: CanvasRenderingContext2D, a: string, b: string, d: string) {
  const g = c.createLinearGradient(0, 0, c.canvas.width, c.canvas.height)
  g.addColorStop(0, a)
  g.addColorStop(0.5, b)
  g.addColorStop(1, d)
  return g
}
function seed() {
  let n = 577
  return () => {
    n = (Math.imul(1664525, n) + 1013904223) | 0
    return (n >>> 0) / 4294967296
  }
}
export function fieldPaint() {
  const w = 1920,
    h = 1080,
    c = sheet(w, h),
    rnd = seed()
  c.fillStyle = gradient(c, '#172e32', '#254b4b', '#142d33')
  c.fillRect(0, 0, w, h)
  // Four lacquer panels with maki-e wave patterns under their borders.
  for (let i = 0; i < 4; i++) {
    const y = i * 270
    c.save()
    c.beginPath()
    c.rect(0, y, w, 270)
    c.clip()
    c.fillStyle = i < 2 ? 'rgba(22,26,48,.32)' : 'rgba(24,65,50,.14)'
    c.fillRect(0, y, w, 270)
    const stripe = c.createLinearGradient(0, y, 0, y + 270)
    stripe.addColorStop(0, '#00000068')
    stripe.addColorStop(0.09, '#10211d30')
    stripe.addColorStop(0.88, '#749f8a08')
    stripe.addColorStop(1, '#b19b6317')
    c.fillStyle = stripe
    c.fillRect(0, y, w, 270)
    for (let j = 0; j < 7; j++) {
      for (let k = -1; k <= 20; k++) {
        const x = k * 96 + (j % 2) * 48
        c.strokeStyle = 'rgba(232,200,126,' + (0.026 + 0.084 * Math.pow(Math.abs(x / w - 0.5) * 2, 4)) + ')'
        c.lineWidth = 1.6
        for (let r = 9; r <= 48; r += 9) {
          c.beginPath()
          c.arc(x, y + j * 48, r, Math.PI, Math.PI * 2)
          c.stroke()
        }
      }
    }
    c.restore()
    if (i !== 0) {
      c.fillStyle = i === 2 ? '#dec180' : '#a3834d'
      c.fillRect(0, y - 1, w, i === 2 ? 3 : 1.4)
      if (i === 2) {
        c.fillStyle = '#0f1a1c'
        c.fillRect(0, y - 6, w, 12)
        for (const o of [-6, 6]) {
          c.fillStyle = '#b38446'
          c.fillRect(0, y + o, w, 1.5)
        }
        for (const x of [w / 2 - 32, w / 2, w / 2 + 32]) {
          c.save()
          c.translate(x, y)
          c.rotate(Math.PI / 4)
          c.fillStyle = '#dbb369'
          const s = x === w / 2 ? 21 : 10
          c.fillRect(-s / 2, -s / 2, s, s)
          c.restore()
        }
      }
    }
  }
  for (const right of [true, false]) {
    c.save()
    if (right) {
      c.translate(w, h)
      c.rotate(Math.PI)
    }
    c.strokeStyle = '#d3a35642'
    c.lineWidth = 2
    for (let k = 0; k < 24; k++) {
      c.beginPath()
      c.moveTo(0, 900 - k * 6)
      c.bezierCurveTo(380, 920 - k * 5, 310, 1120 - k * 12, 870, 1100 + k * 2)
      c.stroke()
    }
    for (let i = 0; i < 1300; i++) {
      const x = rnd() * 630,
        y = 1080 - rnd() * (410 - x * 0.64)
      const size = rnd() ** 4 * 5
      c.fillStyle = 'rgba(238,193,99,' + rnd() * 0.62 + ')'
      c.fillRect(x, y, size, size * 0.79)
    }
    c.restore()
  }
  for (let i = 0; i < 180000; i++) {
    c.fillStyle = i % 2 ? '#fff9c909' : '#01050e16'
    c.fillRect(rnd() * w, rnd() * h, rnd() * 3 + 0.2, rnd() * 2 + 0.2)
  }
  return texture(c)
}
export function woodPaint() {
  const w = 1600,
    h = 900,
    c = sheet(w, h),
    rnd = seed()
  c.fillStyle = gradient(c, '#361a18', '#723822', '#281417')
  c.fillRect(0, 0, w, h)
  for (let i = 0; i < 1700; i++) {
    const y = rnd() * h
    c.lineWidth = rnd() * 2.3 + 0.2
    c.strokeStyle = i % 3 ? '#16090822' : '#d486451a'
    c.beginPath()
    c.moveTo(0, y)
    for (let x = 0; x <= w; x += 8) {
      c.lineTo(
        x,
        y + Math.sin(x / 195 + y / 45) * 5 + Math.cos(x / 55 - y / 27) * 1.9 + Math.sin(x / 115) * 3 + rnd()
      )
    }
    c.stroke()
  }
  return texture(c)
}
export function piecePaint(id: number, points: number, rerender: () => void) {
  const c = sheet(320, 480),
    card = cards[id],
    light = card.skill === '光'
  const t = texture(c)
  const img = new Image()
  function paint() {
    c.fillStyle = light ? gradient(c, '#b4751c', '#fff7ae', '#ce8525') : '#191515'
    c.fillRect(0, 0, 320, 480)
    if (img.naturalWidth) c.drawImage(img, 11, 11, 298, 455)
    c.fillStyle = '#141d26ed'
    c.fillRect(10, 398, 300, 72)
    c.fillStyle = '#d6ab58'
    c.fillRect(10, 396, 300, 3)
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.font = '850 48px "Noto Serif JP Variable",serif'
    c.fillStyle = '#ffefd2'
    c.fillText(card.name, 160, 433, 285)
    c.beginPath()
    c.arc(79, 79, 73, 0, 2 * Math.PI)
    c.fillStyle = light ? '#ffe077' : '#fff1cf'
    c.fill()
    c.strokeStyle = '#201c1a'
    c.lineWidth = 7
    c.stroke()
    c.font = 'bold ' + (points < 10 ? 119 : 100) + 'px Georgia,serif'
    c.fillStyle = points < card.power ? '#bb301a' : points > card.power ? '#007260' : '#201b17'
    c.fillText(String(points), 79, 87)
    if (card.skill !== '通常') {
      c.fillStyle = light ? '#9e6f17' : card.skill === '客' ? '#593679' : '#196655'
      c.fillRect(217, 300, 92, 95)
      c.lineWidth = 4
      c.strokeStyle = '#ffe3a1'
      c.strokeRect(217, 300, 92, 95)
      c.fillStyle = '#fff8e0'
      c.font = '900 68px "Noto Serif JP Variable",serif'
      c.fillText(card.skill, 263, 346)
    }
    t.needsUpdate = true
    rerender()
  }
  img.onload = paint
  img.src = art(id)
  paint()
  return t
}
