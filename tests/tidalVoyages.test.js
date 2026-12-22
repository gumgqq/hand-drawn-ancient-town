import assert from 'node:assert/strict'
import test from 'node:test'
import { Raycaster, Vector3 } from 'three'
import { capitalSpec } from '../src/capitals.js'
import { forget } from '../src/ink.js'
import { bounds, configure } from '../src/land.js'
import { openEstuary } from '../src/qiantang.js'
import { freighterLength, freighterWidth } from '../src/riverFreighter.js'
import { terrain } from '../src/terrain.js'
import { Voyages } from '../src/voyages.js'
import { random } from '../src/world.js'

const spec = capitalSpec('linan')
test.beforeEach(() => configure(spec))
test.afterEach(() => configure({ kind: 0, seed: 0 }))

// Include the rubbing strakes and a little extra room for pitching.
const half = freighterLength / 2 + 0.03
const beam = freighterWidth / 2 + 0.065
function clearance(a, b) {
  const extent = (p, x, z) => half * Math.abs(p.c * x - p.s * z) + beam * Math.abs(p.s * x + p.c * z)
  const gap = (x, z) => Math.abs((a.x - b.x) * x + (a.z - b.z) * z) - extent(a, x, z) - extent(b, x, z)
  return Math.max(gap(a.c, -a.s), gap(a.s, a.c), gap(b.c, -b.s), gap(b.s, b.c))
}

test('钱塘江双向货船全程错船有余量，船首尾、长橹外缘和尾流中线均落在实景水面', () => {
  const sim = new Voyages(spec, random(1163))
  const runs = sim.update(0, false, 'sunny')
  const ground = terrain()
  const mesh = ground.children[0]
  const ray = new Raycaster(new Vector3(), new Vector3(0, -1, 0))
  const edge = bounds.width / 2
  try {
    const lanes = [-1, 1].map((dir) => {
      const v = runs.find((p) => p.big && p.dir === dir)
      assert.ok(v)
      const samples = []
      // Scan each lane independently. This also checks meetings that
      // the particular departure times of this seed would never produce.
      for (let i = 0; i <= 420; i++) {
        v.u = ((2 * i) / 420 - 1) * v.span
        sim.update(0, false, 'sunny')
        const c = Math.cos(v.yaw),
          s = Math.sin(v.yaw)
        const wet = (u, w) => {
          const x = v.x + c * u + s * w,
            z = v.z - s * u + c * w
          if (x >= edge || z >= edge) return
          ray.ray.origin.set(x, 3, z)
          const [hit] = ray.intersectObject(mesh, false)
          assert.equal(mesh.geometry.attributes.finish.getX(hit.face.a), 6, '触岸 ' + [x, z, u, w])
        }
        assert.equal(Math.sign(c), dir)
        assert.ok(Math.abs(v.wakeCurve) < 0.14)
        for (const u of [-half, half]) for (const w of [-beam, beam]) wet(u, w)
        for (const u of [-1.66, -1.48, -1.25, -1.04, -0.93]) wet(u, 0.91)
        for (const u of [-3, -5.45]) wet(u, (u + 1.41) ** 2 * v.wakeCurve)
        samples.push({ x: v.x, z: v.z, c, s })
      }
      return samples
    })
    for (const a of lanes[0])
      for (const b of lanes[1]) {
        if (Math.abs(a.x - b.x) > 3.5 || Math.abs(a.z - b.z) > 3.5) continue
        assert.ok(clearance(a, b) > 0.1, '交会过近 ' + [a.x, a.z, b.x, b.z])
      }
  } finally {
    forget(ground)
  }
})

test('顺流和逆流均按弧长行船，同向船不追尾，船身与尾波整段离开画框后才复用', () => {
  function sail(night, weather) {
    const sim = new Voyages(spec, random(2135))
    let seen = new Map(),
      total = 0
    const mouths = new Set()
    const edge = bounds.width / 2
    const outside = (p) => assert.ok(Math.max(p.x, p.z) > edge + 6.2)
    for (let t = 0; t < 1500; t += 0.25) {
      const runs = sim.update(t, night, weather).filter((v) => v.big)
      assert.ok(runs.length <= 3)
      const next = new Map()
      for (const [i, v] of runs.entries()) {
        if (Math.max(v.x, v.z) < edge) total++
        for (const p of runs.slice(0, i)) if (v.dir === p.dir) assert.ok(p.u - v.u >= 8.3999)
        const prev = seen.get(v)
        if (prev) {
          const step = Math.hypot(v.x - prev.x, v.z - prev.z)
          assert.ok(Math.abs(step * 4 - v.motionSpeed) < 0.001)
          assert.ok(Math.abs(v.yaw - prev.yaw) < 0.03)
        } else if (t) outside(v)
        next.set(v, { x: v.x, z: v.z, yaw: v.yaw })
      }
      for (const [v, prev] of seen)
        if (!next.has(v)) {
          outside(prev)
          mouths.add(v.dir)
        }
      seen = next
    }
    assert.equal(mouths.size, 2)
    return total / 6000
  }
  const day = sail(false, 'sunny')
  assert.ok(day > 1.5 && day < 2.5)
  assert.ok(sail(true, 'snow') < day * 0.65)
})

test('填江即撤货船，城内摆渡继续，撤销后原船按原航道复航', () => {
  const sim = new Voyages(spec, random(1163))
  const active = sim.update(0, false, 'sunny')
  const cargo = structuredClone(active.filter((v) => v.big))
  const ferries = structuredClone(active.filter((v) => !v.big))
  sim.estuary = openEstuary({ ...spec, terrain: { '8,16': 0 } })
  assert.deepEqual(sim.update(0, false, 'sunny'), ferries)
  const sea = sim.update(12, false, 'sunny').filter((v) => v.big)
  assert.ok(sea.length && sea.every((v) => Math.abs(v.z) > bounds.r && v.wakeCurve === undefined))
  sim.estuary = openEstuary(spec)
  assert.deepEqual(
    sim.update(12, false, 'sunny').filter((v) => v.big),
    cargo,
  )
})
