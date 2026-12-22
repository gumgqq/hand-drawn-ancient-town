import assert from 'node:assert/strict'
import test from 'node:test'
import { Raycaster, Vector3 } from 'three'
import { capitalSpec, featured, slot } from '../src/capitals.js'
import { readSlot } from '../src/archive.js'
import { dykeX } from '../src/causeway.js'
import { bounds, configure, extent, isPool, land, pools } from '../src/land.js'
import { moonStones, xiaoyingCentre } from '../src/lakeGardens.js'
import { qualities, random, rowAt, town, zAt } from '../src/world.js'
import { forget, Ink } from '../src/ink.js'
import { drawPlot } from '../src/scene.js'
import { banks, fairway, openEstuary } from '../src/qiantang.js'
import { terrain } from '../src/terrain.js'
import { cutEstuary, shoreToe, tidalReach, waterLevel } from '../src/tidalReach.js'
import { surfaceText, terrainStroke } from '../src/earthworks.js'
import { Voyages } from '../src/voyages.js'
test.afterEach(() => configure({ kind: 0, seed: 0 }))

test('新临安三塔在苏堤东、小瀛洲南偏西、雷峰塔西北，错开泊位和通航水面', () => {
  configure(capitalSpec('linan'))
  const p = Object.values(town()).find((p) => p.landmark === 'leifeng')
  const [cx, cz] = xiaoyingCentre
  const distances = []
  for (const [i, [x, z]] of moonStones.entries()) {
    const [a, b] = moonStones[(i + 1) % 3]
    distances.push(Math.hypot(x - a, z - b))
    assert.ok(x > dykeX + 1 && x < cx && z > cz + 0.5)
    assert.ok(x < p.x && z < zAt(p.x, p.r))
    assert.ok(z > 1.5 && z < zAt(x, 0.6) - 0.3)
  }
  assert.ok(Math.max(...distances) - Math.min(...distances) < 1e-6)
  assert.ok(distances[0] > 0.84 && distances[0] < 1)
  assert.equal(moonStones.filter(([, z]) => z > cz + 1.5).length, 1)
})

test('潮水从东口到西南口，石堤、草石和整个航道均在预留水域，地形工具区分江岸', () => {
  configure(capitalSpec('linan'))
  const b = new Ink()
  // Exercise the bank strips separately from the rest of the landscape,
  // including the rocks and reed tips on a regular test perimeter.
  const rim = Array.from({ length: 201 }, (_, i) => [25.75, 0, i / 8])
  for (let j = 206; j >= -164; j--) rim.push([j / 8, 0, 25.125])
  const { banks: paths } = cutEstuary(rim)
  tidalReach(b, [], paths, ([x, , z]) => [
    [x * 1.002, -0.148, z + 0.13],
    [x * 1.004, shoreToe, z + 0.24],
  ])
  assert.ok(b.v.length > 10000)
  let water = 0
  for (let i = 0; i < b.v.length; i += 3) {
    const x = b.v[i],
      z = b.v[i + 2],
      r = Math.round(rowAt(x, z))
    if (x >= 25.5 || z >= 25.5 || r > 25) continue
    assert.ok(isPool(Math.round(x), r), '江岸越界 ' + [x, z, r])
    water++
  }
  assert.ok(water > 10000)
  const w = (x) => banks(x)[1] - banks(x)[0]
  assert.ok(w(25) > w(-3) * 1.8)
  assert.equal(surfaceText(8, 16), '钱塘江')
  assert.ok(pools.some(({ x, r }) => surfaceText(x, r) === '钱塘江岸'))
  for (let i = -115; i <= 245; i++) {
    for (const lane of [-1.11, 1.11]) {
      const x = i / 10,
        z = fairway(x, lane)
      if (z < 24.5) assert.ok(isPool(Math.round(x), Math.round(rowAt(x, z))))
    }
  }
  const f = new Voyages(land, random(1163))
  let sails = 0
  for (let t = 0; t < 200; t += 0.5)
    for (const run of f.update(t, false, 'sunny')) {
      if (!run.big || run.z > 25 || run.x > 25) continue
      const [a, c] = banks(run.x)
      assert.ok(run.z > a + 0.8 && run.z < c - 0.8)
      sails++
    }
  assert.ok(sails > 50)
})

test('钱塘江两端穿过实际岸线直达画框，水位连续，边滩不叠旧水带，岸上地块不悬空', () => {
  configure(capitalSpec('linan'))
  const contours = []
  const group = terrain(contours)
  const mesh = group.children[0]
  const ray = new Raycaster(new Vector3(), new Vector3(0, -1, 0))
  const surface = (x, z) => {
    ray.ray.origin.set(x, 10, z)
    return ray.intersectObject(mesh, false)[0]
  }
  const { finish, position } = mesh.geometry.attributes
  try {
    const shores = contours.filter((line) => line.every(([, y]) => Math.abs(y - shoreToe) < 1e-6))
    assert.equal(shores.length, 2)
    for (const bank of shores) {
      assert.ok(bank[0][2] > 25 && bank.at(-1)[0] > 25)
      for (const [x, , z] of bank) {
        const col = Math.round(x),
          r = Math.round(rowAt(x, z))
        if (r <= extent(col, 1)) assert.ok(isPool(col, r), [col, r])
      }
    }
    let east = 0,
      south = 0
    for (let i = -160; i < bounds.width * 5; i++) {
      const x = i / 10
      const [north, bottom] = banks(x)
      for (const t of [0.07, 0.32, 0.5, 0.68, 0.93]) {
        const z = north + (bottom - north) * t
        if (z >= bounds.depth / 2) continue
        const hit = surface(x, z)
        assert.equal(finish.getX(hit.face.a), 6, '江面被遮挡 ' + [x, z])
        assert.ok(Math.abs(hit.point.y - waterLevel) < 1e-6, '江面高差 ' + [x, z, hit.point.y])
        if (x > bounds.width / 2 - 0.2) east++
        if (z > bounds.depth / 2 - 0.2) south++
      }
    }
    assert.ok(east && south)
    for (let i = 0; i < position.count; i++) {
      if (finish.getX(i) !== 4 || position.getX(i) < -18 || position.getZ(i) < 8) continue
      assert.ok(position.getY(i) <= waterLevel, '河口仍有抬高的浅水带')
    }
    for (let x = -16; x <= bounds.max; x++) {
      for (let r = 9; r <= extent(x, 1); r++) {
        if (!isPool(x, r)) assert.ok(surface(x, zAt(x, r)).point.y >= -1e-6, '岸地缺口 ' + [x, r])
      }
    }
  } finally {
    forget(group)
  }
})

test('旧城复建沿用原址，远处挖塘不改航线，填江后撤船，复原后通航', () => {
  const spec = capitalSpec('linan')
  const old = { ...spec }
  delete old.estuary
  delete old.survey
  configure(old)
  const m = town()
  assert.equal(m['-14,3'].landmark, 'leifeng')
  assert.ok(!openEstuary(old))
  const value = JSON.stringify({ land: old, plots: Object.values(m) })
  assert.ok(readSlot({ getItem: () => value }, slot(old)))
  for (const invalid of [
    { ...spec, geography: undefined },
    { ...spec, size: 2 },
    { ...capitalSpec('kaifeng'), estuary: 1 },
  ]) {
    const getItem = () => JSON.stringify({ land: invalid, plots: [] })
    assert.ok(!readSlot({ getItem }, slot(invalid)))
  }
  configure({ ...spec, terrain: { '3,-18': -1 } })
  assert.ok(openEstuary(land))
  const edit = (mode) => {
    const brush = terrainStroke({}, new Set(), mode)
    brush.add({ x: 8, r: 16 })
    configure(brush.finish().spec)
  }
  edit('level')
  assert.ok(!openEstuary(land) && !isPool(8, 16))
  edit('restore')
  assert.ok(openEstuary(land) && isPool(8, 16))
})

test('城景近远层次保持一致，普通塔低于临安双塔，九格塔院与主殿按栋控制高度', () => {
  const heights = {}
  function measure(p, m) {
    const b = new Ink(24)
    drawPlot(b, p, qualities(m, p), p.look ?? 0, [], null, false)
    let h = 0
    for (let i = 1; i < b.v.length; i += 3) h = Math.max(h, b.v[i])
    return h
  }
  for (const city of featured) {
    configure(capitalSpec(city))
    const m = town()
    for (const p of Object.values(m)) if (p.landmark) heights[p.landmark] = measure(p, m)
    if (city === 'linan')
      for (let look = 0; look < 3; look++) {
        assert.ok(measure({ x: 5, r: -3, t: 'tower', look }, m) < heights.leifeng)
      }
  }
  for (const k of ['dayan', 'baoen', 'tie']) assert.ok(heights[k] > 4 && heights[k] < 4.6, k)
  for (const k of ['chaotian', 'xiangguo']) assert.ok(heights[k] > 1.3 && heights[k] < heights.fanlou, k)
  assert.ok(heights.leifeng < heights.liuhe && heights.liuhe < heights.dayan)
})
