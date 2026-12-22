import test from 'node:test'
import assert from 'node:assert/strict'
import { Ink, forget, washPanel } from '../src/ink.js'
import { appearance, face, adultFace, eyeHeight } from '../src/attire.js'
import { jobs } from '../src/residents.js'

function head(i, job, scale = 1) {
  const a = appearance(i, job)
  const b = new Ink()
  face(b, 0.005 * scale, eyeHeight * scale, adultFace * scale, a.skin, a.little, a.old, a)
  return b
}

test('各行当的脸部设色、笔线、法线有限，复用画稿时不会改变身量', () => {
  for (const [i, job] of jobs.entries()) {
    const a = head(i, job),
      cart = head(i, job, 1000)
    assert.ok(a.v.length / 3 < 3100, job)
    assert.deepEqual(a.c, cart.c)
    assert.deepEqual(a.i, cart.i)
    for (const key of ['v', 'l']) {
      assert.ok(a[key].length > 0)
      assert.ok(
        a[key].every((n, k) => Math.abs(n * 1000 - cart[key][k]) < 0.000001),
        job,
      )
    }
    const model = a.build()
    model.traverse((o) => {
      if (o.isMesh) assert.ok(o.geometry.attributes.normal.array.every(Number.isFinite))
      if (o.geometry) assert.ok(o.geometry.attributes.color.array.every(Number.isFinite))
    })
    forget(model)
  }
})

test('不同年龄、行当及同一行当不同脸型，分别保持可重现的轮廓', () => {
  const basic = head(0, 'neighbour')
  for (const role of ['youngster', 'elder', 'woman', 'guard']) {
    assert.notDeepEqual(head(0, role).v, basic.v)
  }
  assert.notDeepEqual(head(1, 'neighbour').v, basic.v)
  assert.deepEqual(head(0, 'neighbour').v, basic.v)
})

test('屋面与衣襟分染共用原四角，斜分线的两侧颜色相合', () => {
  const b = new Ink()
  washPanel(b, [0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0], '#ffffff', 0.5, 0.9, 0.8, 1)
  assert.equal(b.v.length, 18)
  const reds = b.c.filter((_, i) => i % 3 === 0)
  assert.deepEqual(reds, [0.4, 0.5, 0.9 * 0.8, 0.5, 0.9, 0.9 * 0.8])
})
