import assert from 'node:assert/strict'
import test from 'node:test'
import { Raycaster, Vector3 } from 'three'
import { capitalSpec } from '../src/capitals.js'
import { Carpentry } from '../src/construction.js'
import { forget, relight } from '../src/ink.js'
import { configure } from '../src/land.js'
import { drawPlot } from '../src/scene.js'
import { qualities, town } from '../src/world.js'

test.afterEach(() => configure({ kind: 0, seed: 0 }))

function tower(large) {
  configure(capitalSpec('kaifeng'))
  const m = town()
  const site = Object.values(m).find((p) => p.landmark === 'tie')
  assert.ok(site.plaza)
  if (!large) delete site.plaza
  const b = new Carpentry(24, {}, site)
  drawPlot(b, site, qualities(m, site), 0, [], null, { night: false })
  return b
}

test('祐国寺塔旧城保留一格，扩建后四角都有院墙，塔身和灯龛随之升高', () => {
  let oldHeight = 0
  for (const large of [false, true]) {
    const b = tower(large)
    const corners = new Set()
    let radius = 0,
      height = 0
    for (let i = 0; i < b.v.length; i += 3) {
      const x = b.v[i],
        y = b.v[i + 1],
        z = b.v[i + 2]
      height = Math.max(height, y)
      if (y > 0.42) continue
      radius = Math.max(radius, Math.abs(x), Math.abs(z))
      if (y > 0.3 && Math.min(Math.abs(x), Math.abs(z)) > 1.2) corners.add(Math.sign(x) + ',' + Math.sign(z))
    }
    assert.ok(radius <= (large ? 1.5 : 0.5))
    assert.equal(corners.size, large ? 4 : 0)
    if (!large) {
      oldHeight = height
      continue
    }
    assert.ok(height > oldHeight * 1.3)
    const model = b.build(false, true, 3)
    const lit = b.finishes.find(([start, , kind]) => kind === 2 && b.v[start * 3 + 1] > oldHeight)
    const color = model.children[0].geometry.attributes.color
    const day = color.getX(lit[0])
    relight(model, true)
    assert.ok(color.getX(lit[0]) > day)
    relight(model, false)
    assert.equal(color.getX(lit[0]), day)
    forget(model)
  }
})

test('祐国寺塔从院门到券门的三段石阶逐级升高，中间无悬空', () => {
  const model = tower(true).build()
  const ray = new Raycaster()
  let previous = 0
  for (let k = 0; k <= 48; k++) {
    const z = 1.48 - 0.02 * k
    ray.set(new Vector3(0, 0.42, z), new Vector3(0, -1, 0))
    const y = ray.intersectObject(model.children[0])[0]?.point.y
    assert.ok(y >= previous - 1e-6 && y <= previous + 0.042, '阶面 z=' + z + ' y=' + y)
    previous = y
  }
  assert.ok(previous > 0.36)
  forget(model)
})
