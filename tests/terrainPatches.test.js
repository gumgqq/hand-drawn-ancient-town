import test from 'node:test'
import assert from 'node:assert/strict'
import { capitalSpec } from '../src/capitals.js'
import { plan } from '../src/blocks.js'
import { forget } from '../src/ink.js'
import { configure, land, plots } from '../src/land.js'
import { landWash } from '../src/landwash.js'
import { crops, terrainRelief } from '../src/terrain.js'
import { TerrainPatches, changedBuildings, terrainChanges } from '../src/terrainPatches.js'
import { id, rowAt, town } from '../src/world.js'

test.afterEach(() => configure({ kind: 0, seed: 0 }))

test('沿河城郊的旱田外缘和麦穗逐点贴合弯曲地块，靠路处也不越界', () => {
  configure({ kind: 0, seed: 1, size: 3, hydro: 'river' })
  const fields = crops(town(17))
  const p = fields.children[0].geometry.attributes.position
  let count = 0
  for (const { x, r, start, end, shown } of fields.userData.spans) {
    if (!shown || Math.abs(p.getY(start) - 0.012) > 1e-6) continue
    count++
    for (let j = start; j < end; j++) {
      const u = p.getX(j)
      assert.ok(Math.abs(u - x) < 0.5 && Math.abs(rowAt(u, p.getZ(j)) - r) < 0.5)
    }
  }
  assert.ok(count > 100)
  forget(fields)
})

function vertices(groups) {
  const all = []
  for (const group of groups) {
    if (!group.children.length) continue
    const { position, normal, color } = group.children[0].geometry.attributes
    for (let i = 0; i < position.count; i++) {
      const xyz = position.array.subarray(i * 3, i * 3 + 3)
      const n = normal.array.subarray(i * 4, i * 4 + 3)
      const c = color.array.subarray(i * 4, i * 4 + 3)
      all.push([xyz, n, c].join('/'))
    }
  }
  return all.sort()
}

test('山脊横跨四区时接缝、色彩与法线和整图一致，降低与撤销不重画远处坡地', () => {
  const before = { kind: 0, seed: 104, size: 2, hydro: 'river', terrain: { '-15,-12': 3 } }
  const terrain = { ...before.terrain }
  for (let x = -6; x <= -1; x++)
    for (let r = 7; r <= 12; r++) terrain[id(x, r)] = (x + r) % 3 === 0 ? 3 : -3
  const raised = { ...before, terrain }
  configure(before)
  const wash = landWash()
  const scene = new TerrainPatches({}, wash)
  const distant = scene.parts[0]
  const { relief, crops } = distant
  const water = scene.pools
  for (const spec of [raised, { ...before, terrain: { ...terrain, '-3,9': 0 } }, raised, before]) {
    const previous = land
    configure(spec)
    scene.update({}, wash, undefined, terrainChanges(previous))
    const full = terrainRelief(plots, () => true)
    const partitioned = vertices(scene.parts.map((part) => part.relief))
    assert.deepEqual(partitioned, vertices([full]))
    assert.equal(distant.relief, relief)
    assert.equal(distant.crops, crops)
    assert.equal(scene.pools, water)
    forget(full)
  }
  forget(scene.ground)
  wash.dispose()
})

test('挖湖与填湖保留外岸和远处花木，水岸遮罩、拾取与重载相同', () => {
  const before = { kind: 2, seed: 1, size: 1, hydro: 'river' }
  configure(before)
  const wash = landWash()
  const scene = new TerrainPatches({}, wash)
  const base = scene.meshes[0]
  const far = scene.parts[0].crops
  for (const spec of [{ ...before, terrain: { '7,8': -1, '8,8': -1 } }, before]) {
    const previous = land
    configure(spec)
    scene.update({}, wash, undefined, terrainChanges(previous))
    const mask = landWash()
    const full = new TerrainPatches({}, mask)
    assert.equal(scene.meshes[0], base)
    assert.equal(scene.parts[0].crops, far)
    assert.deepEqual(wash.image.data, mask.image.data)
    assert.equal(scene.meshes.length, full.meshes.length)
    for (let i = 0; i < full.meshes.length; i++)
      assert.deepEqual(scene.meshes[i].geometry.attributes.position.array, full.meshes[i].geometry.attributes.position.array)
    for (let i = 0; i < full.parts.length; i++)
      assert.deepEqual(
        scene.parts[i].crops.children[0].geometry.attributes.position.array,
        full.parts[i].crops.children[0].geometry.attributes.position.array,
      )
    forget(full.ground)
    mask.dispose()
  }
  forget(scene.ground)
  wash.dispose()
})

test('修改钱塘江航道时重画江口，邻近土地的一笔只更新相邻合建组和地基', () => {
  const linan = capitalSpec('linan')
  configure({ ...linan, terrain: { '20,15': 0 } })
  assert.equal(terrainChanges(linan), null)
  configure({ kind: 0, seed: 74, size: 3, hydro: 'river' })
  const m = { '10,8': { x: 10, r: 8, t: 'palace' }, '16,8': { x: 16, r: 8, t: 'hall' } }
  for (let x = 0; x <= 6; x++) m[id(x, 8)] = { x, r: 8, t: 'home' }
  const edits = { cells: [{ x: 7, r: 9 }, { x: 12, r: 7 }] }
  assert.deepEqual(changedBuildings(m, m, plan(m), edits), new Set(['0,8', '10,8']))
  const divided = { ...m }
  delete divided['3,8']
  assert.deepEqual(changedBuildings(m, divided, plan(divided)), new Set(['0,8', '4,8']))
})
