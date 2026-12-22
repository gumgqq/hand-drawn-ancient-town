import test from 'node:test'
import assert from 'node:assert/strict'
import { edit, footprint, id, qualities, stats, town } from '../src/world.js'
import { configure, SNOW } from '../src/land.js'
import { readSlot } from '../src/archive.js'
import { capitalSpec, featured, slot } from '../src/capitals.js'
import { fill, range } from '../src/blocks.js'
import { form, forms } from '../src/looks.js'
import { streetside } from '../src/shops.js'
import { categories } from '../src/districts.js'
import { Carpentry } from '../src/construction.js'
import { building } from '../src/craft.js'
import { forget, relight } from '../src/ink.js'
import { optionsFor } from '../src/tales.js'
import { venues } from '../src/residents.js'

const map = { kind: 0, seed: 0, size: 3 }
const keys = Object.keys(streetside)
test.beforeEach(() => configure(map))
test.afterEach(() => configure({ kind: 0, seed: 0 }))

test('市井、百业与田园各有对应的新建筑，三十六款可独立建造、换样、拆除并按原款读档', () => {
  const plots = []
  let people = 0
  assert.deepEqual(
    ['市井', '百业', '田园'].map((tab) => categories[tab].filter((t) => keys.includes(t)).length),
    [6, 3, 3],
  )
  for (const [i, t] of keys.entries()) {
    const [, count, names] = streetside[t]
    assert.deepEqual(forms(t), names)
    assert.ok(
      Object.values(venues).some((places) => places.includes(t)),
      t,
    )
    for (const look of [0, 1, 2]) {
      const p = { x: i - 6, r: look + 4 },
        key = id(p.x, p.r)
      const m = edit({}, p, t, look).next
      assert.deepEqual(m[key], { ...p, t, look })
      assert.deepEqual(footprint(m[key]), [[p.x, p.r]])
      let n = m
      for (let j = 1; j <= 3; j++) {
        n = edit(n, p, 'restyle').next
        assert.equal(form(n[key]), (look + j) % 3)
        assert.equal(stats(n).people, count)
      }
      assert.deepEqual(n, m)
      assert.deepEqual(edit(n, p, 'erase').next, {})
      plots.push(m[key])
      people += count
    }
  }
  const data = { land: map, plots }
  const saved = readSlot({ getItem: () => JSON.stringify(data) }, slot(map))
  assert.deepEqual(saved, data)
  const result = stats(Object.fromEntries(saved.plots.map((p) => [id(p.x, p.r), p])))
  assert.equal(result.people, people)
  assert.equal(result.count, 36)
})

test('沿街连建保留每格的外观，四向铺路时门面随相邻道路转向', () => {
  const p = { x: 3, r: 6 }
  const lots = range(p, { x: 5, r: 6 })
  for (const t of keys) {
    const { next, changed } = fill({}, lots, t, edit, 2)
    assert.equal(changed, 3)
    const m = edit(next, p, 'restyle').next
    assert.deepEqual(
      lots.map(({ x, r }) => form(m[id(x, r)])),
      [0, 2, 2],
    )
    const plot = next['3,6']
    assert.equal(qualities(next, plot).streetAngle, undefined)
    for (const [dx, dr, a] of [
      [0, -1, Math.PI],
      [0, 1, 0],
      [1, 0, Math.PI / 2],
      [-1, 0, -Math.PI / 2],
    ]) {
      const lane = edit({ '3,6': plot }, { x: p.x + dx, r: p.r + dr }, 'lane').next
      assert.equal(qualities(lane, plot).streetAngle, a, t)
    }
    for (const r of [-3, 3]) assert.equal(qualities({}, { ...plot, r }).streetAngle, r < 0 ? 0 : Math.PI)
  }
})

test('新建筑的台基、器具、灯与檐角收在单格内，分段落成并能切换夜色', () => {
  for (const t of keys)
    for (const look of [0, 1, 2]) {
      const p = { t, x: 2, r: 4, look },
        name = streetside[t][2][look]
      const b = new Carpentry(111, {}, p)
      b.site = p
      building(b, t, qualities({ '2,4': p }, p), { night: false }, 'capital', null, look)
      assert.ok(b.v.length / 9 < 8500, name)
      for (const coords of [b.v, b.l, b.wicks]) {
        let extent = 0,
          low = Infinity
        for (let i = 0; i < coords.length; i += 3) {
          extent = Math.max(extent, Math.abs(coords[i]), Math.abs(coords[i + 2]))
          low = Math.min(low, coords[i + 1])
        }
        assert.ok(extent <= 0.49 && low >= 0, name)
      }
      const stages = new Set(b.spans.map((s) => s.kind))
      assert.ok(stages.has('base') && stages.has('finish'), name)
      if (t !== 'well' || look === 2) assert.ok(stages.has('roof'), name)
      const model = b.build(false, true, 3)
      try {
        b.attach(model, 0)
        for (const o of model.children)
          assert.ok(o.geometry.attributes.raising.array.every(Number.isFinite), name)
        relight(model, true)
        relight(model, false)
        assert.ok(model.children[0].geometry.attributes.color.array.every(Number.isFinite), name)
      } finally {
        forget(model)
      }
    }
})

test('新城街铺随城选择、临路而设，避开连屋、古迹与雪岭蚕坊', () => {
  const styles = {
    garden: ['qinHouse', 'chess'],
    wharf: ['joiner', 'smith'],
    hamlet: ['well', 'oilPress'],
    market: ['noodles', 'parasol'],
  }
  for (const [style, wanted] of Object.entries(styles)) {
    configure({ ...map, seed: 1478, citySeed: 240, style, hydro: 'river' })
    const m = town()
    assert.deepEqual(m, town())
    for (const t of wanted)
      assert.ok(
        Object.values(m).some((p) => p.t === t),
        style + ' ' + t,
      )
  }
  for (const city of featured) {
    configure(capitalSpec(city))
    const m = town(),
      shops = Object.values(m).filter((p) => keys.includes(p.t))
    assert.ok(shops.length > 0, city)
    for (const p of shops) {
      assert.ok(!p.landmark && !p.level && !p.shade)
      assert.ok(Number.isFinite(qualities(m, p).streetAngle), city + ' ' + p.t)
      assert.ok(shops.every((q) => q === p || Math.abs(p.x - q.x) + Math.abs(p.r - q.r) > 1))
    }
  }
  configure({ ...map, kind: SNOW, seed: 180 })
  assert.ok(!Object.values(town()).some((p) => p.t === 'silkworm'))
})

test('面铺、伞铺与香铺能迎醒狮和鱼灯，书肆入夜也能遇见鱼灯', () => {
  for (const t of ['noodles', 'parasol', 'incense', 'bookshop']) {
    const climate = { season: 'spring', weather: 'sunny' }
    const m = edit({}, { x: 3, r: 3 }, t).next
    const day = optionsFor(m, 0, climate),
      night = optionsFor(m, 2, climate)
    assert.equal(day.has('lion'), t !== 'bookshop')
    assert.ok(!day.has('fishlight') && night.has('fishlight'))
    assert.equal(night.get('fishlight').sites[0].t, t)
  }
})
