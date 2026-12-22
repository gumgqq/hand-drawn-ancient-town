import test from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Vector3 } from 'three'
import { coats, companion, companionCount } from '../src/companions.js'
import { walker, walkPose } from '../src/figures.js'
import { jobs, residents } from '../src/residents.js'
import { Ink, forget } from '../src/ink.js'
import { walkCrowd, obstacles } from '../src/traffic.js'
import { configure, bounds } from '../src/land.js'
import { stats, town, zAt } from '../src/world.js'
import { streetRoutes } from '../src/events.js'
import { workplaces, streetTraffic } from '../src/workplaces.js'
import { oxCart } from '../src/terrain.js'

test('三十种街坊逐帧检查关节与模型顶点，儿童保持小比例，文吏平脚幞头与双手不摆动', () => {
  for (const [i, id] of jobs.entries()) {
    const p = walker(i, id)
    p.body.traverse((o) => {
      if (o.geometry) assert.ok(o.geometry.attributes.position.array.every(Number.isFinite), id)
    })
    for (let k = 0; k < 24; k++) {
      walkPose(p, (k * Math.PI) / 12, k * 0.13)
      p.body.updateMatrixWorld(true)
      p.body.traverse((o) => assert.ok(o.matrixWorld.elements.every(Number.isFinite), id))
      const feet = new Box3().setFromObject(p.legs[0]).expandByObject(p.legs[1])
      assert.ok(feet.min.y > -0.028 && feet.min.y < 0.018, id)
      if (id === 'clerk') for (const [arm] of p.arms) assert.equal(arm.rotation.z, 0)
    }
    if (id === 'scholar' || id === 'clerk') {
      const vertices = p.body.children[0].geometry.attributes.position
      const tips = Array.from({ length: vertices.count }, (_, j) =>
        new Vector3().fromBufferAttribute(vertices, j),
      ).filter((v) => Math.abs(v.z) > 0.11)
      if (id === 'clerk') {
        assert.ok(tips.some((p) => p.z < -0.12) && tips.some((p) => p.z > 0.12))
        assert.ok(tips.every((p) => Math.abs(p.y - 0.232) < 0.004))
      } else assert.equal(tips.length, 0)
    }
    assert.equal(p.body.scale.y, ['child', 'pinwheel', 'youngster'].includes(id) ? 0.72 : 1)
    forget(p.body)
  }
})

test('猫犬按街坊人数成对出现，六种花色各有四足、独立头尾，落脚点不沉入地面', () => {
  assert.deepEqual([0, 1, 11, 12, 35, 36, 88].map(companionCount), [0, 2, 2, 4, 4, 6, 6])
  assert.equal(new Set(coats.map((c) => c.name)).size, 6)
  for (const [i, c] of coats.entries()) {
    const pet = companion(i)
    assert.equal(pet.job, c.dog ? 'dog' : 'cat')
    assert.equal(pet.legs.length, 4)
    const movement = new Set()
    for (let k = 0; k < 50; k++) {
      pet.pose(k * 0.19, k * 0.1, k >= 40 ? 0 : 1)
      pet.body.updateMatrixWorld(true)
      const h = new Box3().setFromObject(pet.body, true)
      assert.ok(h.min.y >= -0.0001 && h.min.y < 0.0001 && h.max.y < 0.155, c.name)
      movement.add(pet.brush.rotation.x)
      for (const { paw } of pet.legs) {
        const y = paw.getWorldPosition(new Vector3()).y
        assert.ok(y > 0.003 && y < 0.016)
      }
    }
    assert.ok(movement.size > 40)
    forget(pet.body)
  }
})

test('猫犬在河畔和内陆街道上停走、避让人车，暂停不漂移，人口不变', () => {
  for (const [kind, hydro] of [
    [0, 'river'],
    [5, 'inland'],
    [6, 'river'],
    [9, 'river'],
  ]) {
    configure({ kind, seed: kind ? 103 + kind : 0, hydro })
    const m = town(),
      total = stats(m).people,
      roles = residents(m, Math.min(88, Math.ceil(total * 0.41)), false)
    const people = roles.map((id, i) => walker(i, id)),
      roads = streetRoutes(m)
    streetTraffic(people, roads, workplaces(m, roads, roles))
    const pets = coats.map((_, i) => companion(i)),
      crowd = people.concat(pets)
    const stops = new Set(),
      moving = new Set()
    const cart = { visible: stats(m).events.has('quay') }
    for (let k = 0; k < 480; k++) {
      const t = k * 0.066,
        x = -4 + 0.298 * t
      cart.position = { x, y: 0.015, z: zAt(x, -2.3) }
      cart.rotation = { y: -Math.atan2(zAt(x + 0.01, -2.3) - zAt(x - 0.01, -2.3), 0.02) }
      const blocks = obstacles(cart, { visible: false })
      const all = walkCrowd(crowd, t, 0.066, blocks)
      for (const p of pets) {
        const q = p.motion
        assert.ok(Math.abs(q.x) <= bounds.x + 0.11)
        assert.ok(Math.abs(q.z - zAt(q.x, q.goal.bank * 2.1)) <= 0.259)
        if (q.goal.still) stops.add(p.index)
        if (q.moving > 0.8) moving.add(p.index)
        for (const other of all) {
          if (q === other || Math.abs(q.y - other.y) > 0.23) continue
          assert.ok(Math.hypot(q.x - other.x, q.z - other.z) > 0.115, [kind, k, p.index].join('/'))
        }
        for (const b of blocks) assert.ok(Math.hypot(q.x - b.x, q.z - b.z) > b.radius + 0.025)
      }
    }
    assert.equal(stops.size, 6)
    assert.equal(moving.size, 6)
    const before = pets.map((p) => [p.motion.x, p.motion.z, p.motion.step])
    walkCrowd(crowd, 400, 0)
    assert.deepEqual(
      pets.map((p) => [p.motion.x, p.motion.z, p.motion.step]),
      before,
    )
    assert.equal(stats(m).people, total)
    for (const p of crowd) forget(p.body)
  }
})

test('牛车行进时四蹄交替，停在同一时刻的姿态可重复', () => {
  const { wagon, ox } = oxCart(new Ink())
  const pose = (t) => {
    ox.step(t)
    wagon.updateMatrixWorld(true)
    const parts = []
    ox.body.traverse((o) => parts.push(...o.matrixWorld.elements))
    assert.ok(parts.every(Number.isFinite))
    return parts
  }
  const first = pose(1)
  assert.notDeepEqual(pose(1.5), first)
  assert.deepEqual(pose(1), first)
  forget(wagon)
})
