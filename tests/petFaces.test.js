import assert from 'node:assert/strict'
import test from 'node:test'
import { Box3, Vector3 } from 'three'
import { coats, companion } from '../src/companions.js'
import { forget } from '../src/ink.js'

test('猫犬双眼随头部转动，六种花色错峰眨眼，暂停后姿态可复现', () => {
  const closures = new Set()
  for (const [i, c] of coats.entries()) {
    const p = companion(i)
    assert.equal(p.gaze.parent, p.head)
    p.body.updateMatrixWorld(true)
    const eyes = new Box3().setFromObject(p.gaze, true)
    assert.ok(!eyes.isEmpty(), c.name)
    let closedAt = -1
    for (let frame = 0; frame <= 300; frame++) {
      p.pose(1.4, frame / 60, 0)
      if (p.gaze.scale.y < 0.1 && closedAt < 0) closedAt = frame
      assert.ok(p.gaze.scale.y > 0 && p.gaze.scale.y <= 1)
    }
    assert.ok(closedAt >= 0, c.name)
    closures.add(closedAt)
    for (let k = 0; k < 40; k++) {
      p.pose(0, k / 18, 0)
      p.body.updateMatrixWorld(true)
      assert.ok(new Box3().setFromObject(p.head, true).min.y > 0, c.name)
    }
    const snapshot = () => {
      p.pose(1.4, closedAt / 60, 0)
      p.body.updateMatrixWorld(true)
      return [
        p.gaze.matrixWorld.toArray(),
        p.brush.matrixWorld.toArray(),
        ...p.legs.map(({ paw }) => paw.matrixWorld.toArray()),
      ]
    }
    const paused = snapshot()
    p.pose(2, 5, 1)
    assert.deepEqual(snapshot(), paused)
    forget(p.body)
  }
  assert.equal(closures.size, coats.length)
})

test('猫犬支撑脚不滑步，屈伸时掌腕始终相连、同侧前后爪不穿插', () => {
  const pos = new Vector3()
  for (const [i, c] of coats.entries()) {
    const p = companion(i)
    const planted = new Map()
    let supported = 0
    for (let frame = 0; frame <= 80; frame++) {
      const phase = (frame * Math.PI) / 40
      p.pose(phase, frame / 30, 1)
      p.body.position.x = (phase * p.body.scale.x) / p.strideRate
      p.body.updateMatrixWorld(true)
      const left = {},
        right = {}
      for (const { s, d, leg, paw } of p.legs) {
        const bounds = new Box3().setFromObject(paw, true)
        const side = s < 0 ? left : right
        side[d < 0 ? 'hind' : 'fore'] = bounds
        const mesh = leg.children.find((o) => o.isMesh)
        // The first ankle ring must remain inside the paw throughout flexion.
        mesh.getVertexPosition(0, pos).applyMatrix4(mesh.matrixWorld)
        assert.ok(bounds.containsPoint(pos), c.name)
        if (bounds.min.y < 1e-7) {
          paw.getWorldPosition(pos)
          if (planted.has(paw)) {
            assert.ok(Math.abs(planted.get(paw) - pos.x) < 1e-7, c.name)
            supported++
          }
          planted.set(paw, pos.x)
        } else planted.delete(paw)
      }
      for (const { fore, hind } of [left, right]) assert.ok(hind.max.x < fore.min.x, c.name)
    }
    assert.ok(supported > 140, c.name)
    forget(p.body)
  }
})

test('四爪与手腕共边，在支撑、抬掌和换步过程中保持位置与法线连续', () => {
  const wrist = new Vector3()
  const pawPoint = new Vector3()
  const candidate = new Vector3()
  for (const [i, coat] of coats.entries()) {
    const p = companion(i)
    const seams = p.legs.map(({ paw, join, geometry }) => {
      const pad = paw.children[0].geometry.attributes
      // Find each shared vertex in the paw buffer independently of how
      // the surface was triangulated. All other rows belong to the toes.
      const ids = join.map((v) => {
        wrist.set(v[0], v[1], v[2]).multiplyScalar(0.001)
        for (let j = 0; j < pad.position.count; j++) {
          if (candidate.fromBufferAttribute(pad.position, j).distanceToSquared(wrist) < 1e-17) return j
        }
        assert.fail(coat.name + ' 掌缘缺失')
      })
      assert.ok(ids.length >= 12)
      return { ids, pad, paw, skin: geometry.attributes }
    })
    for (let j = 0; j <= 32; j++) {
      p.pose((j * Math.PI) / 16, j / 36, j < 32 ? 1 : 0)
      for (const { ids, pad, paw, skin } of seams) {
        for (const [k, id] of ids.entries()) {
          pawPoint.fromBufferAttribute(pad.position, id).applyQuaternion(paw.quaternion).add(paw.position)
          wrist.fromBufferAttribute(skin.position, k)
          assert.ok(pawPoint.distanceToSquared(wrist) < 1e-15, coat.name)
          pawPoint.fromBufferAttribute(pad.normal, id).applyQuaternion(paw.quaternion)
          wrist.fromBufferAttribute(skin.normal, k)
          assert.ok(pawPoint.dot(wrist) > 0.99999, coat.name)
        }
      }
    }
    forget(p.body)
  }
})

test('猫犬听声动耳，停步后动作可复现，头部表情不会挪动眼睛和口鼻', () => {
  for (const [i, c] of coats.entries()) {
    const p = companion(i)
    const mesh = p.head.children[0]
    const original = mesh.geometry.attributes.position
    const target = mesh.geometry.morphAttributes.position[0]
    let moved = 0
    for (let j = 0; j < original.count; j++) {
      const a = new Vector3().fromBufferAttribute(original, j)
      const b = new Vector3().fromBufferAttribute(target, j)
      if (a.equals(b)) continue
      moved++
      assert.ok(a.x < 0.012 && (a.y > 0.006 || Math.abs(a.z) > 0.004), c.name)
      assert.ok(a.distanceTo(b) < 0.009, c.name)
    }
    assert.ok(moved > 0, c.name)
    p.pose(0.78, 0, 0)
    const atRest = mesh.morphTargetInfluences[0]
    let changed = false
    for (let j = 0; j < 90; j++) {
      p.pose(0.78, j / 24, 0)
      if (Math.abs(mesh.morphTargetInfluences[0] - atRest) > 0.3) changed = true
    }
    assert.ok(changed, c.name)
    p.pose(0.78, 0, 0)
    assert.equal(atRest, mesh.morphTargetInfluences[0])
    forget(p.body)
  }
})
