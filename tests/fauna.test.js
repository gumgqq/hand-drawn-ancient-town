import assert from 'node:assert/strict'
import test from 'node:test'
import { Group, Matrix4, Scene, Vector3 } from 'three'
import { bird, species } from '../src/birds.js'
import { coats, companion } from '../src/companions.js'
import { AnimalInk, oval, plume } from '../src/fauna.js'
import { forget } from '../src/ink.js'
import { draughtOx } from '../src/ox.js'
import { Spectacles } from '../src/spectacles.js'

function encounter(id) {
  return { id, start: 0, end: 18, position: [0, 0, 0], site: { t: 'gate', r: -4 }, seed: 7 }
}

test('绒毛曲面两极的法线完整，正向与侧向飞羽都有宽度', () => {
  const b = new AnimalInk()
  b.at(34, 108, -41, 0.93, 0.001, () => oval(b, 17, 0, 15, 4, 6, 5, '#ca894b', 10))
  const body = b.build()
  const { normal, position } = body.children[0].geometry.attributes
  const v = new Vector3()
  for (let j = 0; j < normal.count; j++) {
    v.fromBufferAttribute(normal, j)
    assert.ok(Math.abs(v.length() - 1) < 0.00001)
    if (Math.abs(position.getY(j) - 108) > 0.00599) assert.equal(Math.abs(v.y), 1)
  }
  forget(body)
  for (const tip of [
    [-0.14, 0, 0],
    [0, 0, 0.14],
    [0, 0, -0.14],
  ]) {
    const ink = new AnimalInk()
    plume(ink, [0, 0, 0], tip, 0.014, '#aec7bc', Math.sign(tip[2]) || 1)
    const wing = ink.build()
    const g = wing.children[0].geometry
    g.computeBoundingBox()
    const extent = g.boundingBox.getSize(v)
    assert.ok((tip[0] ? extent.z : extent.x) > 0.018)
    forget(wing)
  }
})

test('街巷、飞鸟、林间及水上动物共用同一套晕染材质，所有顶点与颜色属性有效', () => {
  const scene = new Scene(),
    stage = new Spectacles(scene)
  let paint
  function check(group) {
    let meshes = 0
    group.traverse((o) => {
      if (!o.isMesh) return
      meshes++
      paint ??= o.material
      assert.equal(o.material, paint)
      const { position, color, normal } = o.geometry.attributes
      for (const attr of [position, color, normal]) {
        assert.equal(attr.count, position.count)
        assert.ok(attr.array.every(Number.isFinite))
      }
    })
    assert.ok(meshes > 0)
    forget(group)
  }
  for (const i of coats.keys()) check(companion(i).body)
  check(draughtOx(new Group()).body)
  for (const key of Object.keys(species)) check(bird(key).body)
  for (const id of ['deer', 'hares', 'butterfly', 'ducks', 'carp', 'doves']) {
    stage.prepare(encounter(id), [], 1.72)
    check(stage.group.children[0])
  }
  stage.prepare(null, [], 18)
  assert.equal(scene.children.length, 0)
})

test('萤虫和光点始终同步移动，收场同时释放两个实例缓冲区', () => {
  const scene = new Scene(),
    stage = new Spectacles(scene),
    event = encounter('firefly')
  const a = new Matrix4(),
    b = new Matrix4(),
    p = new Vector3(),
    q = new Vector3()
  for (const t of [0.14, 1.9, 8.7, 17.9]) {
    stage.prepare(event, [], t)
    const [glow, swarm] = stage.group.children
    assert.ok(glow.isInstancedMesh && swarm.isInstancedMesh)
    assert.equal(swarm.count, glow.count)
    for (let j = 0; j < glow.count; j++) {
      glow.getMatrixAt(j, a)
      swarm.getMatrixAt(j, b)
      assert.deepEqual(p.setFromMatrixPosition(a), q.setFromMatrixPosition(b))
    }
  }
  let released = 0
  for (const o of stage.group.children) o.addEventListener('dispose', () => released++)
  stage.prepare(null, [], 18)
  assert.equal(released, 2)
  assert.equal(scene.children.length, 0)
})
