import test from 'node:test'
import assert from 'node:assert/strict'
import { configure, bounds, crossings, hasRiver, CAPITAL } from '../src/land.js'
import { town, stats, zAt, id } from '../src/world.js'
import { Events, streetRoutes, royalPath, locate } from '../src/events.js'
import { streetCapacity, workplaces, streetTraffic } from '../src/workplaces.js'
import { walkCrowd, obstacles } from '../src/traffic.js'
import { royalParty, parade } from '../src/procession.js'
import { residents } from '../src/residents.js'
import { walker } from '../src/figures.js'
import { companion, companionCount } from '../src/companions.js'
import { Ink, forget, relight } from '../src/ink.js'
import { building, guard } from '../src/craft.js'
import { boat, bridgeHalfWidth, bridgePoint } from '../src/terrain.js'
import { capitalSpec } from '../src/capitals.js'

const capital = (size, hydro) => ({ kind: CAPITAL, seed: 46, citySeed: 756, size, hydro, style: 'capital' })
test.afterEach(() => configure({ kind: 0, seed: 0 }))

test('御驾过桥深入府城三处街坊，每次回宫后换线，途中切换时辰不换线', () => {
  configure(capital(1, 'river'))
  const m = town(),
    e = new Events(() => 0.5)
  e.set(m, 0)
  const ends = new Set()
  for (let i = 0; i < 3; i++) {
    const path = e.path
    e.begin()
    e.update(e.clock + 1)
    e.set(m, 2)
    assert.equal(e.path, path)
    const {
      v: [x, , z],
      d,
    } = path.at(-1)
    assert.ok(d > 24 && z > bounds.r * 0.8)
    assert.equal(m[id(x, Math.round(z))].t, 'lane')
    assert.ok(path.some(({ v }) => v[1] > 0.62 && Math.abs(v[0] - crossings[0].x) < 0.01))
    assert.equal(locate(path, 2 * d).z, path[0].v[2])
    ends.add(x)
    e.update(e.clock + (2 * d + 3) / 0.52)
    assert.equal(e.travel, null)
  }
  assert.equal(ends.size, 3)
})

test('陆地轮用不同通道，拆去远街后在主街折返，城门堵塞时停止', () => {
  configure(capital(0, 'inland'))
  const m = town(),
    passes = new Set()
  for (let i = 0; i < crossings.length; i++) {
    const path = royalPath(m, i)
    const middle = path.find(({ v }) => Math.abs(v[2]) < 0.001)
    assert.ok(crossings.some((p) => p.x === middle.v[0]))
    assert.equal(middle.v[1], 0.021)
    passes.add(middle.v[0])
  }
  assert.equal(passes.size, crossings.length)
  const simple = {}
  for (const [x, r, t] of [
    [0, -6, 'palace'],
    [0, -4, 'gate'],
  ])
    simple[id(x, r)] = { x, r, t }
  const path = royalPath(simple)
  assert.ok(Math.abs(path.at(-1).v[0]) > 6)
  assert.equal(path.at(-1).v[2], 2.1)
  simple[id(0, -5)] = { x: 0, r: -5, t: 'home' }
  assert.equal(royalPath(simple), undefined)
})

test('多座城门轮流出巡，途中扩建不会把队伍挪到新街，封路则停止', () => {
  configure(capital(0, 'inland'))
  const m = {}
  for (const [x, r, t] of [
    [0, -6, 'palace'],
    [0, -4, 'gate'],
    [3, -4, 'gate'],
  ])
    m[id(x, r)] = { x, r, t }
  for (const trip of [0, 1]) {
    const path = royalPath(m, trip)
    assert.ok(path.some(({ cell }) => cell?.[0] === trip * 3 && cell[1] === -4))
  }
  const e = new Events(() => 0.5)
  e.set(m, 0)
  e.begin()
  e.update(15)
  const path = e.path
  const extended = { ...m }
  for (let r = 3; r <= 8; r++) extended[id(3, r)] = { x: 3, r, t: 'lane' }
  assert.notDeepEqual(royalPath(extended).at(-1).v, path.at(-1).v)
  e.set(extended, 0)
  assert.equal(e.path, path)
  assert.ok(e.travel > 0)
  e.set({ ...extended, [id(0, -4)]: { x: 0, r: -4, t: 'wall' } }, 0)
  assert.equal(e.travel, null)
  assert.ok(e.path.some(({ cell }) => cell?.[0] === 3 && cell[1] === -4))
})

test('街巷按人口和路网添人，繁忙主桥轮用八人，小城按出门人数分配', () => {
  configure({ kind: 0, seed: 0 })
  const m = town(),
    roads = streetRoutes(m)
  assert.equal(streetCapacity(stats(m).people, roads), 32)
  assert.equal(streetCapacity(10, roads), 3)
  configure(capital(2, 'river'))
  const n = streetCapacity(5000, streetRoutes(town()))
  assert.equal(n, 70)
  const people = Array.from({ length: n }, () => ({ job: 'woman' }))
  streetTraffic(people, [], new Map())
  assert.equal(people.filter((p) => p.avenue != null).length, n - 8)
  const few = people.slice(0, 10)
  streetTraffic(few, [], new Map())
  assert.equal(few.filter((p) => p.crossing != null).length, 2)
})

test('同向跟得过近时后来者沿岸折返，调换行人次序后仍给已上桥者让行', () => {
  configure({ kind: 0, seed: 0 })
  const first = { job: 'woman', crossing: 0, speed: 1 }
  walkCrowd([first], 6, 0.05)
  assert.ok(first.motion.goal.pass)
  const late = { job: 'woman', crossing: 0, speed: 1 }
  const opposite = { job: 'woman', crossing: 2, speed: 1 }
  const points = walkCrowd([late, first, opposite], 6, 0.05)
  assert.ok(points[0].goal.bank)
  assert.equal(points[1].goal.direction, 1)
  assert.equal(points[2].goal.direction, -1)
  assert.equal(walkCrowd([late, first, opposite], 6, 0)[0], points[0])
  assert.ok(walkCrowd([late, first, opposite], 6.05, 0.05)[0].goal.bank)
})

test('短巷和共用巷口的多条支路不会重复吸引人群', () => {
  configure({ kind: 0, seed: 0 })
  const m = {}
  for (const [x, r] of [
    [1, 3],
    [1, 4],
    [1, 5],
    [2, 5],
    [0, 5],
    [1, 6],
    [0, 4],
    [2, 4],
  ])
    m[id(x, r)] = { x, r, t: 'lane' }
  const roads = streetRoutes(m)
  assert.ok(roads.length > 2)
  assert.equal(streetCapacity(0, roads), 0)
  assert.ok(streetCapacity(5000, roads) < streetCapacity(5000, []) + 4)
  const people = Array.from({ length: 50 }, () => ({ job: 'woman' }))
  streetTraffic(people, roads, new Map())
  assert.ok(people.filter((p) => p.route).length <= 3)
  assert.equal(people.filter((p) => p.crossing != null).length, 8)
})

test('木桥、石桥与斜桥上可同时看见三四人，分向错开，桥栏内留有余地', () => {
  for (const spec of [capitalSpec('linan'), capitalSpec('kaifeng'), { kind: 0, seed: 0, size: 2 }]) {
    configure(spec)
    const m = town(),
      roads = streetRoutes(m),
      roles = residents(m, streetCapacity(stats(m).people, roads), false)
    const people = roles.map((job, i) => ({ job, speed: 0.87 + 0.053 * (i % 6) }))
    streetTraffic(people, roads, workplaces(m, roads, roles))
    let total = 0,
      peak = 0
    const steps = 1400
    for (let k = 0; k < steps; k++) {
      const pts = walkCrowd(people, k * 0.066, 0.066)
      // Exclude both flat approaches from visible bridge occupancy.
      const deck = pts.filter((p) => p.goal.pass && p.t > 0.1 && p.t < 0.9)
      total += deck.length
      peak = Math.max(peak, deck.length)
      for (const [i, p] of deck.entries()) {
        const [x, y] = bridgePoint(p.t)
        const side = (p.x - x) * p.goal.direction
        assert.ok(side > 0 && side + p.radius < bridgeHalfWidth(p.t) - 0.05)
        assert.ok(Math.abs(p.y - y) < 0.01)
        for (const q of deck.slice(i + 1)) {
          const gap = Math.hypot(p.x - q.x, p.z - q.z)
          assert.ok(gap > (p.goal.direction === q.goal.direction ? 0.65 : p.radius + q.radius))
        }
      }
    }
    assert.ok(peak >= 3 && peak <= 4)
    assert.ok(total / steps > 1.6)
  }
})

test('密集城镇中巡城、车马、猫犬与行人连续通行，桥面限流且行人没有长期互锁', () => {
  for (const spec of [{ kind: 0, seed: 0 }, capital(1, 'inland'), capital(2, 'river')]) {
    configure(spec)
    const m = town(),
      overview = stats(m),
      roads = streetRoutes(m),
      n = streetCapacity(overview.people, roads)
    const roles = residents(m, n, true)
    const people = roles.map((job, i) => walker(i, job))
    streetTraffic(people, roads, workplaces(m, roads, roles))
    const all = people.concat(
      Array.from({ length: companionCount(Math.ceil(overview.people * 0.41)) }, (_, i) => companion(i)),
    )
    const path = royalPath(m),
      party = royalParty()
    const end = bounds.x - 0.65,
      cart = { visible: hasRiver() && overview.events.has('quay'), position: {}, rotation: {} }
    const dt = 0.066,
      wait = new Float32Array(n)
    let peak = 0,
      longest = 0
    for (let step = 0; step < 3000; step++) {
      const time = step * dt,
        d = time * 0.52
      parade(party, { travel: d < 2 * path.at(-1).d + 2.62 ? d : null, path }, time)
      const travel = (time * 0.298 + 4.51) % (4 * end),
        x = end - Math.abs(travel - 2 * end)
      cart.position = { x, y: 0.015, z: zAt(x, -2.3) }
      cart.rotation.y =
        (travel > end * 2 ? Math.PI : 0) - Math.atan((zAt(x + 0.01, -2.3) - zAt(x - 0.01, -2.3)) / 0.02)
      const last = people.map((p) => p.motion)
      const points = walkCrowd(all, time, dt, obstacles(cart, party))
      for (const pass of crossings) {
        const onDeck = points.filter((q) => q.goal.pass === pass)
        peak = Math.max(peak, onDeck.length)
        if (hasRiver() && onDeck.length > 1)
          for (const dir of [-1, 1]) assert.ok(onDeck.filter((q) => q.goal.direction === dir).length <= 2)
      }
      if (!step) continue
      for (let i = 0; i < n; i++) {
        const p = points[i],
          before = last[i],
          move = Math.hypot(p.x - before.x, p.z - before.z)
        assert.ok(move < 0.35)
        wait[i] = !p.goal.still && move < 0.002 ? wait[i] + dt : 0
        longest = Math.max(longest, wait[i])
      }
    }
    assert.ok(peak >= (hasRiver() ? 3 : 1) && peak <= 4)
    assert.ok(longest < 5, '停步 ' + longest + ' 秒')
    assert.equal(overview.people, stats(m).people)
    for (const p of all) forget(p.body)
    forget(party)
  }
})

test('日夜换色复用几何，窗口、轮廓颜色与单独建模一致，亮度可以复原', () => {
  function draw(night) {
    const b = new Ink()
    building(b, 'tea', {}, night)
    return b.build(false, true, 3)
  }
  const live = draw({ night: false }),
    day = draw(false),
    night = draw(true)
  const { position, color, normal } = live.children[0].geometry.attributes
  assert.ok(color.array.byteLength + normal.array.byteLength <= position.array.byteLength)
  assert.ok(live.userData.swatches)
  for (const on of [true, false, true]) {
    relight(live, on)
    assert.equal(live.children[0].geometry.attributes.position, position)
    for (const [i, o] of live.children.entries()) {
      const prop = o.geometry.attributes.color,
        version = prop.version
      assert.deepEqual(prop.array, (on ? night : day).children[i].geometry.attributes.color.array)
      relight(live, on)
      assert.equal(prop.version, version)
    }
  }
  for (const g of [live, day, night]) forget(g)
})

test('守卫模板可旋转复用，两侧面貌不同，船篷不使用常亮线段', () => {
  const draw = (side) => {
    const b = new Ink()
    b.at(1, 0.01, -2, Math.PI / 2, 1, () => guard(b, 'post', side))
    return b
  }
  const before = draw(1)
  assert.deepEqual(before.v, draw(1).v)
  assert.notDeepEqual(before.c, draw(-1).c)
  assert.ok(before.v.every(Number.isFinite))
  for (const big of [false, true])
    for (const style of [0, 1, 2]) {
      const b = new Ink()
      boat(b, big, style)
      for (let i = 0; i < b.l.length; i += 3)
        if (b.l[i] > -0.26 && b.l[i] < 0.193) assert.ok(b.l[i + 1] <= (big ? 0.16 : 0.097) + 0.001)
    }
})
