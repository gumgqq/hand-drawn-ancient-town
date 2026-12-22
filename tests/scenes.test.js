import test from 'node:test'
import assert from 'node:assert/strict'
import { plots, configure, peak, bounds, biomes, sizes, CAPITAL, CLIFF, PORT, grade } from '../src/land.js'
import {
  catalogue,
  capacity,
  town,
  id,
  zAt,
  rowAt,
  edit,
  stats,
  qualities,
  book,
  occupant,
} from '../src/world.js'
import { isPier, canBuild, plan, range, fill } from '../src/blocks.js'
import { royalPath } from '../src/events.js'
import { additions } from '../src/districts.js'
import { Ink } from '../src/ink.js'
import { building } from '../src/craft.js'
import { terrain } from '../src/terrain.js'
import { forget } from '../src/ink.js'

test.afterEach(() => configure({ kind: 0, seed: 0 }))

test('十种地貌、新旧四档尺寸与 30 个种子各自可重现，扩建保留旧地块与巡城路线', () => {
  for (let kind = 0; kind < biomes.length; kind++) {
    for (let seed = 1; seed <= 30; seed++) {
      let smaller = [],
        count = 0
      for (let size = 0; size < sizes.length; size++) {
        configure({ kind, seed, size })
        assert.equal(bounds.x, bounds.r)
        assert.equal(bounds.width, bounds.depth)
        assert.equal(bounds.max - bounds.min + 1, [17, 25, 33, 50][size])
        assert.ok(capacity() > count)
        for (const p of smaller) assert.ok(canBuild(p.x, p.r))
        const m = town(seed)
        assert.deepEqual(m, town(seed))
        assert.ok(royalPath(m)?.length)
        for (const { x, r, t } of Object.values(m)) {
          assert.ok(t === 'pier' ? isPier(x, r) : canBuild(x, r))
          if (t === 'palace')
            for (const d of [-1, 1]) {
              assert.ok(canBuild(x + d, r))
              assert.equal(m[id(x + d, r)], undefined)
              assert.equal(occupant(m, x + d, r).t, 'palace')
            }
        }
        for (const { x, r } of plots) assert.equal(Math.round(rowAt(x, zAt(x, r))), r)
        smaller = plots.filter((p) => !peak(p.x, p.r))
        count = capacity()
      }
    }
  }
})

test('新旧城界在东西和南北方向等长，扩建后四角都能落屋', () => {
  for (const hydro of ['inland', 'river']) {
    let map = {}
    for (const size of sizes.keys()) {
      configure({ kind: CAPITAL, seed: 31, hydro, size })
      for (const sx of [-1, 1])
        for (const sr of [-1, 1]) {
          const x = sx < 0 ? bounds.min : bounds.max,
            r = sr < 0 ? bounds.min : bounds.max
          assert.ok(edit(map, { x: x + sx, r }, 'home').error)
          assert.ok(edit(map, { x, r: r + sr }, 'home').error)
          const result = edit(map, { x, r }, 'home')
          assert.equal(result.next[id(x, r)].t, 'home')
          map = result.next
        }
      assert.equal(Object.keys(map).length, (size + 1) * 4)
      assert.ok(Object.values(map).every((p) => canBuild(p.x, p.r)))
    }
  }
})

test('原地图可连续扩建两次，外围陆地、两岸水格支持连建、加层和拆分', () => {
  const m = town()
  assert.equal(capacity(), 220)
  configure({ kind: 0, seed: 0, size: 1 })
  assert.equal(capacity(), 532)
  configure({ kind: 0, seed: 0, size: 2 })
  assert.equal(capacity(), 972)
  assert.ok(Object.values(m).every(({ x, r }) => canBuild(x, r)))
  const a = range({ x: 12, r: 10 }, { x: 14, r: 12 })
  const built = fill(m, a, 'jade', edit).next
  const high = fill(built, a, 'jade', edit).next
  assert.equal(a.length, 9)
  assert.equal(plan(high).get('14,12').count, 18)
  const split = fill(
    high,
    a.filter((p) => p.x === 13),
    'erase',
    edit,
  ).next
  const halves = fill(
    split,
    a.filter((p) => p.x === 13),
    'erase',
    edit,
  ).next
  assert.equal(plan(halves).get('14,12').count, 6)
  for (const s of [-1, 1]) assert.equal(edit(m, { x: 16, r: s }, 'auto').t, 'pier')
  assert.ok(edit(m, { x: 17, r: 3 }, 'auto').error)
  assert.ok(edit(m, { x: 0, r: 17 }, 'auto').error)
})

test('京城有中轴与双楼，山城有高台、山寺，港口有灯塔与船坞', () => {
  for (const [kind, features] of [
    [CAPITAL, ['bell', 'drum', 'arch', 'academy', 'library']],
    [CLIFF, ['lodge', 'temple', 'hedge', 'mill']],
    [PORT, ['beacon', 'customs', 'fish', 'shipyard']],
  ]) {
    configure({ kind, size: 2, seed: 89 })
    const m = town(89),
      names = Object.values(m).map((p) => p.t)
    for (const t of features) assert.ok(names.includes(t), t)
    if (kind === CAPITAL) {
      assert.equal(plots.length, 924)
      assert.equal(capacity(), 984)
      assert.equal(m['0,-15'].t, 'palace')
      assert.equal(m['0,-11'].t, 'gate')
    }
    if (kind === CLIFF) assert.ok(grade(0, -bounds.r) > 2)
    const geometry = terrain()
    for (const o of geometry.children) assert.ok(o.geometry.attributes.position.array.every(Number.isFinite))
    forget(geometry)
  }
})

test('55 种新增建筑和地块昼夜可绘制、可建可拆，图鉴及相邻田埂正确', () => {
  assert.equal(new Set(catalogue).size, 77)
  const p = { x: 3, r: 3 }
  for (const t of Object.keys(additions)) {
    configure({
      kind: t === 'cedar' ? 7 : t === 'banana' ? 9 : ['loquat', 'narcissus', 'camellia'].includes(t) ? 2 : 0,
      seed: 0,
    })
    const lot = t === 'fishing' ? { x: 3, r: 1 } : p
    const m = edit({}, lot, t).next
    const plot = m[id(lot.x, lot.r)]
    assert.equal(plot.t, t)
    for (const night of [true, false]) {
      const b = new Ink()
      building(b, t, qualities(m, plot), night)
      assert.ok(b.v.length && b.v.every(Number.isFinite), t)
      assert.equal(b.v.length, b.c.length)
    }
    assert.deepEqual(edit(m, lot, 'erase').next, {})
  }
  for (const t of ['rice', 'lotus', 'hedge']) {
    configure({ kind: t === 'lotus' ? CAPITAL : 0, seed: 0 })
    const area = range({ x: 3, r: 3 }, { x: 5, r: 5 })
    const m = fill({}, area, t, edit).next
    assert.ok(qualities(m, m['4,4']).edges.every(Boolean))
    assert.equal(stats(m).count, 0)
    assert.equal(stats(m).events.size, 0)
  }
  assert.equal(book.length, 9)
  for (const [t, u, k] of [
    ['academy', 'library', 'books'],
    ['temple', 'pine', 'mist'],
    ['customs', 'fish', 'landing'],
  ]) {
    const left = edit({}, p, t).next
    assert.ok(!stats(left).events.has(k))
    assert.ok(stats(edit(left, { x: 4, r: 3 }, u).next).events.has(k))
  }
})
