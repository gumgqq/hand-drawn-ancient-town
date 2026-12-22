import test from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Matrix4, Scene, Vector3 } from 'three'
import { forget } from '../src/ink.js'
import { bound, snowHare } from '../src/hare.js'
import { configure } from '../src/land.js'
import { Spectacles } from '../src/spectacles.js'
import { wildlifeFootprints } from '../src/wildlife.js'

test('雪兔后脚蹬地，前脚先后落下，趾尖支撑点不滑动，腾空时收腹伸腿', () => {
  for (const young of [true, false]) {
    const o = snowHare(young)
    const { pose, legs, ears } = o.userData
    const stride = 0.204 / (young ? 0.51 : 0.57)
    const ground = new Box3(),
      toe = new Vector3()
    let last = 0
    const landed = new Map()
    for (let i = 0; i <= 200; i++) {
      const p = i / 200
      const d = bound(p) * stride
      assert.ok(d >= last - 1e-12 && d <= stride + 1e-12)
      last = d
      o.position.x = d
      pose(p, stride, p * 1.46)
      o.updateMatrixWorld()
      for (const { paw, hind, home, upper, lower } of legs) {
        ground.setFromObject(paw, true)
        assert.ok(ground.min.y >= -1e-7)
        if (p > 0.29 && p < 0.388) assert.ok(ground.min.y > 0.024)
        if (p > 0.36 && ground.min.y < 1e-6 && !landed.has(paw)) landed.set(paw, { hind, p })
        if (p < (hind ? 0.227 : 0.113) || p > (hind ? 0.573 : 0.51)) {
          paw.localToWorld(toe.set(-0.0065, 0, 0))
          assert.ok(Math.abs(toe.x - (home - 6.5) * 0.001 - (p > 0.35 ? stride : 0)) < 1e-7)
          assert.ok(ground.min.y < 0.0006)
        }
        assert.ok(upper.scale.x < 1.16 && lower.scale.x < 1.31)
      }
    }
    const order = [...landed.values()]
    assert.deepEqual(
      order.map((o) => o.hind),
      [false, false, true, true],
    )
    assert.ok(order[0].p < order[1].p)
    assert.ok(ears[0].rotation.z !== ears[1].rotation.z)
    assert.ok(Math.abs(bound(1) - bound(0.86)) < 1e-12 && Math.abs(bound(-0.12)) < 1e-12)
    forget(o)
  }
})

test('双鹿与雪兔适配弯道和短街，回放可复现，离场后无残影', () => {
  configure({ kind: 5, size: 2, seed: 91, hydro: 'river' })
  const stage = new Spectacles(new Scene())
  const batch = {
    setMatrixAt(index, m) {
      assert.ok(index >= 3 && index < 3 + wildlifeFootprints)
      assert.ok(m.elements.every(Number.isFinite))
    },
  }
  for (const id of ['hares', 'deer'])
    for (const scale of [1, 0.37, 0]) {
      const event = { id, start: 0, end: 20, travelScale: scale, position: [2, 0, 0] }
      const pose = (t) => {
        stage.prepare(event, [], t)
        const n = stage.shadows(batch, 3, new Matrix4())
        assert.ok(n >= 5 && n <= 3 + wildlifeFootprints)
        stage.group.updateMatrixWorld()
        const transforms = []
        stage.group.traverseVisible((o) => transforms.push(o.matrixWorld.toArray()))
        return transforms
      }
      const before = pose(3.15)
      pose(9.47)
      assert.deepEqual(pose(3.15), before)
      stage.prepare(null, [], 20)
      assert.ok(!stage.shadows && !stage.group)
    }
})

test('两行雪印留在各自落点，随镜头移过河弯时仍在原处', () => {
  configure({ kind: 5, size: 2, seed: 91, hydro: 'river' })
  const stage = new Spectacles(new Scene())
  const event = { id: 'hares', start: 0, end: 20, position: [3, 0, 0] }
  stage.prepare(event, [], 4)
  const trails = stage.group.children.slice(2)
  assert.equal(trails.length, 12)
  for (const p of [trails[0], trails[6]]) {
    stage.prepare(event, [], 4)
    const start = p.getWorldPosition(new Vector3())
    let frames = 0
    for (let i = 1; i < 90; i++) {
      stage.prepare(event, [], 4 + i / 100)
      if (start.distanceTo(p.getWorldPosition(new Vector3())) > 1e-6) break
      frames++
    }
    assert.ok(frames > 8)
  }
  stage.prepare(null, [], 20)
})

test('锦鲤鳞片和尾鳍共用同一弯曲起点，鸳鸯梳羽和鸽蝶振翅可回放', () => {
  const stage = new Spectacles(new Scene())
  for (const id of ['carp', 'ducks', 'doves', 'butterfly']) {
    const event = { id, start: 0, end: 20, position: [2, 0, 0], site: { t: 'tower' } }
    function sample(t) {
      stage.prepare(event, [], t)
      const o = stage.group.children[0]
      o.updateMatrixWorld(true)
      const data = []
      o.traverse((child) => {
        assert.ok(child.matrixWorld.elements.every(Number.isFinite))
        data.push(child.matrixWorld.toArray())
      })
      if (id === 'carp') {
        const tail = o.children.at(-1)
        const flex = o.children[0].morphTargetInfluences[0]
        assert.ok(Math.abs(tail.position.z - flex * 0.018) < 1e-8)
      }
      return data
    }
    const a = sample(1.93)
    assert.notDeepEqual(sample(2.78), a)
    assert.deepEqual(sample(1.93), a)
  }
  stage.prepare(null, [], 20)
})
