import assert from 'node:assert/strict'
import test from 'node:test'
import { Vector3 } from 'three'
import { bird, flap, species } from '../src/birds.js'
import { forget } from '../src/ink.js'

test('七种飞鸟双翼对称，折腕连续，滑翔时身躯起伏随拍翼同步收小', () => {
  for (const type of Object.keys(species)) {
    const p = bird(type)
    const [left, right] = p.wings
    const a = new Vector3(),
      b = new Vector3()
    let peak = 0
    for (let i = 0; i < 80; i++) {
      const time = i * 0.025
      const lift = flap(p, time, 0.7)
      peak = Math.max(peak, Math.abs(lift))
      p.body.updateMatrixWorld()
      left.tip.localToWorld(a.set(-0.055, 0, -0.082))
      right.tip.localToWorld(b.set(-0.055, 0, 0.082))
      assert.ok(a.distanceTo(b.setZ(-b.z)) < 1e-7, type)
      assert.ok(a.z < 0 && Math.abs(lift) <= 0.012, type)
      assert.ok(Math.abs(left.tip.rotation.x) < 0.65, type)
    }
    const glide = flap(p, 0, Math.PI * 1.5)
    assert.ok(Math.abs(glide) < peak * 0.13, type)
    const angle = left.tip.rotation.x
    flap(p, 1.47, 0.77)
    assert.equal(flap(p, 0, Math.PI * 1.5), glide)
    assert.equal(left.tip.rotation.x, angle)
    forget(p.body)
  }
})

test('鹭、鹤、雁的喙和颈部保留在同一笔触材质中，颈长与伸喙方向不同', () => {
  let material
  const lengths = []
  for (const name of ['egret', 'goose', 'crane']) {
    const { body } = bird(name)
    const core = body.children.filter((o) => o.geometry)
    assert.equal(core.length, 1)
    const obj = core[0]
    material ??= obj.material
    assert.equal(material, obj.material)
    obj.geometry.computeBoundingBox()
    const bounds = obj.geometry.boundingBox
    lengths.push(bounds.max.x)
    assert.ok(bounds.min.x < -0.1 && bounds.max.x > 0.16)
    assert.ok(obj.geometry.attributes.normal.array.every(Number.isFinite))
    forget(body)
  }
  assert.ok(lengths[0] < lengths[1] && lengths[1] < lengths[2])
})
