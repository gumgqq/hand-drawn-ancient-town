import assert from 'node:assert/strict'
import test from 'node:test'
import { readSlot } from '../src/archive.js'
import { capitalSpec, featured, slot } from '../src/capitals.js'
import { streetRoutes } from '../src/events.js'
import { configure, grade, land } from '../src/land.js'
import { directions, roadLot } from '../src/roads.js'
import { shopFronts, wardLife } from '../src/wardLife.js'
import { capacity, id, occupant, qualities, town } from '../src/world.js'

test.afterEach(() => configure({ kind: 0, seed: 0 }))

function sideStreets() {
  const m = {}
  for (const [x, start, end] of [
    [10, 3, 7],
    [10, 9, 17], // a pond cuts off the upper stretch
    [-9, -17, -3],
    [15, 3, 18],
    [-15, 3, 18],
    [20, -22, -3],
  ])
    for (let r = start; r <= end; r++) m[id(x, r)] = { x, r, t: 'lane' }
  m['16,6'] = { x: 16, r: 6, t: 'tower', landmark: 'leifeng' }
  m['-13,9'] = { x: -13, r: 9, t: 'palace' }
  m['-8,-5'] = { x: -8, r: -5, t: 'elm' }
  return m
}

test('添铺、连屋只用主街可达的平缓路面，绕过断路、陡坡、宫殿两翼和古迹前庭', () => {
  const terrain = { '10,8': -1, '14,8': 20, '14,9': -3, '14,10': -1 }
  configure({ kind: 0, seed: 132, hydro: 'river', size: 3, terrain })
  const original = sideStreets()
  const routes = streetRoutes(original)
  const linked = new Set(routes.flatMap((route) => route.filter((p) => p.cell).map((p) => id(...p.cell))))
  assert.ok(linked.has('10,7') && !linked.has('10,9'))
  const counts = {}
  for (const [style, trade] of [
    ['garden', 'qinHouse'],
    ['market', 'noodles'],
    ['wharf', 'smith'],
    ['capital', 'post'],
  ]) {
    const m = sideStreets()
    wardLife(m, 240, style)
    assert.deepEqual(streetRoutes(m), routes)
    for (const [k, p] of Object.entries(original)) assert.deepEqual(m[k], p)
    const added = Object.entries(m)
      .filter(([k]) => !original[k])
      .map(([, p]) => p)
    counts[style] = added.length
    assert.ok(added.length <= 80)
    assert.ok(added.some((p) => p.t === trade) && added.some((p) => p.t === 'home'))
    for (const p of added) {
      const { x, r, t } = p
      assert.ok(roadLot(x, r) && !occupant(original, x, r))
      assert.ok(Math.max(Math.abs(x - 16), Math.abs(r - 6)) > 1)
      assert.ok(Math.abs(x) > 1 && Math.abs(r) >= 3)
      if (shopFronts.has(t)) assert.ok(Number.isFinite(qualities(m, p).streetAngle))
      assert.ok(
        directions.some(
          ([a, b]) =>
            (Math.abs(r + b) === 2 || linked.has(id(x + a, r + b))) &&
            Math.abs(grade(x, r) - grade(x + a, r + b)) <= 0.25,
        ),
      )
    }
  }
  assert.ok(counts.garden < counts.market)
})

test('五城保留各自的街坊特色、空地和固定布局，继续旧城不自动加盖', () => {
  const special = {
    linan: 'parasol',
    changan: 'smith',
    nanjing: 'paperMill',
    kaifeng: 'noodles',
    shuntian: 'chess',
  }
  for (const city of featured) {
    configure(capitalSpec(city))
    const m = town()
    const plots = Object.values(m)
    assert.ok(plots.length < capacity() * 0.65, city)
    assert.ok(
      plots.some((p) => p.t === special[city]),
      city,
    )
    assert.ok(plots.filter((p) => p.t === 'home').length >= 80, city)
    assert.deepEqual(town(3123, 'hamlet'), m)
    const saved = { land, plots: plots.filter((p) => p.t !== 'home') }
    assert.deepEqual(readSlot({ getItem: () => JSON.stringify(saved) }, slot(land)), saved)
  }
})
