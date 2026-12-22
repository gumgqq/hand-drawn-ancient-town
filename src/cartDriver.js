import { Vector3 } from 'three'
import { Ink, TAU } from './ink.js'
import { face, adultFace } from './attire.js'
import { oval } from './ornament.js'

const jacket = '#44696d',
  binding = '#293e46',
  lining = '#ebdbbb'
const skin = '#d69b70',
  hair = '#392d28'

// Sections in thousandths of a tile. Each new ring carries its own wash.
function cloth(b, rows, n = 14, fold = 0.025) {
  const edge = ([x, y, z, w, d, , slope = 0, bias = 0], j) => {
    const a = (TAU * j) / n,
      k = 1 + (j % 2 ? -fold : fold)
    return [x + w * Math.cos(a) * k, y + slope * Math.cos(a) + bias * Math.sin(a), z + d * Math.sin(a) * k]
  }
  for (let i = 1; i < rows.length; i++) {
    const a = rows[i - 1],
      c = rows[i]
    for (let j = 0; j < n; j++)
      b.quad(edge(a, j), edge(c, j), edge(c, j + 1), edge(a, j + 1), c[5], j % 2 ? 1 : 0.93)
  }
}

function seated(b) {
  // Split hem over the thighs and a little ease at each knee.
  oval(b, 0, 18, 0, 36, 18, 43, binding, 14)
  for (const s of [-1, 1]) {
    const z = s * 34
    const pants = '#6b6355',
      linen = '#b7a787'
    b.beam([3, 20, s * 19], [65, 16, z], 20, pants, 17, 12)
    oval(b, 67, 13, z, 18, 19, 17, pants)
    b.beam([0, 21, s * 17], [46, 22, z * 0.89], 21, jacket, 21, 12)
    b.beam([42, 22, z * 0.865], [48, 22, z * 0.9], 21.6, binding, 21.3, 12)
    cloth(
      b,
      [
        [68, -108, z, 10, 10],
        [68, -95, z, 12, 12, linen],
        [68, -92, z, 12, 12, '#857359', 1],
        [69, -81, z, 13, 13, linen, 2],
        [69, -79, z, 12, 12, '#857359', 2],
        [69, -68, z, 14, 14, linen, -2],
        [69, -66, z, 13, 13, '#857359', -2],
        [70, -54, z, 14, 14, linen, 2],
        [70, -52, z, 13, 13, '#857359', 2],
        [70, -46, z, 14, 14, linen],
        [70, -44, z, 16, 16, binding],
        [70, -40, z, 14, 15, binding],
        [70, -36, z, 19, 19, pants],
        [69, -29, z, 17, 18, '#7a7161'],
        [69, -17, z, 19, 18, pants],
        [68, 12, z, 17, 17, pants],
      ],
      12,
    )
    // Cloth slippers rest on the footboard, with a stacked hemp sole.
    cloth(
      b,
      [
        [77, -121, z, 0, 0],
        [77, -121, z, 21, 12, '#664835'],
        [77, -117, z, 23, 14, '#be9866'],
        [77, -112, z, 23, 14, '#352c27'],
        [76, -104, z, 22, 13, '#343434', 1],
        [69, -101, z, 13, 12, '#453c35', -2],
        [69, -98, z, 12, 12, '#343434'],
        [69, -98, z, 0, 0, '#343434'],
      ],
      14,
      0,
    )
    b.path(
      [
        [82, -102, z],
        [90, -103, z],
        [97, -106, z],
        [100, -113, z],
      ],
      '#665446',
    )
  }
}

function tunic(b) {
  cloth(
    b,
    [
      [0, -13, 0, 32, 37],
      [0, -3, 0, 30, 34, jacket],
      [0, 2, 0, 31, 35, '#70442d'],
      [0, 8, 0, 30, 34, '#975339'],
      [0, 10, 0, 30, 34, '#c28c56'],
      [1, 12, 0, 28, 32, binding],
      [3, 22, 0, 30, 33, jacket],
      [5, 41, 0, 31, 37, jacket],
      [6, 51, 0, 29, 39, jacket],
      [7, 58, 0, 23, 29, jacket],
      [7, 62, 0, 15, 16, binding],
    ],
    18,
  )
  for (const s of [-1, 1]) {
    const edge = [
      [17, 62, -14],
      [27, 55, -19],
      [34, 46, -12],
      [37, 39, -4],
    ]
    if (s === 1) edge.push([36, 32, 4], [33, 23, 16], [22, 11, 27])
    const seam = edge.map(([x, y, z]) => [x, y, s * z])
    for (let i = 1; i < seam.length; i++) {
      const a = seam[i - 1],
        c = seam[i]
      const hem = ([x, y, z]) => [x - 0.5, y - 6, z - s * 6]
      b.quad(a, c, hem(c), hem(a), binding)
      b.beam(a, c, 1.9, lining, 1.8, 6)
    }
    b.path(
      [
        [18, 12, 27 * s],
        [11, 23, 33 * s],
        [13, 35, 36 * s],
      ],
      '#28434b',
    )
    b.tri([-25, 14, s * 16], [-20, 41, s * 22], [-19, 20, s * 25], '#365960')
    b.tri([-26, 13, s * 14], [-24, 27, s * 17], [-26, 17, s * 13], '#628185')
  }
  oval(b, 26, 5, 19, 5, 5, 6, '#af7543', 8)
  b.beam([27, 5, 20], [36, -9, 32], 3, '#935331', 4)
}

function driverHead(b) {
  b.beam([0, -13, 0], [3, 27, 0], 15, skin, 14, 10)
  face(b, 5, 39, adultFace * 1000, skin)
  oval(b, -10, 44, 0, 26, 29, 30, hair, 12)
  oval(b, -17, 31, 0, 17, 18, 20, hair, 10)
  oval(b, 1, 53, 0, 34, 15, 35, hair, 14)
  for (const s of [-1, 1]) {
    b.tri([17, 52, 29 * s], [11, 32, 30 * s], [6, 44, 34 * s], hair)
    b.path(
      [
        [-9, 43, 30 * s],
        [-19, 35, 27 * s],
        [-25, 30, 20 * s],
      ],
      '#63483a',
    )
    b.beam([36.8, 27, s], [35, 26, 8 * s], 0.9, hair, 1.55, 6)
    b.beam([35, 26, 8 * s], [32.6, 24.6, 12 * s], 1.55, hair, 1.1, 6)
    b.beam([32.6, 24.6, 12 * s], [27, 21, 17 * s], 1.1, hair, 0.14, 5)
    b.line([29, 36, s * 17], [26, 34, s * 22], '#af724c')
  }
  // A pale linen headcloth crosses low behind the ears.
  cloth(
    b,
    [
      [-1, 42, 0, 33, 33, null, 10],
      [-1, 45, 0, 38, 37, '#85694f', 10],
      [-1, 52, 0, 39, 38, '#d3b689', 8, -5],
      [-2, 54, 0, 40, 40, '#efdaaf', 8, -5],
      [-2, 57, 0, 39, 39, '#a18362', 7, -4],
      [-4, 65, 0, 37, 37, '#d8bd91', 5, 2],
      [-4, 68, 0, 37, 36, '#f1d7a6', 5, 3],
      [-4, 70, 0, 35, 35, '#b39873', 5, 3],
      [-8, 76, 0, 28, 27, '#e4ca98', 1, 4],
      [-12, 81, -1, 19, 18, '#eed7b0', -3, 5],
      [-16, 84, -2, 11, 11, '#debf90', -3, 4],
      [-18, 86, -3, 0, 0, '#d3b885'],
    ],
    20,
    0.014,
  )
  for (const s of [-1, 1]) {
    b.tri([-38, 42, 0], [-44, 42, 9 * s], [-51, 16 + 7 * s, 18 * s], '#b2976b')
    b.tri([-38, 42, 0], [-51, 16 + 7 * s, 18 * s], [-42, 14 + 7 * s, 8 * s], '#dbbd8d')
  }
  oval(b, -40, 40, 0, 9, 8, 11, '#d6b58b', 9)
}

function sleeve(b, s) {
  const elbow = [17, -31, 10 * s]
  oval(b, 0, 0, 0, 17, 16, 16, jacket)
  b.beam([0, 0, 0], elbow, 17, jacket, 20, 11)
  oval(b, ...elbow, 19, 18, 18, '#3c6167')
  b.beam(elbow, [32, -24, 9 * s], 19, jacket, 17, 11)
  b.beam([32, -24, 9 * s], [47, -18, 7 * s], 17, '#527778', 15, 11)
  b.beam([45, -19, 7 * s], [50, -17, 7 * s], 16, binding, 15, 11)
  b.beam([50, -17, 7 * s], [54, -15, 6 * s], 14, lining, 12, 11)
  b.beam([52, -16, 6 * s], [66, -12, 6 * s], 9, skin, 8, 9)
  oval(b, 66, -12, 6 * s, 12, 12, 10, skin)
  for (let i = 0; i < 3; i++) b.ball(73, -17 + i * 5, 5 * s, 5, 4, 7, skin)
  oval(b, 69, -5, 0, 7, 5, 5, skin, 8)
}

export function cartDriver(wagon) {
  function part(draw, parent) {
    const b = new Ink(37)
    b.at(0, 0, 0, 0, 0.001, draw)
    const o = b.build(false, false)
    parent.add(o)
    return o
  }
  const root = part(seated, wagon)
  root.name = '赶车人'
  root.position.set(0.148, 0.208, 0)
  const body = part(tunic, root),
    head = part(driverHead, body)
  head.position.set(0.006, 0.057, 0)
  // The hands and sleeves pivot together, so the reins can follow the grip in wagon space.
  const arms = [-1, 1].map((s) => {
    const arm = part((b) => sleeve(b, s), body)
    arm.position.set(0.006, 0.047, 0.035 * s)
    return { arm, s, grip: new Vector3(0.071, -0.012, 0.006 * s) }
  })
  const hands = arms.map(() => new Vector3())
  function step(t) {
    const sway = Math.sin(t),
      bounce = Math.cos(2 * t - 0.7)
    const pull = Math.pow(0.5 + 0.5 * Math.cos(t * 0.23), 6)
    body.position.y = 0.027 + 0.0014 * bounce
    body.rotation.set(0.027 * sway, 0.023 * Math.sin(t + 0.6), -0.059 + 0.019 * bounce + 0.043 * pull)
    head.rotation.set(
      -0.015 * sway,
      0.19 * Math.sin(t * 0.19) + 0.036 * sway,
      0.019 * Math.cos(t + 0.2) - 0.023 * pull,
    )
    for (let i = 0; i < arms.length; i++) {
      const { arm, s, grip } = arms[i]
      arm.rotation.set(0.025 * sway, 0.035 * s * Math.sin(t * 0.41), 0.055 * s + 0.036 * sway + 0.118 * pull)
      hands[i]
        .copy(grip)
        .applyQuaternion(arm.quaternion)
        .add(arm.position)
        .applyQuaternion(body.quaternion)
        .add(body.position)
        .add(root.position)
    }
  }
  step(0)
  return { root, hands, step }
}
