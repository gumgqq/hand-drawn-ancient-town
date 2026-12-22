import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { configure, bend, bounds, MARSH, PORT } from '../src/land.js'
import { random } from '../src/world.js'
import { fleetSize, Voyages } from '../src/voyages.js'
import { luteGrip } from '../src/crafts.js'
import { walker, walkPose } from '../src/figures.js'
import { forget } from '../src/ink.js'

function fleet(kind, seed = 451, size = 0, hydro = 'river') {
  const spec = { kind, seed, size, hydro }
  configure(spec)
  return new Voyages(spec, random(seed))
}

test('无河不行船，莲洲窄水只通小舟，海港外帆沿岸分流', () => {
  for (const kind of [0, 3, 5, 7]) {
    const dry = fleet(kind, 46, 1, 'inland')
    for (const t of [0, 300]) assert.equal(dry.update(t, false, 'sunny').length, 0)
  }
  for (const kind of [0, 2, 4, PORT, 7, 8, MARSH]) {
    for (const size of [0, 1, 2]) {
      const sim = fleet(kind, 723 + size * 98, size)
      let sailed = false
      for (let t = 0; t < 600; t += 0.5) {
        const runs = sim.update(t, false, 'sunny')
        assert.ok(runs.length <= fleetSize)
        assert.equal(new Set(runs.map((v) => v.slot)).size, runs.length)
        for (const [index, v] of runs.entries()) {
          assert.ok(Number.isFinite(v.yaw))
          if (v.big) {
            sailed = true
            const edge = Math.abs(v.z) - bounds.r
            assert.ok(edge > (kind === PORT ? 2.3 : 1.82) && edge < 2.41)
          } else {
            const lane = (v.z - bend(v.x)) * v.dir
            assert.ok(lane > 0.32 && lane < 0.51)
          }
          for (const lead of runs.slice(0, index)) {
            if (lead.side !== v.side || lead.big !== v.big) continue
            assert.equal(lead.dir, v.dir)
            assert.ok(lead.u - v.u >= (v.big ? 3.2999 : 2.1499))
          }
        }
      }
      assert.equal(sailed, kind !== MARSH)
    }
  }
})

test('出场时间、船身和航速有变化，在地图外换船，暂停及天气切换不重排在途船只', () => {
  const sim = fleet(0, 8741)
  const first = structuredClone(sim.update(0, false, 'sunny'))
  assert.deepEqual(sim.update(0, true, 'rain'), first)
  const seen = new Set(sim.runs),
    times = [],
    speeds = new Set(),
    slots = new Set()
  let last = new Set(sim.runs)
  for (let t = 0.25; t < 900; t += 0.25) {
    const runs = sim.update(t, t % 70 > 60, t % 40 > 30 ? 'rain' : 'sunny')
    for (const v of last) if (!runs.includes(v)) assert.ok(v.u >= sim.span)
    for (const v of runs)
      if (!seen.has(v)) {
        assert.ok(v.u <= -sim.span + 0.001)
        seen.add(v)
        if (v.big) continue
        times.push(t)
        speeds.add(v.speed.toFixed(2))
        slots.add(v.slot)
      }
    last = new Set(runs)
  }
  const gaps = times.slice(1).map((t, j) => t - times[j])
  assert.ok(Math.max(...gaps) > 25 && Math.min(...gaps) < 12)
  assert.ok(speeds.size >= 6 && slots.size >= 4)
  assert.deepEqual(fleet(0, 8741).update(0, false, 'sunny'), first)
  assert.notDeepEqual(fleet(0, 9921).update(0, false, 'sunny'), first)
})

test('雪夜比晴日疏落，龙舟到来时小舟让开河心，离开后回到航道', () => {
  function volume(night, weather) {
    const sim = fleet(0, 1978)
    let sum = 0
    for (let t = 0; t < 1200; t += 2) sum += sim.update(t, night, weather).length
    return sum
  }
  const day = volume(false, 'sunny')
  assert.ok(volume(true, 'snow') < day * 0.61)
  assert.ok(volume(false, 'rain') < day)
  const sim = fleet(0),
    ferry = sim.update(6, false, 'sunny').find((v) => !v.big)
  const z = ferry.z
  sim.update(6, false, 'sunny', { id: 'dragon', position: [ferry.x, 0, 0], start: 4, end: 11 })
  assert.ok(Math.abs((ferry.z - bend(ferry.x)) * ferry.dir - 0.613) < 1e-6)
  sim.update(6, false, 'sunny')
  assert.equal(ferry.z, z)
})

test('琵琶伎行走时左手稳住琴颈，右手在琴面拨动，货郎的手搭着扁担', () => {
  const p = walker(15, 'musician')
  const [left, right] = p.arms.map(([arm, s]) => {
    const hand = new Vector3(...luteGrip(s)).multiplyScalar(0.001)
    return { arm, hand, local: hand.clone().sub(arm.position) }
  })
  let max = 0
  for (let n = 0; n < 60; n++) {
    walkPose(p, n * 0.2, n / 24)
    for (const { arm, hand, local } of [left, right]) {
      arm.updateMatrix()
      const delta = local.clone().applyMatrix4(arm.matrix).distanceTo(hand)
      assert.ok(delta < (arm === left.arm ? 1e-7 : 0.005))
      max = Math.max(max, delta)
    }
  }
  assert.ok(max > 0.004)
  forget(p.body)
  const porter = walker(5, 'porter')
  const hand = porter.body.children.find((o) => o.position.z === 0.032)
  const pos = hand.children[0].geometry.attributes.position
  const touch = new Vector3(0.066, 0.167, 0.046).sub(hand.position)
  assert.ok(
    Array.from({ length: pos.count }, (_, i) => new Vector3().fromBufferAttribute(pos, i)).some(
      (v) => v.distanceTo(touch) < 0.011,
    ),
  )
  forget(porter.body)
})
