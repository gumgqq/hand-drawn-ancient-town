import test from 'node:test'
import assert from 'node:assert/strict'
import { Scene } from 'three'
import { capitals, capitalSpec, featured } from '../src/capitals.js'
import { configure, crossings, hasRiver, biomes } from '../src/land.js'
import { town, stats, zAt } from '../src/world.js'
import { streetRoutes } from '../src/events.js'
import { walkCrowd } from '../src/traffic.js'
import { streetTraffic, streetCapacity, workplaces } from '../src/workplaces.js'
import { residents } from '../src/residents.js'
import { Spectacles } from '../src/spectacles.js'
import { Tales } from '../src/tales.js'
import { dykeDeck, dykeX } from '../src/causeway.js'
import { Ink } from '../src/ink.js'
import { street } from '../src/paving.js'

const scene = new Scene()
function walkers(m) {
  const routes = streetRoutes(m)
  const n = streetCapacity(stats(m).people, routes)
  const jobs = residents(m, n, false)
  const people = jobs.map((job, i) => ({ job, speed: 0.87 + 0.053 * (i % 6) }))
  streetTraffic(people, routes, workplaces(m, routes, jobs))
  return people
}
test('五城与十种山水均用四字默认名，苏堤有独立双向行人，脚底贴合堤面和石拱', () => {
  for (const [name] of biomes) assert.equal(name.length, 4)
  for (const city of featured) {
    assert.equal(capitals[city].name.length, 4)
    configure(capitalSpec(city))
    const m = town(),
      people = walkers(m)
    const onDyke = people.filter((p) => p.dyke != null)
    if (city !== 'linan') {
      assert.equal(onDyke.length, 0)
      continue
    }
    assert.equal(onDyke.length, 6)
    const reaches = onDyke.map(() => new Set())
    for (let i = 0; i < 1500; i++) {
      const pos = walkCrowd(onDyke, i * 0.066, 0.066)
      for (const [k, q] of pos.entries()) {
        const [x, y] = dykeDeck(q.z)
        assert.ok(Math.abs(q.x - x) <= 0.212 && Math.abs(q.y - y - 0.01) < 0.001)
        if (Math.abs(q.z) > zAt(dykeX, 1.62)) reaches[k].add(Math.sign(q.z))
        if (Math.abs(q.z) < 0.03) reaches[k].add(0)
      }
    }
    for (const seen of reaches) assert.equal(seen.size, 3)
  }
})
test('街头奇遇不占桥口，迎面路人保持通行，退场即清除避让范围', () => {
  const stage = new Spectacles(scene)
  const ids = new Set()
  for (const city of ['kaifeng', 'linan', 'changan', 'nanjing', 'shuntian', 'cliff']) {
    configure(city === 'cliff' ? { kind: 5, size: 2, hydro: 'river', seed: 91 } : capitalSpec(city))
    const m = town()
    const tales = new Tales(() => 0.5)
    for (const [id, mode, weather] of [
      ['tea', 0],
      ['cuju', 0],
      ['patrol', 0],
      ['lion', 0],
      ['bridal', 0],
      ['fishlight', 2],
      ['deer', 0],
      ['hares', 0, 'snow'],
    ]) {
      tales.set(m, mode, { season: 'spring', weather: weather ?? 'sunny' }, 0)
      const event = tales.start(id, 0, true)
      if (!event) continue
      ids.add(id)
      const people = walkers(m),
        wait = people.map(() => 0)
      let longest = 0,
        peak = 0
      const dt = 0.065
      for (let step = 0; step < 390; step++) {
        const time = step * dt
        stage.prepare(time < event.end ? event : null, people, time)
        for (const h of stage.hazards)
          for (const c of crossings) {
            assert.ok(Math.abs(c.x - c.slant - h.x) > 0.63, city + '/' + id)
          }
        const prev = people.map((p) => p.motion)
        const points = walkCrowd(people, time, dt, stage.hazards)
        stage.observe(people, time, dt, stage.hazards)
        stage.finish()
        assert.ok(stage.bystanders.active.size <= 4)
        assert.ok(points.filter((q) => q.walkingRate != null).length <= 2)
        if (hasRiver()) peak = Math.max(peak, points.filter((q) => q.goal.pass).length)
        if (!step) continue
        for (const [i, p] of points.entries()) {
          const dist = Math.hypot(p.x - prev[i].x, p.z - prev[i].z)
          wait[i] = !p.goal.still && dist < 0.002 ? wait[i] + dt : 0
          longest = Math.max(longest, wait[i])
        }
      }
      assert.ok(peak <= 4)
      assert.equal(stage.hazards.length, 0)
      assert.ok(people.every((p) => !p.reaction))
      assert.ok(longest < 5, city + '/' + id + ' 停步 ' + longest)
    }
  }
  assert.equal(ids.size, 8)
})
test('白鸽只使用小型比例，绕高塔飞行时高于普通鼓楼旁的鸽群', () => {
  const stage = new Spectacles(scene)
  configure(capitalSpec('changan'))
  let low
  for (const site of [{ t: 'drum' }, { t: 'tower', landmark: 'dayan' }]) {
    stage.prepare({ id: 'doves', start: 0, end: 20, site, position: [0, 0, 0] }, [], 5)
    assert.equal(stage.group.children.length, 7)
    for (const o of stage.group.children) assert.ok(o.scale.x >= 0.5 && o.scale.x < 0.6)
    if (low) assert.ok(stage.focus.position.y > low + 1)
    low = stage.focus.position.y
  }
  stage.prepare(null, [], 20)
})
test('常用铺路面不再在石板、车辙与纹饰上绘制自发亮的线段', () => {
  for (const v of [0, 1, 2, 3, 5, 6, 8]) {
    const b = new Ink(221)
    b.snow = true // isolate road surfaces from the grass tufts on the dirt shoulders
    street(b, [0, 0, 0, 0], v)
    assert.ok(b.v.length > 0)
    assert.equal(b.l.length, 0, '路面 ' + v)
  }
})
