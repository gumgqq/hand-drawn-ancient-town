import test from 'node:test'
import assert from 'node:assert/strict'
import { capitalSpec } from '../src/capitals.js'
import { Ink } from '../src/ink.js'
import { configure, extent, grade, naturalMark, peakHeight, shore, terrainMark } from '../src/land.js'
import { directions, roadSurface } from '../src/roads.js'
import { drawPlot } from '../src/scene.js'
import { qualities, rowAt, town, valid, zAt } from '../src/world.js'

const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-8, a + ' ≠ ' + b)

test('西湖两岸的小数格可逆，分段交界连续且前后排不倒置', () => {
  configure(capitalSpec('linan'))
  const rows = Array.from({ length: 204 }, (_, i) => (i + 1) / 8)
  for (const t of [2.75, 9.5, 13.5, 18, 22.5]) rows.push(t - 1e-6, t + 1e-6)
  rows.sort((a, b) => a - b)
  for (const side of [-1, 1]) {
    for (let x = -24.5; x <= -12; x += 0.125) {
      let last = 0,
        depth = Math.abs(shore(x, side))
      for (const t of rows) {
        const z = zAt(x, side * t)
        near(rowAt(x, z), side * t)
        const stretch = (side * z - depth) / (t - last)
        assert.ok(stretch > 0.6 && stretch < 1.5)
        depth = side * z
        last = t
      }
    }
  }
})

test('西湖山地减少横向斜切，临水街道、图缘、灵隐寺与旧小图仍按原岸线定位', () => {
  configure(capitalSpec('linan'))
  for (const s of [-1, 1]) {
    for (let x = -24; x <= -12; x++) {
      for (const t of [1.204, 1.68, 2.1, 2.535, 2.75, extent(x, s) + 0.5])
        near(zAt(x, s * t), s * t + shore(x, s))
    }
    // The original shoreline shifts almost a whole row per column here.
    assert.ok(Math.abs(shore(-19.5, s) - shore(-20.5, s)) > 0.9)
    for (const t of [6, 8, 9.5, 11, 13.5, 15, 16])
      for (let x = -24; x <= -12.5; x += 0.0625) {
        const slope = (zAt(x + 0.001, s * t) - zAt(x - 0.001, s * t)) / 0.002
        assert.ok(Math.abs(slope) < 0.56)
      }
    for (const x of [-12.5, -11, -9.5]) near(zAt(x, s * 8), s * 8 + shore(x, s))
  }
  configure(capitalSpec('linan', 2))
  for (const r of [-9.125, 8.375]) near(zAt(-15.75, r), r + shore(-15.75, Math.sign(r)))
})

test('西南台地越过旧城边界逐列缓降，手动平整、挖湖、叠山与抬高优先', () => {
  const city = capitalSpec('linan')
  configure(city)
  assert.deepEqual(
    [0, 1, 2, 3, 4, 5].map((i) => naturalMark(-16 - i, 16)),
    [10, 8, 6, 4, 2, 0],
  )
  for (let r = 12; r <= 18; r++)
    for (let x = -16; x >= -21; x--) assert.ok(Math.abs(grade(x, r) - grade(x - 1, r)) <= 0.25)
  const terrain = { '-17,16': 0, '-18,16': -1, '-19,16': -3, '-20,16': 16 }
  configure({ ...city, terrain, ridgeBase: { '-19,16': 3 } })
  for (let x = -17; x >= -20; x--) assert.equal(terrainMark(x, 16), terrain[x + ',16'])
  assert.equal(grade(-17, 16), 0)
  assert.ok(!valid(-18, 16))
  assert.ok(peakHeight(-19, 16) > 0)
  assert.equal(grade(-19, 16), 3 / 8)
  assert.equal(grade(-20, 16), 2)
  assert.equal(naturalMark(-17, 16), 8)
})

test('西湖两岸屋基与山路落在自身格内，台阶在格边接上行人落脚面', () => {
  configure(capitalSpec('linan'))
  const m = town(),
    surface = roadSurface(m),
    homes = new Set(),
    stairs = new Set()
  for (const p of Object.values(m)) {
    const { x, r, t } = p
    if (x > -17 || (t !== 'lane' && t !== 'home')) continue
    const b = new Ink(21),
      q = qualities(m, p),
      z = zAt(x, r)
    drawPlot(b, p, q, p.look ?? 0, [], null, false)
    let span = 0
    const tops = []
    for (let i = 0; i < b.v.length; i += 3) {
      const h = b.v[i + 1]
      if (t === 'home' && h > 0.13) continue
      const u = b.v[i],
        v = rowAt(x + u, z + b.v[i + 2]) - r
      span = Math.max(span, Math.abs(u), Math.abs(v))
      if (t === 'lane' && h > 0.1) tops.push([u, v, h])
    }
    assert.ok(span > 0.25 && span <= 0.501, x + ',' + r + ' span ' + span)
    if (t === 'home') homes.add(Math.sign(r))
    else
      q.roads.forEach((rise, i) => {
        if (!(rise > 0)) return
        const [dx, dr] = directions[i]
        assert.ok(tops.some(([u, v, h]) => Math.abs(h - rise - 0.032) < 1e-7 && u * dx + v * dr > 0.4999))
        const a = x + dx * 0.49
        near(surface(a, zAt(a, r + dr * 0.49), -1), grade(x + dx, r + dr) + 0.042)
        stairs.add(Math.sign(r))
      })
  }
  assert.equal(homes.size, 2)
  assert.equal(stairs.size, 2)
})
