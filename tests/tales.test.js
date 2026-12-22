import assert from 'node:assert/strict'
import test from 'node:test'
import { Scene, Box3 } from 'three'
import { configure } from '../src/land.js'
import { town } from '../src/world.js'
import { Events } from '../src/events.js'
import { Tales, tales, optionsFor } from '../src/tales.js'
import { Spectacles } from '../src/spectacles.js'
import { marcher } from '../src/guards.js'
import { jobs } from '../src/residents.js'
import { eyeHeight } from '../src/attire.js'
import { walker } from '../src/figures.js'
import { forget } from '../src/ink.js'

test.afterEach(() => configure({ kind: 0, seed: 0 }))
const climate = { season: 'summer', weather: 'sunny' }
const dice = () => 0.5

test('奇遇依赖时令、时辰、居民、地标与河道', () => {
  const m = town()
  const list = (mode, weather = 'sunny', season = 'summer', map = m) => [
    ...optionsFor(map, mode, { season, weather }).keys(),
  ]
  assert.deepEqual(list(1), [
    'patrol',
    'lion',
    'kite',
    'butterfly',
    'firefly',
    'carp',
    'lotus',
    'doves',
    'bridal',
    'fishlight',
    'tea',
    'dragon',
  ])
  assert.deepEqual(list(2, 'sunny', 'autumn'), ['patrol', 'lion', 'leaves', 'lotus', 'bloom', 'fishlight'])
  assert.deepEqual(list(0, 'snow', 'winter'), ['patrol', 'snow', 'carp', 'doves', 'hares'])
  assert.deepEqual(list(0, 'rain'), ['patrol', 'umbrella', 'carp', 'doves'])
  assert.deepEqual(list(0, 'rain', 'spring', {}), ['carp', 'ducks'])
  configure({ kind: 1, hydro: 'inland', seed: 5 })
  assert.deepEqual(list(1, 'rain', 'spring', {}), [])
  assert.deepEqual(list(1), [
    'patrol',
    'lion',
    'kite',
    'butterfly',
    'firefly',
    'doves',
    'bridal',
    'fishlight',
    'tea',
    'deer',
  ])
})

test('预览不计收集，随机轮次优先新奇遇，休息期间不触发', () => {
  const t = new Tales(dice)
  t.set(town(), 1, climate, 0)
  assert.equal(t.update(t.due - 0.01, false), undefined)
  assert.equal(t.start('snow', 0, true), null)
  t.start('kite', 0, true)
  assert.equal(t.seen.size, 0)
  const found = new Set()
  for (let i = 0; i < t.options.size; i++) {
    const ev = t.update(t.due, false)
    assert.ok(!found.has(ev.id))
    found.add(ev.id)
    assert.equal(t.update(ev.start, false), undefined)
    assert.equal(t.active, ev)
    assert.equal(t.update(ev.end, false), undefined)
    assert.equal(t.active, null)
  }
  assert.deepEqual(found, t.seen)
  assert.deepEqual(found, new Set(t.options.keys()))
  const last = t.last
  assert.notEqual(t.update(t.due, false).id, last)
})

test('城中加盖不重置计时，拆除地标、换城、改天时后清理失效的奇遇', () => {
  const t = new Tales(dice),
    m = town()
  t.set(m, 0, climate, 0)
  const due = t.due
  t.set({ ...m }, 0, climate, 4)
  assert.equal(t.due, due)
  const ev = t.start('patrol', 5)
  t.set({ ...m }, 0, climate, 6)
  assert.equal(t.active, ev)
  const revised = Object.fromEntries(Object.entries(m).filter(([, p]) => p !== ev.site))
  t.set(revised, 0, climate, 7)
  assert.equal(t.active, null)
  assert.ok(t.start('kite', 8))
  t.set(m, 2, climate, 9)
  assert.equal(t.active, null)
  assert.ok(t.start('bloom', 10))
  configure({ kind: 4, seed: 1192 })
  t.set(m, 2, climate, 11)
  assert.equal(t.active, null)
  assert.equal(t.seen.size, 3)
})

test('仪仗和巡街队伍错时通行，夜间仍有孔明灯', () => {
  const e = new Events(() => 0)
  e.set(town(), 2, climate)
  e.tales.start('patrol', 0)
  e.next = 2
  e.update(1.2)
  e.update(6)
  assert.equal(e.travel, null)
  assert.ok(e.lights.length)
  e.update(18)
  e.update(18.1)
  assert.ok(e.travel != null)
  e.update(e.tales.due)
  assert.ok(e.tales.active)
  assert.ok(!e.tales.active.street)
})

test('二十幕均可播放，位置随时间有效，收场后不遗留物件和撑伞状态', () => {
  const scene = new Scene(),
    stage = new Spectacles(scene),
    m = town(),
    t = new Tales(dice)
  const crowd = [walker(0, 'neighbour'), walker(1, 'woman'), walker(2, 'elder')]
  const played = new Set()
  for (const [mode, season, weather] of [
    [1, 'summer', 'sunny'],
    [2, 'autumn', 'sunny'],
    [0, 'winter', 'snow'],
    [0, 'spring', 'rain'],
    [0, 'spring', 'sunny'],
  ]) {
    if (season === 'spring' && weather === 'sunny') configure({ kind: 1, hydro: 'inland', seed: 51 })
    t.set(m, mode, { season, weather }, 0)
    for (const id of t.options.keys()) {
      if (played.has(id)) continue
      const event = t.start(id, 0, true)
      assert.ok(event.position.every(Number.isFinite))
      for (const time of [0.1, 3.5, 10, event.end - 0.1]) {
        stage.prepare(event, crowd, time)
        stage.finish()
        scene.updateMatrixWorld(true)
        assert.ok(stage.group.children.length, id)
        assert.ok(stage.focus.position.toArray().every(Number.isFinite), id)
        scene.traverse((o) => {
          assert.ok(o.matrixWorld.elements.every(Number.isFinite), id)
          if (o.geometry) assert.ok(o.geometry.attributes.position.array.every(Number.isFinite), id)
        })
        if (event.street || id === 'snow') assert.ok(stage.hazards.length > 0, id)
        else assert.equal(stage.hazards.length, 0, id)
        if (id === 'patrol') assert.equal(stage.hazards.length, 3)
        if (id === 'umbrella') assert.ok(crowd[0].rainCover)
      }
      stage.prepare(null, crowd, event.end)
      stage.finish()
      assert.equal(stage.hazards.length, 0)
      assert.equal(scene.children.length, 0)
      assert.ok(!crowd.some((p) => p.rainCover))
      played.add(id)
    }
  }
  for (const p of crowd) forget(p.body)
  assert.equal(played.size, 20)
  assert.deepEqual(played, new Set(tales.map((o) => o.id)))
})

test('巡街、掌旗和随驾卫士独立交替迈步', () => {
  for (const duty of ['patrol', 'banner', 'escort']) {
    const o = marcher(duty)
    const [a, b] = o.children.slice(-2)
    o.userData.step(Math.PI / 2)
    const swing = a.rotation.z
    assert.ok(swing !== 0)
    assert.equal(swing, -b.rotation.z)
    o.userData.step((3 * Math.PI) / 2)
    assert.equal(a.rotation.z, -swing)
    assert.equal(b.rotation.z, swing)
    forget(o)
  }
})

test('所有成年街坊同一比例，只有三种儿童缩小，冠帽与道具不参与缩放', () => {
  for (const [i, job] of jobs.entries()) {
    const p = walker(i, job)
    const expected = ['child', 'pinwheel', 'youngster'].includes(job) ? 0.72 : 1
    assert.deepEqual(p.body.scale.toArray(), [expected, expected, expected], job)
    forget(p.body)
  }
  const o = marcher('patrol')
  o.userData.step(0)
  const feet = new Box3().setFromObject(o.children.at(-1)).expandByObject(o.children.at(-2))
  assert.ok(Math.abs(feet.min.y) < 0.002)
  // From the shoe to the top of the helmet tassel, excluding carried props.
  const pos = o.children[0].geometry.attributes.position
  const top = Math.max(
    ...Array.from({ length: pos.count }, (_, i) => (Math.abs(pos.getZ(i)) < 0.034 ? pos.getY(i) : 0)),
  )
  assert.ok(top > eyeHeight + 0.06 && top < eyeHeight + 0.107)
  forget(o)
})

test('新增奇遇尊重水系、季节、山地和街道通行条件', () => {
  const m = town(),
    pool = (mode, season = 'summer', weather = 'sunny') => optionsFor(m, mode, { season, weather })
  assert.ok(pool(0).has('dragon') && !pool(2).has('dragon'))
  assert.ok(pool(1, 'autumn', 'rain').has('ducks') && !pool(0).has('ducks'))
  assert.ok(pool(1).has('fishlight') && !pool(0).has('fishlight'))
  assert.ok(!pool(0).has('deer'))
  assert.ok(pool(0).has('cuju') && !pool(1).has('cuju'))
  assert.ok(!optionsFor({}, 0, climate).has('tea'))
  configure({ kind: 1, hydro: 'inland', seed: 51 })
  assert.ok(pool(0).has('deer') && !pool(0).has('dragon') && !pool(0, 'spring').has('ducks'))
  const stories = new Tales(dice)
  stories.set(m, 0, climate, 0)
  for (let i = 0; i < 14; i++) assert.ok(!stories.update(stories.due, true).street)
})
