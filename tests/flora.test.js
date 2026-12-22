import assert from 'node:assert/strict'
import test from 'node:test'
import { Carpentry, advanceBuilding, buildSeconds } from '../src/construction.js'
import { Ink, forget } from '../src/ink.js'
import { building } from '../src/craft.js'
import { configure, biomes, SNOW, CLIFF } from '../src/land.js'
import { inSeason, suitable, localPlant } from '../src/habitat.js'
import { categories } from '../src/districts.js'
import { form, forms } from '../src/looks.js'
import { town, edit, types } from '../src/world.js'
test.afterEach(() => configure({ kind: 0, seed: 0 }))

test('营建只拉长施工时间，屋面、墨线和最后一盏灯都在收尾前落位', () => {
  const b = new Carpentry(82)
  building(b, 'silk', {}, false)
  const obj = b.build()
  b.attach(obj, 10)
  const { at, end } = obj.userData.construction
  assert.equal(at, 10)
  assert.ok(end - at >= 1.84 && end - at < 2.35)
  const raising = obj.children[0].geometry.attributes.raising
  const base = b.spans.find((s) => s.kind === 'base' && s.endV > s.v)
  assert.ok(Math.abs(raising.getY(base.v / 3) - buildSeconds(base.duration)) < 1e-5)
  for (const part of obj.children) {
    const attr = part.geometry.attributes.raising
    for (let i = 0; i < attr.count; i++) assert.ok(attr.getX(i) + attr.getY(i) < end + 0.0001)
  }
  assert.equal(advanceBuilding(obj, at + 1.55), false)
  assert.equal(advanceBuilding(obj, end), true)
  forget(obj)
})
test('雪岭旧存档保留树位和款序，花木模型与墨线在三种造型下不越过单格', () => {
  configure({ kind: SNOW, seed: 109 })
  assert.equal(types.cedar[0], '古柏')
  for (let i = 0; i < 3; i++) assert.equal(form({ x: -3, r: 4, t: 'cedar', look: i }), i)
  assert.equal(forms('cedar')[2], '覆雪')
  configure({ kind: 2, seed: 4 })
  for (const t of categories.花木)
    for (let v = 0; v < 3; v++)
      for (const seed of [31, 412, 8501]) {
        const b = new Ink(seed)
        building(b, t, {}, false, 'lake', null, v)
        for (const a of [b.v, b.l])
          assert.ok(
            a.every((n, i) => Number.isFinite(n) && (i % 3 === 1 || Math.abs(n) <= 0.501)),
            t + v,
          )
        assert.ok(b.v.length / 9 < 18000, t)
      }
})
test('自动栽植与随机城镇会选用四款新花木，水仙只在近水低岸', () => {
  const fresh = ['chrysanthemum', 'camellia', 'loquat', 'narcissus']
  const generated = new Set(),
    planted = new Set()
  for (const kind of biomes.keys()) {
    configure({ kind, seed: 43, size: 1, hydro: 'river' })
    for (const p of Object.values(town(43, 'garden')))
      if (fresh.includes(p.t)) {
        generated.add(p.t)
        assert.ok(suitable(p.t, p.x, p.r))
      }
    for (let x = -10; x <= 10; x++) for (let r = 3; r <= 11; r++) planted.add(localPlant(x, r))
  }
  for (const key of fresh) {
    assert.ok(generated.has(key), key)
    assert.ok(planted.has(key), key)
  }
  configure({ kind: 2, seed: 4, hydro: 'river' })
  for (const t of fresh) assert.equal(edit({}, { x: 0, r: 3 }, t, 2).t, t)
  assert.equal(suitable('narcissus', 0, 7), false)
  configure({ kind: CLIFF, seed: 89, size: 2 })
  assert.equal(suitable('camellia', 0, -11), false)
  configure({ kind: SNOW, seed: 1 })
  for (const t of fresh) assert.equal(inSeason(t), false)
})
