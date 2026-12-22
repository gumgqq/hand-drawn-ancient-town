import assert from 'node:assert/strict'
import test from 'node:test'
import { coats, companion } from '../src/companions.js'
import { forget, TAU } from '../src/ink.js'
import { walkCrowd } from '../src/traffic.js'
import { configure } from '../src/land.js'

test('猫犬从支撑到抬脚、减速和停步，前肘朝后、后膝朝前，皮毛截面没有反折', () => {
  const cadence = []
  for (const [i, c] of coats.entries()) {
    const p = companion(i)
    cadence.push((p.pace * p.strideRate) / (TAU * p.body.scale.x))
    for (let k = 0; k < 180; k++) {
      const moving = k < 120 ? 1 : (179 - k) / 60
      p.pose((k * TAU) / 120, k / 60, moving)
      let planted = 0
      for (const { geometry, pos, x, y, rear, outline, lift } of p.legs) {
        if (lift < 1e-6) planted++
        // Signed displacement of the elbow/stifle from the line joining
        // the other two joint centres in the animal's sagittal plane.
        const bend = (x[2] - x[1]) * (y[3] - y[1]) - (x[3] - x[1]) * (y[2] - y[1])
        assert.ok(rear ? bend > 0 : bend < 0, c.name)
        const n = pos.count / outline.length
        const normal = geometry.getAttribute('normal')
        for (let j = n; j < pos.count; j++) {
          assert.ok(pos.getY(j) > pos.getY(j - n), c.name)
          if (!(k % 12)) {
            const length = Math.hypot(normal.getX(j), normal.getY(j), normal.getZ(j))
            assert.ok(Math.abs(1 - length) < 1e-5, c.name)
          }
        }
      }
      assert.ok(planted >= 2, c.name)
    }
    const versions = p.legs.map((l) => l.pos.version)
    p.pose(0.87, 6.6, 0)
    assert.deepEqual(
      p.legs.map((l) => l.pos.version),
      versions,
    )
    forget(p.body)
  }
  const cats = cadence.filter((_, i) => !coats[i].dog),
    dogs = cadence.filter((_, i) => coats[i].dog)
  assert.ok(Math.max(...cats) < Math.min(...dogs))
})

test('猫犬从各自的行走时钟恢复，停下嗅闻时四脚收稳', () => {
  configure({ kind: 0, seed: 8, hydro: 'river' })
  const pets = coats.map((_, i) => companion(i))
  walkCrowd(pets, 6, 1, [])
  assert.equal(new Set(pets.map((p) => p.motion.step)).size, pets.length)
  const cat = pets[0]
  assert.equal(cat.motion.moving, 0)
  cat.pose(cat.motion.step, 6, cat.motion.moving)
  assert.ok(cat.legs.every((l) => l.lift === 0))
  for (const p of pets) forget(p.body)
})
