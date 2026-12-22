import { createHash } from 'node:crypto'
import { workplaces, visit, streetTraffic } from '../src/workplaces.js'
import { streetRoutes } from '../src/events.js'
import assert from 'node:assert/strict'
import test from 'node:test'
import { Carpentry, advanceBuilding, extension } from '../src/construction.js'
import { building, blockHouse } from '../src/craft.js'
import { Ink, forget } from '../src/ink.js'
import { plan } from '../src/blocks.js'
import { jobs, residents, commoners, groups } from '../src/residents.js'
import { walker, walkPose } from '../src/figures.js'
import { configure, SNOW, PORT } from '../src/land.js'
import { catalogue, plant, id, zAt } from '../src/world.js'

test.afterEach(() => configure({ kind: 0, seed: 0 }))
test('所有建筑分段搭建后与静态模型一致，收尾释放临时绘制属性', () => {
  for (const t of [...catalogue, 'lane'].filter((t) => !plant(t))) {
    const plain = new Ink(7),
      staged = new Carpentry(7, {}, { x: 1, r: 3, t })
    for (const b of [plain, staged]) building(b, t, {}, true, 'capital', null, 1)
    assert.deepEqual(staged.v, plain.v, t)
    assert.deepEqual(staged.l, plain.l, t)
    assert.deepEqual(staged.c, plain.c, t)
    const o = staged.build()
    const materials = o.children.map((k) => k.material)
    staged.attach(o, 10)
    for (const { geometry: g } of o.children) {
      const a = g.attributes.raising
      assert.equal(a.count, g.attributes.position.count)
      assert.ok(a.array.every(Number.isFinite), t)
    }
    assert.equal(advanceBuilding(o, 10.5), false)
    assert.equal(advanceBuilding(o, 20), true)
    assert.ok(o.children.every((c, i) => !c.geometry.attributes.raising && c.material === materials[i]))
    forget(o)
  }
})
test('绸铺落成时先台基再柱梁、墙窗、屋瓦和灯笼，加层保留底层', () => {
  const old = { '0,3': { x: 0, r: 3, t: 'silk' } }
  const p = { ...old['0,3'], level: 2 }
  const b = new Carpentry(7, {}, p)
  building(b, 'silk', {}, false)
  const start = (kind) => Math.min(...b.spans.filter((k) => k.kind === kind).map((k) => k.start))
  const seq = ['base', 'post', 'beam', 'wall', 'window', 'roof', 'lantern'].map(start)
  assert.ok(
    seq.every((x, i) => Number.isFinite(x) && (!i || x > seq[i - 1])),
    seq.join(','),
  )
  const g = plan({ '0,3': p }).get('0,3')
  assert.ok(extension(old, g.cells))
  assert.ok(!extension({ '0,3': p }, Object.values(old)))
  const upper = new Carpentry(9, old, p)
  blockHouse(upper, g, p, false)
  assert.ok(upper.spans.some((s) => s.kind === 'wall' && s.start < 0))
  assert.ok(upper.spans.some((s) => s.kind === 'wall' && s.start > 0))
  assert.ok(extension(old, [old['0,3'], { x: 1, r: 3, t: 'silk' }]))
})
test('三十种市井角色响应地貌、建筑与昼夜，摆臂与随身道具均可动画', () => {
  const m = Object.fromEntries(catalogue.map((t) => [t, { t }]))
  const all = residents(m, 72, true)
  assert.deepEqual(new Set(all), new Set(jobs))
  assert.equal(jobs.length, 30)
  assert.ok(!residents(m, 72, false).includes('light'))
  assert.ok(residents({ a: { t: 'academy' } }, 24, false).includes('scholar'))
  assert.ok(!residents({ a: { t: 'home' } }, 24, false).includes('scholar'))
  configure({ kind: PORT, seed: 44 })
  assert.ok(residents({}, 20, false).includes('angler'))
  configure({ kind: SNOW, seed: 41 })
  assert.ok(!residents(m, 24, false).includes('fan'))
  const meshes = new Set()
  for (const [i, job] of jobs.entries()) {
    const p = walker(i, job)
    walkPose(p, 0.7)
    assert.ok(p.legs[0].rotation.z > 0 && p.legs[1].rotation.z < 0)
    if (['child', 'fan', 'light'].includes(job)) assert.ok(p.prop && p.prop.rotation.z !== 0)
    const geo = p.body.children[0].geometry
    meshes.add(
      createHash('sha256')
        .update(geo.attributes.position.array)
        .update(geo.attributes.color.array)
        .digest('hex'),
    )
    forget(p.body)
  }
  assert.equal(meshes.size, jobs.length)
})

test('街坊占约六成，素衣老少均可空手随行，人物分类完整且不重叠', () => {
  assert.deepEqual(Object.values(groups).flat().sort(), [...jobs].sort())
  assert.deepEqual(residents({}, 0, false), [])
  for (let kind = 0; kind < 10; kind++) {
    configure({ kind, seed: kind * 1023 + 7 })
    const roles = residents({ a: { t: 'home' } }, 88, kind % 2 === 0)
    assert.deepEqual(roles, residents({ a: { t: 'home' } }, 88, kind % 2 === 0))
    const plain = roles.filter((job) => commoners.includes(job))
    assert.equal(plain.length, 53)
    assert.deepEqual(new Set(plain.slice(0, 5)), new Set(commoners))
    assert.ok(!roles.includes('watchman'))
  }
  const walkers = commoners.map((job, i) => walker(i, job))
  const [man, , elder, , young] = walkers
  assert.ok(young.body.scale.x < elder.body.scale.x)
  assert.ok(walkers.slice(0, 4).every((p) => p.body.scale.x === 1))
  assert.ok(young.speed > man.speed && man.speed > elder.speed)
  assert.ok(elder.stride < man.stride)
  for (const p of walkers) {
    assert.ok(!p.prop)
    assert.equal(p.arms.length, 2)
    walkPose(p, 0.7, 1)
    assert.ok(p.arms[0][0].rotation.z * p.arms[1][0].rotation.z < 0)
    forget(p.body)
  }
})

test('茶坊与窑坊的街边停留点分开，街巷拆除后改走公共路径', () => {
  const m = {}
  for (const [x, r, t] of [
    [1, 3, 'tea'],
    [-1, 3, 'lane'],
    [-1, 4, 'lane'],
    [-2, 4, 'kiln'],
  ])
    m[id(x, r)] = { x, r, t }
  const jobs = ['teaMaster', 'potter', 'woman', 'potter']
  const stops = workplaces(m, streetRoutes(m), jobs)
  assert.deepEqual([...stops.keys()], [0, 1])
  for (const [i, spot] of stops) {
    const span = Math.min(spot.d, 1.9) / 0.3
    const serve = visit(spot, span + 0.7, 0.3, 0)
    assert.ok(serve.still)
    assert.ok(Math.abs(serve.x - (i ? -1 : 1)) < 0.13)
    assert.ok(Math.abs(serve.z - zAt(i ? -1 : 1, i ? 4 : 2.26)) < 0.13)
    const walk = visit(spot, 0.3, 0.3, 0)
    const back = visit(spot, 2 * span + 3.2 - 0.3, 0.3, 0)
    assert.ok(!walk.still && !back.still)
    assert.ok(Math.hypot(walk.x - back.x, walk.z - back.z) < 1e-6)
  }
  delete m[id(-1, 3)]
  assert.deepEqual([...workplaces(m, streetRoutes(m), jobs).keys()], [0])
})
test('打更人只在有城防的灯夜出现，风车、铜锣和杂耍道具停步时仍会动', () => {
  const m = { a: { t: 'gate' } }
  assert.ok(!residents(m, 40, false).includes('watchman'))
  assert.ok(residents(m, 40, true).includes('watchman'))
  for (const job of ['pinwheel', 'watchman', 'juggler']) {
    const p = walker(1, job)
    const move = p.prop.userData.moving ?? p.prop.children[0]
    const pose = (t) => {
      walkPose(p, 0, t)
      move.updateMatrix()
      return move.matrix.toArray()
    }
    const a = pose(0),
      b = pose(0.9)
    assert.ok(b.every(Number.isFinite))
    assert.notDeepEqual(a, b)
    forget(p.body)
  }
})

test('一格短巷只分配一名过路街坊，移除街巷时释放旧路线', () => {
  const people = Array.from({ length: 88 }, () => ({}))
  const m = { [id(1, 3)]: { x: 1, r: 3, t: 'lane' } }
  const routes = streetRoutes(m)
  streetTraffic(people, routes, new Map())
  assert.equal(people.filter((p) => p.route).length, 1)
  assert.equal(people[2].route, routes[0])
  streetTraffic(people, [], new Map())
  assert.ok(people.every((p) => !p.route))
})
