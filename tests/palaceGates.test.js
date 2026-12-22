import assert from 'node:assert/strict'
import test from 'node:test'
import { Box3, Ray, Triangle, Vector3 } from 'three'
import { Carpentry } from '../src/construction.js'
import { building, watchPosts } from '../src/craft.js'

function gate(landmark) {
  const b = new Carpentry(91)
  b.site = { landmark }
  building(b, 'gate', {}, { night: false })
  return b
}

// Work in the same local coordinates as the gate and its guards.
// Test full triangles so a face spanning the passage can't be missed.
function eachFace(b, visit) {
  const tri = new Triangle()
  for (let i = 0; i < b.v.length; i += 9) {
    tri.a.fromArray(b.v, i)
    tri.b.fromArray(b.v, i + 3)
    tri.c.fromArray(b.v, i + 6)
    visit(tri)
  }
}

test('丹凤门与午门从前到后避让御道和卫士，路面与过门高度相接', () => {
  for (const key of ['danfeng', 'wumen']) {
    const b = gate(key)
    const boxes = [new Box3(new Vector3(-0.204, 0.021, -0.57), new Vector3(0.204, 0.544, 0.57))]
    const guards = new Carpentry(91)
    guards.site = b.site
    watchPosts(guards, 'gate')
    assert.equal(guards.people.length, 2)
    for (const p of guards.people) boxes.push(new Box3().setFromArray(guards.v.slice(p.v * 3, p.endV * 3)))
    eachFace(b, (tri) => {
      for (const box of boxes) assert.ok(!box.intersectsTriangle(tri), key)
    })
    const paving = hit(b, [0, 0.2, 0], [0, -1, 0])
    assert.ok(Math.abs(paving.y * 0.979 + 0.009 - 0.027) < 0.001)
  }
})

function hit(b, from, direction) {
  const ray = new Ray(new Vector3(...from), new Vector3(...direction))
  const point = new Vector3()
  let nearest
  eachFace(b, (tri) => {
    if (!ray.intersectTriangle(tri.a, tri.b, tri.c, false, point)) return
    if (!nearest || point.distanceTo(ray.origin) < nearest.distanceTo(ray.origin)) nearest = point.clone()
  })
  return nearest
}

test('丹凤门四处侧门正反均有进深，午门的两座掖门朝向内院', () => {
  const danfeng = gate('danfeng'),
    wumen = gate('wumen')
  for (const side of [-1, 1]) {
    for (const f of [-1, 1]) {
      for (const x of [0.57, 1.09]) {
        const leaf = hit(danfeng, [side * x, 0.22, f], [0, 0, -f])
        assert.ok(leaf.z * f > 0.18 && leaf.z * f < 0.26)
      }
    }
    const courtyard = hit(wumen, [0, 0.22, 0.275], [side, 0, 0])
    const rear = hit(wumen, [side * 1.215, 0.22, -1], [0, 0, 1])
    assert.ok(courtyard.x * side > 1 && courtyard.x * side < 1.11)
    assert.ok(rear.z > -0.38 && rear.z < -0.24)
  }
})
