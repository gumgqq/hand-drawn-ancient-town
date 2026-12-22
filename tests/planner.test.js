import assert from 'node:assert/strict'
import test from 'node:test'
import { configure, land, plots, peak, grade, peakHeight, biomes, isPier, PORT, AUTUMN } from '../src/land.js'
import { styles, rollStyle, newSeed } from '../src/neighbourhoods.js'
import { town, occupant, zAt, random, id, edit } from '../src/world.js'
import { canBuild } from '../src/blocks.js'
import { royalPath, streetRoutes } from '../src/events.js'
import { suitable } from '../src/habitat.js'
test.afterEach(() => configure({ kind: 0, seed: 0 }))

test('漕运埠镇先留道路，再将船坞、灯塔分置两岸，货栈保留卸货泊位', () => {
  for (const kind of biomes.keys())
    for (const size of [0, 1, 2, 3]) {
      configure({ kind, size, seed: 731, citySeed: 3119, style: 'wharf', hydro: 'river' })
      const m = town()
      const list = Object.values(m)
      const yards = list.filter((p) => p.t === 'shipyard')
      const beacon = list.find((p) => p.t === 'beacon')
      assert.equal(Math.abs(beacon.r), 3)
      assert.ok(yards.some((p) => p.r === -beacon.r))
      for (const { x, r } of yards) {
        assert.equal(Math.abs(r), 3)
        assert.ok(isPier(x, Math.sign(r)))
        assert.equal(m[id(x, Math.sign(r))]?.t, 'pier')
      }
      const docks = list.filter((p) => p.t === 'dock')
      assert.ok(docks.every(({ r }) => Math.abs(r) === 3))
      assert.ok(docks.some(({ x, r }) => isPier(x, Math.sign(r)) && !m[id(x, Math.sign(r))]))
    }
})

test('一岸被湖水和高台占满时，船坞和灯塔改用对岸的空位', () => {
  const terrain = {}
  for (let x = -8; x <= 8; x++) terrain[id(x, 3)] = x > 0 ? -1 : 12
  configure({ kind: 0, size: 0, seed: 22, citySeed: 55, style: 'wharf', hydro: 'river', terrain })
  const list = Object.values(town())
  for (const t of ['beacon', 'shipyard', 'dock']) {
    const places = list.filter((p) => p.t === t)
    assert.ok(places.length)
    assert.ok(places.every((p) => p.r === -3))
  }
})

test('各尺寸原生街区的货栈与水磨坊靠河，手选建筑不受自动选址限制', () => {
  for (const [kind, t] of [
    [PORT, 'dock'],
    [AUTUMN, 'mill'],
  ])
    for (const size of [0, 1, 2, 3]) {
      configure({ kind, size, seed: 186, citySeed: 186, hydro: 'river' })
      const places = Object.values(town()).filter((p) => p.t === t)
      assert.ok(places.length)
      assert.ok(places.every((p) => Math.abs(p.r) === 3))
      assert.equal(edit({}, { x: 0, r: 5 }, t).t, t)
    }
})

const contour = () => plots.map(({ x, r }) => [x, zAt(x, r), grade(x, r), peakHeight(x, r)])
test('同一地图六种城镇可复现，宫门、街巷、地块与植被均有效', () => {
  for (const kind of biomes.keys())
    for (let size = 0; size < 3; size++)
      for (let seed = 1; seed <= 4; seed++) {
        const base = { kind, size, seed: seed * 731, wild: true }
        configure(base)
        const coords = contour(),
          layouts = new Set()
        for (const style of Object.keys(styles)) {
          configure({ ...base, style, citySeed: seed * 3119 })
          const m = town()
          const why = JSON.stringify(land)
          assert.deepEqual(contour(), coords)
          assert.deepEqual(m, town())
          assert.ok(royalPath(m)?.length, why)
          assert.ok(streetRoutes(m).length, why)
          for (const { x, r, t } of Object.values(m)) {
            assert.ok(canBuild(x, r) && !peak(x, r), why)
            assert.ok(suitable(t, x, r), why)
            if (t === 'palace')
              for (const dx of [-1, 1]) {
                assert.ok(canBuild(x + dx, r), why)
                assert.equal(occupant(m, x + dx, r).t, 'palace', why)
              }
          }
          const types = Object.values(m).map((p) => p.t)
          for (const key of {
            capital: ['drum', 'bell', 'courtHall'],
            market: ['stage', 'fruit', 'bun'],
            garden: ['academy', 'library'],
            wharf: ['pier', 'customs', 'shipyard'],
            hamlet: ['windmill', 'granary'],
          }[style] ?? [])
            assert.ok(types.includes(key), key + why)
          layouts.add(JSON.stringify(Object.values(m).map(({ x, r, t }) => [x, r, t])))
          assert.notDeepEqual(town(land.citySeed + 97), m)
        }
        assert.equal(layouts.size, 6)
      }
})
test('只换城保留初见汴河，换地图则河道随种子变化', () => {
  for (const kind of biomes.keys()) {
    configure({ kind, size: 1, seed: 81, wild: true })
    const base = contour()
    configure({ ...land, seed: 183 })
    assert.notDeepEqual(contour(), base)
  }
  configure({ kind: 0, seed: 0 })
  const starter = town(),
    base = contour()
  const rng = random(7)
  for (let i = 0; i < 22; i++) {
    const style = rollStyle(0, land.style, rng),
      citySeed = newSeed(land.citySeed, rng)
    assert.notEqual(style, land.style)
    configure({ ...land, style, citySeed })
    assert.deepEqual(base, contour())
    assert.notDeepEqual(starter, town())
  }
})
