import test from 'node:test'
import assert from 'node:assert/strict'
import { building, watchPosts } from '../src/craft.js'
import { Carpentry, advanceBuilding } from '../src/construction.js'
import { forget } from '../src/ink.js'

test('施工期间，人物及手持物的线和面全部排除，落成才完整出现', () => {
  for (const [t, q, count] of [
    ['stage', { opera: true }, 9],
    ['tea', { tea: true }, 2],
    ['fruit', {}, 1],
    ['bun', {}, 1],
    ['fish', {}, 1],
    ['fishing', {}, 1],
    ['gate', {}, 2],
    ['palace', {}, 2],
    ['sentry', {}, 2],
    ['courtHall', {}, 2],
    ['customs', {}, 2],
  ]) {
    const b = new Carpentry(2, {}, { x: 2, r: 3, t })
    building(b, t, q, false, 'capital', null, 2)
    watchPosts(b, t)
    assert.equal(b.people.length, count, t)
    const group = b.build(false, true, 3)
    b.schedule()(group, 4)
    const end = group.userData.construction.end
    assert.equal(advanceBuilding(group, end - 0.001), false)
    for (const child of group.children) {
      const geometry = child.geometry
      const drawn = geometry.index.array
      const included = new Uint8Array(geometry.attributes.position.count)
      for (const i of drawn) included[i] = 1
      assert.ok(drawn.length > 0)
      assert.equal(drawn.length % (child.isMesh ? 3 : 2), 0)
      let total = 0
      for (const part of b.people) {
        const from = child.isMesh ? part.v : part.l,
          to = child.isMesh ? part.endV : part.endL
        assert.ok(to > from, t)
        assert.ok(!included.subarray(from, to).some(Boolean), t)
        total += to - from
      }
      assert.equal(drawn.length + total, included.length, t)
    }
    assert.equal(advanceBuilding(group, end), true)
    for (const child of group.children) {
      assert.equal(child.geometry.index, null)
      assert.equal(child.geometry.attributes.raising, undefined)
    }
    forget(group)
  }
})

test('三款戏台都有琵琶、歌舞、持扇角色和看客，市集旁增加观众，儿童较矮', () => {
  for (const look of [0, 1, 2])
    for (const opera of [true, false]) {
      const b = new Carpentry()
      building(b, 'stage', { opera }, false, 'capital', null, look)
      assert.equal(b.people.length, opera ? 9 : 6)
      const heights = b.people.map(({ v, endV }) => {
        let min = Infinity,
          max = -Infinity
        for (let i = v * 3; i < endV * 3; i += 3) {
          const y = b.v[i + 1]
          min = Math.min(y, min)
          max = Math.max(y, max)
          assert.ok(Math.abs(b.v[i]) < 0.5 && Math.abs(b.v[i + 2]) < 0.5)
        }
        return max - min
      })
      assert.ok(heights[4] < 0.219)
      assert.ok(heights.filter((_, i) => i !== 4).every((h) => h > 0.22 && h < 0.34))
    }
})
