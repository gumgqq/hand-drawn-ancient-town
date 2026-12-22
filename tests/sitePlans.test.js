import assert from 'node:assert/strict'
import test from 'node:test'
import { Raycaster, Vector3 } from 'three'
import { readSlot } from '../src/archive.js'
import { capitalSpec, enlargement, slot } from '../src/capitals.js'
import { Carpentry, extension } from '../src/construction.js'
import { foundations } from '../src/earthworks.js'
import { royalPath } from '../src/events.js'
import { forget } from '../src/ink.js'
import { configure, land } from '../src/land.js'
import { drawPlot } from '../src/scene.js'
import { expansionPlan } from '../src/sitePlans.js'
import { edit, footprint, id, occupant, qualities, town } from '../src/world.js'

const plans = [
  ['linan', 'deshou', 1, 3],
  ['changan', 'hanyuan', 3, 9],
  ['nanjing', 'fengtian', 3, 9],
  ['kaifeng', 'xuande', 1, 3],
  ['kaifeng', 'tie', 1, 9],
  ['shuntian', 'taihe', 3, 9],
]
function read(plots) {
  return readSlot({ getItem: () => JSON.stringify({ land, plots }) }, slot(land))
}
function compact(p) {
  const small = { ...p }
  delete small[enlargement(p.landmark)]
  return small
}
test.afterEach(() => configure({ kind: 0, seed: 0 }))

test('六处新建古迹按三格或九格占地，边角可选中、移除、保留原址，存档拒绝叠建', () => {
  for (const [city, key, before, after] of plans) {
    configure(capitalSpec(city))
    const m = town(),
      p = Object.values(m).find((p) => p.landmark === key)
    const cells = footprint(p),
      old = compact(p),
      protectedCells = foundations()
    assert.equal(cells.length, after)
    assert.equal(footprint(old).length, before)
    assert.ok(read(Object.values(m)))
    const plots = Object.values(m).filter((o) => o !== p)
    assert.ok(read([...plots, old]))
    for (const [x, r] of cells) {
      assert.ok(protectedCells.has(id(x, r)))
      assert.equal(occupant(m, x, r), p)
      assert.ok(edit(m, { x, r }, 'lane').error)
      const erased = edit(m, { x, r }, 'erase').next
      for (const [u, v] of cells) assert.equal(occupant(erased, u, v), undefined)
      assert.equal(read([...Object.values(m), { x, r, t: 'home' }]), null)
    }
  }
})

test('旧城扩建只并入明确列出的附属地块，保留原图、原有街坊和巡城通路', () => {
  for (const [city, key, , after] of plans) {
    configure(capitalSpec(city))
    const m = town(),
      p = Object.values(m).find((p) => p.landmark === key),
      old = compact(p)
    const k = id(p.x, p.r)
    m[k] = old
    const add = (dx, dr, t) => {
      const x = p.x + dx,
        r = p.r + dr
      m[id(x, r)] = { x, r, t }
    }
    if (key === 'xuande') for (const s of [-1, 1]) add(s, 0, 'wall')
    else if (key === 'deshou') {
      add(-1, 0, 'lotus')
      add(1, 0, 'gallery')
    } else add(0, 1, 'lane')
    const saved = JSON.stringify(m)
    const plan = expansionPlan(m, old)
    assert.equal(footprint(plan.site).length, after)
    assert.equal(plan.joined.length, after === 9 ? 1 : 2)
    assert.equal(JSON.stringify(m), saved)
    assert.ok(read(Object.values(m)))
    assert.ok(read(Object.values(plan.next)))
    assert.ok(royalPath(plan.next)?.length)
    assert.ok(extension(m, [plan.site]))
    assert.equal(expansionPlan(plan.next, plan.site), undefined)
    for (const [x, r] of footprint(plan.site)) assert.equal(occupant(plan.next, x, r), plan.site)
    add(1, after === 9 ? -1 : 0, 'home')
    const blocked = expansionPlan(m, old)
    assert.equal(blocked.next, undefined)
    assert.equal(blocked.blocked[0].t, 'home')
    assert.ok(read(Object.values(m)))
  }
})

test('旧城院角遇水、山峰或陡坎保留小殿，拒绝伪造的扩建标志', () => {
  for (const value of [-1, -3, 8]) {
    configure({ ...capitalSpec('shuntian'), terrain: { '1,-9': value } })
    const m = town(),
      p = m['0,-8']
    assert.equal(footprint(p).length, 3)
    assert.ok(expansionPlan(m, p).error)
  }
  configure(capitalSpec('kaifeng'))
  const p = town()['0,-6']
  assert.equal(read([{ ...p, plaza: true }]), null)
  assert.equal(read([{ ...p, t: 'home', landmark: undefined }]), null)
  assert.equal(read([{ ...p, wings: 'yes' }]), null)
})

test('宣德楼石坪横跨宫墙，五门中间的御道从两侧到门内可供仪仗通过', () => {
  configure(capitalSpec('kaifeng'))
  const m = town(),
    p = m['0,-6']
  const b = new Carpentry(21, {}, p)
  drawPlot(b, p, qualities(m, p), 0, [], null, false)
  assert.equal(b.people.length, 2)
  const mesh = b.build()
  const ray = new Raycaster()
  for (const x of [-0.17, 0, 0.17]) {
    for (const y of [0.05, 0.3, 0.55]) {
      ray.set(new Vector3(x, y, -1), new Vector3(0, 0, 1))
      assert.equal(ray.intersectObject(mesh.children[0]).length, 0)
    }
    for (const z of [-0.43, 0, 0.43]) {
      ray.set(new Vector3(x, 0.3, z), new Vector3(0, -1, 0))
      const h = ray.intersectObject(mesh.children[0])[0]?.point.y
      assert.ok(Math.abs(h - 0.027) < 0.001)
    }
  }
  forget(mesh)
})
