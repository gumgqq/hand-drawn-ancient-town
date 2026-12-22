import * as T from 'three'
import { Ink } from './ink.js'
import { bounds } from './land.js'
import { boat } from './terrain.js'
import { riverFreighter, freighterHelm } from './riverFreighter.js'
import { boatman } from './boatman.js'
import { makeWake, driftWake } from './wake.js'
import { waterLevel } from './tidalReach.js'
import { ferries, fleetSize } from './voyages.js'

// Keep the ferry and offshore models on their original routes. Reuse
// hulls and oars across departures, including after a terrain undo.
export class Fleet {
  constructor(scene) {
    this.scene = scene
    this.materials = new Map()
    this.edges = [
      new T.Plane(new T.Vector3(1, 0, 0)),
      new T.Plane(new T.Vector3(-1, 0, 0)),
      new T.Plane(new T.Vector3(0, 0, -1)),
    ]
    this.models = new Map()
    this.slots = []
  }

  vessel(kind, variant) {
    const b = new Ink()
    const freight = kind === 'freighter'
    if (freight) riverFreighter(b, variant)
    else boat(b, kind === 'junk', variant)
    const hull = b.build(false, false)
    const rower = boatman(hull, kind !== 'ferry', freight ? freighterHelm : null)
    const wake = makeWake(kind)
    hull.traverse((part) => {
      const m = part.material
      if (!m) return
      if (!this.materials.has(m)) {
        const copy = m.clone()
        copy.clippingPlanes = this.edges
        copy.onBeforeCompile = m.onBeforeCompile
        this.materials.set(m, copy)
      }
      part.material = this.materials.get(m)
    })
    hull.visible = false
    return { hull, rower, wake, freight }
  }

  prepare(voyages) {
    for (const plane of this.edges) plane.constant = bounds.width / 2
    for (const { hull, wake } of this.slots) {
      hull.visible = wake.visible = false
      this.scene.remove(hull, wake)
    }
    this.slots.length = 0
    if (!voyages.enabled) return
    for (let i = 0; i < fleetSize; i++) {
      const kind = i < ferries ? 'ferry' : voyages.estuary ? 'freighter' : 'junk'
      const key = kind + i
      if (!this.models.has(key)) this.models.set(key, this.vessel(kind, i % 3))
      const slot = this.models.get(key)
      this.slots.push(slot)
      this.scene.add(slot.hull, slot.wake)
    }
  }

  sail(runs, time) {
    for (const { hull, wake } of this.slots) hull.visible = wake.visible = false
    for (const run of runs) {
      const { hull, rower, wake, freight } = this.slots[run.slot]
      const { x, z, yaw, phase } = run
      driftWake(wake, x, z, yaw, run.motionSpeed ?? run.speed, phase, 1, run.wakeCurve)
      hull.visible = true
      hull.position.set(x, waterLevel + 0.008 + (freight ? 0.006 : 0.009) * Math.sin(time * 2 + phase), z)
      hull.rotation.y = yaw
      hull.rotation.z = (freight ? 0.006 : 0.012) * Math.sin(time + phase)
      rower.stroke(run.stroke, run.slot)
    }
  }
}
