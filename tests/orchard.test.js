import test from 'node:test'
import assert from 'node:assert/strict'
import { Ink, forget } from '../src/ink.js'
import { building } from '../src/craft.js'
import { configure } from '../src/land.js'
import { advanceFlowers, plantWindow } from '../src/phenology.js'

test.afterEach(() => configure({ kind: 0, seed: 0 }))

test('梅、桃、海棠的花、叶和枝梗在同一格内错开生长，落叶后墨线随叶收回', () => {
  configure({ kind: 0, seed: 305, size: 3 })
  const x = 11,
    r = 15
  for (const [t, budget] of [
    ['plum', 4400],
    ['peach', 7500],
    ['crabapple', 5000],
  ]) {
    const { peak } = plantWindow(t, x, r)
    for (let look = 0; look < 3; look++) {
      const b = new Ink(8549)
      b.site = { x, r, t, look }
      building(b, t, {}, false, 'capital', null, look)
      const double = look === 1 && t !== 'plum'
      assert.ok(b.v.length / 9 <= (double ? 2 : 1) * budget)
      const o = b.build(false, true, 2)
      const { parts, buffers } = o.userData.garden
      const leaves = parts.filter((s) => s.part === 'leaves')
      const flowers = parts.filter((s) => s.part === 'bloom')
      assert.ok(leaves.length && flowers.length && leaves.every((s) => s.ink))
      advanceFlowers(o, peak)
      assert.ok(flowers.some((s) => s.scale === 1))
      advanceFlowers(o, 187)
      assert.ok(leaves.every((s) => s.scale === 1) && flowers.every((s) => s.scale === 0))
      for (const { array } of buffers) assert.ok(array.every((v, i) => i % 3 === 1 || Math.abs(v) <= 0.495))
      advanceFlowers(o, 350)
      for (const s of leaves) {
        assert.equal(s.scale, 0)
        for (let i = s.line; i < s.last; i++)
          assert.ok(Math.abs(buffers[1].array[i] - s.anchor[i % 3]) < 1e-6)
      }
      forget(o)
    }
  }
})
