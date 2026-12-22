import assert from 'node:assert/strict'
import test from 'node:test'
import { Box3, Vector3 } from 'three'
import { deer } from '../src/sikaDeer.js'
import { forget } from '../src/ink.js'

test('梅花鹿雌雄轮廓有别，低头觅食时鼻端近地，角、耳和颈部不沉入地面', () => {
  const heights = []
  let wash
  for (const male of [false, true]) {
    const root = deer(male)
    const head = root.getObjectByName(male ? '角鹿' : '雌鹿')
    const box = new Box3().setFromObject(root, true)
    heights.push(box.max.y)
    assert.ok(box.min.x < -0.13 && box.max.x > 0.2 && box.max.x < 0.27)
    const size = box.getSize(new Vector3())
    assert.ok(size.z < 0.23 && size.y < 0.56)
    root.traverse((o) => {
      if (!o.isMesh) return
      wash ??= o.material
      assert.equal(o.material, wash)
      for (const attr of Object.values(o.geometry.attributes)) assert.ok(attr.array.every(Number.isFinite))
    })
    for (let frame = 0; frame <= 40; frame++) {
      const look = frame / 40
      root.userData.pose(0, 0, look, look * 3.6)
      root.updateMatrixWorld(true)
      box.setFromObject(head, true)
      assert.ok(box.min.y > 0)
      if (look === 1) assert.ok(box.min.y < 0.02)
    }
    forget(root)
  }
  assert.ok(heights[1] - heights[0] > 0.08)
})

test('鹿按本地路程四拍落蹄，变速及停下低头时支撑蹄保持原位', () => {
  for (const male of [false, true]) {
    const root = deer(male)
    const feet = root.children.filter((o) => o.name === '鹿蹄')
    assert.equal(feet.length, 4)
    const { pose, stride } = root.userData
    const skin = root.getObjectByName('肩胛与四肢').geometry
    const vertices = skin.attributes.position
    let last = new Map(),
      landings = []
    for (let frame = 0; frame <= 160; frame++) {
      const fraction = frame / 160
      const distance = stride * fraction
      root.position.x = distance
      pose(distance, 0.04 + 0.96 * Math.sin(fraction * Math.PI), 0, fraction)
      root.updateMatrixWorld(true)
      const planted = new Map()
      const bounds = feet.map((o, i) => {
        const box = new Box3().setFromObject(o, true)
        assert.ok(box.min.y >= -1e-7)
        if (o.position.y === 0) {
          const x = o.getWorldPosition(new Vector3()).x
          if (last.has(i)) assert.ok(Math.abs(x - last.get(i)) < 1e-7)
          else if (frame) landings.push({ i, frame })
          planted.set(i, x)
        }
        return box
      })
      assert.ok(planted.size >= 2)
      for (let i = 0; i < feet.length; i += 2) assert.ok(bounds[i].min.x > bounds[i + 1].max.x)
      last = planted
    }
    assert.equal(new Set(landings.map(({ i }) => i)).size, 4)
    assert.equal(landings.length, 4)
    for (let i = 1; i < 4; i++) assert.equal(landings[i].frame - landings[i - 1].frame, 40)
    pose(stride, 0, 1, 3)
    assert.ok(feet.every((o) => o.position.y === 0))
    const rest = vertices.array.slice()
    pose(stride * 1.2, 1, 0, 4)
    pose(stride, 0, 1, 3)
    assert.equal(skin.attributes.position, vertices)
    assert.deepEqual(vertices.array, rest)
    assert.ok(skin.attributes.normal.array.every(Number.isFinite))
    forget(root)
  }
})
