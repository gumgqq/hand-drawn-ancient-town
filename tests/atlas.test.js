import test from 'node:test'
import assert from 'node:assert/strict'
import { readSlot } from '../src/archive.js'
import { capitalSpec, capitals, featured, slot } from '../src/capitals.js'
import { canBuild } from '../src/blocks.js'
import { terrainStroke } from '../src/earthworks.js'
import { forget, relight } from '../src/ink.js'
import { lakeGardens, moonStones, vistaIntact, vistas } from '../src/lakeGardens.js'
import { bounds, configure, grade, inBounds, land, plots, CAPITAL } from '../src/land.js'
import { liveMap, originLand } from '../src/mapIdentity.js'
import { groundLot } from '../src/selection.js'
import { capacity, edit, id, town, zAt } from '../src/world.js'

const read = (spec, items = []) =>
  readSlot({ getItem: () => JSON.stringify({ land: spec, plots: items }) }, slot(spec))
test.afterEach(() => configure({ kind: 0, seed: 0 }))

test('偶数边长保留整数原点，最西至最东恰为五十列，地形笔刷和存档不越界', () => {
  const flat = { ...originLand(), kind: CAPITAL, seed: 71, hydro: 'inland' }
  configure(flat)
  const sides = Array.from({ length: 55 }, (_, i) => i - 27)
  const inside = sides.flatMap((x) => sides.filter((r) => inBounds(x, r)).map((r) => [x, r]))
  assert.equal(inside.length, 2500)
  assert.equal(capacity(), plots.length)
  assert.equal(bounds.center, 0.5)
  const edges = [bounds.min, bounds.max]
  let m = {}
  for (const x of edges)
    for (const r of edges) {
      const anchor = { x, r }
      assert.deepEqual(groundLot({ x, z: zAt(x, r) }), anchor)
      m = edit(m, anchor, 'home').next
      assert.equal(m[id(x, r)].t, 'home')
      const pen = terrainStroke({}, new Set(), 'raise', 5)
      pen.add(anchor)
      const { spec, count } = pen.finish()
      assert.equal(count, 9)
      assert.ok(read(spec))
      for (const [u, v] of [
        [x + Math.sign(x), r],
        [x, r + Math.sign(r)],
      ]) {
        assert.equal(canBuild(u, v), false)
        assert.equal(read(flat, [{ x: u, r: v, t: 'home' }]), null)
        assert.equal(read({ ...flat, terrain: { [id(u, v)]: 2 } }), null)
      }
      assert.equal(read(flat, [{ x, r, t: 'palace' }]), null)
    }
  assert.deepEqual(read(flat, Object.values(m)).plots, Object.values(m))
  configure(liveMap({ ...flat, hydro: 'river' }))
  assert.ok(!canBuild(-25, 1) && canBuild(-24, 1) && canBuild(25, -1) && !canBuild(26, -1))
})
test('扩出的高山保留可保存的山脚，最高处落笔叠山后仍可载入', () => {
  for (const kind of [1, 5, 7, 8]) {
    configure({ ...originLand(), seed: 43, kind, hydro: 'inland' })
    const high = plots.filter((p) => canBuild(p.x, p.r)).sort((a, b) => grade(b.x, b.r) - grade(a.x, a.r))[0]
    assert.ok(grade(high.x, high.r) <= 6)
    const pen = terrainStroke({}, new Set(), 'ridge')
    pen.add(high)
    assert.ok(read(pen.finish().spec))
  }
})
test('五城各八景都有可用视点，湖山模型有限、可随夜色变化，水上景物避开主航道', () => {
  const visited = new Set()
  for (const city of featured) {
    configure(capitalSpec(city))
    const map = town()
    assert.ok(read(land, Object.values(map)))
    for (const [key, [, kind]] of Object.entries(capitals[city].sites)) {
      if (kind === 'scenery') {
        const [x, z, tilt, , width, height] = vistas[key]
        assert.ok(inBounds(x, z) && tilt > 0 && tilt < Math.PI / 2 && width > 0 && height > 0)
        assert.ok(vistaIntact(key))
        visited.add(key)
      }
    }
    const group = lakeGardens()
    const geometry = group.children[0].geometry
    assert.ok(geometry.attributes.position.count > 500)
    assert.ok(geometry.attributes.position.array.every(Number.isFinite))
    if (city === 'linan') {
      assert.equal(moonStones.length, 3)
      assert.ok(geometry.attributes.position.array.every((v, i) => i % 3 !== 2 || Math.abs(v) > 1.2))
      for (const [x, z] of moonStones) {
        assert.ok(group.userData.lamps.some((p) => p[0] === x && p[2] === z))
      }
      const old = geometry.attributes.color.array.slice()
      relight(group, 1)
      assert.ok(old.some((v, i) => v !== geometry.attributes.color.array[i]))
    }
    if (city === 'shuntian') {
      const a = geometry.attributes.position
      for (let i = 0; i < a.count; i++) {
        const x = a.getX(i),
          z = a.getZ(i)
        if (x < -4) assert.ok(Math.abs(x + 6) <= 0.5 && Math.abs(z + 15) <= 0.5)
        else assert.ok(Math.abs(x) <= 2.5 && Math.abs(z + 11) <= 0.5)
      }
    }
    forget(group)
  }
  assert.equal(visited.size, 14)
})
test('填湖或平山后让出原址，恢复山水后景物回归，早期无山水存档不叠建', () => {
  for (const [city, key, cell] of [
    ['nanjing', 'huangce', '0,-14'],
    ['kaifeng', 'wudian', '-15,-9'],
    ['shuntian', 'yinding', '-6,-15'],
    ['shuntian', 'jingshan', '0,-11'],
  ]) {
    const spec = capitalSpec(city)
    configure({ ...spec, terrain: { [cell]: 0 } })
    assert.equal(vistaIntact(key), false)
    if (city !== 'shuntian') assert.equal(lakeGardens(), undefined)
    configure(spec)
    assert.ok(vistaIntact(key))
    configure({ ...spec, geography: undefined })
    assert.equal(lakeGardens(), undefined)
  }
})
