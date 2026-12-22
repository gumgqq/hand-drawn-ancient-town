import { buildSeconds } from './construction.js'
import { Ink, TAU } from './ink.js'
import { floor, lantern, roof } from './craft.js'

const timber = '#71442d',
  oak = '#925938',
  band = '#523d30',
  stone = '#948c77'
const bearings = [
  { x: -0.126, r: 0.244, n: 12 },
  { x: 0.086, r: 0.28, n: 16 },
  { x: -0.035, r: 0.262, n: 10 },
]
const axleZ = 0.316,
  waterLevel = 0.079
const centreY = (r) => waterLevel + r - 0.029

function channel(b, v) {
  b.part('base', () => {
    b.box(0, 0.005, -0.131, 0.882, 0.103, 0.578, stone, false)
    for (const s of [-1, 1]) {
      for (let j = 0; j < 6; j++) {
        const x = (j - 2.5) * 0.151
        b.box(x, 0.014, 0.306 + s * 0.143, 0.15, 0.081, 0.066, j % 2 ? '#aaa58d' : stone, '#756558')
      }
      b.box(0, 0.09, 0.306 + s * 0.143, 0.903, 0.016, 0.055, '#bfb499', false)
    }
    b.finish(4, () => {
      b.box(0, 0.008, 0.306, 0.974, waterLevel - 0.008, 0.234, '#539297', false)
      for (let i = 0; i < 32; i++) {
        const x = b.rand() * 0.864 - 0.432,
          z = 0.208 + 0.2 * b.rand()
        b.tri(
          [x - 0.052, 0.082, z],
          [x, 0.083, z + 0.007],
          [x + 0.049, 0.082, z - 0.006],
          i % 3 ? '#93c6b8' : '#d8e7cb',
        )
      }
    })
    for (let j = -3; j <= 3; j++)
      b.box(0.126 * j, 0.105, -0.126, 0.125, 0.03, 0.566, j % 2 ? oak : '#aa7548', band)
  })
  const { x, r } = bearings[v]
  const y = centreY(r)
  b.part('post', () => {
    for (const s of [-1, 1]) {
      b.box(x + 0.129 * s, 0.1, 0.443, 0.066, 0.042, 0.074, timber, false)
      b.beam([x + 0.129 * s, 0.118, 0.44], [x + s * 0.019, y, 0.44], 0.019, oak, 0.017, 6)
      b.box(x + 0.153 * s, 0.114, 0.141, 0.042, y - 0.064, 0.035, timber, false)
    }
    b.box(x, y - 0.045, 0.434, 0.132, 0.067, 0.05, timber)
    b.box(x, y - 0.043, 0.15, 0.366, 0.057, 0.057, oak, false)
    b.beam([x, y, 0.016], [x, y, 0.473], 0.033, timber, 0.037, 10)
    b.beam([x, y, 0.462], [x, y, 0.483], 0.024, '#b79a60', 0.021, 8)
  })
}

export function millFrame(b, v, night) {
  channel(b, v)
  const height = [0.409, 0.487, 0.433][v]
  b.at(0, 0.134, -0.15, 0, 1, () => {
    floor(b, 0.696, 0.39, height, false, ['#d6ae77', '#efd7ab', '#bf8961'][v], '', night)
    b.fixedTile = true
    roof(b, height, 0.93, 0.603, 0.22, 0.622, ['#a88149', '#526569', '#6a6452'][v])
  })
  const x = v === 1 ? -0.337 : 0.34
  b.box(x, 0.112, 0.085, 0.04, height + 0.013, 0.038, timber)
  b.box(x, 0.106, 0.091, 0.07, 0.049, 0.077, stone, false)
  b.box(x, height + 0.111, 0.092, 0.049, 0.036, 0.21, oak, false)
  lantern(b, x, height + 0.102, 0.186, 0.65, 0.47)
  // The narrow loading platform sits clear of both the paddles and the axle.
  const px = v === 1 ? -0.343 : 0.346
  b.part('finish', () => {
    for (let i = 0; i < 4; i++)
      b.box(px, 0.12, 0.194 + i * 0.072, 0.169, 0.02, 0.07, i % 2 ? oak : timber, false)
    for (let j = 0; j <= v; j++) {
      const z = 0.21 + j * 0.081
      b.ball(px + 0.022 * (j % 2), 0.195, z, 0.048, 0.067, 0.044, j % 2 ? '#deba80' : '#bea170')
      b.beam([px + 0.022 * (j % 2), 0.242, z], [px + 0.022 * (j % 2), 0.271, z], 0.015, '#967249', 0.03)
    }
  })
}

// Draft the axle along local Z. Hoops are continuous curved faces and
// the blades span both rims, so there are no protruding spoke ends.
function wheel(b, v) {
  const { r, n } = bearings[v]
  const p = (i, d, z) => [d * Math.cos((i * TAU) / n), d * Math.sin((i * TAU) / n), z]
  for (let j = 0; j < n; j++) {
    const next = j + 1
    for (const s of [-1, 1]) {
      const front = 0.075 * s,
        back = 0.052 * s,
        inner = r - 0.06,
        outer = r - 0.024
      const a = p(j, inner, front),
        d = p(next, inner, front),
        u = p(j, outer, front),
        w = p(next, outer, front)
      b.quad(a, u, w, d, j % 2 ? '#ac7040' : oak)
      b.quad(a, d, p(next, inner, back), p(j, inner, back), band)
      b.quad(u, p(j, outer, back), p(next, outer, back), w, timber)
      b.quad(p(j, outer, back), p(j, inner, back), p(next, inner, back), p(next, outer, back), oak)
      b.line(a, d, band)
      b.line(u, w, band)
      b.line(a, u, band)
      b.ball(...p(j, r - 0.042, front), 0.006, 0.006, 0.005, '#d7b977')
    }
    b.beam(p(j, 0.038, 0.006), p(j + (v === 2 ? 0.18 : 0), r - 0.034, 0.006), 0.012, oak, 0.009, 5)
    const a = p(j, r - 0.039, -0.081),
      u = p(j + 0.092, r, -0.081)
    b.quad(a, u, p(j + 0.092, r, 0.081), p(j, r - 0.039, 0.081), j % 2 ? '#b47e46' : '#bc8d55')
    b.line(u, p(j + 0.092, r, 0.081), '#f2c27a')
    b.beam(p(j, r - 0.042, -0.06), p(j, r - 0.042, 0.06), 0.008, timber, 0.008, 4)
  }
  b.beam([0, 0, -0.081], [0, 0, 0.081], 0.056, oak, 0.054, 12)
  for (const s of [-1, 1]) b.beam([0, 0, 0.058 * s], [0, 0, 0.073 * s], 0.059, band, 0.059, 12)
}

// Ghosts and catalogue portraits display the same wheel as the live town.
export function watermill(b, v, night) {
  millFrame(b, v, night)
  const { x, r } = bearings[v]
  b.at(x, centreY(r), axleZ, 0, 1, () => wheel(b, v))
}
export function mountWaterWheel(group, v, angle, scale = 1, base = 0) {
  const { x, r } = bearings[v]
  const ink = new Ink()
  wheel(ink, v)
  const rotor = ink.build(false, false, 3)
  const c = Math.cos(angle),
    s = Math.sin(angle)
  rotor.position.set(scale * (x * c + axleZ * s), base + scale * centreY(r), scale * (axleZ * c - x * s))
  rotor.rotation.set(0, angle, 0, 'YXZ')
  group.add(rotor)
  group.userData.turnWheel = (time, now) => {
    const build = group.userData.construction
    const ready = build
      ? Math.min(1, Math.max(0, (now - build.end + buildSeconds(0.36)) / buildSeconds(0.31)))
      : 1
    rotor.visible = ready > 0
    rotor.scale.setScalar(scale * Math.max(0.001, ready * (2 - ready)))
    rotor.rotation.z = (0.108 / r) * time + angle + 0.029 * Math.sin(time * 1.47)
  }
  group.userData.turnWheel(0, 0)
  return rotor.children[0]
}
