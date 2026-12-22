import assert from 'node:assert/strict'
import test from 'node:test'
import { configure, field, plots } from '../src/land.js'
import { id, town, occupant, qualities, rowAt, zAt, capacity } from '../src/world.js'
import { gardenHamlet } from '../src/gardenHamlet.js'
import { suitable } from '../src/habitat.js'
import { plan } from '../src/blocks.js'
import { streetRoutes } from '../src/events.js'
import { building, blockHouse } from '../src/craft.js'
import { Carpentry } from '../src/construction.js'
import { Ink, forget } from '../src/ink.js'
import { paddy } from '../src/paddy.js'
import { crops } from '../src/terrain.js'

const village = { kind: 3, size: 3, seed: 7, citySeed: 477, style: 'native', hydro: 'river' }
test.afterEach(() => configure({ kind: 0, seed: 0 }))

test('支巷由主街走到农舍、作坊和井台，不占水塘、宫殿侧翼和原生稻田', () => {
  configure({ ...village, terrain: { '12,8': -1, '11,7': -3, '6,12': 28 } })
  const m = { '7,6': { x: 7, r: 6, t: 'palace' } }
  for (let r = 3; r <= 20; r++) m[id(9, r)] = { x: 9, r, t: 'lane' }
  const before = new Set(Object.values(m))
  gardenHamlet(m, village.citySeed, village.style)
  for (const k of ['12,8', '11,7', '6,6', '8,6']) assert.equal(m[k], undefined)
  const roads = new Set()
  for (const route of streetRoutes(m)) for (const { cell } of route) if (cell) roads.add(id(...cell))
  const additions = Object.values(m).filter((p) => !before.has(p))
  for (const t of ['home', 'well', 'lane', 'rice']) assert.ok(additions.some((p) => p.t === t))
  for (const { x, r, t } of additions) {
    assert.ok(!field(x, r) && suitable(t, x, r))
    if (t === 'lane') assert.ok(roads.has(id(x, r)))
    if (['home', 'court', 'well', 'oilPress'].includes(t))
      assert.ok(roads.has(id(x, r - 1)) || roads.has(id(x, r + 1)))
  }
})

test('有河和内陆村舍都有成片的农户、田园和可供营建的空地', () => {
  for (const hydro of ['river', 'inland'])
    for (const style of ['native', 'hamlet']) {
      configure({ ...village, hydro, style })
      const m = town()
      assert.deepEqual(m, town())
      const houses = [...new Set(plan(m).values())].filter((g) => g.t === 'home')
      assert.ok(houses.filter((g) => g.shop).length > 50)
      assert.ok(houses.some((g) => g.cells.length > 1))
      assert.ok(plots.filter(({ x, r }) => field(x, r) && !occupant(m, x, r)).length > 300)
      assert.ok(Object.keys(m).length < capacity() / 2)
    }
})

test('独户篱院和沿路合建的晒场均留在原地块，农具随完工阶段就位', () => {
  configure(village)
  for (const look of [0, 1, 2])
    for (const width of [0, 1, 3, 5]) {
      const p = { x: 2, r: 3, t: 'home', look }
      const m = { '2,3': p, '2,4': { x: 2, r: 4, t: 'lane' } }
      for (let i = 1; i < width; i++) m[id(2 + i, 3)] = { ...p, x: 2 + i }
      const b = new Carpentry(8, {}, p)
      b.site = p
      if (width) blockHouse(b, plan(m).get('2,3'), p, { night: false })
      else building(b, 'home', qualities(m, p), { night: false }, 'farm', null, look)
      for (const kind of ['base', 'roof', 'finish']) assert.ok(b.spans.some((s) => s.kind === kind))
      assert.ok(b.wicks.length && (width > 1 || b.v.length / 9 < 5000))
      for (const arr of [b.v, b.l, b.wicks])
        for (let k = 0; k < arr.length; k += 3) {
          const x = arr[k],
            z = arr[k + 2]
          const r = width ? rowAt(p.x + x, zAt(p.x, p.r) + z) - p.r : z
          assert.ok(x >= -0.5 && x <= Math.max(1, width) - 0.5 && Math.abs(r) <= 0.5)
        }
    }
})

test('新秧、金穗及晒架不越过田畦，田埂与庄稼共用可隐藏的三角面', () => {
  for (const look of [0, 1, 2]) {
    const b = new Ink(145)
    paddy(b, look)
    assert.equal(b.l.length, 0)
    assert.ok(b.v.length / 9 < 2000)
    assert.ok(b.v.every((v, i) => i % 3 === 1 || Math.abs(v) < 0.5))
  }
})

test('梯田的弯岸田埂贴合等高线，朝低处的一侧留在平坡内', () => {
  configure(village)
  const group = crops({})
  const p = group.children[0].geometry.attributes.position
  let connected = 0
  try {
    for (const { x, r, start, end } of group.userData.spans) {
      if (!field(x, r)) continue
      let reach = 0
      for (let i = start; i < end; i++) {
        const u = p.getX(i),
          offset = rowAt(u, p.getZ(i)) - r
        assert.ok(Math.abs(u - x) < 0.5 && Math.abs(offset) < 0.5)
        if (Math.abs(r) > 4) assert.ok(offset * Math.sign(r) > -0.3)
        reach = Math.max(reach, Math.abs(u - x))
      }
      if (reach > 0.49 && field(x + 1, r)) connected++
    }
    assert.ok(connected > 100)
  } finally {
    forget(group)
  }
})
