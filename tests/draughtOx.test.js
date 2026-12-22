import test from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Group, Vector3 } from 'three'
import { draughtOx, reinGuide } from '../src/ox.js'
import { forget, TAU } from '../src/ink.js'

test('黄牛四蹄轮流着地，负重时足端不滑，蹄底与车厢脚踏留出间距', () => {
  const ox = draughtOx(new Group())
  const feet = ox.body.children.filter((o) => o.name === '牛蹄')
  assert.equal(feet.length, 4)
  const raised = new Set()
  const box = new Box3()
  const last = new Map()
  for (let i = 0; i <= 120; i++) {
    const phase = (i * TAU) / 120
    ox.step(phase)
    ox.body.updateMatrixWorld(true)
    let planted = 0
    for (const foot of feet) {
      box.setFromObject(foot, true)
      assert.ok(box.min.y > -1e-7)
      assert.ok(box.min.x > 0.26)
      if (box.min.y > 0.018) raised.add(foot)
      if (foot.position.y > 0.015) {
        last.delete(foot)
        continue
      }
      planted++
      assert.ok(Math.abs(box.min.y) < 1e-7)
      const site = foot.position.x + (0.298 * phase) / 7.42
      if (last.has(foot)) assert.ok(Math.abs(site - last.get(foot)) < 1e-7)
      last.set(foot, site)
    }
    assert.ok(planted >= 2)
    // The front and rear hooves on the same side follow distinct tracks.
    for (const s of [-1, 1]) {
      const [rear, front] = feet
        .filter((f) => f.position.z * s > 0)
        .sort((a, b) => a.position.x - b.position.x)
      assert.ok((front.position.z - rear.position.z) * s > 0.019)
    }
    assert.ok(box.setFromObject(ox.body.getObjectByName('牛尾'), true).min.x > 0.26)
  }
  assert.equal(raised.size, 4)
  forget(ox.body)
})

test('牛头铜扣随颔首移动，导绳环固定，牛角、木轭及挽具保持在通行范围内', () => {
  const wagon = new Group()
  const { body, head, anchor, step } = draughtOx(wagon)
  const first = anchor.clone()
  const box = new Box3()
  const frames = new Set()
  const point = anchor.clone()
  for (let i = 0; i < 36; i++) {
    step((i * TAU) / 36)
    wagon.updateMatrixWorld(true)
    box.setFromObject(body, true)
    assert.ok(box.min.z > -0.125 && box.max.z < 0.125)
    assert.ok(box.max.x < 0.75)
    point.copy(anchor).applyMatrix4(head.matrixWorld)
    frames.add(point.y)
    assert.ok(point.x > reinGuide.x && point.y < reinGuide.y && point.z > 0 && point.z < reinGuide.z)
  }
  assert.ok(Math.max(...frames) - Math.min(...frames) > 0.003)
  assert.deepEqual(anchor, first)
  assert.deepEqual(reinGuide.toArray(), [0.549, 0.299, 0.103])
  forget(body)
})

test('肩胛、胯与四肢共用一片连续曲面，走动时不翻折、不脱蹄', () => {
  const ox = draughtOx(new Group())
  const skin = ox.body.getObjectByName('肩胛与四肢')
  const { position, normal } = skin.geometry.attributes
  const triangles = skin.geometry.index.array
  // Check that the whole hide is one connected patch. Only the four
  // coronets have an open rim, each meeting the hoof below.
  const links = Array.from({ length: position.count }, () => [])
  const boundary = new Map()
  for (let i = 0; i < triangles.length; i += 3) {
    for (let j = 0; j < 3; j++) {
      const a = triangles[i + j],
        b = triangles[i + ((j + 1) % 3)]
      links[a].push(b)
      if (!boundary.delete(b * position.count + a)) boundary.set(a * position.count + b, [a, b])
    }
  }
  const seen = new Set([0])
  for (const i of seen) for (const j of links[i]) seen.add(j)
  assert.equal(seen.size, position.count)
  const rim = new Map(boundary.values()),
    cuffs = []
  while (rim.size) {
    const start = rim.keys().next().value
    let i = start
    const loop = []
    do {
      assert.ok(rim.has(i))
      loop.push(i)
      i = rim.get(i)
      rim.delete(loop.at(-1))
    } while (i !== start)
    cuffs.push(loop)
  }
  assert.equal(cuffs.length, 4)
  const origin = new Vector3(),
    a = new Vector3(),
    b = new Vector3(),
    n = new Vector3()
  const prev = ox.feet.map((p) => p.position.clone())
  for (let frame = 0; frame < 180; frame++) {
    ox.step(frame * 0.045)
    assert.equal(skin.geometry.attributes.position, position)
    for (let i = 0; i < position.count; i++) {
      assert.ok(Math.abs(n.fromBufferAttribute(normal, i).length() - 1) < 1e-5)
      origin.fromBufferAttribute(position, i)
      assert.ok(origin.x > 0.26 && origin.y > 0 && Math.abs(origin.z) < 0.09)
    }
    for (let i = 0; i < triangles.length; i += 3) {
      const x = triangles[i],
        y = triangles[i + 1],
        z = triangles[i + 2]
      origin.fromBufferAttribute(position, x)
      a.fromBufferAttribute(position, y).sub(origin)
      b.fromBufferAttribute(position, z).sub(origin)
      a.cross(b)
      n.fromBufferAttribute(normal, x)
        .add(b.fromBufferAttribute(normal, y))
        .add(b.fromBufferAttribute(normal, z))
      assert.ok(n.dot(a) > 0)
    }
    const attached = new Set()
    for (const cuff of cuffs) {
      origin.set(0, 0, 0)
      for (const i of cuff) origin.add(a.fromBufferAttribute(position, i))
      origin.divideScalar(cuff.length)
      const foot = ox.feet.find((p) => p.position.distanceTo(origin) < 0.007)
      assert.ok(foot)
      attached.add(foot)
    }
    assert.equal(attached.size, 4)
    for (const [leg, foot] of ox.feet.entries()) {
      assert.ok(foot.position.distanceTo(prev[leg]) < 0.005)
      prev[leg].copy(foot.position)
    }
  }
  forget(ox.body)
})

test('点头转颈时，面部曲面与鼻镜同步，木轭下的背脊保持稳定', () => {
  const ox = draughtOx(new Group())
  const { position } = ox.body.getObjectByName('肩胛与四肢').geometry.attributes
  const cheek = [],
    withers = []
  const inv = ox.head.quaternion.clone().invert()
  for (let i = 0; i < position.count; i++) {
    const v = new Vector3().fromBufferAttribute(position, i)
    if (v.x > 0.684) cheek.push([i, v.sub(ox.head.position).applyQuaternion(inv)])
    else if (v.x > 0.505 && v.x < 0.56 && v.y > 0.26) withers.push([i, v])
  }
  assert.ok(cheek.length > 0 && withers.length > 0)
  const actual = new Vector3(),
    expected = new Vector3()
  for (let j = 0; j < 54; j++) {
    ox.step(j * 0.21)
    for (const [i, p] of cheek) {
      expected.copy(p).applyQuaternion(ox.head.quaternion).add(ox.head.position)
      assert.ok(actual.fromBufferAttribute(position, i).distanceTo(expected) < 1e-7)
    }
    for (const [i, p] of withers) assert.ok(actual.fromBufferAttribute(position, i).equals(p))
  }
  forget(ox.body)
})
