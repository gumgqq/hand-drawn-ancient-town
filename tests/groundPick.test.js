import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { centerZ } from '../src/blocks.js'
import { capitalSpec } from '../src/capitals.js'
import { configure } from '../src/land.js'
import { Model } from '../src/scene.js'
import { gridPath, markerHeight } from '../src/selection.js'
import { terrain } from '../src/terrain.js'
import { zAt } from '../src/world.js'

const flat = { kind: 4, seed: 144, hydro: 'inland', size: 2 }
test.before(() => {
  globalThis.innerWidth = 1200
  globalThis.innerHeight = 800
})
test.after(() => {
  delete globalThis.innerWidth
  delete globalThis.innerHeight
  configure({ kind: 0, seed: 0 })
})

// Use the game's camera, projection and raycaster without creating WebGL.
function view(spec, tilt, yaw = 0.43) {
  configure(spec)
  const v = Object.assign(Object.create(Model.prototype), {
    camera: new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 130),
    pointer: new T.Vector2(),
    ray: new T.Raycaster(),
    hits: [],
    groundMeshes: [],
    target: new T.Vector3(),
    height: 40,
    zoom: 2,
    tilt,
    yaw,
    town: {},
  })
  v.update()
  return v
}
function pick(v, x, y, z, area = true, sculpt = false) {
  const p = new T.Vector3(x, y, z).project(v.camera)
  return v.pick(((p.x + 1) * innerWidth) / 2, ((1 - p.y) * innerHeight) / 2, area, sculpt)
}

test('低视角和俯视下，框内的边缘与中心都能落在同一格', () => {
  const cell = { x: 3, r: -5 }
  for (const tilt of [0.145, 0.6, 1.16]) {
    const v = view(flat, tilt)
    for (const dx of [-0.44, 0, 0.44])
      for (const dr of [-0.44, 0, 0.44])
        for (const area of [false, true])
          assert.deepEqual(pick(v, cell.x + dx, markerHeight(cell), cell.r + dr, area), cell)
  }
})

test('临安湖岸取木埠格面的深度，水底不把落点推到河街或航道', () => {
  const v = view(capitalSpec('linan'), 0.6)
  v.groundMeshes = terrain([]).children.filter((o) => o.isMesh)
  const cell = { x: 6, r: 1 }
  for (const dx of [-0.44, 0, 0.44]) {
    const x = cell.x + dx,
      z = centerZ(x, cell.r)
    for (const dz of [-0.31, 0, 0.31]) assert.deepEqual(pick(v, x, markerHeight(cell), z + dz), cell)
    assert.equal(pick(v, x, markerHeight(cell), z - 0.315), null)
    assert.equal(pick(v, x, markerHeight(cell), z, true, true), null)
  }
})

test('批量操作保留三格宫殿的侧翼坐标，点选与拆除后各自沿正确标高拾取', () => {
  const v = view({ ...flat, terrain: { '-1,6': 4, '1,6': 2 } }, 0.4)
  const palace = { x: 0, r: 6, t: 'palace' }
  v.town = { '0,6': palace }
  const wing = { x: 1, r: 6 }
  assert.deepEqual(pick(v, 1, markerHeight(palace), 6), wing)
  assert.equal(pick(v, 1, markerHeight(palace), 6, false), palace)
  v.town = {}
  assert.deepEqual(pick(v, 1, markerHeight(wing), 6), wing)
})

function slab(r, top, plot) {
  const o = new T.Mesh(new T.BoxGeometry(1, top, 1), new T.MeshBasicMaterial())
  o.position.set(0, top / 2, zAt(0, r))
  o.updateMatrixWorld()
  o.userData.plot = plot
  return o
}

test('低角度时铺路和地形笔刷不会被后排较低的路面吸走', () => {
  const v = view(flat, 0.25, 0)
  const lane = { x: 0, r: 5, t: 'lane' }
  v.town = { '0,5': lane }
  v.hits = [slab(5, 0.032, lane)]
  const cell = { x: 0, r: 6 }
  for (const [area, sculpt] of [
    [false, false],
    [true, false],
    [true, true],
  ]) {
    assert.deepEqual(pick(v, 0, markerHeight(cell), 5.55, area, sculpt), cell)
  }
})

test('雕地与点选先命中屋顶，前方山体能遮挡后面的建筑', () => {
  const v = view({ ...flat, terrain: { '0,7': -5 } }, Math.PI / 4, 0)
  const house = { x: 0, r: 6, t: 'home' }
  v.town = { '0,6': house }
  v.hits = [slab(6, 1, house)]
  assert.equal(pick(v, 0, 1, 6, false), house)
  assert.deepEqual(pick(v, 0, 1, 6, true, true), { x: 0, r: 6 })
  assert.deepEqual(pick(v, 0, 1, 6), { x: 0, r: 5 })
  const mountain = { x: 0, r: 7 }
  v.groundMeshes = [slab(7, 2)]
  assert.deepEqual(pick(v, 0, 1, 6, false), mountain)
  assert.deepEqual(pick(v, 0, 1, 6, true, true), mountain)
  for (const [, y] of gridPath(mountain)) assert.equal(y, markerHeight(mountain, true))
})
