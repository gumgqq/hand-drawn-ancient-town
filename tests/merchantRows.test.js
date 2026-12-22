import test from 'node:test'
import assert from 'node:assert/strict'
import { configure, SNOW } from '../src/land.js'
import { qualities, rowAt, zAt } from '../src/world.js'
import { terrain, refreshBank } from '../src/terrain.js'
import { plan } from '../src/blocks.js'
import { forms } from '../src/looks.js'
import { building, blockHouse } from '../src/craft.js'
import { Carpentry, advanceBuilding } from '../src/construction.js'
import { forget, Ink, relight } from '../src/ink.js'
import { advanceFlowers } from '../src/phenology.js'

const refreshed = ['herbs', 'florist', 'inn', 'post', 'shrine', 'gallery', 'tea', 'silk', 'dock']
const river = { kind: 0, seed: 0, size: 3 }
test.beforeEach(() => configure(river))
test.afterEach(() => configure({ kind: 0, seed: 0 }))

test('九类铺面及楼廊的地台、檐角、货物、描线及灯芯在单格内，雪景和日夜可分段营建', () => {
  const names = new Set()
  for (const kind of [0, SNOW]) {
    configure({ kind, seed: 37, size: 3 })
    for (const t of refreshed)
      for (const look of [0, 1, 2]) {
        const p = { t, x: 2, r: 4, look }
        const name = forms(t)[look]
        names.add(name)
        const b = new Carpentry(111, {}, p)
        b.site = p
        building(
          b,
          t,
          qualities({ '2,4': p }, p),
          { night: false },
          kind === SNOW ? 'snow' : 'capital',
          null,
          look,
        )
        assert.ok(b.v.length / 9 < 8500, name)
        assert.ok(b.wicks.length >= 3, name)
        for (const arr of [b.v, b.l, b.wicks]) {
          let extent = 0,
            low = Infinity
          for (let i = 0; i < arr.length; i += 3) {
            extent = Math.max(extent, Math.abs(arr[i]), Math.abs(arr[i + 2]))
            low = Math.min(low, arr[i + 1])
          }
          assert.ok(extent <= 0.49 && low >= 0, name)
        }
        for (const kind of ['base', 'roof', 'finish'])
          assert.ok(
            b.spans.some((s) => s.kind === kind),
            name,
          )
        const mesh = b.build(false, true, 3)
        try {
          b.attach(mesh, 1)
          for (const piece of mesh.children)
            assert.ok(piece.geometry.attributes.raising.array.every(Number.isFinite), name)
          assert.equal(advanceBuilding(mesh, 12), true)
          relight(mesh, true)
          relight(mesh, false)
          assert.ok(
            mesh.children.every((o) => o.geometry.attributes.color.array.every(Number.isFinite)),
            name,
          )
        } finally {
          forget(mesh)
        }
      }
  }
  assert.equal(names.size, 27)
})

test('花架和吊篮依照本地花期开放，山地竹柏、雪景水廊及旱地岸石没有多余花朵', () => {
  for (const v of [0, 1, 2]) {
    for (const t of [
      'peony',
      'camellia',
      'narcissus',
      'crabapple',
      'plum',
      'osmanthus',
      'chrysanthemum',
      'cedar',
      'bamboo',
      'reeds',
      'rock',
    ]) {
      const gallery = ['reeds', 'rock'].includes(t)
      const b = new Ink(241)
      building(b, gallery ? 'gallery' : 'florist', { accent: t }, false, 'capital', null, v)
      assert.ok(b.v.length / 9 < 8500, t)
      if (['cedar', 'bamboo', 'rock'].includes(t)) {
        assert.equal(b.blooms?.length ?? 0, 0, t)
        continue
      }
      const o = b.build(false, true, 3)
      try {
        const { parts } = o.userData.garden
        assert.ok(parts.length > 0 && parts.every((p) => p.t === t), t)
        advanceFlowers(o, parts[0].peak)
        assert.ok(parts[0].scale > 0.5, t)
        advanceFlowers(o, (parts[0].peak + 180) % 365)
        assert.equal(parts[0].scale, 0, t)
      } finally {
        forget(o)
      }
    }
    const snow = new Ink(73)
    building(snow, 'gallery', { accent: 'reeds' }, false, 'snow', null, v)
    assert.equal(snow.blooms?.length ?? 0, 0)
  }
})

test('两岸连建茶坊、绸铺与货栈时，门前的布篷与货架不伸上街道，码头保留独立泊位', () => {
  for (const t of ['tea', 'silk', 'dock'])
    for (const r of [-3, 3])
      for (const look of [0, 1, 2]) {
        const p = { t, x: 2, r, look },
          k = '2,' + r
        const m = { [k]: p, ['3,' + r]: { ...p, x: 3 } }
        const group = plan(m).get(k)
        assert.ok(group.active)
        if (t === 'dock') assert.ok(group.landings.length > 0)
        const b = new Carpentry(73, {}, p)
        blockHouse(b, group, p, { night: false })
        let width = 0,
          depth = 0
        for (const a of [b.v, b.l, b.wicks])
          for (let i = 0; i < a.length; i += 3) {
            // Check all ground-level fittings in grid coordinates along the bend.
            if (a[i + 1] > 0.42) continue
            width = Math.max(width, Math.abs(a[i] - 0.5))
            depth = Math.max(depth, Math.abs(rowAt(p.x + a[i], zAt(p.x, r) + a[i + 2]) - r))
          }
        assert.ok(width <= 1 && depth <= 0.5, t + ' ' + look)
      }
})

test('岸草与石块随货栈和木埠避让，撤掉两边的泊位才恢复原地形', () => {
  const ground = terrain()
  try {
    const details = ground.userData.bankDetails
    const position = ground.children[0].geometry.attributes.position
    const original = position.array.slice()
    const dock = { '4,-3': { x: 4, r: -3, t: 'dock' } }
    refreshBank(ground, dock)
    const covered = details.filter((s) => s.rest)
    assert.ok(covered.length > 0)
    for (const { first, end } of covered) {
      for (let i = first + 3; i < end; i++) assert.equal(position.array[i], position.array[i - 3])
    }
    const version = position.version
    refreshBank(ground, dock)
    assert.equal(position.version, version)
    refreshBank(ground, {})
    assert.deepEqual(position.array, original)
    const crossing = details.find((s) => s.keys.length === 2)
    assert.ok(crossing)
    const [[a], [c]] = crossing.keys
    refreshBank(ground, { [a]: { t: 'pier' }, [c]: { t: 'pier' } })
    assert.ok(crossing.rest)
    refreshBank(ground, { [c]: { t: 'pier' } })
    assert.ok(crossing.rest)
    refreshBank(ground, {})
    assert.deepEqual(position.array, original)
  } finally {
    forget(ground)
  }
})
