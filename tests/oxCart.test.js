import assert from 'node:assert/strict'
import test from 'node:test'
import { Vector3 } from 'three'
import { wheelRadius } from '../src/cartJoinery.js'
import { forget } from '../src/ink.js'
import { bounds, configure } from '../src/land.js'
import { reinGuide } from '../src/ox.js'
import { cartFootprints, oxCart } from '../src/oxCart.js'

test.beforeEach(() => configure({ kind: 0, seed: 17, size: 3, hydro: 'river' }))
test.afterEach(() => configure({ kind: 0, seed: 0 }))

test('沿街往返时双缰的管心始终连接双手、导环和牛头铜扣，暂停时复用几何', () => {
  const { wagon, driver, ox, travel } = oxCart()
  const ropes = wagon.getObjectByName('双缰')
  const { position, normal } = ropes.geometry.attributes
  const sides = 5,
    rings = position.count / (sides * 2)
  const v = new Vector3(),
    mid = new Vector3()
  function center(j, i) {
    mid.set(0, 0, 0)
    for (let k = 0; k < sides; k++) {
      const index = (j * rings + i) * sides + k
      assert.ok(Math.abs(v.fromBufferAttribute(normal, index).length() - 1) < 1e-6)
      mid.add(v.fromBufferAttribute(position, index))
    }
    return mid.divideScalar(sides).applyMatrix4(ropes.matrixWorld)
  }
  const turn = (2 * (bounds.max - bounds.center - 0.65) - 4.51) / 0.298
  for (let i = 0; i < 120; i++) {
    const time = turn + (i - 60) * 0.025
    travel(time)
    wagon.updateMatrixWorld(true)
    assert.equal(position, ropes.geometry.attributes.position)
    for (let j = 0; j < 2; j++) {
      const s = j ? 1 : -1
      const hand = driver.hands[j].clone().applyMatrix4(wagon.matrixWorld)
      const guide = reinGuide.clone(),
        cheek = ox.anchor.clone()
      guide.z *= s
      cheek.z *= s
      guide.applyMatrix4(wagon.matrixWorld)
      cheek.applyMatrix4(ox.head.matrixWorld)
      assert.ok(center(j, 0).distanceTo(hand) < 1e-6)
      assert.ok(center(j, rings - 1).distanceTo(cheek) < 1e-6)
      let gap = Infinity
      for (let i = 1; i < rings - 1; i++) gap = Math.min(gap, center(j, i).distanceTo(guide))
      assert.ok(gap < 1e-6)
    }
    const version = position.version
    travel(time)
    assert.equal(position.version, version)
  }
  forget(wagon)
})

test('车轮在两端折返处连续滚动，倒回同一时间可重现车身、赶车人和双缰', () => {
  const { wagon, spinner, travel } = oxCart()
  const rig = wagon.getObjectByName('双缰')
  function pose(t) {
    travel(t)
    wagon.updateMatrixWorld(true)
    const data = [...rig.geometry.attributes.position.array]
    wagon.traverse((o) => data.push(...o.matrixWorld.elements))
    assert.ok(data.every(Number.isFinite))
    return data
  }
  const start = pose(1.27)
  for (const k of [2, 4]) {
    const dt = 0.01,
      end = (k * (bounds.max - bounds.center - 0.65) - 4.51) / 0.298
    travel(end - dt)
    const angle = spinner.rotation.z,
      pos = wagon.position.clone()
    travel(end + dt)
    assert.ok(wagon.position.distanceTo(pos) < 1e-7)
    assert.ok(Math.abs((angle - spinner.rotation.z) * wheelRadius - 2 * dt * 0.298) < 1e-7)
  }
  assert.deepEqual(pose(1.27), start)
  forget(wagon)
})

test('隐藏牛车不占用接地阴影，重新显示后整车阴影随位置与朝向更新', () => {
  const { wagon, travel, shadows, ox } = oxCart()
  function positions(time) {
    travel(time)
    const points = []
    const batch = {
      setMatrixAt(i, m) {
        assert.equal(i, points.length + 17)
        assert.ok(m.determinant() > 0)
        points.push(new Vector3().setFromMatrixPosition(m))
      },
    }
    const count = wagon.visible ? cartFootprints : 0
    assert.equal(shadows(batch, 17), 17 + count)
    assert.equal(points.length, count)
    const local = points.map((v) => wagon.worldToLocal(v))
    if (wagon.visible)
      for (const [i, foot] of ox.feet.entries()) {
        const shadow = local[local.length - ox.feet.length + i]
        assert.ok(Math.abs(shadow.x - foot.position.x - 0.004) < 1e-6)
        assert.ok(Math.abs(shadow.z - foot.position.z) < 1e-6)
      }
    return local.slice(0, local.length - ox.feet.length)
  }
  const original = positions(1.39)
  assert.ok(original.some((p) => p.x > 0.4))
  assert.ok(original.some((p) => p.z < -0.12) && original.some((p) => p.z > 0.12))
  wagon.visible = false
  assert.deepEqual(positions(8), [])
  wagon.visible = true
  const next = positions(190)
  for (const [i, p] of next.entries()) assert.ok(p.distanceTo(original[i]) < 1e-6)
  forget(wagon)
})
