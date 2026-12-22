import { produce } from './basketry.js'
import { paperShade } from './ornament.js'
import { ribbons } from './kerchief.js'
import { stature, appearance, clothes, coiffure, sleeve } from './attire.js'
import { busyHands, bothHands, streetProp, perform } from './streetArts.js'
import { jobs } from './residents.js'
import { costume, handProp } from './costume.js'
import { Ink } from './ink.js'

const hair = '#392a22'
export function parasol(b, c) {
  const stem = [0.067, 0.129, 0.052],
    top = [0.035, 0.349, 0.064]
  b.beam(stem, top, 0.004, '#794221', 0.005, 5)
  paperShade(b, ...top, 0.135, 0.047, c, 0.018)
}
function baskets(b) {
  b.path(
    [
      [-0.195, 0.152, 0.046],
      [-0.08, 0.168, 0.046],
      [0.08, 0.168, 0.046],
      [0.195, 0.152, 0.046],
    ],
    hair,
  )
  for (const s of [-1, 1]) {
    b.beam([0, 0.173, 0.046], [0.19 * s, 0.155, 0.046], 0.007, '#8c5730', 0.005)
    const x = 0.162 * s
    b.at(0, 0, 0, 0, 0.001, () => produce(b, s))
    for (const side of [-1, 1]) b.line([x, 0.157, 0.046], [x + side * 0.044, 0.1, 0.046], '#674c32')
  }
}

export function walker(i, job = jobs[i % jobs.length], portrait = false) {
  const b = new Ink(i + 7),
    a = appearance(i, job)
  const { plain, little, old } = a
  const carrying = job === 'porter',
    shade = job === 'lady'
  const paired = bothHands.includes(job) || job === 'musician' || job === 'clerk'
  const held = busyHands.includes(job) || ['light', 'child', 'fan', 'angler', 'florist'].includes(job)
  clothes(b, a)
  const neck = plain ? [b.v.length / 3, b.l.length / 3] : null
  coiffure(b, a)
  if (!plain) costume(b, job, portrait)
  if (shade) parasol(b, i % 3 ? '#ef8960' : '#efd085')
  if (carrying) baskets(b)
  const body = b.build(false, false)
  const prop = streetProp(job) ?? handProp(job)
  if (prop) body.add(prop)

  body.scale.setScalar(stature(job))
  const arms = []
  for (const s of [-1, 1]) {
    const cloth = new Ink()
    const hold = paired || (s === 1 && (carrying || shade || held))
    sleeve(cloth, a, s, hold)
    const arm = cloth.build(false, false)
    arm.position.set(0, 0.157, s * 0.032)
    body.add(arm)
    if (!hold || paired) arms.push([arm, s])
  }
  const leg = new Ink()
  leg.beam([0, 0, 0], [0, -0.062, 0], 0.015, '#4a4540', 0.012)
  leg.beam([0, -0.05, 0], [0, -0.065, 0], 0.014, job === 'clerk' ? '#292426' : '#d9c7a2', 0.013)
  leg.beam([0.006, -0.066, 0], [0.006, -0.076, 0], 0.015, '#332822', 0.015, 9)
  leg.beam([-0.01, -0.071, 0], [0.024, -0.071, 0], 0.0125, '#302622', 0.0115, 9)
  leg.ball(0.024, -0.07, 0, 0.01, 0.013, 0.014, '#302622')
  leg.box(0.008, -0.083, 0, 0.046, 0.004, 0.022, '#947450', false)
  const legs = [leg.build(false, false)]
  legs.push(legs[0].clone())
  legs.forEach((o, j) => {
    o.position.set(0, 0.076, j ? 0.018 : -0.018)
    body.add(o)
  })
  const speed =
    {
      elder: 0.68,
      granny: 0.72,
      woman: 0.94,
      youngster: 1.28,
      child: 1.26,
      pinwheel: 1.35,
      teaMaster: 0.88,
      baker: 0.83,
      potter: 0.71,
      teller: 0.76,
      doctor: 0.9,
      watchman: 0.73,
      carpenter: 0.91,
      juggler: 0.83,
      runner: 1.44,
      monk: 0.72,
      angler: 0.84,
      porter: 0.88,
      clerk: 0.84,
      musician: 0.86,
    }[job] ?? 1
  return {
    body,
    neck,
    legs,
    arms,
    prop,
    kerchief: job === 'runner' ? ribbons(body) : null,
    speed,
    job,
    stride: old ? 0.26 : little ? 0.51 : job === 'runner' ? 0.62 : a.long ? 0.32 : 0.45,
  }
}

export function walkPose(person, step, beat = step * 0.15) {
  const { legs, arms, prop, job, stride } = person
  person.kerchief?.(beat, person.motion?.rate ?? 1)
  const pace = person.motion?.walkingRate != null ? Math.min(1, person.motion.rate * 2) : 1
  const swing = Math.sin(step) * stride * pace
  const aged = job === 'elder' || job === 'granny'
  person.body.rotation.z =
    (aged ? -0.066 : job === 'porter' || job === 'runner' ? -0.047 : 0) + Math.cos(step * 2) * 0.008
  person.body.rotation.x = Math.sin(step) * (aged ? 0.027 : 0.015)
  for (let j = 0; j < 2; j++) {
    const lift = Math.max(0, (j ? -1 : 1) * Math.cos(step)) * stride * pace
    legs[j].rotation.z = j ? -swing : swing
    const slope = person.motion?.slope ?? 0
    const angle = person.motion?.angle ?? 0
    const run = -Math.sin(angle) * 0.074 * Math.sin(legs[j].rotation.z) + Math.cos(angle) * legs[j].position.z
    legs[j].position.y = 0.076 * Math.cos(swing) + 0.032 * lift + run * slope
  }
  for (const [arm, s] of arms)
    arm.rotation.z =
      job === 'clerk'
        ? 0
        : job === 'musician'
          ? s < 0
            ? 0
            : 0.049 * Math.sin(beat * 9.4)
          : job === 'juggler'
            ? 0.106 * Math.cos(beat * 2.827) * s
            : bothHands.includes(job)
              ? swing * 0.05
              : swing * s * (job === 'scholar' ? 0.34 : 0.68)
  if (prop && busyHands.includes(job)) return perform(job, prop, step, beat)
  if (prop) {
    prop.rotation.z =
      job === 'fan'
        ? -0.94 + 0.33 * Math.sin(step * 0.37)
        : job === 'light'
          ? -0.06 + swing * 0.23
          : -0.92 + swing * 0.84
    if (job === 'child') prop.rotation.y = Math.sin(step * 1.2) * 1.23
  }
}
