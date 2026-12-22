import assert from 'node:assert/strict'
import test from 'node:test'
import { fill, plan } from '../src/blocks.js'
import { plantChoices, suitable } from '../src/habitat.js'
import { biomes, configure, plots, peak } from '../src/land.js'
import { form } from '../src/looks.js'
import { sitePreview } from '../src/selection.js'
import { edit, id } from '../src/world.js'

test.afterEach(() => configure({ kind: 0, seed: 0 }))

test('反复点同一格遍历当地适生花木，单一种类换样，点另一种花木可直接替换', () => {
  for (const kind of biomes.keys()) {
    configure({ kind, seed: 77, size: 3, hydro: 'river' })
    for (const [i, p] of plots.entries()) {
      if (i % 97 || peak(p.x, p.r)) continue
      const choices = plantChoices(p.x, p.r)
      const cell = id(p.x, p.r)
      let m = {}
      for (const t of [...choices, choices[0]]) {
        const res = edit(m, p, 'trees')
        assert.equal(res.t, t)
        assert.ok(suitable(t, p.x, p.r))
        if (m[cell]?.t === t) assert.notEqual(form(m[cell]), form(res.next[cell]))
        m = res.next
      }
      const last = choices.at(-1)
      if (last !== choices[0]) {
        const manual = edit(m, p, last, 2)
        assert.deepEqual(manual.next[cell], { ...p, t: last, look: 2 })
        assert.equal(m[cell].t, choices[0])
        for (const tool of ['restyle', 'auto', last]) {
          assert.deepEqual(edit(manual.next, p, tool).next[cell], { ...p, t: last, look: 0 })
        }
      }
    }
  }
})

test('茶坊近柳、塔旁栽松、书院栽竹，缺水时拒绝覆盖原株', () => {
  configure({ kind: 0, seed: 56, size: 3 })
  for (const [t, target] of [
    ['tea', 'willow'],
    ['tower', 'pine'],
    ['academy', 'bamboo'],
    ['court', 'peach'],
  ]) {
    const p = { x: 2, r: 3 }
    const m = edit({}, p, t).next
    assert.equal(edit(m, { x: 3, r: 3 }, 'trees').t, target)
    assert.ok(edit(m, p, 'trees').error)
  }
  const p = { x: 5, r: 8 }
  const planted = edit({ '4,8': { x: 4, r: 8, t: 'tea' } }, p, 'trees')
  assert.notEqual(planted.t, 'willow')
  assert.match(edit(planted.next, p, 'willow', 0).error, /临水/)
  assert.equal(Object.keys(planted.next).length, 2)
})

test('连种先补空格，栽满后只轮换花木，批量预览和结果一致', () => {
  configure({ kind: 0, seed: 433, size: 3 })
  const cells = Array.from({ length: 8 }, (_, i) => ({ x: i, r: 3 }))
  let m = {}
  for (const [i, t] of ['home', 'lane', 'rice', 'tea', 'peach'].entries()) m = edit(m, cells[i], t).next
  const first = fill(m, cells, 'trees', edit)
  assert.equal(first.changed, 3)
  assert.equal(first.next['4,3'], m['4,3'])
  const displayed = sitePreview(first.next, cells, 'trees')
  const second = fill(first.next, cells, 'trees', edit)
  assert.equal(second.changed, 4)
  assert.deepEqual(
    displayed,
    cells.slice(4).map((p) => second.next[id(p.x, p.r)]),
  )
  for (let x = 0; x < 8; x++) {
    const k = id(x, 3)
    if (x < 4) assert.equal(second.next[k], m[k])
    else assert.notEqual(second.next[k].t, first.next[k].t)
  }
})

test('单格临街营建按邻铺配对，保留普通民居、同色连建、加层和手选样式', () => {
  configure({ kind: 0, seed: 66, size: 3 })
  const p = { x: 2, r: 3 }
  for (const [t, target] of [
    ['stage', 'bun'],
    ['post', 'inn'],
    ['library', 'bookshop'],
    ['academy', 'library'],
  ]) {
    const m = edit({}, { x: 1, r: 3 }, t).next
    const first = edit(m, p, 'auto')
    assert.equal(first.t, target)
    assert.equal(edit(first.next, { x: 0, r: 3 }, 'auto').t, 'home')
    assert.equal(edit(m, p, 'jade').next['2,3'].shade, 'jade')
    assert.equal(edit(m, p, 'home', 2).next['2,3'].look, 2)
    const row = fill(m, [p, { x: 3, r: 3 }], 'auto', edit).next
    assert.equal(plan(row).get('2,3').cells.length, 2)
    assert.equal(edit(row, p, 'auto').next['2,3'].level, 2)
    assert.equal(edit({ ...m, '3,3': row['3,3'] }, p, 'auto').t, 'home')
  }
  const back = edit({}, { x: 2, r: 7 }, 'library').next
  assert.equal(edit(back, { x: 3, r: 7 }, 'auto').t, 'home')
  const lane = edit(back, { x: 3, r: 8 }, 'lane').next
  assert.equal(edit(lane, { x: 3, r: 7 }, 'auto').t, 'bookshop')
})
