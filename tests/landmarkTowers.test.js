import assert from 'node:assert/strict'
import test from 'node:test'
import { Raycaster, Vector3 } from 'three'
import { capitalSpec } from '../src/capitals.js'
import { Carpentry } from '../src/construction.js'
import { forget, relight, TAU } from '../src/ink.js'
import { configure } from '../src/land.js'
import { littleGoose, riverTower } from '../src/landmarkTowers.js'
import { fitBuilding } from '../src/lotFit.js'
import { town, zAt } from '../src/world.js'

test.afterEach(() => configure({ kind: 0, seed: 0 }))

function tower(city, landmark, draw) {
  configure(capitalSpec(city))
  const site = Object.values(town()).find((p) => p.landmark === landmark)
  const b = new Carpentry(23, {}, site)
  b.site = site
  b.at(0, 0, 0, Math.PI, 1, () => draw(b, { night: false }))
  return b
}

test('六和塔在钱塘斜岸仍为正八角，前后踏步正对塔门', () => {
  const b = tower('linan', 'liuhe', riverTower)
  const { x, r } = b.site
  const slope = zAt(x + 0.5, r) - zAt(x - 0.5, r)
  assert.ok(Math.abs(slope) > 0.2)
  const before = b.v.slice(),
    lines = b.l.slice()
  fitBuilding(b, b.site)
  for (let i = b.plinth.v; i < b.v.length; i += 3) {
    const radius = Math.hypot(before[i], before[i + 2])
    assert.ok(Math.abs(Math.hypot(b.v[i], b.v[i + 2]) - radius) < 1e-7)
  }
  let stairs = 0
  for (let i = 0; i < b.plinth.l; i += 6) {
    if (Math.abs(lines[i + 2]) < 0.42 || Math.abs(lines[i] - lines[i + 3]) < 0.2) continue
    const u = (b.l[i] + b.l[i + 3]) * 0.5,
      v = (b.l[i + 2] + b.l[i + 5]) * 0.5
    assert.ok(Math.abs(u + slope * v) < 0.003)
    stairs++
  }
  assert.equal(stairs, 6)
})

test('六和塔与小雁塔的塔刹下无漏空，绘制范围完整，窗光可明灭', () => {
  for (const b of [tower('linan', 'liuhe', riverTower), tower('changan', 'xiaoyan', littleGoose)]) {
    for (const [start, end] of [
      ['v', 'endV'],
      ['l', 'endL'],
    ]) {
      let cursor = 0
      for (const span of b.spans) {
        assert.equal(span[start], cursor)
        cursor = span[end]
      }
      assert.equal(cursor, b[start].length)
    }
    const model = b.build(false, true, 3)
    const mesh = model.children[0]
    const ray = new Raycaster()
    for (const r of [0.043, 0.069, 0.107])
      for (let i = 0; i < 16; i++) {
        const a = (TAU * (i + 0.2)) / 16
        ray.set(new Vector3(r * Math.sin(a), 4, r * Math.cos(a)), new Vector3(0, -1, 0))
        assert.ok(ray.intersectObject(mesh)[0]?.point.y > 2.84)
      }
    const lit = b.finishes.find(([, , finish]) => finish === 2)[0]
    const color = mesh.geometry.attributes.color
    const day = color.getX(lit)
    relight(model, true)
    assert.ok(color.getX(lit) > day)
    relight(model, false)
    assert.equal(color.getX(lit), day)
    forget(model)
  }
})
