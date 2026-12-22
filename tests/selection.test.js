import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { centerZ, range } from '../src/blocks.js'
import { capitalSpec } from '../src/capitals.js'
import { configure, grade } from '../src/land.js'
import { Model } from '../src/scene.js'
import { gridPath, groundLot, hitLot, PlotMarkers, sitePreview } from '../src/selection.js'
import { buildingGrade, edit, footprint, rowAt, town, zAt } from '../src/world.js'

test.afterEach(() => configure({ kind: 0, seed: 0 }))

const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-5, a + ' ≠ ' + b)
const point = (x, r) => ({ x, z: zAt(x, r) })
const flat = { kind: 4, seed: 98, hydro: 'inland', size: 2 }

test('灵隐寺、祈年殿和宫殿的侧翼与正中选中同一完整地基', () => {
  for (const city of ['linan', 'shuntian', 'nanjing', 'changan', 'kaifeng']) {
    configure(capitalSpec(city))
    const m = town()
    const view = Object.assign(Object.create(Model.prototype), {
      town: m,
      selection: new PlotMarkers(),
      highlight: new PlotMarkers(),
    })
    for (const p of Object.values(m)) {
      const cells = footprint(p)
      if (cells.length < 2) continue
      const corners = new Set(cells.map(([x, r]) => x + ',' + r))
      for (const [x, r] of cells) {
        const cell = { x, r }
        assert.deepEqual(hitLot({ plot: p }, point(x, r), true), cell)
        assert.equal(hitLot({ plot: p }, point(x, r)), p)
        for (const tool of ['auto', 'erase']) {
          view.hover(cell, edit(m, cell, tool), tool)
          const g = view.highlight.geometry,
            pos = g.attributes.position
          const outer = []
          for (let i = 0; i < g.drawRange.count; i++) {
            const u = pos.getX(i),
              v = rowAt(u, pos.getZ(i))
            near(pos.getY(i), buildingGrade(p) + 0.084)
            assert.ok(corners.has(Math.round(u) + ',' + Math.round(v)))
            outer.push([u, v])
          }
          for (const a of [-1, 1])
            for (const b of [-1, 1]) {
              const x = p.x + a * 1.49,
                r = p.r + b * (p.plaza ? 1.49 : 0.49)
              assert.ok(
                outer.some(([i, j]) => Math.abs(i - x) < 1e-5 && Math.abs(j - r) < 1e-5),
                city + ' ' + p.landmark,
              )
            }
        }
      }
    }
  }
})

test('弯岸合建按格子反算所点屋舍，屋檐外挑时仍返回本栋地块', () => {
  configure(capitalSpec('linan'))
  const lots = [
    { x: -12, r: -8 },
    { x: -11, r: -8 },
    { x: -12, r: -7 },
    { x: -11, r: -7 },
  ]
  for (const cell of lots) {
    for (const dx of [-0.48, 0.48])
      for (const dr of [-0.48, 0.48]) {
        const p = point(cell.x + dx, cell.r + dr)
        assert.equal(hitLot({ lots }, p), cell)
        assert.deepEqual(groundLot(p), cell)
      }
  }
  assert.equal(hitLot({ lots }, point(-10.4, -6.3)), lots.at(-1))
})

test('近岸水上地块的网格宽度、拾取边界和高亮共用同一曲线', () => {
  configure(capitalSpec('nanjing'))
  for (const r of [-1, 1]) {
    const p = { x: 4, r },
      markers = new PlotMarkers()
    markers.show([p])
    for (const [x, y, z] of gridPath(p)) near(Math.abs(z - centerZ(x, r)), 0.625 / 2)
    const g = markers.geometry,
      pos = g.attributes.position
    for (let i = 0; i < g.drawRange.count; i++) {
      assert.deepEqual(groundLot({ x: pos.getX(i), z: pos.getZ(i) }), p)
    }
    const x = p.x + 0.35
    for (const d of [-1, 1]) {
      assert.deepEqual(groundLot({ x, z: centerZ(x, r) + d * 0.312 }), p)
      assert.equal(groundLot({ x, z: centerZ(x, r) + d * 0.313 }), null)
    }
  }
})

test('成片建宫和拆除只标出实际可操作的地点，三格地基只标一次', () => {
  configure(flat)
  const sites = sitePreview({}, range({ x: 0, r: 7 }, { x: 5, r: 7 }), 'palace', 1)
  assert.deepEqual(
    sites.map((p) => p.x),
    [0, 3],
  )
  const m = Object.fromEntries(sites.map((p) => [p.x + ',7', p]))
  assert.deepEqual(sitePreview(m, range({ x: -1, r: 7 }, { x: 2, r: 7 }), 'erase'), sites)
})

test('宫殿外翼网格跟随最高地基，移除后恢复各格高度', () => {
  configure({ ...flat, terrain: { '-1,6': 4, '1,6': 2 } })
  const palace = { x: 0, r: 6, t: 'palace' }
  const g = new T.BufferGeometry()
  const cells = footprint(palace)
  g.setAttribute('position', new T.Float32BufferAttribute(cells.length * 3, 3))
  g.setIndex([0, 1, 2])
  const view = Object.assign(Object.create(Model.prototype), {
    grid: new T.LineSegments(g),
    normalEdges: cells.map(([x, r], i) => [i, i + 1, x, r]),
    town: { '0,6': palace },
  })
  view.showGrid(true)
  cells.forEach((_, i) => near(g.attributes.position.getY(i), 0.5 + 0.084))
  view.town = {}
  view.showGrid(true)
  cells.forEach(([x, r], i) => near(g.attributes.position.getY(i), grade(x, r) + 0.084))
})

test('连建民居时预览跳过宫殿三格和原有房屋，计划不修改存档', () => {
  configure(flat)
  const m = edit({}, { x: 0, r: 5 }, 'palace').next
  m['3,5'] = { x: 3, r: 5, t: 'home' }
  const prior = JSON.stringify(m)
  const sites = sitePreview(m, range({ x: -2, r: 5 }, { x: 4, r: 5 }), 'home')
  assert.deepEqual(
    sites.map((p) => p.x),
    [-2, 2, 4],
  )
  assert.equal(JSON.stringify(m), prior)
})
