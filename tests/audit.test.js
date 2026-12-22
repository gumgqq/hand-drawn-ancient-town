import test from 'node:test'
import assert from 'node:assert/strict'
import { configure, crossings, isPier, plots } from '../src/land.js'
import { id, edit, town, qualities } from '../src/world.js'
import { fill, plan, range } from '../src/blocks.js'
import { suitable, needsPool, bankSite } from '../src/habitat.js'
import { building } from '../src/craft.js'
import { Ink } from '../src/ink.js'

test.afterEach(() => configure({ kind: 0, seed: 0 }))

test('货栈与成排仓房复用木埠，拆埠后只恢复对应水格的栈桥，桥头不重复搭建', () => {
  configure({ kind: 0, seed: 0 })
  const start = { x: 3, r: -3 },
    other = { x: 4, r: -3 },
    water = { x: 4, r: -1 }
  const one = edit({}, start, 'dock').next
  const two = edit(one, other, 'dock').next
  const row = (m) => plan(m).get('3,-3')
  assert.equal(row(one).landings.length, 1)
  assert.equal(row(two).landings.length, 2)
  const shared = edit(two, water, 'auto').next
  assert.deepEqual(row(shared).landings, [two['3,-3']])
  assert.notEqual(row(two).stamp, row(shared).stamp)
  const raised = edit(shared, water, 'auto').next
  assert.deepEqual(row(raised).landings, row(shared).landings)
  assert.equal(row(edit(shared, water, 'erase').next).stamp, row(two).stamp)
  const x = crossings[0].x
  const approach = edit({}, { x, r: 3 }, 'dock').next
  assert.equal(plan(approach).get(id(x, 3)).landings.length, 0)
})
test('随机滨水街区的每个货栈只在空闲浅水格伸出栈桥', () => {
  let decks = 0,
    shared = 0
  for (const kind of [0, 2, 4, 6, 9]) {
    for (const size of [0, 1, 2]) {
      configure({ kind, size, seed: 31 + kind, hydro: 'river', style: 'wharf', citySeed: 52, wild: true })
      const m = town(),
        layout = plan(m)
      for (const p of Object.values(m)) {
        if (p.t !== 'dock' || Math.abs(p.r) !== 3) continue
        const { x, r } = p,
          s = Math.sign(r)
        const berth = m[id(x, s)]
        const extended = layout.get(id(x, r)).landings.includes(p)
        assert.equal(extended, isPier(x, s) && !berth)
        if (extended) decks++
        if (berth) shared++
      }
    }
  }
  assert.ok(decks > 0 && shared > 0)
})
test('扩建保留原岸植物及外观，内移岸线留下浅池，新地块仍须满足种植条件', () => {
  const base = { kind: 2, seed: 47, hydro: 'river' }
  configure(base)
  const shores = plots.filter(({ x, r }) => bankSite(x, r))
  configure({ ...base, size: 1 })
  const { x, r } = shores.find((p) => !bankSite(p.x, p.r))
  for (const t of ['narcissus', 'reeds', 'willow']) {
    assert.equal(suitable(t, x, r), false)
    assert.ok(edit({}, { x, r }, t).error)
    assert.equal(needsPool(t, x, r), true)
    const site = Object.freeze({ x, r, t, look: 1 })
    const b = new Ink(52),
      original = new Ink(52)
    b.site = original.site = site
    const q = qualities({ [id(x, r)]: site }, site)
    configure(base)
    building(original, t, q, false, 'lake', null, 1)
    configure({ ...base, size: 1 })
    building(b, t, q, false, 'lake', null, 1)
    assert.deepEqual(b.v.slice(0, original.v.length), original.v)
    assert.ok(b.finishes.some(([, , finish]) => finish === 4))
    assert.ok(b.v.every(Number.isFinite))
  }
  for (const t of ['lotus', 'bamboo', 'home']) assert.equal(needsPool(t, x, r), false)
  configure(base)
  assert.equal(needsPool('reeds', x, r), false)
})
test('大都整片铺路和拆除保持原始快照，传入路面款式，空操作不给出新快照', () => {
  configure({ kind: 4, size: 2, seed: 131, hydro: 'inland' })
  const area = range({ x: -16, r: -16 }, { x: 16, r: 16 })
  const original = Object.freeze({})
  const built = fill(original, area, 'lane', edit, 7)
  assert.equal(built.changed, area.length)
  Object.freeze(built.next)
  assert.ok(Object.values(built.next).every((p) => p.look === 7))
  assert.ok(fill(built.next, area, 'lane', edit, 7).error)
  const cleared = fill(built.next, area, 'erase', edit)
  assert.equal(Object.keys(built.next).length, area.length)
  assert.deepEqual(cleared.next, original)
  assert.equal(cleared.changed, area.length)
})
