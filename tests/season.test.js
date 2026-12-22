import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { walker, walkPose } from '../src/figures.js'
import { boatman } from '../src/boatman.js'
import { bird, flap, flock, species, visitors } from '../src/birds.js'
import { climateFor, seasons, skies } from '../src/climate.js'
import { sky } from '../src/sky.js'
import { configure, SNOW, AUTUMN, CLIFF } from '../src/land.js'
import { Ink, forget } from '../src/ink.js'

test.afterEach(() => configure({ kind: 0, seed: 0 }))

test('驿使的两条巾尾固定在结上，停步下垂时也避开背箱', () => {
  const person = walker(12, 'runner')
  const strip = person.body.getObjectByName('巾尾')
  const points = strip.geometry.attributes.position
  const roots = () =>
    [0, 1, 2, points.count / 2, points.count / 2 + 1, points.count / 2 + 2].map((i) =>
      new T.Vector3().fromBufferAttribute(points, i),
    )
  const pins = roots()
  const heights = [[], []]
  for (const rate of [0, 1]) {
    person.motion = { rate }
    for (let frame = 0; frame <= 120; frame++) {
      walkPose(person, frame * 0.28, frame / 30)
      assert.deepEqual(roots(), pins)
      for (let i = 0; i < points.count; i++) {
        const p = new T.Vector3().fromBufferAttribute(points, i).add(strip.position)
        if (p.x >= -0.079) assert.ok(p.y > 0.162, '信箱与信卷上方须留出空隙')
        assert.ok(Number.isFinite(p.length()))
      }
      heights[rate].push(points.getY(points.count - 2))
    }
  }
  const highest = (a) => Math.max(...a)
  assert.ok(highest(heights[1]) - highest(heights[0]) > 0.018)
  assert.ok(highest(heights[1]) - Math.min(...heights[1]) > 0.012)
  assert.equal(walker(3, 'elder').kerchief, null)
  forget(person.body)
})
test('两种船上舟子双手握住等长船桨，双脚固定，水纹只在桨叶入水时出现', () => {
  for (const big of [false, true]) {
    const hull = new T.Group(),
      rower = boatman(hull, big)
    const feet = rower.limbs.map((l) => l.foot.clone())
    const depths = []
    for (let i = 0; i < 180; i++) {
      const t = i / 30
      hull.rotation.z = 0.012 * Math.sin(t)
      hull.position.y = -0.155 + 0.009 * Math.sin(t * 2)
      rower.stroke(t, 2)
      const { root, tip, limbs, grip, ripple } = rower
      const d = tip.clone().sub(grip)
      assert.ok(Math.abs(d.length() - (big ? 0.54 : 0.436)) < 1e-7)
      for (const [index, l] of limbs.entries()) {
        assert.deepEqual(l.foot, feet[index])
        const v = l.hand.position.clone().sub(grip)
        assert.ok(v.cross(d).length() < 1e-8)
      }
      const depth = root.localToWorld(tip.clone()).y + 0.163
      if (Math.abs(depth) > 0.006) assert.equal(depth < 0, ripple.visible)
      depths.push(depth)
      const before = tip.clone()
      rower.stroke(t, 2)
      assert.deepEqual(tip, before)
    }
    assert.ok(Math.min(...depths) < -0.035 && Math.max(...depths) > 0.075)
    forget(hull)
  }
})
test('旧存档沿用雪岭与丹枫的默认时令，天气和季节独立保存', () => {
  assert.deepEqual(climateFor(SNOW), { season: 'winter', weather: 'snow' })
  assert.deepEqual(climateFor(AUTUMN), { season: 'autumn', weather: 'sunny' })
  assert.deepEqual(climateFor(0, { season: 'toString', weather: 'ice' }), {
    season: 'spring',
    weather: 'sunny',
  })
  for (const season of Object.keys(seasons))
    for (const weather of Object.keys(skies))
      assert.deepEqual(climateFor(SNOW, { season, weather }), { season, weather })
})
test('雨雪互斥，暂停时粒子静止，春秋晴天各有花瓣或落叶', () => {
  const scene = new T.Scene(),
    update = sky(scene)
  const [rain, motes] = scene.children
  for (const season of Object.keys(seasons))
    for (const weather of Object.keys(skies)) {
      const draw = (time) => update(time, { season, weather }, 1, 1, false)
      draw(11)
      assert.equal(rain.visible, weather === 'rain')
      assert.equal(
        motes.visible,
        weather === 'snow' || (weather === 'sunny' && ['spring', 'autumn'].includes(season)),
      )
      const mesh = scene.children.find((m) => m.visible)
      if (!mesh) continue
      const pos = mesh.geometry.attributes.position
      assert.ok(mesh.geometry.drawRange.count <= pos.count)
      const old = pos.getY(0)
      draw(11)
      assert.equal(pos.getY(0), old)
      draw(11.1)
      assert.notEqual(pos.getY(0), old)
    }
})
test('细雨随地图面积疏落分布，雨尾渐淡，缩放与入夜不重排落点', () => {
  const scene = new T.Scene(),
    draw = sky(scene)
  const [rain] = scene.children
  const climate = { season: 'spring', weather: 'rain' }
  for (const [size, min, max] of [
    [0, 600, 800],
    [1, 1200, 1400],
    [2, 1950, 2200],
  ]) {
    configure({ kind: 0, seed: 0, size })
    draw(12, climate, 1, 1)
    const n = rain.geometry.drawRange.count / 2
    assert.ok(Number.isInteger(n) && n >= min && n <= max)
  }
  const { position, color } = rain.geometry.attributes
  const before = position.array.slice()
  const day = rain.material.opacity
  assert.ok(rain.material.vertexColors)
  draw(12.02, climate, 1, 1)
  const rates = new Set()
  for (let i = 0; i < rain.geometry.drawRange.count; i += 2) {
    const length = position.getY(i + 1) - position.getY(i)
    assert.ok(length > 0 && length < 0.18)
    assert.ok(color.getW(i + 1) < color.getW(i))
    const descent = before[3 * i + 1] - position.getY(i)
    if (descent > 0) rates.add(Math.round(descent * 10000))
  }
  assert.ok(rates.size > 80)
  draw(12, climate, 12, 2, true)
  assert.deepEqual(position.array, before)
  assert.ok(rain.material.opacity > 0 && rain.material.opacity < day)
})
test('时令材质区分人物、山水、花木、屋舍和路面', () => {
  for (let kind = 0; kind <= 4; kind++) {
    const b = new Ink()
    b.box(0, 0, 0, 1, 1, 1, '#598032')
    const model = b.build(false, true, kind)
    const { position, surface } = model.children[0].geometry.attributes
    assert.equal(position.count, surface.count)
    assert.ok(surface.array.every((n) => n === kind))
    forget(model)
  }
})
test('七种飞鸟分别拍翼，翠鸟、鹭、鹤随水系出现，山鹰盘旋，鸿雁列阵', () => {
  assert.equal(Object.keys(species).length, 7)
  for (const type of Object.keys(species)) {
    const p = bird(type)
    flap(p, 1, 1)
    const previous = p.wings[0].shoulder.rotation.x
    flap(p, 1.1, 1)
    assert.notEqual(p.wings[0].shoulder.rotation.x, previous)
    assert.equal(p.wings[0].tip.rotation.x, -p.wings[1].tip.rotation.x)
    forget(p.body)
  }
  const scene = new T.Scene(),
    fly = flock(scene)
  for (const hydro of ['inland', 'river']) {
    configure({ kind: CLIFF, seed: 7, hydro })
    for (const season of Object.keys(seasons)) {
      const climate = { season, weather: 'sunny' },
        n = visitors(climate)
      assert.equal(n.hawk, 1)
      assert.equal(n.goose, season === 'autumn' ? 5 : 0)
      assert.equal(n.crane > 0, season === 'winter' && hydro === 'river')
      assert.equal(n.kingfisher > 0, season !== 'winter' && hydro === 'river')
      fly(14, false, climate)
      for (const [k, count] of Object.entries(n)) {
        const visible = scene.children.filter((p) => p.visible && p.name === species[k].name)
        assert.equal(visible.length, count)
        for (const o of visible) assert.ok(Number.isFinite(o.position.length()))
      }
      fly(14, true, climate)
      assert.equal(scene.children.filter((o) => o.visible).length, 1)
    }
  }
})
