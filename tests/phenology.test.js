import assert from 'node:assert/strict'
import test from 'node:test'
import { SkyCycle } from '../src/flow.js'
import { configure, SNOW, CLIFF } from '../src/land.js'
import { building } from '../src/craft.js'
import { Ink, forget } from '../src/ink.js'
import { optionsFor } from '../src/tales.js'
import {
  advanceFlowers,
  dateLabel,
  flowers,
  flowerStage,
  plantWindow,
  opening,
  yearDay,
  quarters,
  seasonPosition,
} from '../src/phenology.js'

test.afterEach(() => configure({ kind: 0, seed: 0 }))
function draw(t, v = 0, x = 0, r = -3, accent) {
  const b = new Ink(2329 * (x + 13) + r * 401)
  b.site = { x, r, t }
  building(b, t, { accent }, false, 'capital', null, v)
  return b.build(false, true, 2)
}
test('花历覆盖不重复的365日，跨年连续，手选日期、暂停流转和重新读档不重置花况', () => {
  const dates = new Set()
  for (const [season, [first, length]] of Object.entries(quarters)) {
    for (let n = 0; n < length; n++) {
      const d = (first + n) % 365
      const cycle = new SkyCycle({ climate: { season }, flowerDay: d }, () => 0.2)
      assert.ok(Math.abs(cycle.day(season) - d) < 1e-6, season + d)
      dates.add(dateLabel(d))
    }
  }
  assert.equal(dates.size, 365)
  assert.equal(dateLabel(364), '12月31日')
  assert.equal(dateLabel(0), '1月1日')
  assert.equal(dateLabel(58), '2月28日')
  const climate = { season: 'winter', weather: 'sunny' }
  const c = new SkyCycle({ climate, flowerDay: 364, auto: { season: false } }, () => 0.5)
  c.step(35, climate, 0)
  assert.equal(c.day('winter'), 364)
  c.enable('season', true, 0)
  c.step(c.seasonLength / 90, climate, 0)
  assert.equal(c.day('winter'), 0)
  assert.ok(Math.abs(opening(364.99, 345, 40) - opening(0, 345, 40)) < 0.001)
  for (const d of [null, -1e6, NaN, 75]) assert.equal(yearDay('winter', seasonPosition('winter', d)), 35)
})
test('地形、海拔与株间差异使同种错峰，换城界不改变原来的花期', () => {
  configure({ seed: 42, kind: 0 })
  const original = plantWindow('plum', 0, -6)
  assert.notEqual(plantWindow('plum', 1, -6).peak, original.peak)
  configure({ seed: 42, kind: 0, size: 2 })
  assert.deepEqual(plantWindow('plum', 0, -6), original)
  configure({ seed: 42, kind: SNOW })
  assert.ok(plantWindow('plum', 0, -6).peak > original.peak + 14)
  configure({ seed: 42, kind: CLIFF, size: 2 })
  assert.ok(plantWindow('plum', 0, -11).peak > plantWindow('plum', 0, -3).peak)
})
test('十六类花木和田圃三种造型的花、穗和枝叶分离，非花款保留原样', () => {
  assert.equal(Object.keys(flowers).length, 16)
  for (const [t, [peak]] of Object.entries(flowers))
    for (let v = 0; v < 3; v++) {
      const o = draw(t, v)
      const g = o.userData.garden
      if ((t === 'lotus' && v === 2) || (['banana', 'hedge'].includes(t) && v !== 2)) {
        assert.equal(g, undefined)
        forget(o)
        continue
      }
      assert.ok(g, t)
      const full = g.parts.filter((s) => s.part === 'bloom')
      assert.ok(full.length, t)
      advanceFlowers(o, peak)
      assert.ok(
        full.some((s) => s.scale > 0.5),
        t + v,
      )
      advanceFlowers(o, (peak + 182) % 365)
      assert.ok(
        full.every((s) => s.scale === 0),
        t + v,
      )
      for (const attr of g.buffers) assert.ok(attr.array.every(Number.isFinite))
      const versions = g.buffers.map((a) => a.version)
      advanceFlowers(o, (peak + 182) % 365)
      assert.deepEqual(
        g.buffers.map((a) => a.version),
        versions,
      )
      forget(o)
    }
})
test('桃花同株分批开放，花后展叶，墨线与花瓣同步，手动跳季可以中途改选', () => {
  configure({ kind: 0, seed: 4 })
  const o = draw('peach', 0, -2)
  const g = o.userData.garden
  const peak = plantWindow('peach', -2, -3).peak
  const bloom = g.parts.find((s) => s.part === 'bloom' && s.ink)
  const stem = g.buffers[0].array.slice(0, g.parts[0].first)
  advanceFlowers(o, peak - 8)
  const stages = new Set(g.parts.filter((s) => s.part === 'bloom').map((s) => s.scale))
  assert.ok(stages.size > 5)
  advanceFlowers(o, peak)
  assert.equal(flowerStage(g, peak), '盛花')
  const initial = bloom.scale
  advanceFlowers(o, 191, {}, 0.5)
  assert.equal(bloom.scale, initial / 2)
  advanceFlowers(o, peak, {}, 0)
  assert.equal(bloom.scale, initial / 2)
  advanceFlowers(o, 191)
  assert.ok(g.parts.every((s) => (s.part === 'leaves' ? s.scale === 1 : s.scale === 0)))
  for (const [i, n] of g.buffers[1].array.slice(bloom.line, bloom.last).entries())
    assert.ok(Math.abs(n - bloom.anchor[i % 3]) < 1e-6)
  assert.deepEqual(g.buffers[0].array.slice(0, g.parts[0].first), stem)
  for (let i = 0; i < 365; i += 2) advanceFlowers(o, i)
  for (const attr of g.buffers) assert.ok(attr.updateRanges.length <= 1)
  forget(o)
})
test('枇杷冬花夏果，花铺沿用花历，彩蝶只选择当天开花的植株', () => {
  const loquat = draw('loquat', 1)
  const g = loquat.userData.garden
  advanceFlowers(loquat, 335)
  assert.equal(flowerStage(g, 335), '盛花')
  assert.ok(g.parts.filter((s) => s.part === 'fruit').every((s) => s.scale === 0))
  advanceFlowers(loquat, 151)
  assert.equal(flowerStage(g, 151), '挂果')
  assert.ok(g.parts.filter((s) => s.part === 'bloom').every((s) => s.scale === 0))
  const shop = draw('florist', 1, 1, -3, 'peony')
  const m = { '1,-3': { x: 1, r: -3, t: 'florist' } }
  const sites = (day) =>
    optionsFor(m, 0, { season: 'spring', weather: 'sunny' }, () =>
      ['初开', '盛花'].includes(flowerStage(shop.userData.garden, day)),
    )
  assert.ok(sites(106).has('butterfly'))
  assert.ok(!sites(149).has('butterfly'))
  forget(shop)
  forget(loquat)
})
