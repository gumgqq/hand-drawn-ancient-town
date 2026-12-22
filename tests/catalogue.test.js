import test from 'node:test'
import assert from 'node:assert/strict'
import { catalogue } from '../src/world.js'
import { categories } from '../src/districts.js'
import { isBotanical } from '../src/looks.js'
import { lookCell } from '../src/icons.js'
import { biomes, configure, SNOW } from '../src/land.js'
import { inSeason } from '../src/habitat.js'

test.afterEach(() => configure({ kind: 0, seed: 0 }))

test('田园收纳田圃和设施，花木涵盖全部植物，湖石移入山水，各物件只出现一次', () => {
  assert.equal(catalogue.length, 77)
  assert.equal(new Set(catalogue).size, 77)
  assert.deepEqual(categories.田园, [
    'rice',
    'hedge',
    'lotus',
    'granary',
    'mill',
    'windmill',
    'well',
    'oilPress',
    'silkworm',
  ])
  assert.ok(categories.山水.includes('rock'))
  assert.equal(categories.花木.length, 19)
  assert.deepEqual(new Set(categories.花木), new Set(catalogue.filter(isBotanical)))
  for (const kind of biomes.keys()) {
    configure({ kind, seed: 51, hydro: 'river' })
    const visible = (items) => items.filter((t) => inSeason(t))
    assert.ok(visible(categories.花木).length)
    assert.ok(visible(categories.田园).includes('mill'))
    if (kind === SNOW) {
      assert.deepEqual(visible(categories.田园), [
        'granary',
        'mill',
        'windmill',
        'well',
        'oilPress',
        'silkworm',
      ])
      assert.deepEqual(visible(categories.花木), ['pine', 'cedar', 'plum'])
    }
  }
})

test('图录排序独立于模型图集，三款缩略图与雪岭专用古柏不串格', () => {
  const cells = catalogue.flatMap((t) => [0, 1, 2].map((v) => lookCell(t, v, 0)))
  assert.deepEqual(
    cells.sort((a, b) => a - b),
    Array.from({ length: catalogue.length * 3 }, (_, i) => i),
  )
  for (const [t, index] of Object.entries({
    fishing: 38,
    windmill: 39,
    rice: 43,
    pine: 47,
    rock: 50,
    cedar: 54,
    camellia: 61,
    loquat: 64,
  }))
    assert.equal(lookCell(t, 0, 0), 3 * index)
  assert.equal(lookCell('cedar', 2, SNOW), 231)
})
