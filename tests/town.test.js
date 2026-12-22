import test from 'node:test'
import assert from 'node:assert/strict'
import { town, valid, edit, plots, zAt, rowAt, id, stats, book, types } from '../src/world.js'
import { Ink } from '../src/ink.js'
import { building } from '../src/craft.js'
import { bridgePoint } from '../src/terrain.js'

test('全部 192 个宅基地有独立的地面坐标，河道和街巷不占用', () => {
  assert.equal(plots.length, 192)
  for (let { x, r } of plots) {
    assert.equal(Math.round(rowAt(x, zAt(x, r))), r)
    assert.equal(edit({}, { x, r }, 'home').next[id(x, r)].t, 'home')
  }
  for (let r = -2; r <= 2; r++) assert.ok(edit({}, { x: 0, r }, 'home').error)
})
test('初始及随机城镇都能继续建造', () => {
  for (let i = 0; i < 60; i++) {
    const all = Object.values(town(i))
    assert.ok(all.length > 0 && all.length < plots.length)
    assert.ok(all.every((p) => (p.t === 'pier' ? isPier(p.x, p.r) : valid(p.x, p.r)) && types[p.t]))
  }
  assert.deepEqual(town(10), town(10))
  assert.notDeepEqual(town(10), town(11))
})
test('连续扩建不改变旧布局，移除后人口回落', () => {
  const p = { x: 0, r: -4 },
    k = id(0, -4),
    m = edit({}, p, 'home').next
  const newer = edit(m, p, 'home').next,
    later = edit(newer, p, 'home').next
  assert.equal(m[k].t, 'home')
  assert.equal(newer[k].level, 2)
  assert.equal(later[k].level, 3)
  assert.ok(stats(m).people < stats(later).people)
  const top = edit(later, p, 'home').next
  assert.ok(edit(top, p, 'home').error)
  assert.equal(height(edit(later, p, 'erase').next[k]), 2)
  assert.equal(stats(edit(m, p, 'erase').next).people, 0)
})
test('城中风物的相邻判定随地块变化', () => {
  const pairs = [
    ['dock'],
    ['fruit', 'bun'],
    ['court', 'peach'],
    ['tea', 'willow'],
    ['stage', 'fruit'],
    ['tower', 'pine'],
  ]
  pairs.forEach(([a, b], i) => {
    const m = edit({}, { x: 3, r: -3 }, a).next
    if (b) assert.equal(stats(m).events.size, 0)
    else assert.equal(stats(edit({}, { x: 3, r: 4 }, a).next).events.size, 0)
    const pair = b ? edit(m, { x: 4, r: -3 }, b).next : m
    assert.ok(stats(pair).events.has(book[i][0]))
    assert.equal(stats(edit(pair, { x: 3, r: -3 }, 'erase').next).events.size, 0)
  })
})
test('所有营造物件都有可绘制的三维几何，虹桥连接河街', () => {
  for (let t in types) {
    const b = new Ink()
    building(b, t, {}, false)
    assert.ok(b.v.length > 0 && b.v.every(Number.isFinite), t)
    assert.equal(b.v.length, b.c.length)
    assert.equal(b.l.length, b.i.length)
  }
  for (let k of [0, 1]) {
    const [x, , z] = bridgePoint(k)
    assert.ok(Math.abs(Math.abs(rowAt(x, z)) - 2.1) < 0.02)
  }
})

import { plan, range, fill, height, isPier } from '../src/blocks.js'
import { configure, peak, extent, grade, field, inlet, vernacular } from '../src/land.js'
import { royalPath, locate, Events, streetRoutes } from '../src/events.js'
import { blockHouse } from '../src/craft.js'
test('六格相连合建、原处加层、移除一列分成两栋', () => {
  const area = range({ x: -1, r: 3 }, { x: 1, r: 4 })
  const initial = fill({}, area, 'auto', edit).next
  const tall = fill(initial, area, 'auto', edit).next
  assert.equal(stats(initial).count, 1)
  assert.equal(plan(initial).get('0,3').bays.length, 1)
  const g = plan(tall).get('1,4')
  assert.equal(g.name, '临河客栈')
  assert.equal(g.bays[0].w, 3)
  assert.equal(g.bays[0].d, 2)
  const ink = new Ink()
  blockHouse(ink, g, tall[g.key], false)
  assert.ok(ink.v.length > 0 && ink.v.every(Number.isFinite))
  const col = area.filter((p) => !p.x)
  const lower = fill(tall, col, 'erase', edit).next
  assert.equal(stats(lower).count, 1)
  const halves = fill(lower, col, 'erase', edit).next
  assert.equal(stats(halves).count, 2)
  assert.equal(Object.keys(halves).length, 4)
  assert.equal(plan(tall).get('0,3').count, 12)
})
test('斜角分开，折翼和中空院落保留空格', () => {
  let m = edit({}, { x: 0, r: 3 }, 'home').next
  m = edit(m, { x: 1, r: 4 }, 'home').next
  assert.equal(stats(m).count, 2)
  m = fill(
    {},
    range({ x: -1, r: 3 }, { x: 1, r: 5 }).filter((p) => p.x !== 0 || p.r !== 4),
    'auto',
    edit,
  ).next
  const group = plan(m).get('0,3')
  assert.equal(group.cells.length, 8)
  assert.equal(stats(m).count, 1)
  assert.equal(
    group.bays.reduce((sum, b) => sum + b.w * b.d, 0),
    8,
  )
})
test('水面木埠可叠成引航塔，中心航道留空', () => {
  const p = { x: 4, r: 1 }
  let m = edit({}, p, 'auto').next
  assert.equal(m['4,1'].t, 'pier')
  for (let i = 1; i <= 4; i++) m = edit(m, p, 'auto').next
  assert.equal(plan(m).get('4,1').name, '引航灯塔')
  assert.ok(edit({}, { x: 0, r: 1 }, 'auto').error)
  assert.ok(edit({}, { x: 3, r: 0 }, 'auto').error)
})
test('三格皇宫避免占用和越界，可点侧翼移除', () => {
  const m = edit({}, { x: 1, r: 6 }, 'palace').next
  assert.ok(edit(m, { x: 2, r: 6 }, 'home').error)
  assert.ok(edit(m, { x: 6, r: 6 }, 'palace').next)
  assert.ok(edit(m, { x: 6, r: 8 }, 'palace').error)
  assert.deepEqual(edit(m, { x: 0, r: 6 }, 'erase').next, {})
})
test('地貌按种子重现，随机生成的 160 座城都能巡城，地基贴合有效地块', () => {
  try {
    for (let kind = 0; kind < 4; kind++)
      for (let seed = 1; seed <= 40; seed++) {
        configure({ kind, seed })
        const m = town(seed)
        assert.deepEqual(m, town(seed))
        assert.ok(
          Object.values(m).every(
            ({ x, r, t }) => (valid(x, r) && !peak(x, r)) || (t === 'fishing' && isPier(x, r)),
          ),
        )
        for (let p of plots)
          if (valid(p.x, p.r)) {
            assert.equal(Math.round(rowAt(p.x, zAt(p.x, p.r))), p.r)
            assert.ok(grade(p.x, p.r) >= 0)
          }
        const path = royalPath(m)
        assert.ok(path)
        assert.ok(path.every((p) => p.v.every(Number.isFinite)))
        assert.ok(path.some((p) => Math.abs(p.v[0]) < 0.01 && p.v[1] > 0.63))
        if (kind === 2) for (let s of [-1, 1]) assert.equal(extent(inlet(s), s), 0)
        if (kind === 3) assert.ok(plots.some((p) => field(p.x, p.r)))
      }
  } finally {
    configure({ kind: 0, seed: 0 })
  }
})
test('仪仗由宫门过桥往返，失去城门后停止。天灯只在灯夜成群间歇出现', () => {
  const m = town(),
    e = new Events(() => 0.5)
  e.set(m, 0)
  e.update(1)
  assert.equal(e.lights.length, 0)
  e.set(m, 2)
  e.update(3)
  e.update(8)
  assert.ok(e.lights.length >= 16)
  e.update(23)
  assert.equal(e.lights.length, 0)
  e.update(38)
  e.update(43)
  assert.ok(e.lights.length >= 16)
  const end = e.path.at(-1).d
  assert.deepEqual(locate(e.path, 0).x, locate(e.path, end * 2).x)
  assert.ok(e.travel != null)
  e.set(m, 0)
  e.update(44)
  assert.equal(e.lights.length, 0)
  e.set(edit(m, { x: 1, r: -4 }, 'erase').next, 0)
  assert.equal(e.travel, null)
  assert.equal(e.path, null)
})

test('四种彩瓦按色合建，异色换瓦拆分，同色加层，自动加层保留瓦色', () => {
  for (const shade of ['jade', 'vermilion', 'ink', 'ochre']) {
    const other = shade === 'ink' ? 'ochre' : 'ink'
    const p = { x: 1, r: 4 }
    const m = fill({}, range({ x: 0, r: 4 }, { x: 2, r: 4 }), shade, edit).next
    assert.equal(stats(m).count, 1)
    const n = edit(m, p, shade).next
    assert.equal(n['1,4'].level, 2)
    const split = edit(n, p, other).next
    assert.equal(stats(split).count, 3)
    assert.equal(split['1,4'].level, 2)
    assert.equal(edit(split, p, 'auto').next['1,4'].shade, other)
    const joined = edit(split, p, shade).next
    assert.equal(stats(joined).count, 1)
    assert.deepEqual(joined, n)
    assert.notEqual(plan(m).get('1,4').stamp, plan(n).get('1,4').stamp)
    const pier = edit({}, { x: 2, r: 1 }, shade).next
    assert.equal(pier['2,1'].shade, shade)
    assert.equal(edit(pier, { x: 2, r: 1 }, 'auto').next['2,1'].level, 1)
  }
})
test('石街不计入屋舍，门面朝街，拆路恢复住宅，街巷连通后街坊和仪仗都能行走', () => {
  const homes = fill({}, range({ x: 0, r: 4 }, { x: 0, r: 5 }), 'jade', edit).next
  const paved = fill(homes, range({ x: 1, r: 4 }, { x: 1, r: 5 }), 'lane', edit).next
  const group = plan(paved).get('0,4')
  assert.equal(group.name, '连排商铺')
  assert.equal(group.bays[0].front, 1)
  const ink = new Ink()
  blockHouse(ink, group, paved[group.key], false)
  assert.ok(ink.v.length > 0 && ink.v.every(Number.isFinite))
  assert.equal(stats(paved).count, stats(homes).count)
  assert.equal(streetRoutes(paved).length, 0)
  const path = streetRoutes(edit(paved, { x: 1, r: 3 }, 'lane').next)[0]
  assert.equal(path.length, 4)
  assert.equal(locate(path, path.at(-1).d).x, 1)
  const clear = fill(paved, range({ x: 1, r: 4 }, { x: 1, r: 5 }), 'erase', edit).next
  assert.equal(plan(clear).get('0,4').shop, false)
  const court = edit(edit(town(), { x: 1, r: -5 }, 'lane').next, { x: 1, r: -3 }, 'lane').next
  assert.ok(royalPath(court))
})
test('花木工具随河岸和当地地貌选择树种', () => {
  try {
    for (const [kind, tree] of ['peach', 'pine', 'elm', 'bamboo'].entries()) {
      configure({ kind, seed: 5 })
      assert.equal(edit({}, { x: 0, r: 3 }, 'trees').t, 'willow')
      assert.equal(edit({}, { x: 0, r: 4 }, 'trees').t, tree)
    }
  } finally {
    configure({ kind: 0, seed: 0 })
  }
})
