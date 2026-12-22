import test from 'node:test'
import assert from 'node:assert/strict'
import { biomes, bounds, configure, hasRiver, peak, plots, SNOW } from '../src/land.js'
import { occupant, id, edit } from '../src/world.js'
import { centerZ } from '../src/blocks.js'
import { forget } from '../src/ink.js'
import { crops, refreshCrops, terrain } from '../src/terrain.js'
import { landWash, shoreline, silhouettes } from '../src/landwash.js'

test.afterEach(() => configure({ kind: 0, seed: 0 }))

test('十境地形都有完整底座，河水材质和岸线仅在有水地图绘制', () => {
  const mask = landWash()
  for (const kind of biomes.keys()) {
    configure({ kind, seed: 437 + kind, wild: true, hydro: kind % 2 ? 'inland' : 'river' })
    const coast = [],
      model = terrain(coast)
    const { position, finish } = model.children[0].geometry.attributes
    assert.equal(finish.count, position.count)
    assert.equal(finish.array.includes(4), hasRiver())
    assert.equal(coast.length > 0, hasRiver())
    shoreline(mask, coast)
    assert.equal(
      mask.image.data.some((v) => v > 240),
      hasRiver(),
    )
    for (const part of model.children) {
      const xyz = part.geometry.attributes.position.array
      assert.ok(xyz.every(Number.isFinite), biomes[kind][0])
    }
    model.children[0].geometry.computeBoundingBox()
    const { min, max } = model.children[0].geometry.boundingBox
    assert.ok(min.x <= -bounds.width / 2 && max.x >= bounds.width / 2)
    assert.ok(min.z <= -bounds.depth / 2 && max.z >= bounds.depth / 2)
    forget(model)
  }
  mask.dispose()
})

test('重画倒影保留河岸并清除旧的树影和埠头，水上地块按实际河湾投影', () => {
  configure({ kind: 2, seed: 187, hydro: 'river' })
  const mask = landWash(),
    { data, width } = mask.image
  shoreline(mask, [
    [
      [-1, 0, 2],
      [0, 0, 2],
      [1, 0, 2],
    ],
  ])
  const coast = data.slice()
  const sample = (x, r) => {
    const pixel = (u) => Math.floor(width * (0.5 + u / bounds.width))
    const index = 4 * (width * pixel(centerZ(x, r)) + pixel(x))
    return data.slice(index, index + 4)
  }
  silhouettes(mask, { '0,3': { t: 'pine', x: 0, r: 3 }, '7,1': { t: 'pier', x: 7, r: 1, level: 1 } })
  assert.ok(sample(0, 3)[1] > 0)
  assert.equal(sample(0, 3)[2], 255)
  assert.ok(sample(7, 1)[3] > 0)
  assert.equal(sample(7, 1)[2], 0)
  silhouettes(mask, {})
  assert.deepEqual(data, coast)
  mask.dispose()
})

test('建拆宫殿时三格草木同步隐现，重复操作复用网格和索引', () => {
  configure({ kind: 3, seed: 387, hydro: 'inland' })
  const fields = crops({}),
    mesh = fields.children[0].geometry
  const vertex = mesh.attributes.position,
    indices = mesh.index
  const { spans } = fields.userData
  assert.ok(fields.children.length === 1)
  assert.equal(mesh.drawRange.count, vertex.count)
  const m = edit({}, { x: 0, r: -4 }, 'palace').next
  assert.ok(m)
  refreshCrops(fields, m)
  const hidden = spans.filter((s) => !s.shown)
  assert.equal(hidden.length, 3)
  const displayed = indices.array.subarray(0, mesh.drawRange.count)
  let removed = 0
  for (const { x, r, start, end } of hidden) {
    assert.equal(occupant(m, x, r).t, 'palace')
    assert.ok(displayed.every((i) => i < start || i >= end))
    removed += end - start
  }
  assert.equal(mesh.drawRange.count, vertex.count - removed)
  const version = indices.version
  refreshCrops(fields, m)
  assert.equal(indices.version, version)
  refreshCrops(fields, edit(m, { x: 1, r: -4 }, 'erase').next)
  assert.equal(mesh.attributes.position, vertex)
  assert.equal(mesh.index, indices)
  assert.equal(mesh.drawRange.count, vertex.count)
  assert.ok(indices.array.every((v, i) => v === i))
  forget(fields)
})

test('整城铺满后草木隐藏，清空恢复且不侵入山体，雪原允许没有草木', () => {
  for (const kind of [1, SNOW]) {
    configure({ kind, seed: 606, hydro: 'inland' })
    const all = Object.fromEntries(
      plots.filter(({ x, r }) => !peak(x, r)).map(({ x, r }) => [id(x, r), { x, r, t: 'lane' }]),
    )
    const fields = crops(all)
    if (kind === SNOW) assert.equal(fields.children.length, 0)
    else assert.equal(fields.visible, false)
    refreshCrops(fields, {})
    for (const span of fields.userData.spans) assert.ok(span.shown && !peak(span.x, span.r))
    if (kind !== SNOW) assert.equal(fields.visible, true)
    forget(fields)
  }
})
