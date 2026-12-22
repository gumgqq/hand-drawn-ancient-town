import assert from 'node:assert/strict'
import test from 'node:test'
import { readSlot } from '../src/archive.js'
import { capitalSpec, featured, slot } from '../src/capitals.js'
import { streetRoutes } from '../src/events.js'
import { configure, grade, isPool, peak } from '../src/land.js'
import { banks } from '../src/qiantang.js'
import { roadEdges } from '../src/roads.js'
import { edit, footprint, id, occupant, town, zAt } from '../src/world.js'

test.afterEach(() => configure({ kind: 0, seed: 0 }))

const site = (m, key) => Object.values(m).find((p) => p.landmark === key)
const read = (land, plots) => readSlot({ getItem: () => JSON.stringify({ land, plots }) }, slot(land))
const paths = (m) =>
  new Set(
    streetRoutes(m)
      .flat()
      .filter((p) => p.cell)
      .map((p) => id(...p.cell)),
  )

test('六和塔在钱塘江北岸末级高台，山路石阶接到塔前', () => {
  configure(capitalSpec('linan'))
  const m = town()
  const { x, r } = site(m, 'liuhe')
  const distance = banks(x)[0] - zAt(x, r)
  assert.ok(distance > 0.5 && distance < 2)
  assert.ok(grade(x, r) >= 1 && isPool(x, r + 1))
  const step = m[id(x, r - 1)]
  assert.equal(step.t, 'lane')
  assert.ok(paths(m).has(id(step.x, step.r)))
  assert.ok(roadEdges(m, step)[0] > 0)
})

test('出聚宝门经外秦淮到长干里，琉璃塔前后均有步道', () => {
  configure(capitalSpec('nanjing'))
  const m = town()
  const gate = site(m, 'jubao')
  const tower = site(m, 'baoen')
  const open = paths(m)
  for (const [x, r] of footprint(tower)) {
    assert.ok(r > gate.r + 1 && !isPool(x, r))
    assert.equal(occupant(m, x, r), tower)
  }
  for (const side of [-1, 1]) {
    assert.ok(isPool(gate.x + side, gate.r + 1))
    assert.ok(open.has(id(tower.x, tower.r + side * 2)))
  }
  for (let r = gate.r + 1; r <= tower.r - 2; r++) assert.ok(open.has(id(gate.x, r)))
})

test('北海白塔在宫城西北，琼华岛九格连成干地，四周留出环岛水面', () => {
  configure(capitalSpec('shuntian'))
  const m = town()
  const tower = site(m, 'beihai')
  const hall = site(m, 'taihe')
  assert.ok(tower.x < hall.x && tower.r < hall.r)
  for (let dx = -2; dx <= 2; dx++)
    for (let dr = -2; dr <= 2; dr++) {
      const x = tower.x + dx,
        r = tower.r + dr
      const edge = Math.max(Math.abs(dx), Math.abs(dr)) === 2
      assert.equal(isPool(x, r), edge)
      assert.equal(occupant(m, x, r), edge ? undefined : tower)
    }
})

test('三塔原址复建按存档保留旧城地形和新版地形，不随当前版本迁移', () => {
  for (const [city, key, prior, latest] of [
    ['linan', 'liuhe', [-8, 10], [-8, 16]],
    ['nanjing', 'baoen', [3, 15], [1, 19]],
    ['shuntian', 'beihai', [-8, -8], [-8, -10]],
  ]) {
    const current = capitalSpec(city)
    const old = { ...current }
    delete old.survey
    for (const spec of [old, current]) {
      configure(spec)
      const m = town()
      const tower = site(m, key)
      assert.deepEqual([tower.x, tower.r], spec === old ? prior : latest)
      const next = edit(m, tower, 'erase').next
      const saved = read(spec, Object.values(next))
      assert.deepEqual(saved.land, spec)
      configure(saved.land)
      const restored = site(town(), key)
      assert.deepEqual(restored, tower)
      for (const [x, r] of footprint(restored)) {
        assert.ok(!isPool(x, r) && !peak(x, r))
        assert.equal(occupant(next, x, r), undefined)
      }
    }
  }
})

test('仅五座新版名城启用新布局，读档拒绝与地貌或尺寸不匹配的标记', () => {
  for (const city of featured) {
    const spec = capitalSpec(city)
    assert.equal(spec.survey, 1)
    assert.equal(capitalSpec(city, 2).survey, undefined)
    for (const invalid of [{ survey: 2 }, { size: 2 }, { geography: undefined }])
      assert.equal(read({ ...spec, ...invalid }, []), null)
  }
  assert.equal(read({ ...capitalSpec('linan'), estuary: undefined }, []), null)
  assert.equal(read({ ...capitalSpec('henan'), geography: 1, survey: 1 }, []), null)
})
