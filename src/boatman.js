import { strawHat } from './crafts.js'
import * as T from 'three'
import { Ink, TAU } from './ink.js'
import { eyeHeight, adultFace, face } from './attire.js'
import { waterLevel } from './tidalReach.js'

const up = new T.Vector3(0, 1, 0)
const skin = '#cf9265'
const vec = (...a) => new T.Vector3(...a)

export function boatman(hull, big, helm) {
  const root = new T.Group(),
    h = big ? 0.16 : 0.097
  root.name = '舟子'
  if (helm) root.position.set(...helm)
  else root.position.set(-(big ? 0.91 : 0.638) * 0.664, h * 1.1, 0)
  hull.add(root)
  const add = (draw) => {
    const b = new Ink()
    draw(b)
    const part = b.build(false, false)
    root.add(part)
    return part
  }
  const cloth = big ? '#4e6658' : '#396170'
  const trunk = add((b) => {
    b.beam([0, -0.016, 0], [0.004, 0.083, 0], 0.048, cloth, 0.039, 10)
    b.beam([0, 0.01, 0], [0, 0.024, 0], 0.047, '#c09362', 0.046, 10)
    for (const s of [-1, 1]) {
      const seam = [
        [0.014, 0.088, s * 0.025],
        [0.037, 0.064, s * 0.018],
        [0.044, 0.04, s * 0.009],
        [0.047, 0.024, s * 0.011],
      ]
      for (let i = 0; i < 3; i++) {
        const side = (p) => [0.009, p[1], (0.04 + 0.002 * i) * s]
        b.quad(seam[i], seam[i + 1], side(seam[i + 1]), side(seam[i]), big ? '#304744' : '#284458')
        b.beam(seam[i], seam[i + 1], 0.0026, '#eac58a')
      }
    }
    b.ball(0.043, 0.017, 0.011, 0.008, 0.009, 0.008, '#754631')
    b.beam([0.043, 0.017, 0.011], [0.052, -0.014, 0.021], 0.004, '#9d5632')
    face(b, 0.009, eyeHeight - 0.085, adultFace, skin)
    b.ball(-0.008, 0.123, 0, 0.028, 0.034, 0.033, '#423128')
    b.at(0.005, -0.085, 0, 0, 0.001, () => strawHat(b, 'boatman'))
  })
  const shaft = helm ? 0.79 : big ? 0.54 : 0.436
  const oar = add((b) => {
    b.beam([0, -0.018, 0], [0, shaft, 0], 0.006, '#804325', 0.009, 8)
    b.beam([0, shaft - 0.115, 0], [0, shaft, 0], 0.012, '#ad6838', 0.021, 6)
    for (const y of [-0.019, shaft - 0.118]) b.beam([0, y, 0], [0, y + 0.011, 0], 0.009, '#e7be7d')
  })
  const link = (r, c, end) => {
    const rod = add((b) => b.beam([0, 0, 0], [0, 1, 0], r, c, end, 8)),
      d = vec()
    return (a, b) => {
      d.subVectors(b, a)
      rod.position.copy(a)
      rod.scale.y = d.length()
      rod.quaternion.setFromUnitVectors(up, d.normalize())
    }
  }
  const limbs = [-1, 1].map((s) => {
    const foot = vec(0.039 * s, 0.006 - 0.006 * s, 0.022 * s)
    add((b) => b.beam([foot.x - 0.01, foot.y, foot.z], [foot.x + 0.024, foot.y, foot.z], 0.014, '#432e26'))
    return {
      s,
      foot,
      knee: vec(),
      hip: vec(),
      leg: link(0.014, '#393e46', 0.019),
      thigh: link(0.019, '#393e46', 0.023),
      arm: link(0.021, cloth, 0.019),
      sleeve: link(0.02, cloth, 0.013),
      elbow: vec(),
      shoulder: vec(),
      hand: add((b) => b.ball(0, 0, 0, 0.014, 0.014, 0.014, skin)),
    }
  })
  const entry = vec(),
    tip = vec(),
    axis = vec(),
    grip = oar.position
  const ripple = add((b) => {
    // Broken crests at the submerged blade catch light from the scene.
    for (let j = 0; j < 2; j++)
      for (let i = 0; i < 32; i++) {
        if ((i + 7 * j) % 11 < 2) continue
        const p = (index, edge) => {
          const angle = (TAU * index) / 32
          const r =
            1 -
            0.34 * j +
            0.072 * Math.sin(3 * angle + j) +
            0.034 * Math.cos(7 * angle) +
            edge * (0.061 + 0.033 * Math.sin(4 * angle))
          return [r * Math.cos(angle) - 0.13 * j, 0, 0.79 * r * Math.sin(angle)]
        }
        b.quad(p(i, 0), p(i, 1), p(i + 1, 1), p(i + 1, 0), j ? '#c2e0dd' : '#fffada')
      }
  })
  function stroke(time, id = 0) {
    // Half a cycle drives the blade backwards, with a higher, wider arc on recovery.
    const phase = TAU * ((time * (big ? 0.367 : 0.443) + id * 0.367) % 1),
      reach = Math.cos(phase),
      push = Math.sin(phase)
    const lift = Math.max(0, -push)
    trunk.position.set(0.014 * reach, 0.085 - 0.009 * Math.max(0, push), 0.005)
    trunk.rotation.set(0.1 + 0.07 * push, 0.18 * reach, -0.06 - 0.177 * reach)
    grip.set(0.077 + 0.028 * reach, 0.177 + 0.011 * lift - 0.012 * push, 0.041 + 0.003 * reach)
    const water =
      waterLevel - root.position.y - hull.position.y - (root.position.x + grip.x) * Math.sin(hull.rotation.z)
    // Solve the inclination for a fixed-length shaft. Both hands and the blade
    // use this same axis, even when the hull pitches.
    const drop = T.MathUtils.clamp((grip.y - water + 0.055 - 0.15 * lift) / shaft, -0.99, 0.99)
    const spread = Math.sqrt(1 - drop * drop),
      angle = -0.42 + 0.615 * reach
    axis.set(spread * Math.sin(angle), -drop, spread * Math.cos(angle))
    oar.quaternion.setFromUnitVectors(up, axis)
    tip.copy(grip).addScaledVector(axis, shaft)
    for (const { s, foot, knee, hip, leg, thigh, arm, sleeve, shoulder, elbow, hand } of limbs) {
      hip.copy(trunk.position)
      hip.z += 0.02 * s
      knee.lerpVectors(foot, hip, 0.5)
      knee.x += 0.014 + 0.01 * push
      leg(foot, knee)
      thigh(knee, hip)
      shoulder
        .set(0.007, 0.066, 0.033 * s)
        .applyQuaternion(trunk.quaternion)
        .add(trunk.position)
      hand.position.copy(grip).addScaledVector(axis, s < 0 ? 0 : 0.105)
      elbow.lerpVectors(shoulder, hand.position, 0.5)
      elbow.y -= 0.019 + 0.01 * push
      elbow.z += 0.018 * s
      elbow.x += 0.014
      arm(shoulder, elbow)
      sleeve(elbow, hand.position)
    }
    ripple.visible = tip.y < water
    if (ripple.visible) {
      entry.copy(grip).addScaledVector(axis, (water - grip.y) / axis.y)
      ripple.position.copy(entry)
      ripple.position.y += 0.006
      ripple.scale.setScalar(0.023 + 0.067 * Math.max(0, push))
    }
  }
  return { stroke, tip, limbs, grip, root, ripple }
}
