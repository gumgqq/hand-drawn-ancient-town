import assert from 'node:assert/strict'
import test from 'node:test'
import { islandLanding } from '../src/jadeIsland.js'
import { terrain } from '../src/terrain.js'
import { lakeGardens } from '../src/lakeGardens.js'
import { Raycaster, Vector3 } from 'three'
import { capitalSpec } from '../src/capitals.js'
import { Carpentry } from '../src/construction.js'
import { lantern, roof } from '../src/craft.js'
import { forget, relight } from '../src/ink.js'
import { configure } from '../src/land.js'
import { fitBuilding } from '../src/lotFit.js'
import { monument } from '../src/songBuildings.js'
import { town, zAt } from '../src/world.js'

test.afterEach(() => configure({ kind: 0, seed: 0 }))

function draw(city, key) {
  configure(capitalSpec(city))
  const site = Object.values(town()).find((p) => p.landmark === key)
  const b = new Carpentry(9, {}, site)
  b.site = site
  b.at(0, 0, 0, site.r > 0 ? Math.PI : 0, 1, () => monument(b, key, { night: false }, roof, lantern))
  return b
}

test('紫云楼的垂檐和白塔外岸的芦苇随地基落在原地块内，日夜共用一组模型', () => {
  for (const b of [draw('changan', 'ziyun'), draw('shuntian', 'beihai')]) {
    const { x, r, landmark } = b.site
    const limit = landmark === 'ziyun' ? 0.5 : 1.5
    const z = zAt(x, r)
    fitBuilding(b, b.site)
    for (const list of [b.v, b.l, b.wicks]) {
      for (let i = 0; i < list.length; i += 3) {
        const u = x + list[i],
          v = z + list[i + 2]
        assert.ok(
          Math.abs(list[i]) <= limit && v >= zAt(u, r - limit) - 1e-6 && v <= zAt(u, r + limit) + 1e-6,
        )
      }
    }
    for (const [k, end] of [
      ['v', 'endV'],
      ['l', 'endL'],
    ]) {
      let cursor = 0
      for (const span of b.spans) {
        assert.equal(span[k], cursor)
        cursor = span[end]
      }
      assert.equal(cursor, b[k].length)
    }
    const model = b.build(false, true, 3)
    assert.equal(model.children.length, 2)
    const color = model.children[0].geometry.attributes.color.array
    const before = color.slice()
    relight(model, true)
    assert.ok(before.some((v, i) => v !== color[i]))
    relight(model, false)
    assert.deepEqual(color, before)
    forget(model)
  }
})

test('琼华岛的石桥下能望穿水面，紫云楼上层回廊两面通透', () => {
  const island = draw('shuntian', 'beihai').build()
  const lodge = draw('changan', 'ziyun').build()
  const ray = new Raycaster()
  for (const z of [0.926, 0.99, 1.062]) {
    ray.set(new Vector3(-0.25, 0.076, z), new Vector3(1, 0, 0))
    ray.far = 0.5
    assert.equal(ray.intersectObject(island.children[0]).length, 0)
    ray.set(new Vector3(0, 0.3, z), new Vector3(0, -1, 0))
    assert.ok(ray.intersectObject(island.children[0])[0]?.point.y > 0.14)
  }
  for (const x of [-0.051, 0, 0.051]) {
    ray.set(new Vector3(x, 0.891, -0.5), new Vector3(0, 0, 1))
    ray.far = 1
    assert.equal(ray.intersectObject(lodge.children[0]).length, 0)
  }
  forget(island)
  forget(lodge)
})

test('琼华岛贴合太液池水位，南桥接上岸边石板街，拆塔或填水后不遗留浮桥', () => {
  const spec = capitalSpec('shuntian')
  configure(spec)
  const m = town()
  assert.equal(islandLanding(m), 'bridge')
  const ground = terrain([], m['-8,-10'])
  const garden = lakeGardens(islandLanding(m))
  const down = new Vector3(0, -1, 0)
  const ray = (group, x, z) =>
    new Raycaster(new Vector3(x, 0.35, z), down).intersectObject(group.children[0])[0]?.point.y
  for (const s of [-1, 1])
    for (const d of [-1, 1]) {
      const y = ray(ground, -8 + 1.375 * s, -10 + 1.375 * d)
      assert.ok(Math.abs(y - 0.016) < 1e-6)
    }
  for (let j = 0; j <= 40; j++) {
    const z = -8.55 + j * 0.052
    assert.ok(ray(garden, -8, z) > 0.035)
  }
  const empty = { ...m }
  delete empty['-8,-10']
  assert.equal(islandLanding(empty), null)
  configure({ ...spec, terrain: { '-8,-7': 0 } })
  assert.equal(islandLanding(m), 'island')
  const restored = lakeGardens(islandLanding(m))
  assert.equal(ray(restored, -8, -7), undefined)
  for (const g of [ground, garden, restored]) forget(g)
})
