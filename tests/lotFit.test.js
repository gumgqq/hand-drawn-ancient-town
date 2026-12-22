import assert from 'node:assert/strict'
import test from 'node:test'
import { Vector3 } from 'three'
import { centerZ, plan, pierDepth } from '../src/blocks.js'
import { capitalSpec, featured } from '../src/capitals.js'
import { Carpentry } from '../src/construction.js'
import { footings, layFootings } from '../src/foundations.js'
import { Ink, forget } from '../src/ink.js'
import { configure } from '../src/land.js'
import { landWash, silhouettes } from '../src/landwash.js'
import { fitBuilding, fitRotor } from '../src/lotFit.js'
import { building } from '../src/craft.js'
import { plinthAngle } from '../src/plotGeometry.js'
import { wallLinks } from '../src/rampart.js'
import { roadSurface } from '../src/roads.js'
import { drawPlot } from '../src/scene.js'
import { mountWaterWheel } from '../src/watermill.js'
import { buildingGrade, footprint, id, qualities, rowAt, town, zAt } from '../src/world.js'

test.afterEach(() => configure({ kind: 0, seed: 0 }))
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, a + ' ≠ ' + b)
function draw(p, m, preview = false) {
  const b = preview ? new Ink(21) : new Carpentry(21, {}, p)
  b.preview = preview
  drawPlot(b, p, qualities(m, p), p.look ?? 0, [], null, false)
  return b
}

// Check geometry in plot space, including the middle of each triangle
// edge. The eaves intentionally extend beyond the masonry.
function checkBase(b, p) {
  const [[x, r]] = footprint(p)
  const w = p.x - x + 0.5,
    d = p.r - r + 0.5,
    z = centerZ(p.x, p.r)
  let count = 0,
    dx = 0,
    dr = 0
  for (const data of [b.v, b.l]) {
    const stride = data === b.v ? 9 : 6
    for (let i = 0; i < data.length; i += 3) {
      if (data[i + 1] > 0.13) continue
      count++
      const next = i % stride === stride - 3 ? i - stride + 3 : i + 3
      for (const t of [0, 0.25, 0.5, 0.75]) {
        const u = data[i] + (data[next] - data[i]) * t
        const v = data[i + 2] + (data[next + 2] - data[i + 2]) * t
        dx = Math.max(dx, Math.abs(u))
        dr = Math.max(dr, Math.abs(rowAt(p.x + u, z + v) - p.r))
      }
    }
  }
  assert.ok(count > 0)
  assert.ok(
    dx <= w + 1e-6 && dr <= d + 1e-6,
    (p.landmark ?? p.t) + ' outside ' + w + ' × ' + d + ' at ' + dx + ', ' + dr,
  )
}

test('弯岸墙脚只与相连的墙段和墙楼交接，末端和转角不伸入空格', () => {
  for (const city of ['nanjing', 'kaifeng', 'linan']) {
    configure(capitalSpec(city))
    const m = town()
    for (const p of Object.values(m)) {
      if (p.t !== 'wall') continue
      const links = wallLinks(m, p.x, p.r)
      const b = new Ink(1)
      drawPlot(b, p, qualities(m, p), p.look ?? 0, links, null, false)
      const cells = [[0, 0], ...links],
        z = zAt(p.x, p.r)
      let span = 0
      for (let i = 0; i < b.v.length; i += 3) {
        if (b.v[i + 1] > 0.13) continue
        const x = b.v[i],
          r = rowAt(p.x + x, z + b.v[i + 2]) - p.r
        span = Math.max(span, Math.min(...cells.map(([u, v]) => Math.max(Math.abs(u - x), Math.abs(v - r)))))
      }
      assert.ok(span > 0 && span <= 0.503, city + ' ' + id(p.x, p.r) + ' ' + span)
    }
  }
})

test('五城古迹的石基、台阶和岗台不越过实际地块，包含弯岸长边的中点', () => {
  for (const city of featured) {
    configure(capitalSpec(city))
    const m = town()
    for (const p of Object.values(m)) if (p.landmark || p.t === 'palace') checkBase(draw(p, m), p)
  }
})

test('灵隐寺两翼石基与接地阴影各自对准格心，选址和建造不改动相邻莲池', () => {
  configure(capitalSpec('linan'))
  const m = town(),
    p = m['-11,-8']
  assert.equal(p.landmark, 'lingyin')
  const saved = JSON.stringify(m)
  for (const preview of [true, false]) {
    const b = draw(p, m, preview)
    layFootings(b, p, footings(p, null, buildingGrade(p)))
    checkBase(b, p)
  }
  const wash = landWash()
  const rgba = wash.image.data
  for (const [x, r] of footprint(p)) {
    silhouettes(wash, { '-11,-8': p })
    const withWings = rgba.slice()
    silhouettes(wash, { [id(x, r)]: { x, r, t: 'temple' } })
    for (let i = 3; i < rgba.length; i += 4) if (rgba[i]) assert.ok(withWings[i] >= rgba[i])
  }
  wash.dispose()
  assert.equal(JSON.stringify(m), saved)
})

test('手建皇宫在水乡和湿地急弯的预览、营建都不跨出预留三格', () => {
  for (const [kind, seed] of [
    [2, 1],
    [9, 4],
  ]) {
    configure({ kind, seed, size: 2, hydro: 'river' })
    const p = { x: 6, r: 4, t: 'palace' }
    for (const preview of [true, false]) checkBase(draw(p, { '6,4': p }, preview), p)
  }
})

test('同一河湾的面、线、灯芯、曲面法线和花朵锚点使用相同坐标', () => {
  const anchor = [-0.42, 0.1, 0.32]
  for (const city of ['nanjing', 'linan', 'kaifeng', 'changan']) {
    configure(capitalSpec(city))
    const p = { x: -11, r: -4, t: 'tea' }
    const b = new Ink()
    b.ball(...anchor, 0.02, 0.02, 0.02, '#eeeeee')
    b.line(anchor, [0, 0, 0])
    b.lamp(...anchor, 1)
    b.blooms = [{ anchor: [...anchor] }]
    fitBuilding(b, p)
    const depth = zAt(p.x + anchor[0], p.r + anchor[2]) - zAt(p.x, p.r)
    for (const value of [b.l[2], b.wicks[2], b.curves[0][4], b.blooms[0].anchor[2]]) near(value, depth)
  }
})

test('湿地连建地台使用实际列边界，不在相邻格心之间取直线', () => {
  configure({ kind: 9, seed: 4, size: 2, hydro: 'river' })
  const p = { x: 6, r: 4, t: 'home' },
    m = { '6,4': p, '7,4': { ...p, x: 7 } }
  const cluster = plan(m).get('6,4')
  const b = new Ink()
  drawPlot(b, p, qualities(m, p), 0, [], cluster, false)
  const base = b.v
  let found = false
  for (let i = 0; i < base.length; i += 3) {
    if (Math.abs(base[i] + 0.4995) > 1e-6 || Math.abs(base[i + 1] - 0.009) > 1e-6) continue
    near(Math.abs(rowAt(6 + base[i], base[i + 2] + zAt(6, 4)) - 4), 0.991 / 2)
    found = true
  }
  assert.ok(found)
})

test('弯岸水磨轮轴随地台定位，旋转中不偏离轴承', () => {
  configure(capitalSpec('nanjing'))
  const p = { x: -8, r: -4, t: 'mill' }
  const base = draw(p, { '-8,-4': p }).build()
  const hit = mountWaterWheel(base, 0, 0, 0.979, 0.009)
  const b = new Ink()
  b.lamp(...hit.parent.position.toArray(), 1)
  fitBuilding(b, p)
  fitRotor(hit, p)
  for (const t of [0, 1, 30]) {
    base.userData.turnWheel(t, t)
    const pivot = hit.parent.getWorldPosition(new Vector3())
    pivot.toArray().forEach((v, i) => near(v, b.wicks[i]))
  }
  forget(base)
})

test('灵隐寺和朝天宫上部的柱网、檐线、灯芯刚性转向，石坪仍逐列贴岸', () => {
  for (const [city, key] of [
    ['linan', 'lingyin'],
    ['nanjing', 'chaotian'],
  ]) {
    configure(capitalSpec(city))
    const m = town(),
      p = Object.values(m).find((p) => p.landmark === key)
    const angle = plinthAngle(p)
    assert.ok(Math.abs(angle) > 0.1)
    const b = new Ink(21)
    b.site = p
    b.at(0, 0.009, 0, 0, 0.979, () => building(b, p.t, qualities(m, p), false))
    const model = draw(p, m)
    checkBase(model, p)
    for (const k of ['v', 'l', 'wicks']) {
      assert.equal(b[k].length, model[k].length)
      assert.ok(b[k].length > b.plinth[k])
      let drift = 0
      for (let i = b.plinth[k]; i < b[k].length; i += 3) {
        const x = b[k][i],
          z = b[k][i + 2]
        drift = Math.max(
          drift,
          Math.abs(x * Math.cos(angle) - z * Math.sin(angle) - model[k][i]),
          Math.abs(z * Math.cos(angle) + x * Math.sin(angle) - model[k][i + 2]),
        )
      }
      assert.ok(drift < 1e-6, k + ' ' + drift)
    }
  }
})

test('灵隐寺、六和塔和鸡鸣寺的石阶接到门前低路，石阶高度与行人落脚一致', () => {
  for (const [city, key] of [
    ['linan', 'lingyin'],
    ['linan', 'liuhe'],
    ['nanjing', 'jiming'],
  ]) {
    configure(capitalSpec(city))
    const m = town(),
      p = Object.values(m).find((p) => p.landmark === key)
    const dir = Math.sign(p.r),
      lane = m[id(p.x, p.r - dir)]
    assert.equal(lane.t, 'lane')
    const q = qualities(m, lane)
    const rise = buildingGrade(p) - buildingGrade(lane)
    assert.ok(rise > 0)
    near(q.roads[dir > 0 ? 0 : 2], rise)
    const x = p.x + q.approach
    const z = zAt(x, lane.r + dir * 0.49)
    near(roadSurface(m)(x, z, 0), buildingGrade(p) + 0.042)
    const across = x - p.x + (z - zAt(p.x, p.r)) * Math.tan(plinthAngle(p))
    assert.ok(Math.abs(across) < 0.02)
    const road = draw(lane, m)
    let left = Infinity,
      right = -Infinity
    for (let i = 0; i < road.v.length; i += 3) {
      if (Math.abs(road.v[i + 1] - rise - 0.032) > 1e-6) continue
      if ((rowAt(p.x + road.v[i], zAt(p.x, lane.r) + road.v[i + 2]) - lane.r) * dir < 0.49) continue
      left = Math.min(left, road.v[i])
      right = Math.max(right, road.v[i])
    }
    near((left + right) * 0.5, q.approach)
  }
})

test('沿岸吊脚屋的四级台阶和弯道水磨的水槽都在所在格以内', () => {
  for (const [kind, seed, x, r, t] of [
    [2, 19, -1, -3, 'home'],
    [6, 23, 12, 3, 'tea'],
    [8, 25, -15, 3, 'mill'],
    [2, 19, 5, 3, 'garden'],
  ]) {
    configure({ kind, seed, hydro: 'river', size: 2 })
    const p = { x, r, t }
    checkBase(draw(p, { [id(x, r)]: p }), p)
  }
})

test('水上房屋和木埠的底板、排桩共用水上选框宽度', () => {
  configure(capitalSpec('nanjing'))
  for (const r of [-1, 1])
    for (const look of [0, 1, 2]) {
      const p = { x: -11, r, t: 'pier', look, level: 1 }
      const m = { [id(p.x, r)]: p }
      const b = new Ink()
      drawPlot(b, p, qualities(m, p), look, [], plan(m).get(id(p.x, r)), false)
      let span = 0
      for (let i = 0; i < b.v.length; i += 3)
        if (b.v[i + 1] < 0.12) {
          span = Math.max(span, Math.abs(b.v[i + 2] + centerZ(p.x, r) - centerZ(p.x + b.v[i], r)))
        }
      assert.ok(span > 0.3 && span <= pierDepth / 2, '半宽 ' + span)
    }
})

test('大报恩寺九格塔院四隅有石坪，屋顶和廊灯在建造前后不漂移', () => {
  configure(capitalSpec('nanjing'))
  const m = town(),
    p = Object.values(m).find((q) => q.landmark === 'baoen')
  assert.equal(footprint(p).length, 9)
  const court = draw(p, m)
  const ghost = draw(p, m, true)
  assert.deepEqual(court.wicks, ghost.wicks)
  assert.ok(court.wicks.length >= 12)
  const corners = new Set()
  for (let i = 0; i < court.v.length; i += 3) {
    const [x, y, z] = court.v.slice(i, i + 3)
    if (y < 0.1 && Math.min(Math.abs(x), Math.abs(z)) > 1.25) corners.add(Math.sign(x) + ',' + Math.sign(z))
  }
  assert.equal(corners.size, 4)
  checkBase(court, p)
})
