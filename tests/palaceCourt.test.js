import assert from 'node:assert/strict'
import test from 'node:test'
import { Raycaster, Vector3 } from 'three'
import { capitalSpec } from '../src/capitals.js'
import { Carpentry } from '../src/construction.js'
import { Ink, forget } from '../src/ink.js'
import { configure } from '../src/land.js'
import { drawPlot } from '../src/scene.js'
import { qualities, town } from '../src/world.js'

const courts = ['changan', 'nanjing', 'shuntian']
test.afterEach(() => configure({ kind: 0, seed: 0 }))

function draw(m, p, preview = false) {
  const b = preview ? new Ink(41) : new Carpentry(41, {}, p)
  b.preview = preview
  drawPlot(b, p, qualities(m, p), 0, [], null, { night: false })
  return b
}

test('三座正殿进深随实际占地变化，旧殿的石基、阶道和守卫岗台保留在原来一排', () => {
  for (const city of courts) {
    configure(capitalSpec(city))
    const m = town(),
      p = Object.values(m).find((p) => p.t === 'palace')
    const compact = { ...p }
    delete compact.plaza
    const old = draw(m, compact),
      court = draw(m, p),
      ghost = draw(m, p, true)
    assert.deepEqual(court.wicks, ghost.wicks)
    assert.ok(court.wicks.length >= 12)
    assert.equal(court.people.length, 2)
    for (const b of [old, court, ghost]) {
      const corners = new Set()
      for (let i = 0; i < b.v.length; i += 3) {
        const x = b.v[i],
          y = b.v[i + 1],
          z = b.v[i + 2]
        if (y > 0.13) continue
        assert.ok(Math.abs(x) <= 1.5 && Math.abs(z) <= (b === old ? 0.5 : 1.5), city)
        if (Math.min(Math.abs(x), Math.abs(z)) > 1.4) corners.add(Math.sign(x) + ',' + Math.sign(z))
      }
      assert.equal(corners.size, b === old ? 0 : 4)
    }
  }
})

test('九格正殿的御道在门前留出平坦的仪仗通道，丹陛台阶逐级升向殿门', () => {
  const ray = new Raycaster()
  for (const city of courts) {
    configure(capitalSpec(city))
    const m = town(),
      p = Object.values(m).find((p) => p.t === 'palace')
    const model = draw(m, p).build(false, true, 3)
    const top = (x, z) => {
      ray.set(new Vector3(x, 4, z), new Vector3(0, -1, 0))
      return ray.intersectObject(model.children[0])[0]?.point.y
    }
    for (const x of [-0.33, 0, 0.33])
      for (const z of [1.18, 1.32, 1.47]) assert.ok(Math.abs(top(x, z) - 0.03) < 1e-6)
    for (const x of [-0.241, 0.241]) {
      let h = 0.03,
        steps = 0
      for (let i = 0; i <= 20; i++) {
        const y = top(x, 1.17 - i * 0.04)
        assert.ok(y >= h - 1e-6 && y <= h + 0.05, city + ' ' + i + ' ' + y + ' ' + h)
        if (y > h + 0.005) steps++
        h = y
      }
      assert.ok(steps >= 11)
    }
    forget(model)
  }
})
