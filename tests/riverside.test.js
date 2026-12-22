import test from 'node:test'
import assert from 'node:assert/strict'
import { MARSH, configure, channels, biomes, hasRiver } from '../src/land.js'
import { suitable, inSeason, acclimate, fishingBank } from '../src/habitat.js'
import { town, edit, qualities, alignFishing, stats } from '../src/world.js'
import { styles } from '../src/neighbourhoods.js'
import { fill } from '../src/blocks.js'
import { LANTERN_STREET } from '../src/roads.js'
import { Ink, forget } from '../src/ink.js'
import { building } from '../src/craft.js'
import { illuminate, lightField } from '../src/night.js'

test.afterEach(() => configure({ kind: 0, seed: 0 }))

test('钓亭落在主街外侧浅水，主街、隔街宅地、桥头、河心和货栈栈桥都不可用', () => {
  for (const s of [-1, 1]) {
    const list = [1, 2, 3, 4].map((r) => ({ x: 5, r: r * s }))
    const result = fill({}, list, 'fishing', (m, p, t) => edit(m, p, t, 0))
    assert.equal(result.changed, 1)
    const p = result.next['5,' + s]
    assert.equal(p.t, 'fishing')
    const { yaw, reach, scale } = qualities(result.next, p).angling
    assert.equal(Math.cos(yaw), -s)
    assert.ok(scale * reach < 0.5 && scale * reach > 0.34)
    assert.ok(edit(result.next, list[0], 'auto').error)
    assert.ok(edit(result.next, list[2], 'dock').error)
    assert.ok(edit(edit({}, list[2], 'dock').next, list[0], 'fishing').error)
    assert.ok(edit(edit({}, list[0], 'auto').next, list[0], 'fishing').error)
    const changed = edit(result.next, p, 'fishing', 2).next
    assert.equal(changed['5,' + s].look, 2)
    assert.deepEqual(edit(changed, p, 'erase').next, {})
    for (const cell of [...list.slice(1), { x: 5, r: 0 }, { x: 0, r: s }, { x: 1, r: s }]) {
      assert.ok(edit({}, cell, 'fishing').error)
    }
  }
  configure({ kind: 0, seed: 43, hydro: 'inland' })
  assert.ok(!inSeason('fishing'))
  for (const r of [1, 2, 3]) assert.ok(edit({}, { x: 5, r }, 'fishing').error)
  assert.equal(acclimate('fishing', 5, 3), 'pavilion')
})

test('旧街钓亭优先搬到同侧空浅水，已占用或临桥则原位改作观景亭', () => {
  const m = {
    '3,3': { x: 3, r: 3, t: 'fishing', look: 2 },
    '5,-3': { x: 5, r: -3, t: 'fishing', look: 1 },
    '5,-1': { x: 5, r: -1, t: 'pier', level: 2 },
    '0,3': { x: 0, r: 3, t: 'fishing' },
  }
  const updated = alignFishing(m)
  assert.equal(m['3,3'].t, 'fishing')
  assert.deepEqual(updated['3,1'], { x: 3, r: 1, t: 'fishing', look: 2 })
  assert.equal(updated['3,3'], undefined)
  assert.equal(updated['5,-1'], m['5,-1'])
  assert.equal(updated['5,-3'].t, 'pavilion')
  assert.equal(updated['0,3'].t, 'pavilion')
  assert.equal(stats(m).people, stats(updated).people)
  assert.equal(alignFishing(updated), updated)
})

test('支流旁钓亭朝向水面，支流本身不占地块', () => {
  configure({ kind: MARSH, seed: 43, hydro: 'river', size: 2 })
  for (const side of [-1, 1])
    for (const c of channels(side)) {
      const r = 4 * side
      assert.equal(fishingBank(c, r), null)
      assert.equal(fishingBank(c, side), null)
      for (const dx of [-1, 1]) {
        const x = c + dx
        const map = edit({}, { x, r }, 'fishing').next
        const a = qualities(map, map[x + ',' + r]).angling
        assert.equal(Math.sin(a.yaw), -dx)
        assert.ok(a.reach > 0 && a.reach <= 1)
      }
    }
})

test('各类地图随机成城时只有河边能生成钓亭', () => {
  let count = 0
  for (const kind of biomes.keys())
    for (const hydro of ['inland', 'river']) {
      configure({ kind, hydro, size: 1, seed: 235 })
      for (const style of [undefined, ...Object.keys(styles)])
        for (const p of Object.values(town(102, style))) {
          if (p.t !== 'fishing') continue
          count++
          assert.ok(hasRiver() && suitable(p.t, p.x, p.r))
          if (Math.abs(p.r) !== 1) assert.ok(channels(Math.sign(p.r)).some((c) => Math.abs(c - p.x) === 1))
        }
    }
  assert.ok(count > 0)
})

test('三款钓亭的瓦顶、灯笼和曲面各有材质或法线', () => {
  const counts = new Set()
  for (let look = 0; look < 3; look++) {
    const b = new Ink()
    building(b, 'fishing', qualities({}, { x: 4, r: -1, t: 'fishing' }), true, 'capital', null, look)
    const model = b.build()
    const { position, normal, finish } = model.children[0].geometry.attributes
    assert.ok(position.array.every(Number.isFinite))
    assert.ok(normal.array.every(Number.isFinite))
    assert.equal(position.count, finish.count)
    assert.ok(finish.array.includes(3) && finish.array.includes(1))
    assert.equal(model.userData.lamps.length, 2)
    counts.add(position.count)
    forget(model)
  }
  assert.equal(counts.size, 3)
})

test('灯市街一格一灯，路边交错分布，直街及路口均不挤在一起', () => {
  for (const roads of [
    [null, 0, null, 0],
    [0, 0, null, 0],
  ]) {
    const lamps = [0, 1, 2, 3].map((x) => {
      const b = new Ink()
      const q = qualities({}, { x, r: 3, t: 'lane' })
      building(b, 'lane', { ...q, roads }, true, 'capital', null, LANTERN_STREET)
      assert.equal(b.watts.length, 1)
      assert.ok(b.watts[0] < 0.5 && b.wicks[1] < 0.45)
      return [b.wicks[0] + x, b.wicks[2]]
    })
    for (let i = 1; i < lamps.length; i++) {
      assert.ok(lamps[i][1] * lamps[i - 1][1] < 0)
      assert.ok(lamps[i][0] - lamps[i - 1][0] > 0.9)
    }
  }
})

test('相邻灯火叠加时记录最强光源的高度，全部拆除后不残留光斑', () => {
  const texture = lightField()
  const { data, width } = texture.image
  const center = (4 * (width + 1) * width) / 2
  illuminate(
    texture,
    [
      [0, 1, 0, 0.9],
      [0, 2, 0, 0.42],
    ],
    32,
  )
  assert.ok(data[center] > data[center + 2])
  assert.equal(data[center + 1], 32)
  assert.equal(data[0], 0)
  illuminate(texture, [], 32)
  assert.ok(!data.some(Boolean))
  texture.dispose()
})

test('支流岸地挖湖、叠山后钓亭选址和实际落笔一致，还原后恢复', async () => {
  const { terrainStroke } = await import('../src/earthworks.js')
  const { fishingSite } = await import('../src/world.js')
  for (const [kind, x] of [[2, -7], [9, -6]]) {
    const site = { x, r: 5 }
    const spec = { kind, seed: 1, size: 3, hydro: 'river' }
    for (const brush of ['lake', 'ridge']) {
      configure(spec)
      assert.ok(fishingSite({}, x, 5))
      for (const key of [brush, 'restore']) {
        const pen = terrainStroke({}, new Set(), key, 1)
        pen.add(site)
        configure(pen.finish().spec)
        const allowed = key === 'restore'
        assert.equal(fishingSite({}, x, 5), allowed)
        assert.equal(!!edit({}, site, 'fishing').next, allowed)
        assert.equal(!!fill({}, [site, { x: 0, r: 0 }], 'fishing', edit).next, allowed)
      }
    }
  }
})

test('货栈临桥或苏堤时保留街上漕运，风物志只在实有栈桥时写水上卸货', async () => {
  const { book, fieldNote } = await import('../src/world.js')
  const { plan } = await import('../src/blocks.js')
  const { capitalSpec } = await import('../src/capitals.js')
  const entry = book.find(([key]) => key === 'quay')[3]
  for (const [city, x] of [['kaifeng', 0], ['linan', -13]]) {
    configure(capitalSpec(city))
    const map = edit({}, { x, r: 3 }, 'dock').next
    assert.ok(stats(map).events.has('quay'))
    assert.match(fieldNote('quay', entry, plan(map)), /牛车/)
    const withPier = edit(map, { x: 5, r: 3 }, 'dock').next
    assert.equal(fieldNote('quay', entry, plan(withPier)), entry)
    assert.equal(fieldNote('fair', '早市', plan(map)), '早市')
  }
})
