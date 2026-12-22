import assert from 'node:assert/strict'
import test from 'node:test'
import { Scene } from 'three'
import { sky } from '../src/sky.js'
import { terrainStroke, foundations } from '../src/earthworks.js'
import {
  land,
  configure,
  isPool,
  peak,
  grade,
  peakHeight,
  biomes,
  pools,
  plots,
  extent,
} from '../src/land.js'
import { capitalSpec, featured, slot } from '../src/capitals.js'
import { town, edit, footprint, id, valid, terrainLot, capacity } from '../src/world.js'
import { traceRoad, canBuild } from '../src/blocks.js'
import { readSlot, remember, savedTowns } from '../src/archive.js'
import { terrain } from '../src/terrain.js'
import { forget } from '../src/ink.js'

const base = { kind: 4, seed: 982, size: 2, hydro: 'inland' }
const at = (x, r) => ({ x, r })
function stroke(brush, cells, width = 1, m = {}) {
  const pen = terrainStroke(m, foundations(), brush, width)
  for (const p of cells) pen.add(p)
  return pen.finish()
}
function read(spec, items = []) {
  return readSlot({ getItem: () => JSON.stringify({ land: spec, plots: items }) }, slot(spec))
}
test('拖刷插值防漏格，重叠只抬一次，一笔可撤回，还原不改变初始地貌', () => {
  configure(base)
  const saved = land
  const result = stroke('raise', [at(-4, 6), at(4, 6), at(-4, 6)], 3)
  assert.equal(result.count, 33)
  assert.equal(grade(0, 6), 0)
  configure(result.spec)
  assert.equal(grade(0, 6), 0.25)
  assert.equal(grade(0, 4), 0)
  assert.ok(edit({}, at(0, 6), 'home').next)
  const raised = stroke('raise', [at(0, 6)])
  configure(raised.spec)
  assert.equal(grade(0, 6), 0.5)
  configure(stroke('lower', [at(0, 6)]).spec)
  assert.equal(grade(0, 6), 0.25)
  configure(stroke('restore', [at(-4, 6), at(4, 6)], 3).spec)
  assert.deepEqual(land, saved)
  assert.equal(grade(0, 6), 0)
})
test('高台叠山保留山脚，降低山峰回到台面，局部还原清除高程记录', () => {
  const cells = [at(3, 5)]
  const k = '3,5'
  configure({ ...base, terrain: { [k]: 24 } })
  configure(stroke('ridge', cells).spec)
  assert.equal(grade(3, 5), 3)
  const h = peakHeight(3, 5)
  assert.ok(h > 0)
  const saved = read(land)
  assert.ok(saved)
  assert.equal(read({ ...land, ridgeBase: { [k]: 49 } }), null)
  assert.equal(read({ ...land, ridgeBase: { '1,3': 1 } }), null)
  configure(saved.land)
  configure(stroke('lower', cells).spec)
  assert.ok(peakHeight(3, 5) < h)
  configure(stroke('lower', cells).spec)
  assert.equal(grade(3, 5), 3)
  assert.ok(!peak(3, 5))
  assert.ok(!land.ridgeBase)
  configure(saved.land)
  configure(stroke('restore', cells).spec)
  assert.deepEqual(land, base)
})
test('单格笔刷与大笔刷保留地基、植被、主街、过河通道和待复建名胜', () => {
  configure(base)
  const m = {
    '0,5': { x: 0, r: 5, t: 'palace' },
    '2,5': { x: 2, r: 5, t: 'pine' },
    '-2,5': { x: -2, r: 5, t: 'lane' },
  }
  assert.ok(stroke('lake', [at(-2, 5), at(2, 5)], 1, m).error)
  assert.ok(stroke('ridge', [at(0, 2), at(0, -2)]).error)
  configure({ ...base, hydro: 'river' })
  assert.ok(stroke('raise', [at(-8, 1), at(5, 1)]).error)
  for (const city of featured) {
    configure(capitalSpec(city))
    const saved = town(),
      reserved = foundations()
    for (const p of Object.values(saved).filter((p) => p.landmark)) {
      const pen = terrainStroke({}, reserved, 'lake')
      for (const [x, r] of footprint(p)) pen.add({ x, r })
      assert.ok(pen.finish().error)
    }
  }
})
test('水面可连片、平整和回填，修路绕开水域，空地与可建数量同步', () => {
  configure(base)
  const open = capacity()
  configure(stroke('lake', [at(1, 5), at(4, 5)]).spec)
  assert.equal(pools.length, 4)
  assert.equal(capacity(), open - 4)
  assert.ok(!valid(2, 5) && terrainLot(2, 5) && isPool(2, 5))
  assert.ok(!edit({}, at(2, 5), 'home').next)
  const road = traceRoad({}, at(0, 5), at(5, 5))
  assert.ok(road.length > 6 && road.every((p) => !isPool(p.x, p.r)))
  configure(stroke('level', [at(2, 5)]).spec)
  assert.ok(edit({}, at(2, 5), 'home').next)
  assert.equal(capacity(), open - 3)
  configure(stroke('ridge', [at(2, 5)]).spec)
  assert.ok(!canBuild(2, 5))
  const lower = peakHeight(2, 5)
  configure(stroke('ridge', [at(2, 5)]).spec)
  assert.ok(peakHeight(2, 5) > lower)
  configure(stroke('level', [at(2, 5)]).spec)
  assert.ok(canBuild(2, 5))
})
test('十类地形均可改山水，改过的地图能沿用来生成城镇，顶点无异常', () => {
  for (const kind of biomes.keys()) {
    configure({ ...base, kind, seed: 102 + kind, hydro: 'river', wild: true, style: 'market', citySeed: 672 })
    configure(stroke('ridge', [at(0, 6)], 3).spec)
    configure(stroke('lake', [at(0, -5)], 3).spec)
    const m = town()
    for (const p of Object.values(m))
      for (const [x, r] of footprint(p)) assert.ok(canBuild(x, r), kind + ' ' + id(x, r))
    const mesh = terrain()
    for (const part of mesh.children)
      assert.ok(part.geometry.attributes.position.array.every(Number.isFinite))
    forget(mesh)
  }
})
test('新名城分设地势，旧城不套用新水系，全部水格可填平和还原', () => {
  for (const city of featured) {
    const spec = capitalSpec(city)
    configure(spec)
    assert.ok(pools.length > 0)
    if (city === 'linan')
      assert.ok(peak(-14, -9) && grade(0, 10) > 0 && isPool(8, 15) && peak(-2, 14) && isPool(14, 12))
    if (city === 'changan') assert.ok(grade(5, -12) > grade(5, -8) && isPool(13, 13))
    if (city === 'nanjing') {
      // The old skyline is now an interior ridge, followed by foothills.
      assert.ok(isPool(0, -14) && peak(12, -13) && extent(12, -1) > 16)
      for (const { x, r } of pools)
        assert.ok(terrainLot(x, r - 1) && terrainLot(x + 1, r) && terrainLot(x - 1, r))
    }
    if (city === 'kaifeng') assert.ok(isPool(-14, -8) && plots.every(({ x, r }) => !grade(x, r)))
    if (city === 'shuntian') assert.ok(!isPool(-8, -10) && isPool(-8, -8) && peak(0, -11))
    const p = pools[0]
    configure(stroke('level', [p]).spec)
    assert.ok(canBuild(p.x, p.r))
    configure(stroke('restore', [p]).spec)
    assert.ok(isPool(p.x, p.r))
    const old = { ...spec }
    delete old.geography
    delete old.estuary
    delete old.survey
    configure(old)
    assert.equal(pools.length, 0)
    assert.ok(read(old, Object.values(town())))
  }
})
test('只读回合法高度和坐标，地形编辑随存档保留', () => {
  for (const terrain of [
    { '9,3': -7 },
    { '5,4': 49 },
    { '18,3': 0 },
    { '4,4': 3.5 },
    { '0,2': 3 },
    { '4,4': '7' },
    null,
    [],
  ])
    assert.equal(read({ ...base, terrain }), null)
  const spec = { ...base, terrain: { '4,4': 7, '1,-6': -1, '3,7': -3 } }
  assert.deepEqual(read(spec).land, spec)
  assert.equal(read(spec, [{ x: 1, r: -6, t: 'home' }]), null)
  configure(read(spec).land)
  assert.equal(grade(4, 4), 0.875)
  assert.ok(isPool(1, -6) && peak(3, 7))
})
test('只画了地形的空城也能存入营造历史', () => {
  const storage = new Map()
  const db = { getItem: (k) => storage.get(k), setItem: (k, v) => storage.set(k, v) }
  const prior = { land: { ...base, terrain: { '0,8': -1 } }, plots: [] }
  const next = { land: base, plots: [] }
  remember(db, prior, next)
  assert.deepEqual(savedTowns(db, next), [next, prior])
})
test('雪阵有连续落速和独立飘移，循环回顶隐藏，暂停和回看时逐片位置一致', () => {
  configure(base)
  const scene = new Scene(),
    update = sky(scene)
  const draw = (t) => update(t, { season: 'winter', weather: 'snow' }, 1, 2)
  draw(13)
  const layer = scene.children[1],
    attr = layer.geometry.attributes
  const v = attr.position.array.slice()
  draw(13.05)
  const rates = new Set()
  let returns = 0
  for (let i = 0; i < layer.geometry.drawRange.count; i++) {
    const dy = attr.position.getY(i) - v[3 * i + 1]
    if (dy > 0) {
      assert.ok(v[3 * i + 1] < -0.09 && attr.position.getY(i) > 6.72)
      returns++
    } else {
      assert.ok(dy < -0.003 && dy > -0.039)
      rates.add(Math.round(dy * 10000))
      assert.ok(Math.abs(attr.position.getX(i) - v[3 * i]) < 0.05)
    }
  }
  assert.ok(rates.size > 80 && returns > 0)
  assert.ok(Math.min(...attr.flake.array) < 0.01 && Math.max(...attr.flake.array) > 0.99)
  draw(13)
  assert.deepEqual(attr.position.array, v)
  draw(13)
  assert.deepEqual(attr.position.array, v)
})
