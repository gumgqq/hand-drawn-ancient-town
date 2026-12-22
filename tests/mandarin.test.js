import assert from 'node:assert/strict'
import test from 'node:test'
import { Group, Raycaster, Vector3 } from 'three'
import { ducks } from '../src/mandarin.js'
import { forget } from '../src/ink.js'
import { river } from '../src/world.js'

function pair() {
  const group = new Group(),
    focus = new Group()
  const tick = ducks({ group, focus, event: { position: [0.26], start: 7, end: 25 } })
  tick(0, 1)
  return { group, focus, tick, birds: ['雄鸳鸯', '雌鸳鸯'].map((name) => group.getObjectByName(name)) }
}

test('鸳鸯的羽冠与眼纹无退化面，只有雄鸟的两侧具有竖立帆羽', () => {
  const { group, birds } = pair()
  const v = new Vector3()
  group.traverse((o) => {
    if (!o.isMesh) return
    const { position, normal, color } = o.geometry.attributes
    for (const attr of [position, normal, color]) assert.ok(attr.array.every(Number.isFinite))
    for (let i = 0; i < normal.count; i++)
      assert.ok(Math.abs(v.fromBufferAttribute(normal, i).length() - 1) < 1e-5)
  })
  for (const [i, bird] of birds.entries()) {
    const p = bird.children[0].geometry.attributes.position
    const sides = new Set()
    for (let j = 0; j < p.count; j++) {
      if (p.getX(j) < -0.035 && p.getY(j) > 0.098) sides.add(Math.sign(p.getZ(j)))
    }
    assert.deepEqual(sides, i === 0 ? new Set([-1, 1]) : new Set())
  }
  forget(group)
})

test('回头梳羽时喙尖靠近翼面，连续抬头与转颈没有跳帧', () => {
  const { group, birds, tick } = pair()
  const ray = new Raycaster(),
    down = new Vector3(),
    start = new Vector3(),
    p = new Vector3()
  for (const [i, bird] of birds.entries()) {
    const head = bird.getObjectByName('头颈')
    const points = head.children[0].geometry.attributes.position
    const tip = new Vector3()
    for (let j = 0; j < points.count; j++) {
      if (points.getX(j) > tip.x) tip.fromBufferAttribute(points, j)
    }
    const previous = head.quaternion.clone()
    const dips = [Infinity, Infinity]
    for (let frame = 0; frame <= 540; frame++) {
      const t = frame / 60
      tick(t, 1)
      if (frame) assert.ok(previous.angleTo(head.quaternion) < 0.11)
      previous.copy(head.quaternion)
      const phase = t - i * 4.38
      if (phase < 1.9 || phase > 2.89) continue
      bird.updateMatrixWorld()
      p.copy(tip).applyMatrix4(head.matrix)
      start.set(p.x, 0.2, p.z).applyMatrix4(bird.matrixWorld)
      down.set(0, -1, 0).applyQuaternion(bird.quaternion)
      ray.set(start, down)
      const [hit] = ray.intersectObject(bird.children[0])
      assert.ok(hit)
      const clearance = p.y + hit.distance - 0.2
      assert.ok(clearance > -0.001)
      const pass = phase < 2.4 ? 0 : 1
      dips[pass] = Math.min(dips[pass], clearance)
    }
    for (const height of dips) assert.ok(height < 0.009)
  }
  forget(group)
})

test('双鸟与水波沿河同行，收放时同步缩放，回放姿态可重现', () => {
  const { group, focus, birds, tick } = pair()
  const waves = group.children.filter((o) => o.name === '游波')
  assert.equal(waves.length, 2)
  const pose = (t, k) => {
    tick(t, k)
    group.updateMatrixWorld()
    const snapshot = []
    group.traverse((o) => snapshot.push(...o.matrixWorld.elements))
    assert.ok(snapshot.every(Number.isFinite))
    return snapshot
  }
  const sample = pose(2.1, 1)
  for (let frame = 0; frame <= 180; frame++) {
    const k = Math.min(1, frame / 10, (180 - frame) / 10)
    pose(frame / 10, k)
    assert.ok(Math.abs(focus.position.z - river(focus.position.x)) < 1e-7)
    for (const [i, bird] of birds.entries()) {
      const wake = waves[i]
      assert.equal(wake.position.y, -0.152)
      assert.equal(wake.position.x, bird.position.x)
      assert.equal(wake.position.z, bird.position.z)
      assert.equal(wake.rotation.y, bird.rotation.y)
      assert.deepEqual(wake.scale, bird.scale)
      assert.equal(bird.scale.x, k)
      assert.ok(Math.abs(bird.position.y - wake.position.y) < 0.008)
      assert.ok(Math.abs(bird.position.z - river(bird.position.x)) < 0.13)
    }
  }
  assert.deepEqual(pose(2.1, 1), sample)
  forget(group)
})
