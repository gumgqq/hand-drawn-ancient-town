import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { catalogue, town, edit, stats } from '../src/world.js'
import { plan, fill, range } from '../src/blocks.js'
import { form, forms } from '../src/looks.js'
import { configure, biomes, channels, grade, MARSH, AUTUMN, SNOW } from '../src/land.js'
import { terrain } from '../src/terrain.js'
import { Ink, forget } from '../src/ink.js'
import { building, blockHouse } from '../src/craft.js'

test.afterEach(() => configure({ kind: 0, seed: 0 }))

function geometry(b) {
  assert.ok(b.v.length && b.v.every(Number.isFinite) && b.l.every(Number.isFinite))
  assert.equal(b.v.length, b.c.length)
  return createHash('sha256').update(new Float32Array(b.v)).digest('hex')
}

test('图录中 77 种物件各有三款不同的立体造型，积雪下仍可区分', () => {
  assert.equal(catalogue.length, 77)
  for (const t of catalogue) {
    assert.equal(new Set(forms(t)).size, 3, t)
    for (const style of ['capital', 'snow']) {
      const variants = [0, 1, 2].map((v) => {
        const b = new Ink(419)
        building(b, t, {}, style === 'snow', style, null, v)
        return geometry(b)
      })
      assert.equal(new Set(variants).size, 3, t + ' ' + style)
    }
  }
})

test('三个新场景有各自的街坊、植被、地势与水道，地形网格坐标有效', () => {
  assert.equal(biomes.length, 10)
  for (const [kind, tree, features] of [
    [SNOW, 'cedar', ['plum', 'stars', 'post', 'inn']],
    [AUTUMN, 'maple', ['ginkgo', 'mill', 'shrine', 'post']],
    [MARSH, 'reeds', ['lotus', 'fishing', 'gallery', 'dye']],
  ]) {
    configure({ kind, size: 1, seed: 186 })
    const built = Object.values(town(186)).map((p) => p.t)
    for (const t of [tree, ...features]) assert.ok(built.includes(t), t)
    assert.equal(edit({}, { x: 1, r: 4 }, 'trees').t, tree)
    for (const s of [-1, 1]) assert.equal(channels(s).length, kind === MARSH ? 2 : 0)
    assert.equal(grade(0, -8) > 0, kind !== MARSH)
    const mesh = terrain()
    for (const o of mesh.children) assert.ok(o.geometry.attributes.position.array.every(Number.isFinite))
    forget(mesh)
  }
})

test('换样保留连屋层高、瓦色与人口，仍可拆分，木埠和石街同样能换样', () => {
  for (const [r, t] of [
    [3, 'home'],
    [1, 'pier'],
  ]) {
    const a = { x: 2, r },
      c = { x: 3, r },
      k = '2,' + r
    let m = edit({}, a, 'jade').next
    m = edit(m, c, 'jade').next
    m = edit(m, a, 'auto').next
    const before = structuredClone(m),
      models = new Set()
    for (let i = 0; i < 3; i++) {
      const prev = plan(m).get(k)
      m = edit(m, c, 'restyle').next
      const g = plan(m).get(k)
      assert.equal(g.t, t)
      assert.equal(g.look, (prev.look + 1) % 3)
      assert.notEqual(prev.stamp, g.stamp)
      assert.equal(g.cells.length, 2)
      for (const [id, p] of Object.entries(before)) assert.deepEqual(m[id], { ...p, look: g.look })
      assert.deepEqual(stats(before), stats(m))
      const b = new Ink(419)
      blockHouse(b, g, m[k], false)
      models.add(geometry(b))
    }
    assert.equal(models.size, 3)
    assert.equal(plan(edit(m, c, 'erase').next).get(k).cells.length, 1)
  }
  const p = { x: 2, r: 3 }
  const lane = edit({}, p, 'lane').next
  assert.equal(edit(lane, p, 'restyle').next['2,3'].look, 1)
})

test('皇宫侧翼指向主殿，指定外观不会误升级或覆盖相邻物件', () => {
  const p = { x: 2, r: 4 },
    q = { x: 1, r: 4 }
  const m = edit({}, p, 'palace', 0).next
  const n = edit(m, q, 'restyle').next
  assert.equal(n['2,4'].look, 1)
  assert.equal(n['1,4'], undefined)
  assert.equal(m['2,4'].look, 0)
  assert.deepEqual(edit(n, q, 'palace', 0).next, m)
  for (const t of ['wall', 'peach', 'maple']) {
    const built = edit({}, p, t, 1).next
    assert.ok(edit(built, p, t, 1).error)
    assert.equal(edit(built, p, t, 2).next['2,4'].look, 2)
  }
  assert.ok(edit({}, p, 'restyle').error)
})

test('随地搭配能复现，手选款式支持矩形连建、扩建和读档', () => {
  configure({ kind: AUTUMN, size: 0, seed: 133 })
  const area = range({ x: -4, r: 3 }, { x: 4, r: 5 })
  const make = (look) => fill({}, area, 'maple', (m, p, t) => edit(m, p, t, look)).next
  const local = Object.values(make(null)),
    fixed = Object.values(make(0))
  const expected = local.map(form)
  assert.equal(new Set(expected).size, 3)
  configure({ kind: AUTUMN, size: 2, seed: 133 })
  assert.deepEqual(JSON.parse(JSON.stringify(local)).map(form), expected)
  configure({ kind: SNOW, size: 2, seed: 3 })
  assert.ok(JSON.parse(JSON.stringify(fixed)).every((p) => form(p) === 0))
})
