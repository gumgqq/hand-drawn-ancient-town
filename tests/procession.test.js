import test from 'node:test'
import assert from 'node:assert/strict'
import { Raycaster, Vector3, Matrix4 } from 'three'
import { CAPITAL, configure, crossings, bounds, bend } from '../src/land.js'
import { royalPath } from '../src/events.js'
import { town, zAt } from '../src/world.js'
import { boat, bridgeHalfWidth, bridgePoint, spanPosition, terrain } from '../src/terrain.js'
import { capitalSpec } from '../src/capitals.js'
import { Ink, forget } from '../src/ink.js'
import { parade, royalParty, partyShadows, royalFootprints } from '../src/procession.js'
import { obstacles, walkCrowd } from '../src/traffic.js'
import { makeWake, driftWake } from '../src/wake.js'
import { setNight } from '../src/night.js'

test.afterEach(() => configure({ kind: 0, seed: 0 }))

test('无河地图的南北通道两侧都有铺面，草地不再绘制发亮的短线', () => {
  for (const kind of [0, 3, CAPITAL, 7]) {
    configure({ kind, seed: 46, hydro: 'inland' })
    const map = terrain()
    const streets = map.children[0],
      vertices = map.children[1].geometry.attributes.position
    const ray = new Raycaster(new Vector3(), new Vector3(0, -1, 0))
    for (const { x } of crossings)
      for (const dx of [-0.274, 0, 0.274])
        for (const r of [-1.06, 0.17, 1.08]) {
          ray.ray.origin.set(x + dx, 1, zAt(x + dx, r))
          const hits = ray.intersectObject(streets)
          assert.ok(
            hits.some((h) => h.point.y > 0.007 && h.point.y < 0.02),
            [kind, x, dx, r].join(','),
          )
        }
    for (let i = 0; i < vertices.count; i += 2) {
      const y = vertices.getY(i)
      assert.ok(Math.abs(y - 0.002) > 1e-6 || vertices.getY(i + 1) !== y)
    }
    forget(map)
  }
})

test('加宽的桥面两侧有实体铺面，桥头石板接到沿岸街道', () => {
  const ray = new Raycaster(new Vector3(), new Vector3(0, -1, 0))
  for (const spec of [
    { kind: 0, seed: 0 },
    { kind: 5, size: 2, hydro: 'river', seed: 91 },
    ...['linan', 'nanjing', 'kaifeng', 'henan'].map((city) => capitalSpec(city)),
  ]) {
    configure(spec)
    const map = terrain()
    assert.ok(bridgeHalfWidth() > (spec.city === 'kaifeng' ? 0.7 : 0.56))
    for (const t of [0.09, 0.18, 0.5, 0.82, 0.91]) {
      const threshold = t < 0.1 || t > 0.9
      for (const dir of [-1, 1]) {
        const [x, y, z] = bridgePoint(t, dir * (bridgeHalfWidth(t) - (threshold ? 0.23 : 0.058)))
        ray.ray.origin.set(x, y + 0.25, z)
        const hits = ray.intersectObject(map.children[0])
        assert.ok(
          hits.some((h) => Math.abs(h.point.y - y) < 0.009),
          [spec.city ?? spec.kind, t, dir].join('/'),
        )
        if (threshold) assert.ok(hits[0].point.y < 0.03)
      }
    }
    const lines = map.children[1].geometry.attributes.position
    for (let i = 0; i < lines.count; i += 2) {
      const x = (lines.getX(i) + lines.getX(i + 1)) / 2
      if (Math.abs(x - crossings[0].x) > 1.5) continue
      const t = spanPosition(x, (lines.getZ(i) + lines.getZ(i + 1)) / 2)
      if (t < 0.15 || t > 0.85) continue
      const [cx, y] = bridgePoint(t)
      if (Math.abs(x - cx) < bridgeHalfWidth(t) * 0.8)
        assert.ok(Math.abs((lines.getY(i) + lines.getY(i + 1)) / 2 - y) > 0.01, '桥面不应有自发亮的描线')
    }
    forget(map)
  }
})

test('四名抬辇人独立迈步，出宫、过桥、转向和回宫时肩杆与地面保持衔接', () => {
  const party = royalParty(),
    o = party.children.find((c) => c.userData.seat)
  const { frame, crew, pendants } = o.userData.seat
  assert.equal(crew.length, 4)
  assert.equal(pendants.length, 4)
  for (const hydro of ['river', 'inland']) {
    configure(hydro === 'river' ? { kind: 0, seed: 0 } : { kind: CAPITAL, seed: 46, hydro })
    const path = royalPath(town()),
      len = path.at(-1).d
    let swing = 0,
      drop = 0,
      peak = 0
    const matrix = new Matrix4()
    const batch = {
      setMatrixAt(i, m) {
        assert.ok(i < royalFootprints)
        assert.ok(m.elements.every(Number.isFinite))
      },
    }
    for (let travel = 0; travel < 2 * len + 2.62; travel += 0.125) {
      parade(party, { travel, path }, travel / 0.52)
      party.updateMatrixWorld()
      party.traverse((n) => assert.ok(n.matrixWorld.elements.every(Number.isFinite)))
      const printed = partyShadows(party, batch, 0, matrix)
      if (!o.visible) continue
      if (travel >= 3 && travel < len) assert.equal(printed, royalFootprints)
      const crowd = obstacles({ visible: false }, party)
      assert.equal(crowd.filter((h) => h.royal).length, 1)
      for (const { body } of crew) {
        const [a, b] = body.children.slice(-2)
        assert.equal(a.rotation.z, -b.rotation.z)
        swing = Math.max(swing, Math.abs(a.rotation.z))
        const loc = body.getWorldPosition(new Vector3())
        assert.ok(crowd.some((q) => Math.hypot(loc.x - q.x, loc.y - q.y, loc.z - q.z) < 1e-6))
      }
      drop = Math.max(drop, Math.abs(pendants[0].rotation.z))
      peak = Math.max(peak, Math.abs(frame.rotation.z))
    }
    assert.ok(swing > 0.38 && drop > 0.065)
    if (hydro === 'river') assert.ok(peak > 0.22)
    else assert.ok(peak < 0.1)
  }
  parade(party, { travel: null, path: null }, 0)
  assert.ok(!party.visible)
  assert.deepEqual(obstacles({ visible: false }, party), [])
  forget(party)
})

test('抬辇队过桥时街坊提前向桥栏让行', () => {
  configure({ kind: 0, seed: 0 })
  const clock = (2.1 + 1.15) / 0.268
  const walker = () => ({ speed: 1, job: 'citizen' })
  const [p] = walkCrowd([walker()], clock, 0)
  const [q] = walkCrowd([walker()], clock, 0, [{ royal: true, x: 0, y: p.y, z: p.z, radius: 0.174 }])
  assert.ok(q.goal.pass && q.yielding)
  assert.ok(q.x > p.x + 0.1)
  assert.ok(q.x + q.radius < bridgeHalfWidth(q.t) - 0.05)
})

test('船模不再附带直线尾迹，尾波贴在水面并跟随船速、航向和时辰', () => {
  configure({ kind: 0, seed: 0 })
  for (const big of [false, true]) {
    const b = new Ink()
    boat(b, big)
    const length = big ? 0.91 : 0.638
    for (let i = 0; i < b.l.length; i += 3) assert.ok(b.l[i] >= -length - 0.001)
  }
  for (const kind of ['ferry', 'junk', 'dragon']) {
    const w = makeWake(kind)
    assert.ok(!w.visible && !w.material.depthWrite && w.material.depthTest)
    const { flow, dusk } = w.material.uniforms
    for (const dir of [-1, 1]) {
      const yaw = dir === 1 ? 0 : Math.PI
      driftWake(w, 2, bend(2), yaw, 0.16, 1)
      const low = flow.value.x
      driftWake(w, 2, bend(2), yaw, 0.43, 1)
      assert.ok(w.visible && flow.value.x > low)
      assert.equal(w.rotation.y, yaw)
      assert.ok(w.position.y > -0.163 && w.position.y < -0.155)
      assert.equal(flow.value.w, bounds.width / 2)
      assert.equal(flow.value.z === 0, kind === 'junk')
      setNight(null, bounds.width, 1, 3.71)
      assert.equal(dusk.value.z, 3.71)
      driftWake(w, dir * (bounds.width / 2 + 1.35), 0, yaw, 0.34, 1)
      assert.ok(!w.visible)
    }
    driftWake(w, 0, 0, 0, 0, 1)
    assert.ok(!w.visible)
    w.material.dispose()
    forget(w)
  }
})
