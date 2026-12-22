import { makeWake, driftWake } from './wake.js'
import * as T from 'three'
import { TAU } from './ink.js'
import { adultFace, face, eyeHeight } from './attire.js'
import { model } from './pageant.js'
import { oval } from './ornament.js'
import { river } from './world.js'

const red = '#ad2c22',
  jade = '#286552',
  bronze = '#86502d',
  gold = '#e9a63c',
  bone = '#ffedba',
  ink = '#322623'
function prow(b) {
  b.beam([-0.081, -0.087, 0], [0.014, 0.049, 0], 0.049, jade, 0.069, 12)
  oval(b, 0.035, 0.055, 0, 0.096, 0.078, 0.074, jade, 14)
  oval(b, 0.111, 0.041, 0, 0.093, 0.025, 0.059, gold)
  oval(b, 0.109, -0.008, 0, 0.085, 0.016, 0.049, red)
  b.beam([0.141, 0.012, 0], [0.184, 0.009, 0], 0.023, '#dc3222', 0.013)
  for (const s of [-1, 1]) {
    const p = (x, y, z) => [x, y, s * z]
    b.beam(p(-0.031, 0.103, 0.038), p(-0.084, 0.17, 0.062), 0.014, gold, 0.009)
    b.beam(p(-0.084, 0.17, 0.062), p(-0.143, 0.179, 0.072), 0.009, gold, 0.001)
    b.beam(p(-0.062, 0.138, 0.051), p(-0.064, 0.196, 0.068), 0.008, gold, 0.001)
    for (let i = 0; i < 9; i++) {
      const a = i * 0.35 - 0.4
      b.beam(
        p(0.009, 0.063, 0.05),
        p(-0.063 - 0.076 * Math.sin(a), 0.067 + 0.081 * Math.cos(a), 0.069),
        0.023,
        i % 2 ? red : '#d0601f',
        0.002,
      )
    }
    oval(b, ...p(0.063, 0.076, 0.058), 0.036, 0.033, 0.022, bone)
    oval(b, ...p(0.075, 0.073, 0.078), 0.016, 0.02, 0.009, ink)
    b.ball(...p(0.081, 0.082, 0.086), 0.005, 0.005, 0.005, bone)
    b.beam(p(0.104, 0.094, 0.043), p(0.007, 0.13, 0.093), 0.011, gold, 0.014, 8)
    b.ball(...p(0.164, 0.065, 0.033), 0.014, 0.009, 0.012, ink)
    for (let j = 0; j < 4; j++)
      b.beam(p(0.089 + j * 0.022, 0.034, 0.042), p(0.093 + j * 0.022, 0.009, 0.043), 0.009, bone, 0.002)
    const w = [
      p(0.178, 0.043, 0.038),
      p(0.158, 0.057, 0.096),
      p(0.074, 0.014, 0.126),
      p(0.051, 0.032, 0.143),
      p(0.076, 0.046, 0.144),
    ]
    for (let j = 1; j < w.length; j++) b.beam(w[j - 1], w[j], 0.004, gold, 0.003)
    for (let j = 0; j < 5; j++)
      b.line(p(0.145, -0.021, 0.006 * j), p(0.094 + 0.012 * j, -0.094 + 0.004 * j, 0.009 * j), red)
  }
}
function barge() {
  return model((b) => {
    const patch = (i, s, h) => {
      const u = i / 10
      return [0.599 * u, -0.018 + 0.124 * h + 0.107 * u ** 6, s * (0.093 + 0.037 * h) * (1 - 0.86 * u ** 4)]
    }
    for (let i = -10; i < 10; i++) {
      b.quad(patch(i, -1, 1), patch(i, 1, 1), patch(i + 1, 1, 1), patch(i + 1, -1, 1), bronze)
      for (const s of [-1, 1]) {
        for (const [a, d, col] of [
          [0, 0.24, red],
          [0.24, 0.88, jade],
          [0.88, 0.94, gold],
          [0.94, 1, red],
        ])
          b.quad(patch(i, s, a), patch(i + 1, s, a), patch(i + 1, s, d), patch(i, s, d), col)
        b.line(patch(i, s, 1), patch(i + 1, s, 1), gold)
        for (const h of [0.68, 0.88]) {
          const p = (k) => patch(i + k / 6, s * 1.012, h - 0.21 * Math.sin((k * Math.PI) / 6))
          b.path(
            Array.from({ length: 7 }, (_, k) => p(k)),
            h === 0.68 ? '#df9d42' : '#ffe6a3',
          )
        }
      }
    }
    b.at(0.602, 0.222, 0, 0, 1, () => prow(b))
    b.beam([-0.503, 0.113, 0], [-0.503, 0.506, 0], 0.007, bronze, 0.005)
    b.ball(-0.503, 0.506, 0, 0.015, 0.017, 0.015, gold)
    for (let j = 0; j < 7; j++) {
      const point = (i, d) => [
        -0.504 - i * 0.036,
        0.482 - (0.121 - 0.01 * i) * d - 0.013 * i + 0.018 * Math.sin(i * 1.3),
        0.016 * Math.sin(i * 0.89),
      ]
      for (const [a, d, c] of [
        [0, 0.09, gold],
        [0.09, 0.91, red],
        [0.91, 1, gold],
      ])
        b.quad(point(j, a), point(j + 1, a), point(j + 1, d), point(j, d), c)
      if (j === 1 || j === 2) b.line(point(j, 0.51), point(j + 1, 0.51), bone)
    }
    for (let j = -3; j <= 3; j++) {
      const end = [-0.714 + 0.008 * Math.abs(j), 0.326 - 0.021 * Math.abs(j), j * 0.031]
      b.beam([-0.55, 0.166, 0], end, 0.022, j % 2 ? red : gold, 0.005)
    }
    b.beam([0.408, 0.108, 0], [0.408, 0.191, 0], 0.072, red, 0.078, 16)
    b.beam([0.408, 0.19, 0], [0.408, 0.198, 0], 0.081, bone, 0.081, 16)
    for (let j = 0; j < 16; j++)
      b.ball(
        0.408 + 0.079 * Math.sin((j * TAU) / 16),
        0.177,
        0.079 * Math.cos((j * TAU) / 16),
        0.006,
        0.006,
        0.006,
        gold,
      )
  })
}
function paddler(s, j) {
  const seat = new T.Group(),
    cloth = j % 2 ? '#ad3623' : '#d64a29'
  const trunk = model((b) => {
    b.beam([0, 0, 0], [0, 0.093, 0], 0.036, cloth, 0.032, 10)
    b.beam([0, 0.034, 0], [0, 0.045, 0], 0.037, ink, 0.037, 10)
    face(b, 0.005, eyeHeight - 0.08, adultFace)
    oval(b, -0.008, 0.145, 0, 0.033, 0.027, 0.034, ink)
    b.beam([0, 0.135, 0], [0, 0.148, 0], 0.037, red, 0.036, 14)
    b.tri([-0.027, 0.14, 0], [-0.084, 0.109, 0.013 * s], [-0.037, 0.153, 0.017 * s], red)
    b.line([0.031, 0.097, -0.019], [0.033, 0.049, 0.012], bone)
  })
  const paddle = model((b) => {
    b.beam([0, 0.023, 0], [0, -0.222, 0], 0.005, bronze, 0.006, 8)
    b.beam([0, -0.193, 0], [0, -0.303, 0], 0.009, '#b16e32', 0.019, 6)
    for (const f of [0, -0.096]) b.ball(0, f, 0, 0.011, 0.011, 0.012, '#e5ac7d')
  })
  seat.add(trunk, paddle)
  const sleeves = [-1, 1].map((d) => {
    const o = model((b) => {
      b.beam([0, 0, 0], [0, 0.75, 0], 0.016, cloth, 0.014, 8)
      b.beam([0, 0.75, 0], [0, 1, 0], 0.014, bone, 0.009, 8)
    })
    seat.add(o)
    return { d, o }
  })
  const up = new T.Vector3(0, 1, 0),
    end = new T.Vector3()
  seat.userData.stroke = (a) => {
    const reach = Math.cos(a),
      push = Math.sin(a)
    trunk.rotation.z = -0.1 - 0.21 * reach
    paddle.position.set(0.059 + 0.019 * reach, 0.095 + 0.061 * Math.max(0, -push), 0.064 * s)
    paddle.rotation.set(-0.5 * s, 0, 0.43 * reach)
    for (const { d, o } of sleeves) {
      o.position.set(0.002, 0.079, d * 0.028).applyQuaternion(trunk.quaternion)
      end
        .set(0, d === s ? -0.096 : 0, 0)
        .applyQuaternion(paddle.quaternion)
        .add(paddle.position)
        .sub(o.position)
      o.scale.y = end.length()
      o.quaternion.setFromUnitVectors(up, end.normalize())
    }
  }
  return seat
}
export function dragon(stage) {
  const boat = barge()
  stage.group.add(boat)
  const crew = []
  for (let j = 0; j < 5; j++)
    for (const s of [-1, 1]) {
      const o = paddler(s, j)
      o.position.set(0.241 - j * 0.15, 0.106, s * 0.057)
      boat.add(o)
      crew.push(o)
    }
  const wake = makeWake('dragon')
  stage.dispose = () => wake.material.dispose()
  stage.group.add(wake)
  stage.zoom = 12.5
  stage.yaw = 0.68
  stage.tilt = 0.49
  return (t, k) => {
    const x = stage.event.position[0] + 2.91 * (t / (stage.event.end - stage.event.start) - 0.5)
    const z = river(x),
      a = -Math.atan2(river(x + 0.23) - river(x - 0.23), 0.46)
    boat.position.set(x, -0.154 + 0.006 * Math.sin(t * 5), z)
    boat.rotation.set(0, a, 0.014 * Math.cos(t * 5))
    boat.scale.setScalar(k)
    driftWake(wake, x, z, a, 2.91 / (stage.event.end - stage.event.start), 0, k)
    crew.forEach((o, i) => o.userData.stroke(t * 5.18 - 0.032 * i))
    stage.focus.position.set(x, 0.011, z)
  }
}
