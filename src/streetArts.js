import { silkPicture } from './crafts.js'
import { oval } from './ornament.js'
import { Ink, TAU } from './ink.js'
const ivory = '#fff0cb',
  gold = '#f7c250',
  red = '#be3e25',
  wood = '#783d23',
  jade = '#76b1a1'
export const bothHands = ['teaMaster', 'baker', 'potter', 'juggler', 'watchman']
export const busyHands = [...bothHands, 'pinwheel', 'weaver', 'teller', 'doctor']

function tray(b, job) {
  // Position the dishes between the hands, keeping the platter level.
  if (job === 'teaMaster') {
    b.beam([0, -0.009, 0], [0, 0.002, 0], 0.081, wood, 0.085, 12)
    b.beam([0, 0.001, 0], [0, 0.005, 0], 0.085, gold, 0.085, 12)
    b.ball(-0.014, 0.029, 0, 0.031, 0.026, 0.031, jade)
    b.beam([-0.014, 0.049, 0], [-0.014, 0.055, 0], 0.024, ivory, 0.015, 9)
    b.ball(-0.014, 0.057, 0, 0.007, 0.007, 0.007, wood)
    b.beam([0.007, 0.024, 0], [0.034, 0.053, 0], 0.011, jade, 0.005)
    b.path(
      [
        [-0.038, 0.042, 0],
        [-0.059, 0.048, 0],
        [-0.066, 0.024, 0],
        [-0.035, 0.019, 0],
      ],
      wood,
    )
    for (const s of [-1, 1]) {
      b.beam([0.024, 0.006, 0.046 * s], [0.024, 0.029, 0.046 * s], 0.01, ivory, 0.021, 9)
      b.beam([0.024, 0.027, 0.046 * s], [0.024, 0.03, 0.046 * s], 0.017, '#ad6e30', 0.018, 9)
    }
  } else if (job === 'baker') {
    for (let k = 0; k < 2; k++) {
      const y = k * 0.036
      b.beam([0, y - 0.009, 0], [0, y + 0.027, 0], 0.068, '#d49142', 0.069, 14)
      for (const dy of [-0.009, 0.022])
        b.beam([0, y + dy, 0], [0, y + dy + 0.006, 0], 0.071, '#ffe19c', 0.071, 14)
      for (let i = 0; i < 10; i++)
        b.line(
          [0.07 * Math.cos(i * 0.628), y - 0.007, 0.07 * Math.sin(i * 0.628)],
          [0.07 * Math.cos(i * 0.628), y + 0.022, 0.07 * Math.sin(i * 0.628)],
          wood,
        )
    }
    for (let i = 0; i < 5; i++) {
      const x = 0.042 * Math.cos((i * TAU) / 5),
        z = 0.042 * Math.sin((i * TAU) / 5)
      b.ball(x, 0.07, z, 0.025, 0.021, 0.025, ivory)
      b.ball(x, 0.087, z, 0.008, 0.006, 0.008, '#ebbd71')
    }
  } else {
    const rings = [
      [0, 0.03],
      [0.012, 0.032],
      [0.042, 0.052],
      [0.069, 0.051],
      [0.083, 0.027],
      [0.105, 0.02],
      [0.115, 0.031],
    ]
    for (let j = 1; j < rings.length; j++) {
      const [a, r] = rings[j - 1],
        [d, R] = rings[j]
      b.beam([0, a, 0], [0, d, 0], r, j === 3 ? '#448a80' : j === 1 ? ivory : jade, R, 12)
    }
    b.beam([0, 0.115, 0], [0, 0.117, 0], 0.024, '#375457', 0.024, 12)
    for (let j = 0; j < 12; j++)
      b.ball(
        0.051 * Math.cos((j * TAU) / 12),
        0.055,
        0.051 * Math.sin((j * TAU) / 12),
        0.006,
        0.007,
        0.006,
        ivory,
      )
  }
}
function foldingFan(b) {
  const p = (i, r) => [Math.sin((i - 6) * 0.192) * r, Math.cos((i - 6) * 0.192) * r, 0]
  for (let i = 0; i < 12; i++) {
    b.quad(p(i, 0.036), p(i + 1, 0.036), p(i + 1, 0.105), p(i, 0.105), i % 2 ? ivory : '#e0ae61')
    b.line([0, 0, 0], p(i, 0.105), wood)
    b.line(p(i, 0.088), p(i + 1, 0.088), '#5c866b')
  }
  b.line([0, 0, 0], p(12, 0.105), wood)
  b.ball(0, 0, 0, 0.006, 0.006, 0.006, gold)
}
export function streetProp(job) {
  if (!busyHands.includes(job)) return
  const b = new Ink()
  if (job === 'pinwheel') {
    b.beam([0, 0, 0], [0.045, 0.145, 0], 0.005, wood, 0.004)
  } else if (job === 'weaver') b.at(0, 0, 0, 0, 0.001, () => silkPicture(b, true))
  else if (job === 'teller') foldingFan(b)
  else if (job === 'watchman') {
    for (const s of [-1, 1]) b.line([0, 0, 0], [s * 0.028, -0.047, 0], wood)
    b.beam([0, -0.078, -0.005], [0, -0.078, 0.005], 0.055, '#cc8231', 0.055, 16)
    for (const s of [-1, 1]) {
      b.beam([0, -0.078, 0.005 * s], [0, -0.078, 0.009 * s], 0.045, gold, 0.045, 14)
      b.ball(0, -0.078, 0.009 * s, 0.025, 0.025, 0.011, '#aa5821')
    }
  } else if (job === 'doctor') {
    b.beam([0, 0, 0], [0, 0.055, 0], 0.006, wood, 0.006)
    for (let i = 0; i < 12; i++) {
      const ring = (t) => [Math.sin((t * TAU) / 12) * 0.032, 0.074 + 0.032 * Math.cos((t * TAU) / 12), 0]
      b.beam(ring(i), ring(i + 1), 0.011, gold, 0.011, 6)
    }
    b.beam([0, 0, 0], [0, -0.04, 0], 0.005, red, 0.009)
  } else if (job !== 'juggler') tray(b, job)
  const prop = b.build(false, false)
  prop.position.set(0.076, 0.14, 0.052)
  if (bothHands.includes(job) && job !== 'watchman') prop.position.set(0.097, 0.14, 0)
  if (job === 'baker' || job === 'potter') {
    prop.scale.setScalar(0.71)
    prop.position.x = 0.091
  }
  if (job === 'teaMaster') prop.scale.setScalar(0.77)
  if (['teller', 'doctor', 'watchman', 'weaver'].includes(job)) prop.scale.setScalar(0.8)
  if (job === 'pinwheel') {
    const blades = new Ink()
    for (let j = 0; j < 4; j++) {
      const c = [red, '#009b8b', gold, '#5973b3'][j]
      const at = (x, y, z) => [
        x * Math.cos((j * TAU) / 4) - y * Math.sin((j * TAU) / 4),
        x * Math.sin((j * TAU) / 4) + y * Math.cos((j * TAU) / 4),
        z,
      ]
      blades.tri([0, 0, 0], at(-0.02, 0.073, 0.008), at(0.041, 0.051, 0.02), c)
      blades.tri([0, 0, 0], at(0.041, 0.051, 0.02), at(0.035, 0.022, -0.004), c, 0.64)
    }
    blades.ball(0, 0, 0.014, 0.013, 0.013, 0.013, ivory)
    const wheel = blades.build(false, false)
    wheel.position.set(0.045, 0.145, 0)
    prop.add(wheel)
    prop.userData.moving = wheel
  }
  if (job === 'juggler') {
    for (const color of [gold, '#21b6a6', '#f54f3c']) {
      const ball = new Ink()
      oval(ball, 0, 0, 0, 0.022, 0.022, 0.022, color)
      ball.beam([0, -0.003, 0], [0, 0.003, 0], 0.022, ivory, 0.022, 10)
      for (let j = 0; j < 6; j++) {
        const t = (j * TAU) / 6
        ball.ball(0.021 * Math.cos(t), 0, 0.021 * Math.sin(t), 0.003, 0.005, 0.003, '#9d4729')
      }
      prop.add(ball.build(false, false))
    }
  }
  if (job === 'watchman') {
    const stick = new Ink()
    stick.beam([0, 0, 0], [0.021, -0.076, 0.076], 0.005, wood, 0.005)
    stick.ball(0.021, -0.076, 0.076, 0.012, 0.013, 0.012, red)
    const mallet = stick.build(false, false)
    mallet.position.set(-0.024, 0, -0.104)
    prop.add(mallet)
    prop.userData.moving = mallet
  }
  return prop
}
export function perform(job, prop, step, beat) {
  if (job === 'pinwheel') {
    prop.userData.moving.rotation.z = beat * 5.1 + 0.25 * Math.sin(step)
    prop.rotation.z = -0.28 + 0.09 * Math.sin(step)
  } else if (job === 'juggler') {
    // Three alternating parabolic flights, one release at every beat.
    prop.children.forEach((o, j) => {
      const cycle = (beat * 2.7 + j * 2) % 6,
        side = cycle < 3 ? 1 : -1
      const u = Math.min(1, (cycle % 3) / 2.5),
        catchPhase = Math.max(0, ((cycle % 3) - 2.5) * 2)
      o.position.set(
        0.005 + 0.034 * Math.sin(u * Math.PI),
        0.236 * 4 * u * (1 - u),
        side * (0.035 - 0.119 * u + 0.049 * catchPhase),
      )
      o.rotation.x = beat * 5 + j
    })
  } else if (job === 'watchman') {
    prop.userData.moving.rotation.x = 0.84 * (1 - Math.pow(Math.max(0, Math.cos(beat * 3.3)), 5))
  } else if (job === 'doctor' || job === 'teller' || job === 'weaver') {
    prop.rotation.z =
      (job === 'teller' ? -1.24 : job === 'weaver' ? -1.08 : -0.77) +
      (job === 'doctor' ? 0.4 : job === 'teller' ? 0.25 : 0.06) * Math.sin(beat * (job === 'doctor' ? 8 : 3))
    prop.rotation.y = 0.32 * Math.cos(beat * 2.6)
  } else {
    prop.rotation.x = 0.026 * Math.sin(step)
    prop.position.y = (job === 'potter' ? 0.093 : job === 'baker' ? 0.115 : 0.14) + 0.003 * Math.sin(step)
  }
}
