import test from 'node:test'
import assert from 'node:assert/strict'
import { plan } from '../src/blocks.js'
import { configure, grade, CAPITAL } from '../src/land.js'
import { buildingGrade, edit, footprint, id, town } from '../src/world.js'
import { Ink } from '../src/ink.js'
import { footings, layFootings } from '../src/foundations.js'
import { readSlot } from '../src/archive.js'
import { joinedWall } from '../src/rampart.js'

const spec = { kind: CAPITAL, seed: 712, hydro: 'inland', size: 2 }
const home = (x, r = 6) => ({ x, r, t: 'home' })
test.afterEach(() => configure({ kind: 0, seed: 0 }))

test('同高屋舍继续合建，跨台地的街坊各自落地，崖下街巷不再吸引店面', () => {
  const m = Object.fromEntries([0, 1, 2, 3].map((x) => [id(x, 6), home(x)]))
  m['0,7'] = { x: 0, r: 7, t: 'lane' }
  configure({ ...spec, terrain: { '0,6': 10, '1,6': 10, '2,6': 2 } })
  const layout = plan(m)
  assert.equal(layout.get('0,6'), layout.get('1,6'))
  assert.equal(layout.get('0,6').cells.length, 2)
  assert.equal(layout.get('0,6').shop, false)
  assert.deepEqual(
    [0, 1, 2, 3].map((x) => layout.get(id(x, 6)).base),
    [1.25, 1.25, 0.25, 0],
  )
  configure(spec)
  const flat = plan(m).get('0,6')
  assert.equal(flat.shop, true)
  assert.equal(flat.cells.length, 4)
})

test('对角挖湖后新石基承接原来的台面，填回后自动消失', () => {
  const terrain = {}
  for (let x = -1; x <= 1; x++) for (let r = 5; r <= 7; r++) terrain[id(x, r)] = 8
  const p = home(0)
  configure({ ...spec, terrain })
  assert.deepEqual(footings(p, null, 1), [])
  configure({ ...spec, terrain: { ...terrain, '1,5': -1 } })
  const pads = footings(p, null, 1)
  assert.deepEqual(pads, [{ x: 0, r: 6, drop: 1 }])
  const b = new Ink()
  layFootings(b, p, pads)
  assert.ok(b.v.length > 0 && b.v.every(Number.isFinite))
  const y = b.v.filter((v, i) => i % 3 === 1)
  assert.ok(Math.min(...y) < -1 && Math.max(...y) >= 0.009 && Math.max(...y) < 0.02)
  configure({ ...spec, terrain })
  assert.deepEqual(footings(p, null, 1), [])
})

test('宫殿与九格庭院的石基覆盖每个外角，陡坡不能强建皇宫', () => {
  const p = { x: 0, r: 6, t: 'palace' }
  configure({ ...spec, terrain: { '1,6': 4, '-1,7': 8 } })
  assert.equal(buildingGrade(p), 0.5)
  assert.equal(footings(p, null, 0.5).length, 3)
  const court = { ...p, plaza: true }
  assert.equal(buildingGrade(court), 1)
  assert.equal(footings(court, null, 1).length, 9)
  assert.ok(edit({}, p, 'palace').next)
  configure({ ...spec, terrain: { '1,6': 6 } })
  assert.match(edit({}, p, 'palace').error, /平整/)
  const data = { land: { ...spec, terrain: { '1,6': -3 } }, plots: [p] }
  assert.equal(readSlot({ getItem: () => JSON.stringify(data) }, CAPITAL), null)
})

test('原址遇湖或断崖时，自动宫城沿御街选择较低的安全台地', () => {
  configure({ ...spec, terrain: { '1,-16': -1, '0,-15': 16 } })
  const m = town(21, 'capital')
  const p = Object.values(m).find((p) => p.t === 'palace')
  assert.equal(p.r, -14)
  for (const [x, r] of footprint(p)) assert.equal(grade(x, r), 0)
})

test('临坡城墙沿墙身下接山脚，墙脚宽度不占满一格', () => {
  configure({ ...spec, terrain: { '0,6': 8 } })
  const b = new Ink()
  joinedWall(b, 0, 6, [], null)
  const feet = b.v.filter((v, i) => i % 3 === 2 && b.v[i - 1] < -1)
  assert.ok(feet.length)
  assert.ok(feet.every((z) => Math.abs(z) < 0.32))
})
