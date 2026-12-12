import * as T from 'three'
import { disposeTree } from './models'

export class Weather {
  group = new T.Group()
  snow: T.Points
  drops: T.LineSegments
  ripples: T.Mesh<T.RingGeometry, T.MeshBasicMaterial>[] = []
  sun: T.DirectionalLight
  beams: T.Mesh<T.PlaneGeometry, T.MeshBasicMaterial>
  width: number
  constructor(scene: T.Scene, width: number) {
    this.width = width
    const makePoints = (n: number) => {
      const geom = new T.BufferGeometry()
      const pos = new Float32Array(n * 3)
      for (let i = 0; i < pos.length; i += 3) {
        pos[i] = (Math.random() - 0.5) * width
        pos[i + 1] = Math.random() * 430
        pos[i + 2] = Math.random() * 1300 - 565
      }
      geom.setAttribute('position', new T.BufferAttribute(pos, 3))
      return geom
    }
    const canvas = document.createElement('canvas')
    canvas.width = 64
    canvas.height = 64
    const c = canvas.getContext('2d')!
    const grad = c.createRadialGradient(32, 32, 0, 32, 32, 32)
    grad.addColorStop(0, '#fff')
    grad.addColorStop(0.5, '#fff9')
    grad.addColorStop(1, '#fff0')
    c.fillStyle = grad
    c.fillRect(0, 0, 64, 64)
    const mat = new T.PointsMaterial({
      map: new T.CanvasTexture(canvas),
      size: width < 1450 ? 5.5 : 8,
      transparent: true,
      opacity: 0.74,
      depthWrite: false,
    })
    const flakes = makePoints(Math.floor(Math.min(220, width * 0.078)))
    // Vary the flake radius while keeping the simulated drift independent of frame rate.
    mat.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader.replace(
        'gl_PointSize = size;',
        'gl_PointSize = size * (0.42 + 0.68 * fract(float(gl_VertexID)*0.618));'
      )
    }
    this.snow = new T.Points(flakes, mat)
    this.drops = new T.LineSegments(
      makePoints(Math.min(380, Math.round(width * 0.08) * 2)),
      new T.LineBasicMaterial({ color: 0xb5e1ff, transparent: true, opacity: 0.47, depthWrite: false })
    )
    const rain = new T.Group()
    rain.add(this.drops)
    for (let i = 0; i < Math.min(26, width * 0.013); i++) {
      const ring = new T.Mesh(
        new T.RingGeometry(13, 14, 30),
        new T.MeshBasicMaterial({ transparent: true, color: 0xb5e1ff, opacity: 0, depthWrite: false })
      )
      ring.rotation.x = -Math.PI / 2
      rain.add(ring)
      this.ripples.push(ring)
    }
    this.sun = new T.DirectionalLight(0xffcb7b, 0)
    this.sun.position.set(-500, 700, -500)
    const image = document.createElement('canvas')
    image.width = 512
    image.height = 512
    const b = image.getContext('2d')!
    const sunshine = b.createLinearGradient(0, 0, 180, 512)
    sunshine.addColorStop(0, '#ffdd87bd')
    sunshine.addColorStop(1, '#ffdd8700')
    b.fillStyle = sunshine
    b.filter = 'blur(12px)'
    for (const x of [-80, 0, 120]) {
      b.beginPath()
      b.moveTo(x, -30)
      b.lineTo(x + 50, -30)
      b.lineTo(x + 365, 550)
      b.lineTo(x + 200, 550)
      b.fill()
    }
    this.beams = new T.Mesh(
      new T.PlaneGeometry(width, 1180),
      new T.MeshBasicMaterial({
        map: new T.CanvasTexture(image),
        blending: T.AdditiveBlending,
        transparent: true,
        depthWrite: false,
      })
    )
    this.beams.rotation.x = -Math.PI / 2
    this.beams.position.y = 145
    this.group.add(this.snow, rain, this.sun, this.beams)
    scene.add(this.group)
  }
  animate(now: number, dt: number, snow: boolean, rain: boolean, sun: number) {
    this.snow.visible = snow
    this.drops.parent!.visible = rain
    this.sun.intensity = sun * 1.55
    this.beams.visible = sun > 0
    this.beams.material.opacity = sun * 0.7
    if (snow) {
      const p = this.snow.geometry.getAttribute('position')
      for (let i = 0; i < p.count; i++) {
        p.setXYZ(
          i,
          p.getX(i) + Math.sin(now * 0.002 + i) * 57 * dt,
          p.getY(i) - 115 * dt,
          p.getZ(i) + 44 * dt
        )
        if (p.getY(i) < 0) p.setXYZ(i, (Math.random() - 0.5) * this.width, 430, Math.random() * 1280 - 650)
      }
      p.needsUpdate = true
    }
    if (rain) {
      const p = this.drops.geometry.getAttribute('position')
      for (let i = 0; i < p.count; i += 2) {
        let y = p.getY(i) - dt * 905,
          x = p.getX(i) - dt * 265,
          z = p.getZ(i) + dt * 470
        if (y < 0) {
          y = 430
          x = (Math.random() - 0.5) * this.width
          z = Math.random() * 1280 - 790
        }
        p.setXYZ(i, x, y, z)
        p.setXYZ(i + 1, x + 8, y + 30, z - 14)
      }
      p.needsUpdate = true
      this.ripples.forEach((ring, i) => {
        const u = (now / 810 + i * 0.253) % 1
        if (u < dt * 1.25 || ring.position.y === 0)
          ring.position.set((Math.random() - 0.5) * this.width, 4, Math.random() * 1030 - 515)
        ring.scale.setScalar(u * 2)
        ring.material.opacity = 0.54 * (1 - u)
      })
    }
  }
  dispose() {
    disposeTree(this.group)
    this.group.removeFromParent()
  }
}
