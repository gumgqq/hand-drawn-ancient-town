import assert from 'node:assert/strict'
import test from 'node:test'
import {
  configure,
  crossings,
  land,
  bounds,
  plots,
  chooseWater,
  hasRiver,
  waterside,
  peak,
  biomes,
} from '../src/land.js'
import { stats, town, zAt, capacity, edit } from '../src/world.js'
import { bridgePoint, spanPosition } from '../src/terrain.js'
import { styles, rollStyle } from '../src/neighbourhoods.js'
import { suitable } from '../src/habitat.js'
import { canBuild, isPier, traceRoad } from '../src/blocks.js'
import { royalPath, streetRoutes } from '../src/events.js'
import { workplaces, streetTraffic } from '../src/workplaces.js'
import { walkCrowd, obstacles } from '../src/traffic.js'
import { walker } from '../src/figures.js'
import { residents } from '../src/residents.js'
import { bird, flap } from '../src/birds.js'
import { forget } from '../src/ink.js'

test.afterEach(() => configure({ kind: 0, seed: 0 }))
test('水系随种子变化，老地图保留原有河道和桥位', () => {
  for (const kind of biomes.keys()) {
    const modes = new Set(Array.from({ length: 48 }, (_, i) => chooseWater(kind, i + 11)))
    assert.equal(modes.size, waterside(kind) ? 1 : 2)
    configure({ kind, seed: 42 })
    assert.ok(hasRiver())
    assert.equal(crossings[0].x, 0)
    assert.ok(isPier(3, 1))
  }
})
test('无河地图的中心能建屋、铺路，无水上地块，主街与巡城路线连通', () => {
  for (const kind of biomes.keys()) {
    if (waterside(kind)) continue
    for (const size of [0, 1, 2]) {
      const spec = { kind, seed: 312 + kind, size, hydro: 'inland', wild: true, citySeed: 671 }
      configure(spec)
      assert.equal(hasRiver(), false)
      assert.ok(!isPier(5, 1))
      assert.equal(capacity(), plots.filter((p) => !peak(p.x, p.r)).length)
      const x = plots.find((p) => p.r === 0).x
      assert.ok(edit({}, { x, r: 0 }, 'home').next)
      assert.equal(traceRoad({}, { x, r: -1 }, { x, r: 1 }).length, 3)
      for (const c of crossings) {
        assert.equal(c.rise, 0)
        for (const r of [-1, 0, 1]) assert.ok(!canBuild(c.x, r))
      }
      assert.notEqual(
        rollStyle(kind, 'garden', () => 0.6, false),
        'wharf',
      )
      for (const style of Object.keys(styles).filter((s) => s !== 'wharf')) {
        configure({ ...spec, style })
        const m = town()
        assert.deepEqual(m, town())
        assert.ok(royalPath(m)?.length, kind + ' ' + style)
        assert.ok(streetRoutes(m).length)
        for (const { t, x, r } of Object.values(m)) {
          assert.ok(!['pier', 'dock', 'lotus', 'reeds', 'willow', 'shipyard', 'fishing'].includes(t), t)
          assert.ok(canBuild(x, r) && suitable(t, x, r), kind + ' ' + t)
        }
      }
    }
  }
})
test('桥头贴合两岸，中央确有拱高，桥址和坡度不因重排与扩建变化', () => {
  const sites = new Set()
  for (const kind of biomes.keys())
    for (let seed = 1; seed < 16; seed++) {
      configure({ kind, seed, hydro: 'river', size: 0, wild: true })
      const c = crossings[0]
      sites.add(c.x)
      for (const s of [-1, 1]) {
        const [x, y, z] = bridgePoint(s < 0 ? 0 : 1)
        assert.ok(Math.abs(z - zAt(x, s * 2.1)) < 1e-6 && y < 0.03)
        assert.ok(!isPier(c.x, s))
      }
      for (let j = 0; j <= 32; j++) {
        const [x, , z] = bridgePoint(j / 32, 0.14)
        assert.ok(Math.abs(spanPosition(x, z) - j / 32) < 1e-6)
      }
      assert.ok(bridgePoint(0.5)[1] > 0.58)
      configure({ ...land, size: 2, style: 'garden', citySeed: 523 })
      assert.deepEqual(c, crossings[0])
    }
  assert.ok(sites.size >= 7)
})
test('拥挤街市连续行走，车前避让，桥面高度和步幅有限，暂停不会前进', () => {
  for (const [kind, hydro] of [
    [0, undefined],
    [5, 'inland'],
    [2, 'river'],
    [4, 'river'],
  ]) {
    const seed = kind ? 396 + kind : 0
    configure({ kind, seed, hydro })
    const m = town(seed),
      roads = streetRoutes(m)
    const roles = residents(m, Math.min(88, Math.ceil(stats(m).people * 0.41)), false)
    const people = roles.map((job, i) => walker(i, job))
    streetTraffic(people, roads, workplaces(m, roads, roles))
    const cart = { visible: stats(m).events.has('quay'), position: {}, rotation: {} }
    for (let step = 0; step < 480; step++) {
      const time = step * 0.066,
        x = -4 + time * 0.296
      cart.position = { x, y: 0.014, z: zAt(x, -2.3) }
      cart.rotation.y = -Math.atan2(zAt(x + 0.01, -2.3) - zAt(x - 0.01, -2.3), 0.02)
      const blocks = obstacles(cart, { visible: false })
      const last = people.map((p) => p.motion)
      const pts = walkCrowd(people, time, 0.066, blocks)
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i]
        assert.ok(Number.isFinite(a.angle + a.x + a.y + a.z))
        if (last[i]) assert.ok(Math.hypot(a.x - last[i].x, a.z - last[i].z) < 0.35)
        if (a.goal.pass) assert.ok(Math.abs(a.y - bridgePoint(a.t, 0, a.goal.pass)[1]) < 0.01)
        for (let j = 0; j < i; j++) {
          const b = pts[j]
          const dx = b.x - a.x,
            dz = b.z - a.z
          if (Math.abs(a.y - b.y) < 0.23)
            assert.ok(dx * dx + dz * dz > 0.119 ** 2, [kind, step, i, j].join('/'))
        }
        for (const b of blocks)
          assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > b.radius + 0.036, [kind, step, i].join('/'))
      }
    }
    const before = people.map((p) => [p.motion.x, p.motion.z, p.motion.step])
    const paused = walkCrowd(people, 500, 0)
    assert.deepEqual(
      paused.map((p) => [p.x, p.z, p.step]),
      before,
    )
    people.forEach((p) => forget(p.body))
  }
})
test('白鹭和燕子的双翼具有独立的折腕与拍翼动作', () => {
  for (const white of [true, false]) {
    const p = bird(white)
    flap(p, 1, 1)
    const [left, right] = p.wings
    assert.equal(left.shoulder.rotation.x, -right.shoulder.rotation.x)
    const before = left.tip.rotation.x
    flap(p, 1.1, 1)
    assert.notEqual(left.tip.rotation.x, before)
    assert.notEqual(left.tip.rotation.x, left.shoulder.rotation.x)
    forget(p.body)
  }
})

test('扩建不会让新通道盖在旧城中心宅地上', () => {
  for (let seed = 3; seed < 40; seed++) {
    configure({ kind: 5, seed, hydro: 'inland', size: 0 })
    const old = plots.filter((p) => Math.abs(p.r) <= 1)
    configure({ ...land, size: 2 })
    for (const p of old) assert.ok(canBuild(p.x, p.r))
  }
})
