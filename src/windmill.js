import { buildSeconds } from './construction.js'
import { Ink, TAU, tone } from './ink.js'

const ash = '#655143',
  timber = '#865036',
  bamboo = '#ba834c',
  straw = '#d6b375'
const both = [-1, 1]
const hubHeight = [0.67, 0.756, 0.83]

// Retain the working mill and its hopper below the sail rig. The upright
// Chinese sail wheel is an artistic adaptation of a drainage windpump.
export function millHouse(b, v, night) {
  const deck = hubHeight[v] - 0.147
  b.part('base', () => {
    b.box(0, 0, 0, 0.841, 0.048, 0.766, '#a3967f')
    for (let i = -4; i <= 4; i++)
      b.box(i * 0.091, 0.045, 0, 0.091, 0.024, 0.744, i % 2 ? '#a56743' : '#b2764d', '#734933')
    b.box(0, 0, 0.411, 0.33, 0.037, 0.084, '#ad9c7a')
  })
  const paint = [timber, '#534034', '#8e4230'][v]
  for (const s of both) {
    for (const z of [-0.252, 0.252]) {
      const x = s * 0.293
      b.box(x, 0.066, z, 0.082, 0.065, 0.082, '#918672', false)
      b.box(x, 0.118, z, 0.044, deck - 0.12, 0.044, paint)
      b.beam([x, 0.194, z], [x * 0.52, deck - 0.036, z], 0.016, paint, 0.016, 5)
      b.box(x, deck - 0.075, z, 0.077, 0.043, 0.082, bamboo, false)
    }
    b.box(0, deck - 0.046, s * 0.252, 0.747, 0.05, 0.061, timber)
    b.box(s * 0.293, deck - 0.04, 0, 0.053, 0.05, 0.703, timber)
    b.box(s * 0.296, 0.157, 0, 0.026, 0.025, 0.507, bamboo, false)
    for (let j = -2; j <= 2; j++) b.box(s * 0.296, 0.075, j * 0.1, 0.015, 0.085, 0.016, paint, false)
  }
  b.part('wall', () => {
    b.box(0, 0.069, -0.281, 0.57, deck - 0.16, 0.035, v === 1 ? '#d4c59f' : '#c59e6a', false)
    for (const x of [-0.183, 0, 0.183]) b.box(x, 0.08, -0.258, 0.018, deck - 0.183, 0.026, timber, false)
    const lit = tone(night, '#89714f', '#fcba5d')
    b.finish(2, () => b.box(0.092, 0.237, -0.258, 0.144, 0.136, 0.018, lit, false))
    for (let i = 0; i <= 4; i++)
      b.line([0.02 + 0.036 * i, 0.234, -0.247], [0.02 + 0.036 * i, 0.377, -0.247], ash)
    b.lamp(0.092, 0.317, -0.18, 0.42)
  })
  // A shallow four-sided shelter with an open hub.
  b.part('roof', () =>
    b.finish(3, () => {
      const c = b.snow ? '#e6ede9' : [straw, '#516568', '#764236'][v]
      for (let i = 0; i < 4; i++)
        b.at(0, deck, 0, (i * TAU) / 4, 1, () => {
          const p = (x, t) => [x * (0.417 - 0.163 * t), 0.071 * t + 0.019 * x * x * (1 - t), 0.417 - 0.163 * t]
          for (let j = -7; j < 7; j++) {
            const a = j / 7,
              d = (j + 1) / 7
            b.quad(p(a, 0), p(d, 0), p(d, 1), p(a, 1), c, j % 2 ? 0.91 : 1.06)
            b.line(p(a, 0), p(a, 1), v === 0 ? '#ad844a' : '#493e38')
            b.line(p(a, 0), p(d, 0), ash)
          }
          b.box(0, 0.037, 0.247, 0.49, 0.046, 0.025, timber, false)
        })
      b.box(0, 0.034, 0, 0.489, 0.038, 0.49, '#ab7044')
      for (const x of [-0.14, 0, 0.14]) b.line([x, 0.073, -0.247], [x, 0.073, 0.247], timber)
    }),
  )
  b.part('post', () => b.beam([0, 0.236, 0], [0, hubHeight[v] + 0.04, 0], 0.036, timber, 0.029, 8))
  b.part('finish', () => {
    b.box(0, 0.067, 0, 0.276, 0.085, 0.27, ash)
    for (let j = 0; j < 2; j++)
      b.beam(
        [0, 0.15 + 0.062 * j, 0],
        [0, 0.211 + 0.062 * j, 0],
        0.151 - j * 0.012,
        j ? '#b9ac91' : '#847e71',
        0.147 - j * 0.012,
        16,
      )
    b.beam([0, 0.27, 0], [0, 0.362, 0], 0.051, timber, 0.118, 8)
    b.beam([0, 0.362, 0], [0, 0.369, 0], 0.101, '#f0ca7b', 0.087, 8)
    for (const s of both) {
      const x = s * 0.21,
        z = s < 0 ? 0.257 : 0.292
      b.ball(x, 0.136, z, 0.069, 0.089, 0.065, s < 0 ? '#c5a574' : '#e7ca91')
      b.beam([x, 0.203, z], [x, 0.242, z], 0.021, straw, 0.04)
      b.beam([x, 0.204, z], [x, 0.214, z], 0.027, ash)
    }
  })
}

// The wind catches each panel to the same side of its radial arm. All
// battens, seams and tie ropes move with the bowed cloth in a single batch.
function sailWheel(b, v) {
  const count = [4, 5, 6][v],
    h = [0.54, 0.626, 0.486][v],
    width = [0.284, 0.246, 0.217][v]
  const colors = ['#f1ddb1', '#668b8b', '#c86d46'],
    trim = ['#a95935', '#ded09e', '#eed698']
  b.beam([0, 0, 0], [0, h + 0.158, 0], 0.031, timber, 0.017, 8)
  for (const y of [0.025, h + 0.024, h + 0.133]) b.beam([0, y, 0], [0, y + 0.044, 0], 0.049, ash, 0.045, 8)
  b.ball(0, h + 0.19, 0, 0.03, 0.031, 0.03, '#ca9c55')
  for (let i = 0; i < count; i++)
    b.at(0, 0, 0, ((i + 0.125) * TAU) / count, 1, () => {
      const pt = (u, t) => [
        0.354 - 0.077 * u + 0.055 * Math.sin(u * Math.PI) + 0.012 * Math.sin(5 * t) * u,
        0.042 + h * t + u * (0.02 - 0.059 * t),
        u * width * (1 - 0.1 * t),
      ]
      b.beam([0.355, 0.003, 0], [0.355, h + 0.098, 0], 0.011, bamboo, 0.008, 5)
      for (const t of [0, 1]) {
        const y = 0.042 + h * t
        b.beam([0, y, 0], [0.399, y, 0], 0.016, timber, 0.009, 6)
        b.line([0, h + 0.158, 0], [0.395, y, 0], ash)
        b.line(pt(1, t), [0.21, y, 0], ash)
      }
      for (let j = 0; j < 6; j++) {
        const bottom = j / 6,
          top = (j + 1) / 6
        for (let k = 0; k < 5; k++) {
          const a = k / 5,
            d = (k + 1) / 5
          b.quad(pt(a, bottom), pt(d, bottom), pt(d, top), pt(a, top), colors[v], 1 - 0.041 * (j % 2))
          b.line(pt(a, bottom), pt(d, bottom), '#826445')
          if (j === 5) b.line(pt(a, top), pt(d, top), ash)
        }
        b.quad(pt(1, bottom), pt(1.052, bottom), pt(1.052, top), pt(1, top), trim[v])
        b.line(pt(1.052, bottom), pt(1.052, top), ash)
      }
    })
}

export function windmill(b, v, night) {
  millHouse(b, v, night)
  b.at(0, hubHeight[v], 0, 0, 1, () => sailWheel(b, v))
}

// Build the moving half independently so rotating it never invalidates
// the town's baked shadows, or spins the platform, lights and steps.
export function mountSails(o, v, angle, scale = 1, base = 0) {
  const b = new Ink()
  sailWheel(b, v)
  const wheel = b.build(false, false, 3)
  wheel.position.y = base + hubHeight[v] * scale
  wheel.scale.setScalar(scale)
  wheel.rotation.y = angle
  o.add(wheel)
  o.userData.turnSails = (time, now) => {
    const build = o.userData.construction
    const opened = build ? Math.min(1, Math.max(0.001, 1 + (now - build.end) / buildSeconds(0.35))) : 1
    wheel.scale.y = scale * opened
    wheel.visible = opened > 0.001
    wheel.rotation.y = angle + time * (0.315 - 0.026 * v) + 0.057 * Math.sin(time * 1.2 + angle)
  }
  return wheel.children[0]
}
