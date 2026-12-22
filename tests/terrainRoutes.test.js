import test from 'node:test'
import assert from 'node:assert/strict'
import { CAPITAL, configure, grade } from '../src/land.js'
import { buildingGrade, id, occupant, qualities, town, zAt } from '../src/world.js'
import { capitalSpec } from '../src/capitals.js'
import { traceRoad } from '../src/blocks.js'
import { roadEdges, stairCount, stairStart } from '../src/roads.js'
import { Events, streetRoutes, royalPath, walkingHeight } from '../src/events.js'
import { walkCrowd } from '../src/traffic.js'
import { workplaces } from '../src/workplaces.js'
import { parade, royalParty } from '../src/procession.js'
import { Tales, streetViewBlocked } from '../src/tales.js'
import { Ink, forget } from '../src/ink.js'
import { roadSteps } from '../src/paving.js'

test.afterEach(() => configure({ kind: 0, seed: 0 }))
const ground = (terrain) => configure({ kind: CAPITAL, hydro: 'inland', seed: 9, terrain })
const plots = (...cells) => Object.fromEntries(cells.map(([x, r, t = 'lane']) => [id(x, r), { x, r, t }]))

test('改地后铺路绕开断崖、湖和山峰，已断开的旧路不生成台阶或行人', () => {
  const m = plots([0, 3], [0, 4], [0, 5])
  for (const value of [16, -1, -3]) {
    ground({ '0,4': value })
    const path = traceRoad({}, { x: 0, r: 3 }, { x: 0, r: 5 })
    assert.equal(path.length, 5)
    assert.ok(!path.some(({ x, r }) => x === 0 && r === 4))
    assert.equal(roadEdges(m, m['0,3'])[0], null)
    const [street] = streetRoutes(m)
    assert.deepEqual(street.at(-1).cell, [0, 3])
  }
})

test('抬高街口后只能从相连低街走上台阶，街边商户避开悬空摊位', () => {
  ground({ '0,3': 2, '1,3': 12 })
  const m = plots([0, 3], [1, 3, 'tea'])
  assert.deepEqual(streetRoutes(m), [])
  assert.equal(workplaces(m, [], ['teaMaster']).size, 0)
  m['-1,3'] = { x: -1, r: 3, t: 'lane' }
  const [path] = streetRoutes(m)
  assert.equal(path[0].v[0], -1)
  assert.deepEqual(path.at(-1).cell, [0, 3])
  assert.equal(path.at(-1).v[1], 0.25 + 0.042)
  assert.equal(workplaces(m, [path], ['teaMaster']).size, 0)
})

test('沿弯曲河岸走到台阶两侧时，脚底高度对应脚下石阶', () => {
  configure({ kind: 0, seed: 47, hydro: 'river', terrain: { '0,4': 4 } })
  const m = plots([0, 3], [0, 4])
  const [route] = streetRoutes(m)
  const count = stairCount(0.5),
    start = stairStart(0.5)
  for (let j = 0; j < count; j++) {
    const r = 3 + start + ((0.5 - start) * (j + 0.1)) / count
    for (const x of [-0.14, 0, 0.14]) {
      const y = walkingHeight(route, x, zAt(x, r), 0)
      assert.ok(Math.abs(y - (0.042 + ((j + 1) * 0.5) / count)) < 1e-6)
    }
  }
  const p = { speed: 1, job: 'woman', route, phase: 0.5 }
  let left = false,
    right = false
  for (let i = 0; i < 240; i++) {
    const [q] = walkCrowd([p], i * 0.06, 0.06)
    if (q.y > 0.1 && q.y < 0.49) {
      left ||= q.x < -0.1
      right ||= q.x > 0.1
      assert.equal(q.y, walkingHeight(route, q.x, q.z, -1))
    }
  }
  assert.ok(left && right)
})

test('宫门与仪仗共用抬高的地基和石阶，改动宫门通道后停止巡城', () => {
  const m = plots([0, -6, 'palace'], [0, -5], [0, -4, 'gate'], [0, -3])
  ground({ '-1,-6': 4, '0,-6': 3, '0,-5': 2 })
  const route = royalPath(m)
  assert.equal(route[0].v[1], 0.53)
  const edges = qualities(m, m['0,-4']).roads
  assert.equal(edges[2], 0.25)
  const b = new Ink(5)
  roadSteps(b, edges)
  const top = Math.max(...b.v.filter((_, i) => i % 3 === 1))
  assert.ok(Math.abs(top - 0.282) < 1e-6)
  assert.ok(walkingHeight(route, 0, zAt(0, -4.49), 0) >= top - 0.01)
  const events = new Events(() => 0.5)
  events.set(m, 0)
  events.begin()
  assert.equal(events.travel, 0)
  for (const value of [24, -1, -4]) {
    ground({ '0,-5': value })
    events.set(m, 0)
    assert.equal(events.travel, null)
    assert.equal(events.path, null)
  }
})

test('河湾压缩两排间距时，仪仗出宫第一步始终朝向御街', () => {
  configure({ kind: 1, seed: 60, size: 2, hydro: 'river' })
  const route = royalPath(town(60))
  const gate = route.findIndex(({ cell }) => cell?.[1] === -4)
  assert.ok(gate > 0)
  for (let i = 1; i <= gate; i++) assert.ok(route[i].v[2] > route[i - 1].v[2])
  const party = royalParty()
  const origin = zAt(...route[0].cell)
  let appeared = false
  for (let travel = 0; travel < 4; travel += 0.06) {
    parade(party, { path: route, travel }, travel / 0.52)
    for (const o of party.children) {
      if (!o.visible) continue
      assert.ok(o.position.z - origin > 0.58)
      if (!o.userData.seat) continue
      appeared = true
      for (const { body } of o.userData.seat.crew)
        assert.ok(o.localToWorld(body.position.clone()).z - origin > 0.58)
    }
  }
  assert.ok(appeared)
  forget(party)
})

test('三座九格正殿从前庭出巡，仪仗与轿夫的落脚位置都在台基以外', () => {
  const party = royalParty()
  for (const city of ['changan', 'nanjing', 'shuntian']) {
    configure(capitalSpec(city))
    const m = town(),
      p = Object.values(m).find((p) => p.t === 'palace')
    assert.ok(p.plaza)
    const path = royalPath(m)
    assert.deepEqual(path[0].cell, [p.x, p.r + 1])
    assert.equal(path[0].v[1], buildingGrade(p) + 0.03)
    const exit = path.slice(1).find((q) => q.cell)
    assert.deepEqual(exit.cell, [p.x, p.r + 2])
    for (const route of streetRoutes(m))
      for (const { cell } of route) if (cell) assert.notEqual(occupant(m, ...cell), p)
    const end = path.at(-1).d * 2 + 2.62
    for (const back of [false, true]) {
      let seen = false
      for (let d = 0; d < 3.5; d += 0.05) {
        const travel = back ? end - d : d
        parade(party, { path, travel }, travel / 0.52)
        for (const o of party.children) {
          if (!o.visible) continue
          assert.ok(o.position.z > zAt(p.x, p.r + 1.5))
          if (!o.userData.seat) continue
          seen = true
          for (const { body } of o.userData.seat.crew) {
            const { x, y, z } = o.localToWorld(body.position.clone())
            assert.ok(z > zAt(x, p.r + 1.5))
            assert.ok(Math.abs(y - walkingHeight(path, x, z, -1)) < 0.004)
          }
        }
      }
      assert.ok(seen)
    }
  }
  forget(party)
})

test('含元殿外的宽石阶接到最高处，台阶外不生成通路', () => {
  configure(capitalSpec('changan'))
  const m = town(),
    p = m['5,-12'],
    lane = m['5,-10']
  const q = qualities(m, lane)
  const rise = buildingGrade(p) - grade(lane.x, lane.r)
  assert.equal(q.courtStair, 2)
  assert.equal(q.roads[2], rise)
  const b = new Ink(5)
  roadSteps(b, q.roads, lane.look, q.approach, q.courtStair)
  const path = royalPath(m)
  for (const side of [-1, 1]) {
    const x = p.x + side * 0.35
    const height = walkingHeight(path, x, zAt(x, lane.r - 0.49), -1)
    assert.equal(height, buildingGrade(p) + 0.042)
    let edge = false
    for (let i = 0; i < b.v.length; i += 3) {
      assert.ok(Math.abs(b.v[i]) <= 0.5 && Math.abs(b.v[i + 2]) <= 0.500001)
      if (side * b.v[i] > 0.35 && Math.abs(b.v[i + 1] - (rise + 0.032)) < 1e-6 && b.v[i + 2] < -0.499)
        edge = true
    }
    assert.ok(edge)
    const wing = { x: p.x + side, r: lane.r, t: 'lane' }
    assert.equal(qualities(m, wing).roads[2], null)
  }
})

test('旧宫扩建时撤回原有仪仗和雪狮，新雪狮落在前庭之外', () => {
  configure(capitalSpec('shuntian'))
  const m = town(),
    p = m['0,-8']
  const prior = { ...m, '0,-8': { ...p, plaza: false }, ...plots([0, -7]) }
  const e = new Events(() => 0.5)
  e.set(prior, 0)
  e.begin()
  assert.equal(e.travel, 0)
  assert.deepEqual(e.path[0].cell, [0, -8])
  e.set(m, 0)
  assert.equal(e.travel, null)
  assert.deepEqual(e.path[0].cell, [0, -7])
  const tales = new Tales(() => 0.5)
  const climate = { season: 'winter', weather: 'snow' }
  tales.set({ '0,-8': prior['0,-8'] }, 0, climate, 0)
  assert.ok(tales.start('snow', 0).bases.every(([, , z]) => z < -6.5))
  tales.set({ '0,-8': p }, 0, climate, 1)
  assert.equal(tales.active, null)
  assert.ok(tales.start('snow', 1).bases.every(([x, , z]) => Math.abs(x) === 1 && z > -6.5))
})

test('雪狮落在门前低街，避开挖湖或叠山的前庭，奇遇取景计入内街山势', () => {
  ground({ '0,-5': 4, '0,-4': 2, '2,1': -3 })
  const m = plots([0, -5, 'gate'], [0, -4])
  const tales = new Tales(() => 0.5)
  const climate = { season: 'winter', weather: 'snow' }
  tales.set(m, 0, climate, 0)
  const snow = tales.start('snow', 0)
  assert.ok(snow.bases.every(([, y]) => Math.abs(y - 0.293) < 1e-6))
  assert.ok(streetViewBlocked({ id: 'tea', street: true, position: [2, 0, 2.265] }, {}))
  for (const value of [-1, -2]) {
    ground({ '0,-4': value })
    tales.set(plots([0, -5, 'gate']), 0, climate, 1)
    assert.equal(tales.start('snow', 1), null)
  }
})
