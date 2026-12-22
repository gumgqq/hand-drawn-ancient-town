import assert from 'node:assert/strict'
import test from 'node:test'
import { Scene } from 'three'
import { capitalSpec } from '../src/capitals.js'
import { Fleet } from '../src/fleet.js'
import { bounds, configure, land } from '../src/land.js'
import { freighterLength, freighterHelm } from '../src/riverFreighter.js'
import { waterLevel } from '../src/tidalReach.js'
import { Voyages, ferries } from '../src/voyages.js'
import { random } from '../src/world.js'

test.afterEach(() => configure({ kind: 0, seed: 0 }))

test('仅宽江航线换双桅货船，撤回填江能恢复船工和弯曲尾流，切换城市不残留', () => {
  const scene = new Scene(),
    fleet = new Fleet(scene)
  const spec = capitalSpec('linan')
  configure(spec)
  const trips = new Voyages(land, random(11))
  fleet.prepare(trips)
  const sail = () => {
    const runs = trips.update(0, false, 'sunny')
    fleet.sail(runs, 0)
    return runs.find((v) => v.big)
  }
  const active = sail()
  assert.ok(active)
  const ferry = fleet.slots[0]
  assert.equal(ferry.wake.name, 'ferry')
  const vessel = fleet.slots[active.slot]
  assert.ok(vessel.hull.visible && vessel.wake.visible)
  assert.equal(vessel.wake.name, 'freighter')
  assert.deepEqual(vessel.rower.root.position.toArray(), freighterHelm)
  assert.equal(vessel.wake.scale.x, freighterLength / 1.276)
  assert.ok(vessel.wake.position.y > waterLevel && vessel.wake.position.y < waterLevel + 0.008)
  assert.equal(vessel.wake.material.uniforms.flow.value.z, active.wakeCurve * vessel.wake.scale.x)
  for (const plane of vessel.hull.children[0].material.clippingPlanes)
    assert.equal(plane.constant, bounds.width / 2)
  trips.estuary = false
  fleet.prepare(trips)
  assert.equal(fleet.slots[ferries].wake.name, 'junk')
  assert.equal(fleet.slots[0], ferry)
  assert.ok(!vessel.hull.visible && !vessel.wake.visible)
  assert.equal(vessel.hull.parent, null)
  trips.estuary = true
  fleet.prepare(trips)
  assert.equal(sail(), active)
  assert.equal(fleet.slots[active.slot], vessel)
  assert.ok(vessel.hull.visible)
  configure(capitalSpec('changan'))
  fleet.prepare(new Voyages(land))
  assert.equal(scene.children.length, 0)
  configure(capitalSpec('kaifeng'))
  fleet.prepare(new Voyages(land))
  assert.equal(fleet.slots[active.slot].wake.name, 'junk')
  assert.equal(fleet.slots[0], ferry)
  assert.equal(vessel.wake.parent, null)
})
