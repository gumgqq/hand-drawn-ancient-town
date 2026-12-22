import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import {
  configure,
  plots,
  peakHeight,
  peak,
  grade,
  biomes,
  CAPITAL,
  CLIFF,
  SNOW,
  AUTUMN,
  MARSH,
} from '../src/land.js'
import { roads, roadEdges } from '../src/roads.js'
import { form } from '../src/looks.js'
import { town, id, stats, edit, qualities, occupant, valid } from '../src/world.js'
import { traceRoad, fill, range, plan } from '../src/blocks.js'
import { streetRoutes, royalPath, locate } from '../src/events.js'
import { building } from '../src/craft.js'
import { Ink } from '../src/ink.js'

test.afterEach(() => configure({ kind: 0, seed: 0 }))
const pave = (map, cells, v) => fill(map, cells, 'lane', (m, p, t) => edit(m, p, t, v)).next

test('四种山地有高峰和低鞍，加载同一地图能重现山势，平地不长出山体', () => {
  for (const kind of [1, CLIFF, SNOW, AUTUMN]) {
    const ridge = () => plots.filter(({ x, r }) => r < 0 && peak(x, r)).map((p) => peakHeight(p.x, p.r))
    for (let seed = 1; seed <= 30; seed++) {
      configure({ kind, seed, size: 1 })
      const profile = ridge()
      assert.ok(Math.max(...profile) - Math.min(...profile) > 1, kind + ' ' + seed)
      assert.ok(profile.every((h) => h > 0 && h <= 4.53))
      configure({ kind: CAPITAL, seed, size: 1 })
      assert.equal(peakHeight(5, -9), 0)
      configure({ kind, seed, size: 1 })
      assert.deepEqual(ridge(), profile)
    }
  }
})

test('九种路面各有独立模型，旧石街、青砖和花砖存档均可继续换样', () => {
  const p = { x: 0, r: 4 },
    k = id(p.x, p.r)
  let m = edit({}, p, 'lane').next
  assert.equal(form(m[k]), 0)
  assert.equal(roads.length, 9)
  const seen = new Set()
  for (let v = 0; v < roads.length; v++) {
    assert.equal(form(JSON.parse(JSON.stringify(m[k]))), v)
    const b = new Ink(3)
    building(b, 'lane', qualities(m, m[k]), false, 'capital', null, v)
    assert.ok(b.v.length && b.v.every(Number.isFinite) && b.l.every(Number.isFinite))
    seen.add(createHash('sha256').update(new Float32Array(b.v)).digest('hex'))
    const next = edit(m, p, 'restyle')
    assert.equal(form(m[k]), v)
    m = next.next
  }
  assert.equal(seen.size, 9)
  assert.equal(form(m[k]), 0)
  assert.equal(stats(m).count, 0)
  assert.ok(edit({}, { x: 4, r: 1 }, 'lane', 5).error)
  assert.equal(form({ x: 0, r: 3, t: 'home', look: 2 }), 2)
  assert.equal(form({ x: 0, r: 3, t: 'lane', look: 12 }), 0)
})

test('单格路线自动绕开皇宫侧翼、树木和水道，成片改铺只影响空地和旧路', () => {
  const p = { x: -4, r: 4 },
    q = { x: 4, r: 4 }
  let m = edit({}, { x: 0, r: 4 }, 'palace', 2).next
  m = edit(m, { x: 0, r: 5 }, 'maple', 1).next
  const path = traceRoad(m, p, q)
  assert.equal(path.length, 11)
  assert.deepEqual(path[0], p)
  assert.deepEqual(path.at(-1), q)
  path.forEach(({ x, r }, i) => {
    assert.ok(!occupant(m, x, r))
    if (i) assert.equal(Math.abs(x - path[i - 1].x) + Math.abs(r - path[i - 1].r), 1)
  })
  assert.deepEqual(traceRoad(m, p, { x: 1, r: 4 }), [])
  assert.deepEqual(traceRoad(m, p, { x: 0, r: -4 }), [])
  const first = pave(m, path, 7)
  const second = pave(first, range({ x: -4, r: 3 }, { x: 4, r: 5 }), 5)
  for (const [k, old] of Object.entries(m)) assert.deepEqual(second[k], old)
  assert.equal(second['-4,4'].look, 5)
  assert.equal(first['-4,4'].look, 7)
  assert.equal(Object.values(second).filter((p) => p.t === 'lane').length, 23)
  configure({ kind: MARSH, size: 1, seed: 4 })
  assert.deepEqual(traceRoad({}, { x: 0, r: 3 }, { x: 8, r: 3 }), [])
})

test('混铺后路口自动连通，民居开店，居民按坡道高度上下，断开后停止通行', () => {
  configure({ kind: CLIFF, size: 1, seed: 42 })
  let m = edit({}, { x: 1, r: 4 }, 'home').next
  for (let r = 3; r <= 7; r++) m = edit(m, { x: 0, r }, 'lane', r === 3 ? 5 : 8).next
  m = edit(m, { x: -1, r: 4 }, 'lane', 7).next
  const edges = roadEdges(m, m['0,4'])
  assert.equal(edges[1], null)
  assert.ok(edges[0] != null && edges[2] != null && edges[3] != null)
  assert.equal(plan(m).get('1,4').shop, true)
  const routes = streetRoutes(m)
  assert.equal(routes.length, 2)
  const longest = routes.sort((a, b) => b.length - a.length)[0]
  assert.ok(longest.length > 6)
  assert.equal(longest.at(-1).v[1], grade(0, 7) + 0.042)
  for (let step = 0; step <= 100; step++) {
    const loc = locate(longest, longest.at(-1).d * (step / 100))
    assert.ok([loc.x, loc.y, loc.z].every(Number.isFinite))
  }
  assert.equal(streetRoutes(edit(m, { x: 0, r: 3 }, 'erase').next).length, 0)
})

test('十种地貌自动铺设不同道路，巡城路线仍连通', () => {
  const used = new Set()
  for (let kind = 0; kind < biomes.length; kind++) {
    configure({ kind, size: 1, seed: 32 })
    const m = town(32),
      streets = Object.values(m).filter((p) => p.t === 'lane')
    assert.ok(streets.length, biomes[kind][0])
    assert.ok(streetRoutes(m).length)
    for (const p of streets) {
      assert.ok(valid(p.x, p.r) && !peak(p.x, p.r))
      used.add(form(p))
    }
    if (kind === CAPITAL) assert.ok(streets.some((p) => form(p) === 6))
    if (kind === MARSH) assert.ok(streets.some((p) => form(p) === 5))
    const route = royalPath(m)
    assert.ok(route.every(({ v, d }, i) => v.every(Number.isFinite) && (!i || d > route[i - 1].d)))
  }
  assert.equal(used.size, roads.length)
})
