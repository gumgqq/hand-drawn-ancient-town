import assert from 'node:assert/strict'
import test from 'node:test'
import { biomes, configure, hasRiver, peak, waterside } from '../src/land.js'
import { mapSize, originLand } from '../src/mapIdentity.js'
import { styles } from '../src/neighbourhoods.js'
import { capacity, fishingSite, id, stats, town } from '../src/world.js'
import { royalPath, streetRoutes } from '../src/events.js'
import { suitable } from '../src/habitat.js'
import { canBuild } from '../src/blocks.js'

test.afterEach(() => configure({ kind: 0, seed: 0 }))

function inspectOutskirts(map) {
  const reached = new Set()
  for (const route of streetRoutes(map)) for (const { cell } of route) if (cell) reached.add(id(...cell))
  const outlying = Object.values(map).filter(({ x, r }) => Math.max(Math.abs(x), Math.abs(r)) > 16)
  const entrances = new Set()
  for (const { x, r, t } of outlying) {
    const key = id(x, r)
    assert.ok(canBuild(x, r) && !peak(x, r), key)
    assert.ok(suitable(t, x, r), key + ' ' + t)
    if (t === 'lane') {
      assert.ok(reached.has(key), key)
      if (x && r) entrances.add(id(Math.sign(x), Math.sign(r)))
    }
    if (t === 'dock') assert.ok(hasRiver() && Math.abs(r) === 3, key)
    if (t === 'fishing') assert.ok(fishingSite(map, x, r), key)
  }
  assert.equal(entrances.size, 4)
  assert.ok(royalPath(map))
  return new Set(outlying.map((p) => p.t))
}

test('初见汴河保留中心空地，外围街市、驿站、书院和庄园之间留出可营建地带', () => {
  configure({ ...originLand(), size: 2 })
  const small = town()
  const counts = stats(small)
  configure(originLand())
  const map = town()
  assert.deepEqual(map, town())
  const built = inspectOutskirts(map)
  for (const t of ['home', 'pier', 'dock', 'fish', 'post', 'academy', 'library', 'granary', 'hedge'])
    assert.ok(built.has(t), t)
  assert.ok(stats(map).count > counts.count)
  assert.equal(map['0,3'], undefined)
  assert.equal(map['1,-3'], undefined)
  assert.ok(Object.keys(map).length < capacity() / 2)
})

test('十种地貌各营造样式均可由主街走到郊外，商埠、花木按地势布置', () => {
  for (const kind of biomes.keys())
    for (const style of Object.keys(styles)) {
      const hydro = waterside(kind) || style === 'wharf' || kind % 2 === 0 ? 'river' : 'inland'
      configure({ kind, style, size: mapSize, seed: 16016 + kind, citySeed: 272 + kind, hydro })
      const map = town()
      const built = inspectOutskirts(map)
      if (!hasRiver())
        for (const t of ['pier', 'dock', 'fishing', 'fish', 'willow']) assert.ok(!built.has(t), t)
    }
})

test('手绘山崖、陡坎和池水打断直路时，郊外道路绕行，房舍不占山水', () => {
  const terrain = {}
  for (let x = 17; x <= 21; x++) {
    terrain[id(x, 7)] = -1
    terrain[id(-x, -6)] = -5
    terrain[id(x, -8)] = 24
  }
  configure({ kind: 4, seed: 701, citySeed: 17, style: 'garden', size: mapSize, hydro: 'inland', terrain })
  const map = town()
  inspectOutskirts(map)
  for (const [k, mark] of Object.entries(terrain)) {
    if (mark < 0) assert.equal(map[k], undefined)
    else assert.notEqual(map[k]?.t, 'lane')
  }
})
