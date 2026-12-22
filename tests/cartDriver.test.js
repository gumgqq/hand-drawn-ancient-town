import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Group, Vector3 } from 'three'
import { cartDriver } from '../src/cartDriver.js'
import { forget } from '../src/ink.js'

test('赶车人踏板落脚，坐姿与牵缰动作都避开辕木和牛尾', () => {
  const wagon = new Group()
  const { root, hands, step } = cartDriver(wagon)
  assert.equal(root.parent, wagon)
  const bounds = new Box3(),
    span = new Box3()
  for (let i = 0; i < 130; i++) {
    step(i * 0.55)
    bounds.expandByObject(root, true)
    const [left, right] = hands
    assert.ok(left.z < -0.03 && right.z > 0.03)
    for (const p of hands) assert.ok(p.x > 0.2 && p.x < 0.244 && p.y > 0.249 && p.y < 0.29)
    span.expandByPoint(left)
  }
  assert.ok(bounds.min.x > 0.085 && bounds.max.x < 0.25)
  assert.ok(bounds.min.z > -0.1 && bounds.max.z < 0.1)
  assert.ok(Math.abs(bounds.min.y - 0.087) < 1e-6)
  assert.ok(bounds.max.y > 0.37 && bounds.max.y < 0.4)
  assert.ok(span.max.y - span.min.y > 0.016)
  forget(wagon)
})

test('同一时刻姿态可重现，握缰点跟随手掌且不受车体平移和转向影响', () => {
  const wagon = new Group()
  const { root, hands, step } = cartDriver(wagon)
  function pose(t) {
    step(t)
    wagon.updateMatrixWorld(true)
    const out = []
    root.traverse((o) => out.push(...o.matrix.elements))
    return out
  }
  const initial = pose(1.2),
    grips = hands.map((p) => p.clone())
  assert.notDeepEqual(pose(6.8), initial)
  wagon.position.set(6, 0.01, -2)
  wagon.rotation.y = Math.PI / 3
  assert.deepEqual(pose(1.2), initial)
  assert.deepEqual(hands, grips)
  // Check the geometry, not just the grip transform. Each anchor must be inside a fist.
  const probe = new Vector3()
  for (const grip of grips) {
    const world = wagon.localToWorld(grip)
    let near = 0
    root.traverse((o) => {
      if (!o.isMesh) return
      const pos = o.geometry.attributes.position
      for (let i = 0; i < pos.count; i++)
        if (probe.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld).distanceTo(world) < 0.008) near++
    })
    assert.ok(near > 50)
  }
  forget(wagon)
})
