import test from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Ray, Vector3 } from 'three'
import { building, watchPosts } from '../src/craft.js'
import { Carpentry } from '../src/construction.js'
import { followBank } from '../src/fishing.js'
import { Ink } from '../src/ink.js'

// Compare triangles, not the boxes of entire houses. Disregard contact at
// the edge of a shoe, for example, but detect a sleeve through a countertop.
const ray = new Ray(),
  point = new Vector3(),
  direction = new Vector3()
function crosses(a, b) {
  for (let i = 0; i < 3; i++) {
    const origin = a[i]
    const distance = direction.subVectors(a[(i + 1) % 3], origin).length()
    if (distance < 1e-6) continue
    ray.set(origin, direction.normalize())
    if (ray.intersectTriangle(...b, false, point)) {
      const depth = point.distanceTo(origin)
      if (depth > 0.00004 && depth < distance - 0.00004) return true
    }
  }
  return false
}
function check(b, label) {
  const parts = Array.from({ length: b.people.length + 1 }, () => ({ box: new Box3(), faces: [] }))
  for (let i = 0; i < b.v.length; i += 9) {
    const who = 1 + b.people.findIndex((p) => p.v <= i / 3 && i / 3 < p.endV)
    const tri = [0, 3, 6].map((k) => new Vector3().fromArray(b.v, i + k))
    const box = new Box3().setFromPoints(tri)
    parts[who].box.union(box)
    parts[who].faces.push({ tri, box })
  }
  for (const [i, actor] of parts.entries()) {
    for (const other of parts.slice(0, i)) {
      if (!actor.box.intersectsBox(other.box)) continue
      for (const a of other.faces) {
        if (!actor.box.intersectsBox(a.box)) continue
        for (const b of actor.faces) {
          if (!a.box.intersectsBox(b.box)) continue
          if (crosses(a.tri, b.tri) || crosses(b.tri, a.tri))
            assert.fail(label + ' 人物 ' + i + ' 相交于 ' + point.toArray().map((x) => x.toFixed(3)))
        }
      }
    }
  }
}
test('建筑内人物与各自台面、立柱、邻座及屋檐留有净空，预览不显示人物', () => {
  for (const t of [
    'fruit',
    'bun',
    'fish',
    'stage',
    'tea',
    'fishing',
    'palace',
    'courtHall',
    'customs',
    'gate',
    'sentry',
  ]) {
    for (const look of [0, 1, 2]) {
      const s = ['farm', 'pier', 'capital'][look]
      const draw = (b) => {
        const q = {
          tea: t === 'tea',
          fair: t === 'fruit' || t === 'bun',
          opera: t === 'stage',
          angling: t === 'fishing' ? { reach: 0.94 } : null,
        }
        b.at(0, 0.009, 0, [0, 0.034, Math.PI - 0.035][look], 0.979, () => {
          building(b, t, q, false, s, null, look)
          watchPosts(b, t)
        })
      }
      const built = new Carpentry(2710),
        ghost = new Ink(2710)
      ghost.preview = true
      draw(built)
      draw(ghost)
      assert.ok(built.people.length)
      for (const [attr, start, end] of [
        ['v', 'v', 'endV'],
        ['l', 'l', 'endL'],
      ]) {
        const omitted = built.people.reduce((sum, p) => sum + p[end] - p[start], 0)
        assert.equal(built[attr].length - omitted * 3, ghost[attr].length, t + ' ' + attr)
      }
      check(built, t + ' ' + look)
    }
  }
})
test('曲岸钓亭沿河弯曲时，钓者、坐凳及钓竿仅平移，保留手部姿势', () => {
  for (const slope of [-0.46, 0.38]) {
    const b = new Carpentry(2710)
    b.at(0, 0, 0, slope > 0 ? Math.PI : 0, 0.78, () =>
      building(b, 'fishing', { angling: { scale: 0.78, reach: 0.52 } }, false),
    )
    const v = b.v.slice(),
      l = b.l.slice()
    followBank(b, slope)
    const seat = b.seated
    for (const [before, after, start, end] of [
      [v, b.v, seat.v, seat.endV],
      [l, b.l, seat.l, seat.endL],
    ]) {
      for (let i = start + 2; i < end; i += 3)
        assert.ok(Math.abs(after[i] - before[i] - seat.x * slope) < 1e-8)
    }
    check(b, '曲岸 ' + slope)
  }
})
