import assert from 'node:assert/strict'
import test from 'node:test'
import { DailyLife, periods } from '../src/dailyLife.js'
import { capitalSpec, featured } from '../src/capitals.js'
import { configure } from '../src/land.js'
import { id, stats, town, zAt } from '../src/world.js'
import { streetRoutes } from '../src/events.js'
import { streetCapacity, streetTraffic, workplaces } from '../src/workplaces.js'
import { jobs, residents } from '../src/residents.js'
import { walkCrowd } from '../src/traffic.js'
import { walker } from '../src/figures.js'
import { forget } from '../src/ink.js'

const spec = { kind: 0, seed: 0, size: 3, hydro: 'river' }
test.beforeEach(() => configure(spec))
test.afterEach(() => configure({ kind: 0, seed: 0 }))

function plots(entries) {
  return Object.fromEntries(entries.map(([x, r, t]) => [id(x, r), { x, r, t }]))
}

function settle(m, people, life = new DailyLife()) {
  const streets = streetRoutes(m)
  streetTraffic(
    people,
    streets,
    workplaces(
      m,
      streets,
      people.map((p) => p.job),
    ),
  )
  life.set(m, people, streets)
  return life
}

function run(life, period, start, seconds, observe) {
  for (let i = 1; i <= seconds * 20; i++) {
    const t = start + i * 0.05
    life.update(t, period < 5 ? 0 : period < 6 ? 1 : 2, period)
    walkCrowd(life.people, t, 0.05)
    observe?.()
  }
}

test('茶博士沿街到茶坊烹茶，酉时按原路归家，切时辰不会瞬移', () => {
  const m = plots([
    [-6, 3, 'home'],
    [-8, 3, 'lane'],
    [-8, 4, 'lane'],
    [-9, 4, 'tea'],
  ])
  const p = { job: 'teaMaster', speed: 1 }
  const life = settle(m, [p])
  assert.equal(periods.length, 8)
  assert.equal(p.life.home, m['-6,3'])
  assert.equal(p.life.work, m['-9,4'])
  assert.equal(p.life.destination, p.life.work)
  const name = p.life.name
  const tasks = new Set()
  run(life, 2, 0, 22, () => {
    if (p.motion.z > zAt(-8, 2.5)) assert.ok(Math.abs(p.motion.x + 8) < 0.35)
    tasks.add(p.life.activity)
  })
  assert.ok(tasks.has('烹茶待客'))
  const former = p.motion
  life.update(22, 1, 5)
  assert.equal(p.life.destination, p.life.home)
  assert.equal(p.motion, former)
  run(life, 5, 22, 20, () => tasks.add(p.life.activity))
  assert.ok(tasks.has('家门歇脚'))
  settle(m, [p], life)
  assert.equal(p.life.name, name)
  assert.equal(p.life.destination, p.life.home)
  assert.ok(Math.abs(p.motion.x + 6) < 1)
})

test('五路货担有装货、负重行走、卸货与空手折返，货物由沿街建筑供给', () => {
  const m = plots(
    ['rice', 'granary', 'bun', 'hedge', 'tea', 'dye', 'silk', 'dock', 'fruit'].map((t, i) => [-16 + i, 3, t]),
  )
  const people = Array.from({ length: 12 }, (_, i) => walker(i, i % 2 ? 'woman' : 'neighbour'))
  people.push(walker(12, 'teaMaster'), walker(13, 'weaver'))
  const life = settle(m, people)
  assert.deepEqual(
    life.lines.map((l) => l.goods),
    ['稻谷', '米粮', '新茶', '彩绢', '杂货'],
  )
  assert.equal(life.lines[0].to, life.lines[1].from)
  assert.equal(new Set(life.lines.map((l) => l.courier)).size, 5)
  const outbound = new Set(),
    empty = new Set()
  run(life, 1, 0, 18, () => {
    for (const { courier: p, pack, goods, delivered } of life.lines) {
      assert.equal(pack.parent, p.body)
      assert.equal(pack.visible, !!p.life.cargo)
      assert.equal(p.motion.goal.pass, undefined)
      if (p.life.cargo && !p.motion.goal.still) outbound.add(goods)
      if (delivered && !p.life.cargo && !p.motion.goal.still) empty.add(goods)
    }
  })
  assert.equal(outbound.size, 5)
  assert.equal(empty.size, 5)
  const packs = life.lines.map((l) => l.pack)
  const total = life.delivered
  assert.ok(total >= 5)
  settle(m, people, life)
  assert.equal(life.delivered, total)
  life.lines.forEach((line, i) => assert.equal(line.pack, packs[i]))
  run(life, 7, 18, 16)
  const closed = life.delivered
  run(life, 7, 34, 12)
  assert.equal(life.delivered, closed)
  assert.ok(life.lines.every((l) => !l.pack.visible))
  settle({}, people, life)
  assert.equal(life.lines.length, 0)
  assert.equal(life.delivered, closed)
  assert.ok(packs.every((p) => !p.parent))
  for (const p of people) forget(p.body)
})

test('不跨河、不横穿街坊或断路，只有脚夫抵达才交货，拆路即时取消', () => {
  const p = { job: 'woman', speed: 1, avenue: 0 }
  const life = new DailyLife()
  const m = plots([
    [-6, 3, 'tea'],
    [-8, -3, 'hedge'],
    [-8, 5, 'hedge'],
    [-7, 5, 'lane'],
  ])
  life.set(m, [p], streetRoutes(m))
  assert.equal(life.lines.length, 0)
  m['-7,3'] = { x: -7, r: 3, t: 'lane' }
  m['-7,4'] = { x: -7, r: 4, t: 'lane' }
  life.set(m, [p], streetRoutes(m))
  const [line] = life.lines
  assert.equal(line.from, m['-8,5'])
  life.update(60, 0, 1)
  assert.equal(life.delivered, 0)
  run(life, 1, 60, 7)
  assert.equal(life.delivered, 0)
  assert.equal(p.life.cargo, '新茶')
  delete m['-7,4']
  life.set(m, [p], streetRoutes(m))
  assert.equal(life.lines.length, 0)
  assert.equal(p.life.cargo, null)
  assert.equal(p.motion, null)
})

test('五城各有当地百业，桥梁和苏堤仍由原定行人通行，换班保留居民姓名', () => {
  for (const city of featured) {
    configure(capitalSpec(city))
    const m = town(),
      streets = streetRoutes(m)
    const n = streetCapacity(stats(m).people, streets)
    const roster = (night) => residents(m, n, night).map((job) => ({ job, speed: 1 }))
    const people = roster(false)
    const life = settle(m, people)
    assert.ok(life.lines.length, city)
    assert.ok(
      people.some((p) => p.life.trip && !p.life.line),
      city,
    )
    assert.ok(
      people.filter((p) => p.crossing != null || p.dyke != null).every((p) => !p.life.trip),
      city,
    )
    assert.equal(new Set(people.map((p) => p.life.name)).size, n, city)
    const tea = people.find((p) => p.job === 'teaMaster')
    const late = roster(true)
    settle(m, late, life)
    assert.equal(late.find((p) => p.job === 'teaMaster')?.life.name, tea?.life.name)
  }
})

test('职业编号与身份、居处绑定，重排席位也不影响姓名', () => {
  const m = plots([
    [-6, 3, 'home'],
    [-7, 3, 'home'],
    [-9, 3, 'tea'],
  ])
  const life = new DailyLife()
  const crowd = jobs.flatMap((job) => Array.from({ length: 88 }, () => ({ job, crossing: 0 })))
  life.set(m, crowd, [])
  const registry = new Map(crowd.map((p) => [p.life.name, p.life.home]))
  assert.equal(registry.size, crowd.length)
  life.set(m, [...crowd].reverse(), [])
  for (const p of crowd) assert.equal(p.life.home, registry.get(p.life.name))
})

test('添加近铺、换班和地块重绘不丢弃在途货包，切城重新计数', () => {
  const m = plots([
    [-10, 3, 'dye'],
    [-6, 3, 'silk'],
    [-12, 3, 'home'],
  ])
  const p = { job: 'woman', avenue: 0, speed: 1 }
  const life = new DailyLife()
  life.set(m, [p], [])
  run(life, 2, 0, 7)
  assert.equal(p.life.cargo, '彩绢')
  const progress = p.life.trip.d
  const more = structuredClone(m)
  more['-9,3'] = { x: -9, r: 3, t: 'silk' }
  const q = { job: 'neighbour', avenue: 0, speed: 1 }
  life.set(more, [q], [])
  assert.equal(q.life.destination, more['-6,3'])
  assert.equal(q.life.cargo, '彩绢')
  assert.equal(q.life.trip.d, progress)
  assert.equal(life.delivered, 0)
  run(life, 2, 7, 15)
  assert.equal(life.delivered, 1)
  configure({ ...spec, seed: 301 })
  life.set({}, [q], [])
  assert.equal(life.delivered, 0)
  assert.equal(q.life.cargo, null)
})

test('巷口有牛车时停在街边，车过后继续走向铺面', () => {
  const m = plots([
    [-9, -5, 'home'],
    [-8, -5, 'lane'],
    [-8, -4, 'lane'],
    [-8, -3, 'lane'],
    [-6, -3, 'tea'],
  ])
  const p = { job: 'teaMaster', speed: 1 }
  const life = settle(m, [p])
  const cart = { cart: true, x: -8, y: 0.015, z: zAt(-8, -2.3), radius: 0.32 }
  let waited = false,
    served = false
  for (let i = 0; i < 640; i++) {
    const t = i * 0.05,
      prev = p.motion
    life.update(t, 0, 2)
    walkCrowd([p], t, 0.05, t < 13 ? [cart] : [])
    if (prev) assert.ok(Math.hypot(p.motion.x - prev.x, p.motion.z - prev.z) < 0.2)
    if (p.motion.goal.waitCart && p.motion.rate === 0) waited = true
    if (p.life.activity === '烹茶待客') served = true
  }
  assert.ok(waited && served)
})
