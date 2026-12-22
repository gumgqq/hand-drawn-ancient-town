import * as T from 'three'
import { Ink, TAU } from './ink.js'
import { draughtOx, reinGuide } from './ox.js'
import { cartDriver } from './cartDriver.js'
import { cartFrame, wheelSet, wheelRadius } from './cartJoinery.js'
import { bounds } from './land.js'
import { zAt } from './world.js'

// Both reins run from the hands through fixed rings over the yoke, then
// under the ears to a cheek strap. Update one small tube mesh in place.
const sides = 5,
  toYoke = 14,
  toBridle = 9,
  count = toYoke + toBridle + 1
const fibre = new T.MeshLambertMaterial({ color: 0x794326, side: T.DoubleSide })
function reins(wagon, driver, ox) {
  const shape = new T.BufferGeometry()
  const buffer = () =>
    new T.BufferAttribute(new Float32Array(2 * count * sides * 3), 3).setUsage(T.DynamicDrawUsage)
  const xyz = buffer(),
    normals = buffer()
  shape.setAttribute('position', xyz)
  shape.setAttribute('normal', normals)
  const faces = []
  for (let i = 0; i < 2 * count; i++) {
    if (i % count === count - 1) continue
    for (let k = 0; k < sides; k++) {
      const a = i * sides + k,
        b = i * sides + ((k + 1) % sides)
      faces.push(a, b, a + sides, b, b + sides, a + sides)
    }
  }
  shape.setIndex(faces)
  const mesh = new T.Mesh(shape, fibre)
  mesh.name = '双缰'
  shape.boundingSphere = new T.Sphere(new T.Vector3(0.44, 0.25, 0), 0.31)
  wagon.add(mesh)

  const guide = reinGuide.clone(),
    cheek = ox.anchor.clone()
  const points = Array.from({ length: count }, () => new T.Vector3())
  const tangent = new T.Vector3(),
    u = new T.Vector3(),
    v = new T.Vector3(),
    n = new T.Vector3()
  const angles = Array.from({ length: sides }, (_, k) => [
    Math.cos((TAU * k) / sides),
    Math.sin((TAU * k) / sides),
  ])
  return function draw(t) {
    let slot = 0
    for (let j = 0; j < 2; j++) {
      const s = j ? 1 : -1
      const hand = driver.hands[j]
      guide.z = s * reinGuide.z
      cheek.copy(ox.anchor)
      cheek.z *= s
      cheek.applyQuaternion(ox.head.quaternion).add(ox.head.position)
      const drop = 0.019 + (0.275 - hand.y) * 0.52 + 0.002 * Math.sin(t - 0.4 * s)
      for (let i = 0; i <= toYoke; i++) {
        const f = i / toYoke,
          bend = 4 * f * (1 - f)
        const p = points[i].lerpVectors(hand, guide, f)
        p.y -= bend * drop
        p.z += s * bend * (0.035 + 0.002 * Math.cos(t + f * 2))
      }
      for (let i = 1; i <= toBridle; i++) {
        const f = i / toBridle,
          bend = 4 * f * (1 - f)
        const p = points[toYoke + i].lerpVectors(guide, cheek, f)
        p.y -= 0.031 * bend
        p.z += s * 0.016 * bend
      }
      for (let i = 0; i < count; i++) {
        const p = points[i]
        tangent.subVectors(points[Math.min(count - 1, i + 1)], points[Math.max(0, i - 1)]).normalize()
        u.set(-tangent.y, tangent.x, 0).normalize()
        v.crossVectors(tangent, u)
        for (const [c, d] of angles) {
          n.copy(u).multiplyScalar(c).addScaledVector(v, d)
          xyz.setXYZ(slot, p.x + 0.00235 * n.x, p.y + 0.00235 * n.y, p.z + 0.00235 * n.z)
          normals.setXYZ(slot++, n.x, n.y, n.z)
        }
      }
    }
    xyz.needsUpdate = normals.needsUpdate = true
  }
}

// The contact washes share the street crowd's instanced shadow plane.
const contact = [
  [-0.022, 0, 2.67, 1.98],
  [0, 0.16, 0.92, 0.46],
  [0, -0.16, 0.92, 0.46],
  [0.47, 0, 2.03, 1.55],
  [0.638, 0, 0.95, 0.91],
]
export const cartFootprints = contact.length + 4

export function oxCart(b = new Ink()) {
  const axle = new Ink()
  b.at(0, 0, 0, 0, 0.001, () => cartFrame(b))
  axle.at(0, 0, 0, 0, 0.001, () => wheelSet(axle))
  const wagon = b.build(false, false),
    spinner = axle.build(false, false)
  wagon.name = '河街牛车'
  spinner.name = '木轮'
  spinner.position.y = wheelRadius
  wagon.add(spinner)
  const ox = draughtOx(wagon),
    driver = cartDriver(wagon)
  const tension = reins(wagon, driver, ox)
  const matrix = new T.Matrix4()
  function shadows(batch, offset) {
    if (!wagon.visible) return offset
    wagon.updateMatrix()
    for (const [x, z, w, d] of contact) {
      matrix.makeScale(w, 1, d).setPosition(x, 0.005, z).premultiply(wagon.matrix)
      batch.setMatrixAt(offset++, matrix)
    }
    for (const { position } of ox.feet) {
      const radius = 0.34 - (position.y - 0.015) * 11
      matrix
        .makeScale(radius, 1, radius)
        .setPosition(position.x + 0.004, 0.006, position.z)
        .premultiply(wagon.matrix)
      batch.setMatrixAt(offset++, matrix)
    }
    return offset
  }
  let previous
  function step(t, distance) {
    spinner.rotation.z = -distance / wheelRadius
    if (previous === t) return
    previous = t
    ox.step(t)
    driver.step(t)
    tension(t)
  }
  // Keep the wheel phase continuous across both ends of the original quay
  // route. A single gait clock also keeps the seated figure and reins in sync.
  function travel(time) {
    if (!wagon.visible) return
    const d = time * 0.298 + 4.51
    const end = bounds.max - bounds.center - 0.65
    const phase = d % (4 * end)
    const x = bounds.center + end - Math.abs(phase - 2 * end)
    wagon.position.set(x, 0.015, zAt(x, -2.3))
    wagon.rotation.y =
      (phase > 2 * end ? Math.PI : 0) - Math.atan2(zAt(x + 0.01, -2.3) - zAt(x - 0.01, -2.3), 0.02)
    step(time * 7.42, d)
  }
  step(0, 0)
  return { wagon, spinner, ox, driver, step, travel, shadows }
}
