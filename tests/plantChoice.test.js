import assert from 'node:assert/strict'
import test from 'node:test'
import { capitalSpec } from '../src/capitals.js'
import { terrainStroke } from '../src/earthworks.js'
import { categories } from '../src/districts.js'
import {
  bankSite,
  habitatHint,
  inSeason,
  localPlant,
  needsPool,
  plantChoices,
  suitable,
} from '../src/habitat.js'
import { biomes, configure, isPool, MARSH, peak, plots, SNOW } from '../src/land.js'

test.afterEach(() => configure({ kind: 0, seed: 0 }))

test('十类地貌可自动抽到全部十九种花木，每格候选恰为当地适生花木，排除田园作物', () => {
  const observed = new Set()
  for (const kind of biomes.keys()) {
    configure({ kind, seed: 43, size: 3, hydro: 'river' })
    for (const [i, { x, r }] of plots.entries()) {
      if (peak(x, r)) continue
      const t = localPlant(x, r)
      assert.ok(suitable(t, x, r))
      observed.add(t)
      if (i % 29) continue
      const choices = plantChoices(x, r)
      assert.equal(choices[0], t)
      const expected = categories.花木.filter((p) => suitable(p, x, r))
      assert.deepEqual(choices.sort(), expected.sort())
    }
  }
  assert.deepEqual(observed, new Set(categories.花木))
})

test('林丛相邻而有变化，切换地貌再读回时按地形种子重现', () => {
  const sample = (seed) => {
    configure({ kind: 0, seed, size: 3, hydro: 'inland' })
    return Array.from({ length: 36 }, (_, i) => localPlant(i - 18, 7))
  }
  const first = sample(158)
  assert.ok(first.some((t, i) => t === first[i + 1]))
  assert.ok(new Set(first).size >= 5)
  assert.notDeepEqual(first, sample(161))
  assert.deepEqual(first, sample(158))
})

test('无河地图挖湖后只在相邻低岸开放水生植物，填湖后收回，钓亭和汴河稻田不随湖开放', () => {
  configure({ kind: 0, seed: 2, size: 3, hydro: 'inland' })
  const stroke = (brush) => {
    const pen = terrainStroke({}, new Set(), brush)
    pen.add({ x: 3, r: 7 })
    configure(pen.finish().spec)
  }
  assert.ok(!inSeason('willow'))
  stroke('lake')
  assert.ok(isPool(3, 7))
  assert.ok(habitatHint('willow').includes('湖岸'))
  for (const t of ['willow', 'reeds']) {
    assert.ok(inSeason(t))
    for (const [x, r] of [
      [2, 7],
      [4, 7],
      [3, 6],
      [3, 8],
    ])
      assert.ok(plantChoices(x, r).includes(t))
    assert.ok(!suitable(t, 4, 8) && !suitable(t, 3, 5))
  }
  assert.ok(!bankSite(3, 7))
  assert.deepEqual(plantChoices(3, 7), [])
  for (const t of ['rice', 'fishing']) assert.ok(!inSeason(t) && !suitable(t, 3, 6))
  stroke('restore')
  assert.ok(!inSeason('willow') && !bankSite(3, 6))
  assert.ok(needsPool('willow', 3, 6))
})

test('长安曲江池、京师什刹海和临安钱塘江均按水格识别岸边，水面与主街不栽树', () => {
  for (const [city, x, r] of [
    ['changan', 8, 13],
    ['shuntian', -6, -16],
    ['linan', 8, 13],
  ]) {
    configure(capitalSpec(city))
    assert.ok(isPool(x, r + 1), city)
    assert.ok(bankSite(x, r) && plantChoices(x, r).includes('willow'), city)
    assert.deepEqual(plantChoices(x, r + 1), [])
    assert.deepEqual(plantChoices(x, 2), [])
    assert.ok(!suitable('fishing', x, r))
  }
})

test('抬高湖岸仍有乡土花木可选，水仙和垂柳按各自海拔退出，山峰不开放栽植', () => {
  for (const kind of biomes.keys()) {
    configure({ kind, seed: 32, size: 3, terrain: { '0,7': 48, '0,8': -1, '0,9': -3 } })
    const choices = plantChoices(0, 7)
    assert.ok(choices.length)
    for (const t of ['willow', 'reeds', 'narcissus', 'banana', 'loquat']) assert.ok(!choices.includes(t))
    if (kind === 2 || kind === MARSH) assert.equal(localPlant(0, 7), 'bamboo')
    if (kind === SNOW) assert.deepEqual(choices.sort(), ['cedar', 'pine'])
    assert.deepEqual(plantChoices(0, 9), [])
    assert.ok(categories.花木.includes(localPlant(0, 9)))
  }
  configure({ kind: 2, seed: 45, size: 3, terrain: { '0,7': 5, '0,8': -1 } })
  assert.ok(suitable('willow', 0, 7) && !suitable('narcissus', 0, 7))
})
