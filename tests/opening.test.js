import test from 'node:test'
import assert from 'node:assert/strict'
import { OrthographicCamera } from 'three'
import { brushTimes } from '../src/opening.js'
import { ferryX, plantingTime, punt, strokePeriod } from '../src/openingFerry.js'
import { painting } from '../src/pigment.js'

test('开场船夫两手始终握住定长的篙，入水后抵住河床，提篙后动作循环衔接', () => {
  const distance = ([x, y], [u, v]) => Math.hypot(x - u, y - v)
  const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-7)
  const start = punt(0)
  for (let i = 0; i <= 240; i++) {
    const t = (i * strokePeriod) / 240
    const { upper, lower, end, tip, near, far } = punt(t)
    assert.ok(distance(near, upper) <= 21.4 && distance(far, lower) <= 21.4)
    close(distance(upper, lower), 9)
    close(distance(tip, end), 54.8)
    close(distance(tip, lower) + distance(lower, upper) + distance(upper, end), distance(tip, end))
    if (t <= plantingTime) close(tip[0] + ferryX(t), start.tip[0] + ferryX(0))
  }
  assert.ok(punt((plantingTime + strokePeriod) / 2).tip[1] < 0)
  const last = punt(strokePeriod)
  for (const key of ['upper', 'lower', 'hip', 'tip', 'end', 'near', 'far'])
    close(distance(start[key], last[key]), 0)
})

test('开场从左向右勾出桥拱，从街面向塔顶运笔，再在墨线上设色', () => {
  const ink = (x, y) => brushTimes(x, y)[1]
  assert.ok(ink(579, 565) < ink(781, 465))
  assert.ok(ink(781, 465) < ink(984, 555))
  assert.ok(ink(468, 550) < ink(468, 247))
  assert.ok(brushTimes(1180, 345)[0] < ink(579, 565))
  for (let y = 120; y <= 740; y += 12) {
    for (let x = -300; x <= 1900; x += 12) {
      const [ridge, stroke, wash] = brushTimes(x, y)
      assert.ok(ridge >= 0 && stroke >= 0 && wash >= stroke + 0.5)
    }
  }
})

test('入城只重用首帧的彩色与深度画面，结束后恢复正常着色', () => {
  const draws = [],
    targets = []
  const paint = painting({
    capabilities: { maxSamples: 2 },
    domElement: { width: 800, height: 600 },
    getPixelRatio: () => 1,
    setRenderTarget: (t) => targets.push(t),
    render: (scene) => draws.push(scene),
  })
  const town = {},
    camera = new OrthographicCamera()
  paint(town, camera, 1)
  const [scene, page] = draws
  const uniforms = page.material.uniforms
  assert.equal(scene, town)
  assert.equal(uniforms.opening.value, 1)
  for (const time of [0, 0.4, 1]) {
    paint.reveal(time)
    assert.equal(uniforms.opening.value, time)
    assert.equal(uniforms.night.value, 1)
    assert.equal(uniforms.picture.value, targets[0].texture)
    assert.equal(uniforms.rangeMap.value, targets[0].depthTexture)
  }
  assert.equal(targets.length, 2)
  assert.equal(targets[1], null)
  assert.equal(draws.length, 5)
  assert.ok(draws.slice(1).every((p) => p === page))
  paint(town, camera)
  assert.equal(uniforms.opening.value, 1)
  assert.equal(uniforms.night.value, 0)
  targets[0].dispose()
  page.geometry.dispose()
  page.material.dispose()
})
