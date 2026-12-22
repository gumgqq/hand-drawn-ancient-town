import test from 'node:test'
import assert from 'node:assert/strict'
import { Scene } from 'three'
import { SkyCycle, SkyBlend } from '../src/flow.js'
import { sky } from '../src/sky.js'
import { building } from '../src/craft.js'
import { Ink, forget, relight, tone } from '../src/ink.js'
import { Carpentry, advanceBuilding } from '../src/construction.js'
import { millFrame, mountWaterWheel } from '../src/watermill.js'

const spring = { season: 'spring', weather: 'sunny' }
const winter = { season: 'winter', weather: 'snow' }

test('旧档默认自动，三种流转分别计时，固定一列不扰动另两列', () => {
  const c = new SkyCycle({ mode: 0 }, () => 0)
  assert.deepEqual(c.auto, { season: true, weather: true, mode: true })
  const later = new SkyCycle(undefined, () => 0.95)
  for (const k of Object.keys(c.auto)) assert.ok(later.left[k] > c.left[k])
  c.enable('weather', false, 0)
  assert.equal(c.step(0, spring, 0), undefined)
  assert.deepEqual(c.step(45, spring, 0), { mode: 1 })
  assert.deepEqual(c.step(19, spring, 1), { mode: 2 })
  assert.deepEqual(c.step(35, spring, 2), { mode: 0 })
  assert.deepEqual(c.step(1, spring, 0), { season: 'summer' })
  const saved = new SkyCycle({ auto: { ...c.auto }, mode: 1 }, () => 0)
  assert.equal(saved.auto.weather, false)
  assert.equal(saved.left.mode, 19)
  saved.enable('weather', true, 1)
  assert.equal(saved.step(18, spring, 1), undefined)
  assert.deepEqual(saved.step(1, spring, 1), { mode: 2 })
  assert.deepEqual(saved.step(6, spring, 2), { weather: 'rain' })
})

test('四季依序循环，冬季能自动飘雪，固定天气允许跨季保留', () => {
  const c = new SkyCycle({ auto: { mode: false } }, () => 0)
  let state = { ...spring }
  for (const season of ['summer', 'autumn', 'winter', 'spring']) {
    for (let j = 0; j < 4; j++) {
      Object.assign(state, c.step(25, state, 0))
      state.weather = c.reconcile(state.season, state.weather)
      if (state.weather === 'snow') assert.equal(state.season, 'winter')
    }
    assert.equal(state.season, season)
  }
  assert.deepEqual(c.step(25, { season: 'winter', weather: 'sunny' }, 0), { weather: 'snow' })
  assert.equal(c.reconcile('summer', 'snow'), 'sunny')
  c.enable('weather', false, 0)
  assert.equal(c.reconcile('summer', 'snow'), 'snow')
})

test('连续改选从正在显示的颜色继续过渡，其他列沿原有进度流转', () => {
  const f = new SkyBlend()
  f.set(spring, 0, 0)
  f.set(winter, 2, 1, 6)
  const mid = { ...f.sample(4) }
  assert.equal(mid.spring, 0.5)
  assert.equal(mid.night, 0.5)
  assert.equal(mid.snow, 0.5)
  const rain = { season: 'winter', weather: 'rain' }
  assert.deepEqual(f.set(rain, 2, 4, 1), mid)
  assert.equal(f.sample(4.5).rain, 0.5)
  assert.equal(f.value.snow, 0.25)
  assert.equal(f.value.sunny, 0.25)
  f.set({ ...rain, season: 'autumn' }, 1, 4.5, 2)
  for (let t = 4.5; t < 6.5; t += 0.025) {
    const s = f.sample(t)
    for (const total of [
      s.spring + s.summer + s.autumn + s.winter,
      s.sunny + s.rain + s.snow,
      s.day + s.dusk + s.night,
    ])
      assert.ok(Math.abs(total - 1) < 1e-9)
  }
  assert.equal(f.sample(7).dusk, 1)
  assert.equal(f.value.autumn, 1)
  assert.equal(f.value.rain, 1)
  assert.ok(!f.active)
})
test('雨雪交替时粒子叠化，结束后隐藏无用图层', () => {
  const scene = new Scene(),
    draw = sky(scene),
    f = new SkyBlend()
  f.set({ ...winter, weather: 'rain' }, 0, 0)
  f.set(winter, 2, 0, 2)
  draw(1, f.sample(1), 1, 1)
  const [rain, motes] = scene.children
  assert.ok(rain.visible && motes.visible)
  assert.ok(rain.material.opacity > 0 && rain.material.opacity < 0.3)
  assert.equal(motes.material.uniforms.amount.value, 0.5)
  draw(2, f.sample(2), 1, 1)
  assert.ok(!rain.visible && motes.visible)
  f.set(spring, 0, 2, 2)
  draw(3, f.sample(3), 1, 1)
  const petals = scene.children[2]
  assert.ok(!rain.visible && motes.visible && petals.visible)
  assert.equal(motes.material.uniforms.roundness.value, 1)
  assert.ok(petals.material.uniforms.roundness.value > 1)
  draw(4, f.sample(4), 1, 1)
  assert.ok(!rain.visible && motes.visible && !petals.visible)
})
test('夜间窗色在原有顶点缓冲上渐亮，白昼恢复原色', () => {
  const b = new Ink()
  b.box(0, 0, 0, 0.2, 0.2, 0.2, tone({ night: false }, '#000000', '#ffffff'), false)
  const o = b.build(false, true, 3)
  const attr = o.children[0].geometry.getAttribute('color')
  for (const w of [0.25, 0.5, 0.75, 1, 0]) {
    relight(o, w)
    assert.equal(attr.getX(0), w)
    assert.equal(attr, o.children[0].geometry.getAttribute('color'))
  }
  forget(o)
})
test('七类二十一款模型与墨线在单格内，网格坐标有限', () => {
  for (const t of ['shipyard', 'mill', 'granary', 'dye', 'stars', 'kiln', 'wisteria'])
    for (let v = 0; v < 3; v++) {
      const b = new Ink(47)
      building(b, t, {}, false, 'capital', null, v)
      assert.ok(b.v.length > 0)
      for (const a of [b.v, b.l])
        assert.ok(
          a.every((n, i) => Number.isFinite(n) && (i % 3 === 1 || Math.abs(n) <= 0.501)),
          t + v,
        )
    }
})
test('水磨架好后才出现轮叶，暂停时水轮相位不变', () => {
  for (const v of [0, 1, 2]) {
    const b = new Carpentry(93)
    b.look = v
    millFrame(b, v, { night: false })
    const o = b.build(false, true, 3)
    const rotor = mountWaterWheel(o, v, 0.14).parent
    b.attach(o, 3)
    o.userData.turnWheel(0, 3)
    assert.ok(!rotor.visible)
    assert.ok(advanceBuilding(o, 6))
    o.userData.turnWheel(1, 6)
    assert.ok(rotor.visible)
    const angle = rotor.rotation.z
    o.userData.turnWheel(1, 9)
    assert.equal(rotor.rotation.z, angle)
    o.userData.turnWheel(2, 10)
    assert.notEqual(rotor.rotation.z, angle)
    assert.equal(o.rotation.z, 0)
    forget(o)
  }
})
