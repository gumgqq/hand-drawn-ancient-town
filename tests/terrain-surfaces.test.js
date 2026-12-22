import test from 'node:test'
import assert from 'node:assert/strict'
import { capitalSpec } from '../src/capitals.js'
import { forget } from '../src/ink.js'
import { configure, grade, peakHeight, plots, SNOW, terrainMark } from '../src/land.js'
import { mountain } from '../src/relief.js'
import { terrain } from '../src/terrain.js'
import { LandscapeInk, terrace, terraceFoot, terraceProfile } from '../src/terraces.js'
import { rowAt, valid } from '../src/world.js'

const flat = { kind: 4, size: 2, seed: 9131, hydro: 'inland' }

test('古都与自由地图的可建地块中央平整，坡脚和四格交点共用低处高程', () => {
  const cities = ['linan', 'nanjing', 'changan', 'kaifeng', 'shuntian'].map((city) => capitalSpec(city))
  for (const spec of [
    ...cities,
    { ...flat, kind: 5, hydro: 'river' },
    { ...flat, terrain: { '0,5': 48, '1,5': 2, '0,6': 4, '1,6': -1 } },
  ]) {
    configure(spec)
    for (const { x, r } of plots) {
      const h = grade(x, r)
      if (!h) continue
      const sample = terraceProfile(x, r)
      let foot = h
      for (const u of [-1, 1])
        for (const v of [-1, 1]) {
          assert.equal(sample(0.3 * u, 0.3 * v), h)
          foot = Math.min(foot, sample(u / 2, v / 2))
          for (const t of [-0.5, -0.4, -0.3, 0, 0.3, 0.4, 0.5]) {
            const otherX = valid(x + u, r) ? terraceProfile(x + u, r)(-u / 2, t) : 0
            const otherZ = valid(x, r + v) ? terraceProfile(x, r + v)(t, -v / 2) : 0
            assert.ok(Math.abs(sample(u / 2, t) - otherX) < 1e-9)
            assert.ok(Math.abs(sample(t, v / 2) - otherZ) < 1e-9)
          }
        }
      assert.ok(Math.abs(terraceFoot(x, r) - foot) < 1e-9)
    }
  }
})

test('混合高程的连片山脊共用山缝和法线，外沿缓降至草地，留出御街', () => {
  configure({
    ...flat,
    terrain: { '0,3': -5, '1,3': -3, '0,4': -2, '1,4': -4 },
    ridgeBase: { '0,3': 2, '1,3': 4 },
  })
  const ink = new LandscapeInk()
  const a = terrace(ink, 0, 3, true),
    c = terrace(ink, 1, 3, true)
  for (let j = 0; j < a.length; j++) {
    assert.equal(a.at(-1)[j], c[0][j])
    assert.equal(a[j][0].pos[1], 0)
    assert.ok(a[j][0].pos[2] > 2.54)
  }
  assert.ok(a[4][4].pos[1] > a[4][1].pos[1])
  assert.ok(a.at(-1)[4].pos[1] > grade(0, 3))
  const group = ink.build(false, true, 1)
  const normal = group.children[0].geometry.attributes.normal
  const samples = new Map()
  ink.patches
    .flatMap((p) => p.points)
    .forEach((p, i) => {
      const unit = [normal.getX(i), normal.getY(i), normal.getZ(i)]
      assert.ok(unit[1] > 0 && Math.abs(Math.hypot(...unit) - 1) < 0.012)
      if (samples.has(p)) assert.deepEqual(samples.get(p), unit)
      else samples.set(p, unit)
    })
  forget(group)
})

test('天然山岩、瀑布、松枝和雪鞍的着色与墨线都收在保留的山地范围内', () => {
  for (const kind of [1, 5, SNOW, 8]) {
    configure({ ...flat, kind, hydro: 'river' })
    for (const { x, r } of plots) {
      const height = peakHeight(x, r)
      if (!height || terrainMark(x, r) <= -2) continue
      const ink = new LandscapeInk()
      mountain(ink, x, r, height)
      const saddle = kind === SNOW && valid(x + 1, r) && peakHeight(x + 1, r)
      for (const buffer of [ink.v, ink.l])
        for (let i = 0; i < buffer.length; i += 3) {
          const u = buffer[i] - x,
            v = rowAt(buffer[i], buffer[i + 2]) - r
          assert.ok(u >= -0.5 && u <= (saddle ? 1.5 : 0.5) && Math.abs(v) <= 0.5)
        }
    }
  }
})

test('池塘内湾、外角和岛屿闭合，水面边界与倒影遮罩吻合，岸石不越御街', () => {
  const mask = {}
  for (let x = 0; x < 3; x++) for (let r = 3; r < 6; r++) if (x !== 1 || r !== 4) mask[x + ',' + r] = -1
  mask['3,6'] = -1
  configure({ ...flat, terrain: mask })
  const banks = []
  const group = terrain(banks)
  const { position: p, finish } = group.children[0].geometry.attributes
  const key = (u, v) => Math.round(1e5 * Math.fround(u)) + ',' + Math.round(1e5 * Math.fround(v))
  const edge = (a, c) => (a < c ? a + '|' + c : c + '|' + a)
  const seams = new Map()
  for (let i = 0; i < p.count; i += 3) {
    if (finish.getX(i) !== 4 || Math.abs(p.getY(i) - 0.016) > 1e-6) continue
    const triangle = [i, i + 1, i + 2].map((j) => key(p.getX(j), p.getZ(j)))
    for (let j = 0; j < 3; j++) {
      const k = edge(triangle[j], triangle[(j + 1) % 3])
      seams.set(k, (seams.get(k) ?? 0) + 1)
    }
  }
  assert.ok(banks.length > 0)
  for (const bank of banks) {
    for (let i = 0; i < bank.length; i++) {
      const [x, , z] = bank[i]
      assert.ok(z > 2.54)
      if (i) {
        const [u, , v] = bank[i - 1]
        const k = edge(key(u, v), key(x, z))
        assert.equal(seams.get(k), 1, k)
        seams.delete(k)
      }
    }
  }
  for (const n of seams.values()) assert.equal(n, 2)
  forget(group)
})

test('手绘山脊与不同高度的临河台地共用同一组边线', () => {
  configure({
    ...flat,
    kind: 1,
    hydro: 'river',
    terrain: { '0,5': 2, '1,5': -2, '2,5': 1, '1,6': -2, '2,6': 3 },
    ridgeBase: { '1,5': 2, '1,6': 2 },
  })
  const ink = new LandscapeInk()
  for (let x = 0; x <= 2; x++) for (let r = 5; r <= 6; r++) terrace(ink, x, r, terrainMark(x, r) <= -2)
  for (const x of [0.5, 1.5]) {
    const points = ink.patches.map(({ points }) => points.filter((p) => p.pos[0] === x && p.pos[1] > 0))
    const left = points.slice(0, (x + 0.5) * 2).flat()
    const right = new Set(points.slice((x + 0.5) * 2).flat())
    assert.ok(right.size >= 3)
    assert.deepEqual(new Set(left), right)
    assert.ok(left.every((p) => right.has(p)))
  }
})
