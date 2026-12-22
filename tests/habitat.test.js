import assert from 'node:assert/strict'
import test from 'node:test'
import {
  biomes,
  channels,
  extent,
  plots,
  configure,
  peak,
  SNOW,
  MARSH,
  CLIFF,
  AUTUMN,
  CAPITAL,
  PORT,
} from '../src/land.js'
import { isPlanting, suitable, localPlant, inSeason, plantingAccent } from '../src/habitat.js'
import { town, edit, qualities, catalogue, id } from '../src/world.js'
import { range, fill } from '../src/blocks.js'
import { walker } from '../src/figures.js'
import { Ink, forget } from '../src/ink.js'
import { forms, isBotanical } from '../src/looks.js'
import { building } from '../src/craft.js'
test.afterEach(() => configure({ kind: 0, seed: 0 }))
test('十种地图在三档尺寸下随机成城和手动种植都遵守同一套适生规则', () => {
  const observed = new Set()
  for (const kind of biomes.keys())
    for (let size = 0; size < 3; size++)
      for (let seed = 1; seed <= 12; seed++) {
        configure({ kind, size, seed })
        const m = town(seed)
        for (const { x, r, t } of Object.values(m)) {
          assert.ok(suitable(t, x, r), [kind, size, seed, t, x, r].join(','))
          const accent = plantingAccent(t, x, r)
          if (accent) assert.ok(suitable(accent, x, r))
        }
        for (const { x, r } of plots) {
          if (peak(x, r)) continue
          const t = localPlant(x, r)
          assert.ok(isBotanical(t) && suitable(t, x, r), [kind, t, x, r].join(','))
          assert.equal(edit({}, { x, r }, 'trees').t, t)
        }
        if (size === 1 && seed === 3)
          for (const plant of catalogue.filter(isPlanting)) {
            const p = plots.find(({ x, r }) => !peak(x, r) && suitable(plant, x, r))
            if (p) {
              assert.ok(inSeason(plant))
              assert.equal(edit({}, p, plant, 2).next[id(p.x, p.r)].look, 2)
              observed.add(plant)
            }
          }
      }
  assert.deepEqual(observed, new Set(catalogue.filter(isPlanting)))
})
test('雪地、湿地、不同海拔与水岸的选择不同，升级也不能引入不适生树种', () => {
  const p = { x: 0, r: 3 }
  configure({ kind: SNOW, seed: 109, size: 2 })
  assert.deepEqual(catalogue.filter((t) => isPlanting(t) && inSeason(t)).sort(), ['cedar', 'pine', 'plum'])
  for (const t of ['banana', 'willow', 'peony', 'lotus', 'reeds', 'hedge', 'rice', 'peach'])
    assert.ok(edit({}, p, t).error)
  const old = edit({}, p, 'pine').next
  assert.equal(edit(old, p, 'auto').next['0,3'].t, 'pine')
  const saved = { '0,3': { ...p, t: 'banana', look: 2 } }
  assert.deepEqual(edit(saved, p, 'erase').next, {})
  assert.equal(saved['0,3'].look, 2)
  configure({ kind: MARSH, seed: 109, size: 2 })
  for (const t of ['banana', 'willow', 'lotus', 'reeds']) assert.equal(edit({}, p, t).t, t)
  assert.ok(edit({}, p, 'cedar').error)
  configure({ kind: CLIFF, seed: 109, size: 2 })
  assert.ok(edit({}, p, 'cedar').error)
  assert.equal(edit({}, { x: 0, r: -10 }, 'cedar').t, 'cedar')
  assert.ok(edit({}, { x: 0, r: -10 }, 'bamboo').error)
  configure({ kind: 0, seed: 109, size: 1 })
  const batch = fill({}, range({ x: 0, r: 3 }, { x: 1, r: 7 }), 'reeds', edit)
  assert.equal(batch.changed, 4)
  assert.ok(Object.values(batch.next).every((p) => Math.abs(p.r) <= 4))
  assert.ok(edit({}, { x: 1, r: 7 }, 'reeds').error.includes('临水'))
})
test('配景植物和街坊细节在不同地貌下均具备有效网格', () => {
  for (const kind of [0, 1, 2, 3, CAPITAL, CLIFF, PORT, SNOW, AUTUMN, MARSH]) {
    configure({ kind, seed: 44, size: 2 })
    for (const t of ['gallery', 'florist', 'court', 'academy', 'lane'])
      for (const r of [-10, 3]) {
        const p = { x: 0, r, t },
          q = qualities({ [id(p.x, p.r)]: p }, p)
        const b = new Ink(417)
        building(b, t, { ...q, books: true }, false, kind === SNOW ? 'snow' : 'capital', null, 2)
        assert.ok(b.v.length && b.v.every(Number.isFinite) && b.l.every(Number.isFinite))
        assert.equal(b.v.length, b.c.length)
      }
  }
  for (let i = 0; i < 16; i++) {
    const { body, legs, arms } = walker(i)
    assert.equal(legs.length, 2)
    assert.ok(arms.length >= 1)
    body.traverse((o) => {
      if (o.geometry) assert.ok(o.geometry.attributes.position.array.every(Number.isFinite))
    })
    forget(body)
  }
})

test('未积雪的山地使用高柏，雪岭才出现覆雪树冠', () => {
  const tree = (kind, style) => {
    configure({ kind, seed: 82 })
    const b = new Ink(44)
    building(b, 'cedar', {}, false, style, null, 2)
    return [forms('cedar')[2], Math.max(...b.v.filter((n, i) => i % 3 === 1))]
  }
  const [summer, h] = tree(CLIFF, 'mountain')
  const [winter, w] = tree(SNOW, 'snow')
  assert.equal(summer, '高柏')
  assert.equal(winter, '覆雪')
  assert.ok(h > w)
})

test('莲洲按真实水岸配植，湿地腹地和水廊不误用水生花木', () => {
  configure({ kind: MARSH, size: 2, hydro: 'river', seed: 37 })
  const wet = ['reeds', 'willow', 'lotus', 'narcissus']
  for (const t of wet) {
    assert.ok(edit({}, { x: 0, r: 7 }, t).error)
    for (const side of [-1, 1]) {
      for (const c of channels(side)) assert.equal(edit({}, { x: c - Math.sign(c), r: 5 * side }, t).t, t)
      assert.equal(edit({}, { x: 0, r: side * extent(0, side) }, t).t, t)
    }
  }
  assert.ok(!wet.includes(localPlant(0, 7)))
  assert.equal(plantingAccent('gallery', 0, 7), 'rock')
  assert.equal(plantingAccent('gallery', 0, 3), 'reeds')
  const batch = fill({}, range({ x: 0, r: 3 }, { x: 0, r: 8 }), 'reeds', edit)
  assert.deepEqual(Object.keys(batch.next), ['0,3', '0,4'])
  configure({ kind: 2, seed: 0, size: 2 })
  assert.deepEqual(channels(1), [])
  for (let x = -7; x <= 7; x++) assert.ok(!suitable('narcissus', x, 7))
})

test('无河街市不造稻田，村落保留梯田，随地栽植在高处仍选花木', () => {
  configure({ kind: 0, seed: 43, hydro: 'inland' })
  for (const t of ['rice', 'willow', 'reeds', 'narcissus', 'lotus']) assert.ok(!inSeason(t))
  assert.ok(!Object.values(town(25, 'hamlet')).some((p) => p.t === 'rice'))
  configure({ kind: 3, seed: 43, hydro: 'inland', size: 2 })
  assert.ok(!suitable('rice', 0, 0))
  assert.equal(edit({}, { x: 0, r: -16 }, 'rice').t, 'rice')
  assert.equal(edit({}, { x: 0, r: -16 }, 'trees').t, 'bamboo')
  for (const t of ['court', 'academy', 'florist']) assert.equal(plantingAccent(t, 0, -16), 'bamboo')
})

test('雪岭梅花止于山麓，未起坡的青山旧图隐藏需要坡地的选项', () => {
  configure({ kind: SNOW, seed: 52, size: 2 })
  assert.equal(edit({}, { x: 0, r: -6 }, 'plum').t, 'plum')
  assert.ok(edit({}, { x: 0, r: -8 }, 'plum').error)
  assert.equal(plantingAccent('florist', 0, -8), 'cedar')
  for (const seed of [0, 26]) {
    configure({ kind: 1, seed, size: 1 })
    for (const t of ['cedar', 'hedge']) {
      assert.equal(inSeason(t), !!seed)
      assert.equal(
        inSeason(t),
        plots.some(({ x, r }) => !peak(x, r) && suitable(t, x, r)),
      )
    }
  }
})
