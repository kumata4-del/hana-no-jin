import * as T from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { assetConfig, type Slot } from './assetConfig'
import { assetUrl } from './assets'
import { woodPaint } from './paints'

export function disposeTree(root: T.Object3D) {
  const materials = new Set<T.Material>()
  root.traverse((node) => {
    if (node instanceof T.Mesh || node instanceof T.Line || node instanceof T.Points) {
      node.geometry.dispose()
      for (const mat of Array.isArray(node.material) ? node.material : [node.material]) materials.add(mat)
    }
  })
  for (const material of materials) {
    for (const map of Object.values(material)) if (map instanceof T.Texture) map.dispose()
    material.dispose()
  }
}
export const finish = (color: number, metalness = 0.15, roughness = 0.45) =>
  new T.MeshStandardMaterial({ color, metalness, roughness })
export function solid(obj: T.Object3D, geo: T.BufferGeometry, material: T.Material) {
  const mesh = new T.Mesh(geo, material)
  mesh.castShadow = true
  mesh.receiveShadow = true
  obj.add(mesh)
  return mesh
}
export function frame() {
  const g = new T.Group()
  const wood = finish(0xffffff, 0.1, 0.3)
  wood.map = woodPaint()
  const gold = finish(0xe7b561, 0.54, 0.26)
  for (const [w, d, y, mat] of [
    [1, 1, 0, wood],
    [0.99, 0.982, 0.08, gold],
    [0.986, 0.975, 0.13, wood],
    [0.971, 0.949, 0.17, gold],
    [0.966, 0.94, 0.2, finish(0x100e0d)],
  ] as const) {
    solid(g, new RoundedBoxGeometry(w, 0.8, d, 2, 0.007), mat).position.y = y
  }
  return g
}
export function token() {
  const group = new T.Group()
  const gold = finish(0xfbd66a, 0.48, 0.24)
  solid(group, new T.CylinderGeometry(0.52, 0.48, 0.16, 32), gold)
  const glass = finish(0xe44021, 0.14, 0.18)
  glass.emissive.setHex(0x861508)
  solid(group, new T.DodecahedronGeometry(0.49, 0), glass).position.y = 0.18
  return group
}
export function cup() {
  const g = new T.Group()
  const profile = [
    [0, 0],
    [0.19, 0],
    [0.17, 0.11],
    [0.13, 0.15],
    [0.26, 0.2],
    [0.37, 0.28],
    [0.49, 0.42],
    [0.48, 0.44],
    [0.28, 0.28],
    [0.18, 0.24],
    [0, 0.23],
  ].map(([x, y]) => new T.Vector2(x, y))
  const lacquer = finish(0x992119, 0.24, 0.23),
    gold = finish(0xffc565, 0.5, 0.23)
  solid(g, new T.LatheGeometry(profile, 60), lacquer)
  solid(g, new T.TorusGeometry(0.48, 0.018, 8, 56), gold).rotation.x = Math.PI / 2
  g.children[1].position.y = 0.44
  solid(g, new T.CylinderGeometry(0.388, 0.36, 0.02, 56), finish(0xf6b857, 0.35, 0.19)).position.y = 0.36
  for (let i = 0; i < 3; i++) {
    const petal = solid(g, new T.SphereGeometry(0.068, 12, 10), finish(0xffc5c5))
    petal.scale.set(1, 0.2, 1.7)
    petal.position.set(0.12 * Math.cos(i * 2), 0.38, 0.13 * Math.sin(i * 2))
    petal.rotation.y = i
  }
  return g
}
export function ornament(slot: Slot) {
  const spring = slot.endsWith('spring'),
    winter = slot.endsWith('winter'),
    fall = slot.endsWith('autumn')
  const g = new T.Group()
  const mat = finish(spring ? 0xffb2bf : winter ? 0xd4efff : fall ? 0xd54823 : 0x3b9279, 0.23, 0.33)
  for (let i = 0; i < (winter ? 6 : 5); i++) {
    const b = new T.Group()
    g.add(b)
    b.rotation.y = (i * 2 * Math.PI) / (winter ? 6 : 5)
    const lobe = solid(b, new T.SphereGeometry(0.24, 16, 8), mat)
    lobe.scale.set(winter ? 0.23 : fall ? 0.38 : 0.72, 0.35, 1.18)
    lobe.position.z = 0.285
    lobe.rotation.x = -0.21
    if (winter) {
      for (const sign of [-1, 1]) {
        const s = solid(b, new T.SphereGeometry(0.13, 8, 6), mat)
        s.scale.set(0.32, 0.45, 1.22)
        s.rotation.y = sign * 0.7
        s.position.set(sign * 0.1, 0.025, 0.34)
      }
    }
  }
  solid(g, new T.SphereGeometry(0.118, 16, 8), finish(0xffcc60, 0.46)).position.y = 0.055
  return g
}

// Fit each model by its full bounds so Blender's unit settings don't affect layout.
export function fit(obj: T.Object3D, slot: Slot, w: number, h: number, d: number) {
  const { scale, yaw, lift } = assetConfig[slot]
  const group = new T.Group()
  group.add(obj)
  const bounds = new T.Box3().setFromObject(obj)
  const center = bounds.getCenter(new T.Vector3()),
    size = bounds.getSize(new T.Vector3())
  if (!size.x || !size.z) throw new Error('empty model')
  obj.position.sub(center)
  const unit = (w / size.x) * scale
  group.scale.set(unit, h ? (h / Math.max(size.y, 0.0001)) * scale : unit, d ? (d / size.z) * scale : unit)
  group.rotation.y = (yaw * Math.PI) / 180
  group.position.y = lift * w
  return group
}
export async function loadAsset(slot: Slot) {
  const file = assetConfig[slot].file
  try {
    if (window.hanaFiles && !window.hanaFiles[file]) return
    // Pages hosts a static snapshot. Skip optional models absent from that build.
    const published = import.meta.env.VITE_MODEL_FILES as string | undefined
    if (published !== undefined && !published.split('|').includes(file)) return
    const res = await fetch(assetUrl(file), { headers: { Accept: 'model/gltf-binary, text/html;q=0.2' } })
    if (!res.ok || res.headers.get('content-type')?.includes('text/html')) return
    const data = await res.arrayBuffer()
    if (data.byteLength < 12 || new DataView(data).getUint32(0, true) !== 0x46546c67) return
    const { scene } = await new GLTFLoader().parseAsync(data, file.slice(0, file.lastIndexOf('/') + 1))
    scene.traverse((c) => {
      if (c instanceof T.Mesh) c.castShadow = c.receiveShadow = true
    })
    return scene
  } catch {
    return
  }
}
