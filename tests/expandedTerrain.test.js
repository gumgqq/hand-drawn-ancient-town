import test from 'node:test'
import assert from 'node:assert/strict'
import { Mesh, Raycaster, Vector3 } from 'three'
import { capitalSpec } from '../src/capitals.js'
import { dykeDeck } from '../src/causeway.js'
import { moat } from '../src/fringe.js'
import { Ink, forget } from '../src/ink.js'
import { bounds, configure, extent, CAPITAL, MARSH } from '../src/land.js'
import { landWash, silhouettes } from '../src/landwash.js'
import { advanceFlowers } from '../src/phenology.js'
import { terrain } from '../src/terrain.js'
import { zAt } from '../src/world.js'

test.afterEach(() => configure({ kind: 0, seed: 0 }))

function contains(loop, x, z) {
  let inside = false
  for (let i = 0, j = loop.length - 1; i < loop.length; j = i++) {
    const [u, , v] = loop[i],
      [a, , b] = loop[j]
    if (v > z !== b > z && x < u + ((a - u) * (z - v)) / (b - v)) inside = !inside
  }
  return inside
}

test('五十格的湿地陡岸与京城河湾完整托住最外排的两角，东西不多出空列', () => {
  for (const kind of [MARSH, CAPITAL]) {
    configure({ kind, seed: 437 + kind, size: 3, hydro: 'river', wild: true })
    const loops = [],
      model = terrain(loops)
    for (const line of loops) for (const [x] of line) assert.ok(x > bounds.min - 1 && x < bounds.max + 1)
    for (let x = bounds.min; x <= bounds.max; x++) {
      for (const s of [-1, 1]) {
        const last = extent(x, s)
        if (!last) continue
        for (const u of [x - 0.5, x, x + 0.5]) {
          const v = zAt(u, s * (last + 0.5))
          assert.ok(
            loops.some((line) => contains(line, u, v)),
            [kind, x, last * s, u, v].join(','),
          )
        }
      }
    }
    forget(model)
  }
})

test('临安扩建后保留苏堤，分区拾取与逐面拾取一致且不改变绘制范围', () => {
  configure(capitalSpec('linan'))
  const group = terrain(),
    mesh = group.children[0]
  const draw = { ...mesh.geometry.drawRange }
  const caster = new Raycaster()
  advanceFlowers(group, 172)
  for (const [x, z, dx, dz] of [
    [-13, 0, 0, 0],
    [-23.91, -8, 0, 0],
    [25.31, 8.25, -0.04, 0],
    [-11, -13.44, 0.1, 0.22],
    [0, 0, 0.2, 1.34],
  ]) {
    caster.set(new Vector3(x, 10, z), new Vector3(dx, -1, dz).normalize())
    const expected = []
    Mesh.prototype.raycast.call(mesh, caster, expected)
    expected.sort((a, b) => a.distance - b.distance)
    const actual = caster.intersectObject(mesh, false)
    assert.ok(expected.length)
    assert.deepEqual(
      actual.map((p) => p.faceIndex),
      expected.map((p) => p.faceIndex),
    )
    assert.deepEqual(mesh.geometry.drawRange, draw)
    if (x === -13) assert.ok(Math.abs(actual[0].point.y - dykeDeck(0)[1] - 0.009) < 1e-5)
  }
  forget(group)
})

test('顺天府外壕六个出口仍对齐中轴与东西大道，四角地块都有接地阴影', () => {
  configure(capitalSpec('shuntian'))
  const ink = new Ink()
  moat(ink)
  const group = ink.build()
  for (const edge of [bounds.min - 1, bounds.max + 1]) {
    for (const [x, z] of [
      [0, edge],
      [edge, -2.1],
      [edge, 2.1],
    ]) {
      for (const shift of [-0.3, 0.3]) {
        const point = new Vector3(x ? x : shift, 1, x ? z + shift : z)
        const hits = new Raycaster(point, new Vector3(0, -1, 0)).intersectObject(group)
        assert.ok(Math.abs(hits[0].point.y - 0.084) < 1e-5)
      }
    }
  }
  forget(group)
  const wash = landWash()
  const { width, data } = wash.image
  const sample = (u) => Math.floor(width * (0.5 + u / bounds.width))
  assert.ok(width >= 8 * bounds.width)
  for (const x of [bounds.min, bounds.max])
    for (const r of [bounds.min, bounds.max]) {
      silhouettes(wash, { [x + ',' + r]: { x, r, t: 'home' } })
      assert.equal(data[(sample(x) + width * sample(r)) * 4 + 3], 255)
    }
  wash.dispose()
})
