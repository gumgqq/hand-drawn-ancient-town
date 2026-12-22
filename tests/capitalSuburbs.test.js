import assert from 'node:assert/strict'
import test from 'node:test'
import { readSlot } from '../src/archive.js'
import { canBuild } from '../src/blocks.js'
import { capitalSpec, featured, slot } from '../src/capitals.js'
import { streetRoutes } from '../src/events.js'
import { suitable } from '../src/habitat.js'
import { configure, grade, isPool, plots } from '../src/land.js'
import { liveMap } from '../src/mapIdentity.js'
import { footprint, id, occupant, plant, town } from '../src/world.js'

test('五城扩出的街巷都从主街可达，林木适地，城郊保留成片可建用地', () => {
  for (const city of featured) {
    configure(capitalSpec(city))
    const m = town()
    const reachable = new Set()
    for (const path of streetRoutes(m)) for (const { cell } of path) if (cell) reachable.add(id(...cell))
    const outside = (p) => Math.max(Math.abs(p.x), Math.abs(p.r)) > 16
    const outer = Object.values(m).filter(outside)
    const roads = outer.filter((p) => p.t === 'lane')
    for (const { x, r } of roads) assert.ok(reachable.has(id(x, r)), city + ' ' + id(x, r))
    for (const { x, r, t } of outer) assert.ok(suitable(t, x, r), city + ' ' + t)
    const empty = plots.filter((p) => outside(p) && canBuild(p.x, p.r) && !occupant(m, p.x, p.r))
    assert.ok(empty.length > outer.length, city)
    for (const sign of [-1, 1]) {
      const side = outer.filter((p) => Math.sign(p.r) === sign)
      assert.ok(
        side.some((p) => plant(p.t)),
        city,
      )
      assert.ok(
        side.some((p) => p.t === 'home'),
        city,
      )
      assert.ok(
        side.some((p) => p.t === 'lane' && Math.abs(p.r) >= 17),
        city,
      )
    }
  }
})

test('名城扩建保留旧城可建地、地基高程和古迹坐标，旧版存档可继续读取', () => {
  for (const city of featured) {
    const previous = capitalSpec(city, 2)
    configure(previous)
    const old = Object.values(town())
    const foundations = plots.filter((p) => canBuild(p.x, p.r)).map(({ x, r }) => [x, r, grade(x, r)])
    const land = liveMap(previous)
    configure(land)
    const m = town()
    for (const [x, r, h] of foundations) {
      assert.ok(canBuild(x, r), city + ' ' + id(x, r))
      assert.equal(grade(x, r), h)
    }
    for (const p of old) {
      if (p.landmark) assert.equal(m[id(p.x, p.r)]?.landmark, p.landmark)
      for (const [x, r] of footprint(p)) assert.ok(canBuild(x, r))
    }
    const save = { land, plots: old }
    assert.deepEqual(readSlot({ getItem: () => JSON.stringify(save) }, slot(land)), save)
  }
})

test('南岸紫云楼保留临池视野，银锭桥两岸留有衔接的街道', () => {
  configure(capitalSpec('changan'))
  assert.equal(town()[id(12, 15)].landmark, 'ziyun')
  assert.ok(isPool(12, 14))
  configure(capitalSpec('shuntian'))
  const m = town()
  assert.ok(isPool(-6, -15))
  for (const r of [-14, -16]) assert.equal(m[id(-6, r)]?.t, 'lane')
})

test('景山中亭前保留低矮花圃，高阁退到两侧', () => {
  configure(capitalSpec('shuntian'))
  const m = town()
  for (const x of [-1, 0, 1]) {
    const { t } = m[id(x, -10)]
    assert.ok(['peony', 'chrysanthemum'].includes(t) && suitable(t, x, -10))
  }
  for (const x of [-3, 3]) assert.equal(m[id(x, -10)].t, 'hall')
})
