import test from 'node:test'
import assert from 'node:assert/strict'
import { building, roof } from '../src/craft.js'
import { Carpentry, advanceBuilding } from '../src/construction.js'
import { forget, relight } from '../src/ink.js'

test('攒尖顶随款式改变坡度，四脊在同一点收束，正脊屋面只留两端卷尾', () => {
  for (const look of [0, 1, 2]) {
    for (const cap of [0, 0.54]) {
      const b = new Carpentry(5)
      b.look = look
      const peak = 0.62 + roof(b, 0.62, 0.915, 0.915, 0.337, cap, '#536974')
      const tips = new Set()
      for (let i = 0; i < b.v.length; i += 3) {
        const x = b.v[i],
          y = b.v[i + 1],
          z = b.v[i + 2]
        if (cap && y > peak + 0.064) {
          assert.ok(Math.abs(x) > 0.09)
          tips.add(Math.sign(x))
        }
        if (!cap) {
          assert.ok(y < peak + 0.019)
          if (y >= peak) assert.ok(Math.hypot(x, z) < 0.019)
        }
      }
      if (cap) assert.deepEqual(tips, new Set([-1, 1]))
      assert.equal(b.curves.length, 0)
    }
  }
})

test('亭榭、佛塔、钟鼓楼的宝顶接合最高一层瓦面，檐铃、石阶与灯火收在格内', () => {
  for (const t of ['garden', 'pavilion', 'bell', 'drum', 'tower'])
    for (const look of [0, 1, 2])
      for (const region of ['lake', 'snow']) {
        const b = new Carpentry(57)
        building(b, t, {}, { night: false }, region, null, look)
        const roofs = b.spans.filter((span) => span.kind === 'roof')
        const summit = roofs.at(-2),
          crown = roofs.at(-1)
        assert.ok(summit.top - crown.pivot > 0.035 && summit.top - crown.pivot < 0.07, t + look)
        assert.ok(crown.top - summit.top > 0.1, t + look)
        for (let i = crown.v; i < crown.endV; i += 3) {
          const radius = Math.hypot(b.v[i], b.v[i + 2])
          assert.ok(radius < 0.08)
          if (b.v[i + 1] === crown.top) assert.ok(radius < 0.001)
        }
        for (const data of [b.v, b.l, b.wicks])
          assert.ok(data.every((n, i) => Number.isFinite(n) && (i % 3 === 1 || Math.abs(n) < 0.49)), t + look)
        if (t === 'garden' || t === 'pavilion') assert.ok(b.v.length / 9 < 7000 && b.wicks.length)
        const group = b.build(false, true, 3)
        try {
          b.attach(group, 0)
          assert.ok(advanceBuilding(group, 10))
          relight(group, true)
          assert.ok(group.children.every((o) => o.geometry.attributes.color.array.every(Number.isFinite)))
        } finally {
          forget(group)
        }
      }
})
