// Split the original Angelo web export by object prefix and bake the display layout
// into local-space vertices. This packer targets the solid, untextured lacquer set.
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'

// Three's binary exporter uses the browser FileReader interface for blobs.
globalThis.FileReader ??= class {
  async readAsArrayBuffer(blob) {
    this.result = await blob.arrayBuffer()
    this.onloadend?.()
  }
}

const parts = {
  Frame: 'board_frame',
  Gem: 'gem_token',
  Cup: 'sake_cup',
  Card: 'card_body',
  Spring: 'season_prop_spring',
  Summer: 'season_prop_summer',
  Autumn: 'season_prop_autumn',
  Winter: 'season_prop_winter',
}
const folder = 'public/assets/models/'
const bytes = await readFile('artwork/HanaNoJin.glb')
const load = async (data) => (await new GLTFLoader().parseAsync(data, '')).scene
const source = await load(Uint8Array.from(bytes).buffer)
source.updateMatrixWorld()
const groups = new Map(Object.keys(parts).map((name) => [name, new Map()]))
source.traverse((mesh) => {
  if (!mesh.isMesh) return
  const [, name] = mesh.name.split('_')
  const group = groups.get(name)
  assert.ok(group, 'Unknown object: ' + mesh.name)
  const mat = mesh.material
  assert.ok(!mat.map && mat.isMeshStandardMaterial && !mesh.isSkinnedMesh && mat.opacity === 1)
  const kind =
    name === 'Card' ? 'ink' : mat.emissive.getHex() ? 'glow' : mat.metalness > 0.4 ? 'gilt' : 'lacquer'
  if (!group.has(kind)) group.set(kind, [])
  const geo = mesh.geometry.clone()
  geo.deleteAttribute('uv')
  geo.applyMatrix4(mesh.matrixWorld)
  const count = geo.attributes.position.count
  const color = new Float32Array(count * 3)
  for (let i = 0; i < count; i++) mat.color.toArray(color, i * 3)
  geo.setAttribute('color', new THREE.BufferAttribute(color, 3))
  group.get(kind).push({ geo, mat })
})

const bundles = []
for (const [key, finishes] of groups) {
  const slot = parts[key]
  assert.ok(finishes.size, 'Missing ' + slot)
  const root = new THREE.Group()
  root.name = slot
  const bounds = new THREE.Box3()
  let triangles = 0
  for (const [finish, list] of finishes) {
    const metal = new THREE.MeshStandardMaterial({
      vertexColors: true,
      metalness: finish === 'gilt' ? 0.5 : 0.19,
      roughness: finish === 'ink' ? 0.33 : finish === 'gilt' ? 0.27 : 0.245,
      emissive: list[0].mat.emissive,
      emissiveIntensity: list[0].mat.emissiveIntensity,
    })
    metal.name = slot + '_' + finish
    const combined = mergeGeometries(list.map((o) => o.geo))
    const geo = mergeVertices(combined, 0.000001)
    geo.computeBoundingBox()
    bounds.union(geo.boundingBox)
    triangles += geo.index.count / 3
    const group = new THREE.Mesh(geo, metal)
    group.name = metal.name
    root.add(group)
  }
  const offset = bounds.getCenter(new THREE.Vector3()).negate()
  for (const child of root.children) child.geometry.translate(offset.x, offset.y, offset.z)
  const glb = await new GLTFExporter().parseAsync(root, { binary: true })
  const reloaded = await load(glb)
  const size = new THREE.Box3().setFromObject(reloaded).getSize(new THREE.Vector3())
  assert.ok(size.toArray().every((n) => Number.isFinite(n) && n > 0))
  console.log(
    slot,
    'mm',
    size.toArray().map((x) => Math.round(x * 1000)),
    triangles,
    'triangles',
    finishes.size,
    'draws',
    glb.byteLength,
    'bytes'
  )
  bundles.push([slot, Buffer.from(glb)])
}
await mkdir(folder, { recursive: true })
for (const [slot, data] of bundles) await writeFile(folder + slot + '.glb', data)
