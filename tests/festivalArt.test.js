import test from 'node:test'
import assert from 'node:assert/strict'
import { Scene } from 'three'
import { FestivalArt } from '../src/festivalArt.js'
import { festivals } from '../src/festivalCalendar.js'
import { featured, capitalSpec } from '../src/capitals.js'
import { configure, channels, crossings, SNOW, MARSH, land } from '../src/land.js'
import { town, rowAt } from '../src/world.js'

test.afterEach(() => configure({ kind: 0, seed: 0 }))

function pose(root) {
  root.updateMatrixWorld()
  const sample = []
  root.traverse((o) => {
    if (!o.geometry) return
    sample.push(...o.matrixWorld.elements)
    if (o.isPoints) sample.push(o.material.uniforms.clock.value)
  })
  return sample
}

test('十个节庆在无河雪地空城也各有主景、灯火和动画，切换时释放旧资源', () => {
  configure({ kind: SNOW, seed: 12, size: 3, hydro: 'inland' })
  const scene = new Scene(),
    art = new FestivalArt(scene),
    m = Object.freeze({})
  const views = new Set()
  let owned = 0,
    released = 0
  for (const { id } of festivals) {
    art.set(m, id)
    assert.equal(scene.children.length, 1)
    assert.ok(art.focus?.every(Number.isFinite), id)
    const root = art.group
    assert.ok(root.userData.lamps.length >= 2)
    let count = 0
    root.traverse((o) => {
      if (!o.geometry) return
      for (const attr of Object.values(o.geometry.attributes))
        assert.ok(attr.array.every(Number.isFinite), id)
      count += o.geometry.attributes.position.count
      for (const resource of o.isPoints ? [o.geometry, o.material] : [o.geometry]) {
        owned++
        resource.addEventListener('dispose', () => released++)
      }
    })
    views.add(count)
    assert.ok(count < 100000, id)
    art.update(1.14, 0)
    const day = pose(root)
    art.update(2.17, 1)
    const night = pose(root)
    assert.ok(day.every(Number.isFinite) && night.every(Number.isFinite))
    assert.notDeepEqual(day, night, id)
    art.set(m, id)
    art.set({ '9,5': { x: 9, r: 5, t: 'home' } }, id)
    assert.equal(art.group, root, '远处建筑变化无需重绘节庆陈设')
  }
  assert.equal(views.size, 10)
  art.set(m, null)
  art.update(3.3, 1)
  assert.equal(scene.children.length, 0)
  assert.equal(art.focus, null)
  assert.equal(owned, released)
})

test('名城、支流水乡与旧版小地图的节庆主景和灯架不阻挡主街、桥头与堤岸通行', () => {
  const scene = new Scene(),
    art = new FestivalArt(scene)
  for (const spec of [
    ...featured.map((city) => capitalSpec(city)),
    { kind: MARSH, seed: 234, size: 3, hydro: 'river' },
    { kind: 2, seed: 18, size: 2 },
    { kind: 0, seed: 1, size: 0, hydro: 'inland' },
  ]) {
    configure(spec)
    const m = town()
    const before = JSON.stringify(m)
    art.set(m, 'winter')
    assert.ok(art.focus)
    const v = art.group.children[0].geometry.attributes.position.array
    const passages = new Map(
      [-1, 1].map((s) => [
        s,
        [...crossings.map((c) => c.x - s * c.slant), ...channels(s), ...(land.city === 'linan' ? [-13] : [])],
      ]),
    )
    for (let i = 0; i < v.length; i += 3) {
      if (v[i + 1] > 0.45) continue
      const x = v[i],
        r = rowAt(x, v[i + 2]),
        side = Math.sign(r)
      assert.ok(Math.abs(r) < 1.75 && Math.abs(r) > 1.46)
      assert.ok(passages.get(side).every((u) => Math.abs(x - u) > 1))
    }
    assert.equal(JSON.stringify(m), before)
  }
  art.set({}, null)
})

test('节灯主动避让已成街坊的摊位，满铺支路时架高案台留出人行口', () => {
  configure({ kind: 4, seed: 24, size: 3, hydro: 'inland' })
  const scene = new Scene(),
    art = new FestivalArt(scene),
    m = {}
  art.set(m, 'moon')
  const [x, , z] = art.focus
  const wards = new Map([['fish', { point: [x, 0.18, z] }]])
  art.set(m, 'moon', wards)
  assert.ok(Math.hypot(art.focus[0] - x, art.focus[2] - z) > 1)
  wards.clear()
  art.set(m, 'moon', wards)
  assert.deepEqual(art.focus, [x, 0.44, z])
  const lanes = {}
  for (let x = -24; x <= 25; x++) for (const r of [-1, 1]) lanes[x + ',' + r] = { x, r, t: 'lane' }
  art.set(lanes, 'moon')
  assert.ok(art.focus[1] > 1)
  const v = art.group.children[0].geometry.attributes.position.array
  for (let i = 0; i < v.length; i += 3) {
    if (v[i + 1] > 0.5) continue
    assert.ok(Math.abs(v[i] - art.focus[0]) > 0.45)
  }
  art.set({}, null)
})

test('节棚两侧灯串沿岸垂挂，靠桥一侧收短，街坊出摊时只撤去对应一侧', () => {
  configure(capitalSpec('linan'))
  const art = new FestivalArt(new Scene())
  art.set({}, 'spring')
  const [x, , z] = art.focus
  const toward = Math.sign(crossings[0].x - x)
  const count = (d) =>
    art.group.userData.lamps.filter(([u, , v]) => {
      const reach = (u - x) * d
      return reach > 0.55 && reach < 1.35 && Math.abs(v - z) < 0.2
    }).length
  const short = count(toward)
  const long = count(-toward)
  assert.ok(short > 0 && long > short)
  const stalls = new Map([['tea', { point: [x - toward * 1.32, 0.14, z] }]])
  art.set({}, 'spring', stalls)
  assert.deepEqual(art.focus, [x, 0.44, z])
  assert.equal(count(toward), short)
  assert.equal(count(-toward), 0)
  art.set({}, 'spring')
  assert.equal(count(-toward), long)
  art.set({}, null)
})
