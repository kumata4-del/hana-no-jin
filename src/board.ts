import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { type Game, type Piece, type Side, value } from './game'
import { type Row } from './cards'
import { disposeTree, fit, frame, loadAsset, ornament, solid, token, cup, finish } from './models'
import { fieldPaint, piecePaint, woodPaint } from './paints'
import { Weather } from './weather'
import { assetConfig, type Slot } from './assetConfig'

export const lanes: [Side, Row][] = [
  [1, '天'],
  [1, '地'],
  [0, '地'],
  [0, '天'],
]
export const center = (i: number) => 0.5 + (i - 1.5) * 0.232
export type Position = Piece & {
  x: number
  y: number
  w: number
  h: number
  points: number
  side: Side
  row: Row
}
export function layout(g: Game, ratio: number, compact: boolean) {
  const width = compact ? 0.99 : 0.65
  const ideal = Math.min(205, ratio * (compact ? 185 : 97))
  const result: Position[] = []
  lanes.forEach(([side, row], i) => {
    const arr = g.players[side][row].units
    const space = ratio * width * 778
    const size = Math.min(ideal, space / (Math.max(1, arr.length) * 0.69))
    const dx = Math.min(size * 0.76, (space - size * 0.66) / Math.max(1, arr.length - 1))
    arr.forEach((unit, j) =>
      result.push({
        ...unit,
        side,
        row,
        points: value(g, side, row, unit),
        x: 0.5 + ((j - (arr.length - 1) / 2) * dx) / (ratio * 1000),
        y: center(i),
        h: size,
        w: size * 0.66,
      })
    )
  })
  return result
}
type Item = {
  base: number
  body: T.Group
  stock: T.Group
  face: T.MeshBasicMaterial
  points: number
  pos: Position
  birth: number
  lift: number
  from: Side
}
const theta = 0.345,
  cos = Math.cos(theta),
  sin = Math.sin(theta)
const zAt = (y: number, height = 0) => ((y - 0.5) * 1000 + height * sin) / cos

export function createBoard(canvas: HTMLCanvasElement, compact: boolean, season: Slot) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
  })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  const w = canvas.clientWidth,
    h = canvas.clientHeight,
    world = (1000 * w) / h
  renderer.setSize(w, h, false)
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-world / 2, world / 2, 500, -500, 5, 6000)
  camera.position.set(0, 3000 * cos, 3000 * sin)
  camera.lookAt(0, 0, 0)
  scene.add(new T.HemisphereLight(0xfff8ed, 0xe2dfea, 1.64))
  const sun = new T.DirectionalLight(0xfff5e3, 2.1)
  sun.position.set(-680, 1350, -480)
  sun.castShadow = true
  Object.assign(sun.shadow.camera, {
    left: -world * 0.56,
    right: world * 0.56,
    top: 870,
    bottom: -870,
    near: 10,
    far: 3900,
  })
  sun.shadow.mapSize.set(2048, 1024)
  sun.shadow.bias = -0.00015
  sun.shadow.normalBias = 1
  sun.shadow.radius = 5
  sun.shadow.intensity = 0.8
  scene.add(sun)
  const fill = new T.DirectionalLight(0xffe8bd, 0.68)
  fill.position.set(390, 460, 550)
  scene.add(fill)
  for (const name of Object.keys(assetConfig)) delete canvas.dataset[name]
  const width = world * (compact ? 0.99 : 0.65)
  let alive = true,
    dirty = true,
    raf = 0,
    last = 0,
    flash = -5000,
    sequence = -1,
    hover: number | null = null
  let game: Game | undefined
  const items = new Map<number, Item>()
  const weather = new Weather(scene, world)
  function refresh() {
    dirty = true
    if (alive && !raf) raf = requestAnimationFrame(loop)
  }
  const wood = finish(0xb79382, 0.12, 0.61)
  wood.map = woodPaint()
  solid(scene, new T.BoxGeometry(world + 20, 20, 1280), wood).position.y = -68
  const assets = new Map<Slot, Promise<T.Group<T.Object3DEventMap> | undefined>>()
  function getModel(name: Slot) {
    if (!assets.has(name)) assets.set(name, loadAsset(name))
    return assets.get(name)!
  }
  const slot = (
    name: Slot,
    fallback: () => T.Group,
    x: number,
    y: number,
    z: number,
    width: number,
    height = 0,
    depth = 0
  ) => {
    const root = new T.Group()
    root.position.set(x, y, z)
    scene.add(root)
    const attach = (obj: T.Object3D) => {
      const fitted = fit(obj, name, width, height, depth)
      if (!height) {
        // Rest the base of each prop on the tabletop, regardless of its profile.
        const size = new T.Box3().setFromObject(fitted).getSize(new T.Vector3())
        root.position.y = -58 + size.y / 2
      }
      root.add(fitted)
    }
    attach(fallback())
    void getModel(name).then((model) => {
      if (!model || !alive) return
      const old = root.children[0]
      try {
        attach(model.clone())
        root.remove(old)
        disposeTree(old)
        canvas.dataset[name] = 'glb'
        refresh()
      } catch {
        /* Keep the procedural model if the file is empty. */
      }
    })
    return root
  }
  slot('board_frame', frame, 0, -25, 0, compact ? width : world * 0.663, 56, 984 / cos)
  const mat = finish(0xffffff, 0.04, 0.61)
  mat.map = fieldPaint()
  const field = solid(scene, new T.PlaneGeometry(width * (compact ? 0.946 : 0.96), 916 / cos), mat)
  field.rotation.x = -Math.PI / 2
  field.castShadow = false
  const gems: T.Group[][] = [[], []]
  if (!compact) {
    slot('sake_cup', cup, 0.38 * world, -26, zAt(0.48, -17), Math.min(172, 0.071 * world))
    slot(
      season,
      () => ornament(season),
      0.45 * world,
      -36,
      zAt(0.54, -36),
      Math.min(140, 0.057 * world)
    ).rotation.y = -0.23
    for (const side of [0, 1])
      for (const d of [-1, 1]) {
        gems[side].push(
          slot('gem_token', token, -0.414 * world + d * 31, -37, zAt(side ? 0.434 : 0.934, -48), 50)
        )
      }
  }
  // A single stock model serves all cards. Only their face textures are per piece.
  const stockModel = getModel('card_body')
  function build(pos: Position, from: Side, animate: boolean) {
    const body = new T.Group()
    const stock = new T.Group()
    body.add(stock)
    const edge = finish(0x321b15, 0.13, 0.33)
    const geo = new RoundedBoxGeometry(pos.w, 11, pos.h / cos, 2, 4)
    const fallback = solid(stock, geo, edge)
    void stockModel.then((model) => {
      if (!model || !alive || !body.parent) return
      try {
        const fitted = fit(model.clone(), 'card_body', pos.w, 11, pos.h / cos)
        stock.add(fitted)
        stock.remove(fallback)
        disposeTree(fallback)
        canvas.dataset.card_body = 'glb'
        refresh()
      } catch {
        // Invalid bounds leave the rounded procedural card in place.
      }
    })
    const face = new T.MeshBasicMaterial({ map: piecePaint(pos.id, pos.points, refresh) })
    const plane = new T.Mesh(new T.PlaneGeometry(pos.w - 1, pos.h / cos - 1), face)
    plane.rotation.x = -Math.PI / 2
    plane.position.y = 5.7
    body.add(plane)
    scene.add(body)
    return {
      pos,
      base: pos.h,
      body,
      stock,
      points: pos.points,
      face,
      birth: animate ? performance.now() : -1000,
      lift: 0,
      from,
    }
  }
  function sync(g: Game, positions: Position[], over: number | null) {
    game = g
    hover = over
    const changed = sequence !== g.sequence
    if (changed && g.last?.id === 24) flash = performance.now()
    sequence = g.sequence
    for (const [uid, item] of items)
      if (!positions.some((pos) => pos.uid === uid)) {
        scene.remove(item.body)
        // Geometry and materials of loaded GLBs belong to the board cache.
        if (item.stock.children[0] instanceof T.Group) item.body.remove(item.stock)
        disposeTree(item.body)
        items.delete(uid)
      }
    if (!compact) gems.forEach((pair, s) => pair.forEach((gem, i) => (gem.visible = g.players[s].wins > i)))
    for (const pos of positions) {
      const item = items.get(pos.uid)
      if (!item) items.set(pos.uid, build(pos, g.last?.side ?? 0, g.last?.move.uid === pos.uid))
      else {
        item.pos = pos
        if (pos.points !== item.points) {
          item.points = pos.points
          item.face.map?.dispose()
          item.face.map = piecePaint(pos.id, pos.points, refresh)
        }
      }
    }
    refresh()
  }
  function loop(now: number) {
    raf = 0
    if (!alive || !game) return
    const dt = Math.min(0.05, (now - last) / 1000)
    const snow = game.weather.地,
      rain = game.weather.天
    const light = Math.max(0, 1 - (now - flash) / 3100)
    let active = rain || snow || light > 0
    if (!dirty && now - last < 29 && active) {
      raf = requestAnimationFrame(loop)
      return
    }
    dirty = false
    last = now
    for (const [uid, item] of items) {
      const { pos, body } = item
      const u = Math.min(1, Math.max(0, (now - item.birth) / 335))
      const desired = hover === uid && u === 1 ? 1 : 0
      item.lift += (desired - item.lift) * Math.min(1, dt * 18)
      if (Math.abs(item.lift - desired) < 0.003) item.lift = desired
      if (item.lift !== desired || u < 1) active = true
      const v = item.lift
      const y = 6 + v * 105 + (1 - u * u) * 195
      const x = (pos.x - 0.5) * world
      const centered = Math.max(0.218, Math.min(0.782, pos.y))
      const z = zAt(pos.y + (centered - pos.y) * v, y)
      body.position.set(x * (1 - 0.19 * (1 - u)), y, z + (item.from === 0 ? 1 : -1) * 430 * (1 - u) ** 2)
      body.rotation.set(theta * v + (1 - u) * 0.56, (1 - u) * -0.25, 0.06 * Math.sin(u * Math.PI))
      body.scale.setScalar((pos.h + v * (Math.max(pos.h * 1.78, 284) - pos.h)) / item.base)
    }
    weather.animate(now, dt, snow, rain, light)
    renderer.render(scene, camera)
    if (active) raf = requestAnimationFrame(loop)
  }
  return {
    sync,
    stop() {
      alive = false
      cancelAnimationFrame(raf)
      weather.dispose()
      disposeTree(scene)
      sun.shadow.dispose()
      for (const model of assets.values())
        void model.then((m) => {
          if (m) disposeTree(m)
        })
      renderer.dispose()
    },
  }
}
