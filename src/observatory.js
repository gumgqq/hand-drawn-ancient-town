import { TAU, tone } from './ink.js'
import { lantern } from './craft.js'
import { oval } from './ornament.js'

const copper = '#965c34',
  patina = '#41776c',
  gilt = '#d7a85f',
  wood = '#79402c',
  lacquer = '#a44833'
const sides = [-1, 1]
function terrace(b, v, night) {
  const stone = ['#afa690', '#959c96', '#bba58b'][v]
  b.part('base', () => {
    b.box(0, 0.005, 0, 0.925, 0.055, 0.919, stone)
    for (let j = 0; j < 5; j++) {
      const w = 0.836 - 0.019 * j
      b.box(0, 0.059 + j * 0.064, -0.062, w, 0.064, w - 0.11, stone, '#867760')
      for (let q = 0; q < 4; q++)
        b.at(0, 0.059 + 0.064 * j, -0.062, (TAU * q) / 4, 1, () => {
          const z = (w - (q % 2 ? 0 : 0.11)) * 0.5 + 0.001
          for (let k = -1; k <= 1; k++) {
            const x = (k + (j % 2) * 0.45) * 0.206
            b.line([x, 0, z], [x, 0.064, z], '#918878')
          }
        })
    }
    b.box(0, 0.375, -0.062, 0.829, 0.039, 0.733, '#857460')
    b.box(0, 0.413, -0.062, 0.87, 0.053, 0.764, '#d8c8a6')
    for (let j = 0; j < 4; j++)
      b.box(0, 0.059 + 0.026 * j, 0.379 - j * 0.032, 0.268, 0.027, 0.132 - j * 0.006, '#c3b79e')
  })
  b.part('window', () => {
    b.box(0, 0.146, 0.3, 0.214, 0.171, 0.027, wood)
    for (const s of sides) {
      b.box(s * 0.113, 0.143, 0.301, 0.024, 0.18, 0.045, lacquer)
      b.box(s * 0.049, 0.167, 0.32, 0.083, 0.133, 0.013, '#502f25', false)
      b.box(s * 0.049, 0.228, 0.329, 0.067, 0.057, 0.009, tone(night, '#c38e55', '#ffc46c'), false)
      b.box(s * 0.049, 0.225, 0.335, 0.007, 0.064, 0.006, wood, false)
      b.ball(s * 0.018, 0.212, 0.34, 0.009, 0.009, 0.006, gilt)
      b.box(s * 0.255, 0.205, 0.296, 0.09, 0.086, 0.04, wood)
      b.box(s * 0.255, 0.213, 0.318, 0.074, 0.069, 0.005, tone(night, '#88664c', '#ffe6a0'), false)
      for (let i = -1; i < 2; i++) b.box(s * 0.255 + i * 0.018, 0.21, 0.322, 0.006, 0.077, 0.006, wood, false)
    }
    b.box(0, 0.309, 0.32, 0.354, 0.035, 0.126, lacquer)
    for (let k = -8; k <= 8; k++) {
      const x = k * 0.021,
        h = 0.349 + 0.018 * (k / 8) ** 4
      b.beam([x, 0.378, 0.254], [x, h, 0.401], 0.013, '#476965', 0.012, 6)
    }
  })
  b.part('post', () => {
    for (let q = 0; q < 4; q++)
      b.at(0, 0.466, -0.062, (TAU * q) / 4, 1, () => {
        const w = q % 2 ? 0.346 : 0.405,
          z = q % 2 ? 0.405 : 0.346
        for (const y of [0.039, 0.127]) b.box(0, y, z, w * 2, 0.019, 0.02, wood, false)
        for (let j = -2; j < 2; j++) {
          const x = j * w * 0.5
          b.box(x, 0, z, 0.029, 0.174, 0.029, lacquer)
          b.box(x, 0.17, z, 0.036, 0.013, 0.036, gilt, false)
          for (const s of sides)
            b.beam(
              [x + w * 0.25 + s * 0.038, 0.057, z],
              [x + w * 0.25 - s * 0.038, 0.127, z],
              0.006,
              wood,
              0.006,
              4,
            )
        }
      })
  })
  for (const s of sides) lantern(b, s * 0.143, 0.319, 0.367, 0.42)
}
// Sweep a thin rectangular strip around a tilted plane. Ticks and highlighted
// edges are on the circumference, so the back of the sphere stays legible.
function ring(b, y, r, tilt, yaw, hue, ticks = false) {
  const n = 40,
    ct = Math.cos(tilt),
    st = Math.sin(tilt),
    ca = Math.cos(yaw),
    sa = Math.sin(yaw)
  const at = (i, u = 0, w = 0) => {
    const t = (TAU * i) / n,
      a = Math.cos(t) * (r + u),
      d = Math.sin(t) * (r + u)
    const z = d * ct - w * st
    return [a * ca - z * sa, y + d * st + w * ct, a * sa + z * ca]
  }
  const edge = [
    [-0.008, -0.012],
    [0.008, -0.012],
    [0.008, 0.012],
    [-0.008, 0.012],
  ]
  for (let j = 0; j < n; j++) {
    for (let k = 0; k < 4; k++) {
      const a = edge[k],
        d = edge[(k + 1) % 4]
      b.quad(
        at(j, ...a),
        at(j + 1, ...a),
        at(j + 1, ...d),
        at(j, ...d),
        k % 2 ? hue : copper,
        k === 3 ? 0.61 : 1,
      )
    }
    b.line(at(j, 0.008, 0.012), at(j + 1, 0.008, 0.012), gilt)
    if (ticks) b.line(at(j, 0.009, j % 5 ? 0.001 : -0.012), at(j, 0.009, 0.012), '#f4d68a')
  }
}
export function observatory(b, v, night) {
  terrace(b, v, night)
  b.at(0, 0.466, -0.062, v === 1 ? -0.38 : 0.21, 1, () => {
    const y = 0.499 + v * 0.029,
      r = 0.292 + v * 0.012
    b.part('beam', () => {
      b.beam([0, 0.001, 0], [0, 0.059, 0], 0.236, patina, 0.201, 12)
      b.beam([0, 0.055, 0], [0, 0.075, 0], 0.216, copper, 0.214, 12)
      for (let i = 0; i < 4; i++)
        b.at(0, 0, 0, (TAU * i) / 4, 1, () => {
          const foot = [0.163, 0.069, 0],
            knee = [r * 0.74, 0.226, 0],
            end = [r, y, 0]
          b.beam(foot, knee, 0.037, patina, 0.024)
          b.beam(knee, end, 0.024, patina, 0.015)
          b.beam(knee, [0, 0.124, 0], 0.013, copper)
          for (const p of [knee, end]) b.ball(...p, 0.031, 0.027, 0.031, gilt)
        })
      b.beam([0, 0.073, 0], [0, y - r, 0], 0.063, patina, 0.025, 10)
    })
    b.part('finish', () => {
      ring(b, y, r, 0, 0, patina, true)
      ring(b, y, r + 0.008, Math.PI / 2, 0, patina, true)
      ring(b, y, r - 0.018, 0.54 + v * 0.18, -0.58, gilt)
      if (v) ring(b, y, r - 0.047, 1.57, 1.42, patina)
      if (v === 2) ring(b, y, r * 0.7, -0.64, 0.52, gilt)
      const axis = (t) => [t * 0.27, y + t * 0.82, -t * 0.506]
      b.beam(axis(-r * 1.16), axis(r * 1.16), 0.012, copper, 0.011, 8)
      for (const s of sides) b.beam(axis(s * r * 1.11), axis(s * r * 1.21), 0.021, gilt, 0.018, 8)
      oval(b, 0, y, 0, 0.062, 0.062, 0.062, tone(night, '#d99342', '#ffe099'), 12)
    })
  })
}
