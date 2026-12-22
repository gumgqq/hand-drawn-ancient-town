import { TAU } from './ink.js'

// Small joinery is drawn in thousandths of one grid square, facing +X.
const walnut = '#794124',
  chestnut = '#925731',
  elm = '#b77946',
  heartwood = '#63351f',
  edge = '#512f20',
  iron = '#46403b',
  russet = '#88412b',
  straw = '#dfb372'

function cord(b, points, r, c) {
  for (let i = 1; i < points.length; i++) b.beam(points[i - 1], points[i], r, c, r, 6)
}

// The tyre, shoulder, felloe and inner bevel share rings, so there is
// neither a bright seam nor a gap when the wheel turns.
export const wheelRadius = 0.143
export function wheelSet(b) {
  const segments = 48
  const wood = ['#a06135', '#93562e', '#ae703c', '#9d5d36', '#864724', '#985930']
  for (const s of [-1, 1]) {
    const at = (i, r, z = 0) => [
      Math.cos((TAU * i) / segments) * r,
      Math.sin((TAU * i) / segments) * r,
      s * (160 + z),
    ]
    const rim = [
      [120, -8, chestnut],
      [120, 8, walnut],
      [123, 11, elm],
      [135, 11, walnut],
      [137, 9, edge],
      [138, 11, iron],
      [141, 11, '#75604b'],
      [143, 8, '#5f5142'],
      [143, -8, iron],
      [141, -11, iron],
      [137, -11, chestnut],
      [123, -11, walnut],
      [120, -8],
    ]
    for (let i = 0; i < segments; i++) {
      for (let j = 0; j < rim.length - 1; j++) {
        const [r, z, tint] = rim[j],
          [next, w] = rim[j + 1]
        b.quad(
          at(i, r, z),
          at(i + 1, r, z),
          at(i + 1, next, w),
          at(i, next, w),
          j === 2 ? wood[Math.floor(i / 8)] : tint,
        )
      }
      if (i % 8 === 0) {
        b.line(at(i, 123, 11.1), at(i, 136, 11.1), edge)
        for (const offset of [-0.48, 0.48])
          b.beam(at(i + offset, 130, 10), at(i + offset, 130, 12), 1.9, iron, 1.6, 7)
      }
    }
    for (let j = 0; j < 12; j++) {
      const i = j * 4 + 2
      // Dished spokes, broad at the hub and shouldered into the rim.
      b.beam(at(i, 20, 4), at(i, 106), 8.2, wood[j % 6], 5.1, 7)
      b.beam(at(i, 105), at(i, 123), 5.1, walnut, 7.6, 7)
      b.beam(at(i, 29, 3.6), at(i, 35, 3.3), 8.4, heartwood, 8, 7)
    }
    const hub = (a, d, r, R, c) => b.beam(at(0, 0, a), at(0, 0, d), r, c, R, 20)
    hub(-22, 6, 22, 30, heartwood)
    hub(-7, 10, 28, 28, chestnut)
    hub(10, 19, 28, 22, elm)
    hub(17, 22, 24, 24, iron)
    hub(22, 27, 21, 17, chestnut)
    hub(27, 29, 15, 14, '#ae814f')
    hub(29, 33, 10, 9, iron)
    b.beam(at(6, 13, 31), at(30, 12, 31), 2.7, '#aa834e', 2.1, 6)
  }
}

// A strapped wooden chest under a roll of blue-grey cloth. Two tight
// loops indent the roll and continue down the short sides of the chest.
function chest(b) {
  b.box(-143, 163, 0, 132, 89, 203, chestnut, false)
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const y = 166 + 24 * i
      b.box(-143, y, 102 * s, 131, 23, 3, i === 1 ? '#ae7040' : '#be8652', false)
      b.box(-210, y, 0, 3, 23, 201, i === 1 ? elm : '#b47b4b', false)
    }
    for (const x of [-201, -85]) {
      b.box(x, 163, 104 * s, 12, 86, 4, walnut, false)
      b.ball(x, 226, 107 * s, 2, 2, 1.2, iron)
    }
    b.box(-212, 164, s * 94, 4, 84, 11, walnut, false)
  }
  b.box(-143, 237, 0, 139, 7, 211, heartwood, false)
  b.box(-143, 244, 0, 139, 11, 212, elm, false)
  b.box(-214, 218, 0, 4, 29, 20, iron, false)
  b.box(-217, 226, 0, 4, 5, 12, '#d3a867', false)
  const bolt = (z, r, angle) => {
    const k = 1 - 0.105 * Math.exp(-Math.pow((Math.abs(z) - 64) / 6, 2))
    return [-143 + 57 * r * k * Math.cos(angle), 286 + 36 * r * k * Math.sin(angle), z]
  }
  const slices = [-105, -99, -71, -64, -58, -29, 10, 57, 64, 70, 98, 105]
  for (let i = 0; i < 20; i++) {
    const a = (TAU * i) / 20,
      d = (TAU * (i + 1)) / 20
    for (let j = 1; j < slices.length; j++) {
      const l = slices[j - 1],
        h = slices[j]
      const blue = j === 2 || j === 10 ? '#78978a' : i % 5 ? '#43676a' : '#4d7477'
      b.quad(bolt(l, 1, a), bolt(l, 1, d), bolt(h, 1, d), bolt(h, 1, a), blue)
    }
    for (const s of [-1, 1]) b.tri(bolt(105 * s, 1, a), bolt(105 * s, 1, d), bolt(105 * s, 0, 0), '#6f8980')
  }
  for (const s of [-1, 1]) {
    const seam = []
    for (let i = 0; i <= 36; i++) seam.push(bolt(s * 105.5, 0.09 + 0.023 * i, 0.36 * i))
    b.path(seam, '#354e51')
    const strap = [
      [-213, 166, s * 64],
      [-215, 253, s * 64],
    ]
    for (let i = 0; i <= 10; i++) strap.push(bolt(s * 64, 0.99, Math.PI - (i * Math.PI) / 10))
    strap.push([-73, 253, 64 * s], [-72, 166, 64 * s])
    cord(b, strap, 3.2, '#d7a867')
  }
}

// Flatten the bottoms of the sacks against the planks and gather the
// linen into loose pleats at the ties. The two paint washes differ a little.
function grain(b, sign) {
  const rows = [
    [0, 0.55],
    [7, 0.86],
    [23, 0.98],
    [54, 1],
    [78, 0.9],
    [98, 0.68],
    [111, 0.38],
    [118, 0.18],
    [126, 0.17],
    [140, 0.36],
  ]
  const at = (i, j) => {
    const a = (TAU * i) / 22
    const [h, width] = rows[j]
    const wave = 0.64 * Math.sin(a * 8 + sign) + 0.36 * Math.cos(a * 5 + 0.72)
    const r = width + wave * (j < 4 ? 0.013 : j === 7 || j === 8 ? 0.025 : 0.078)
    return [r * 69 * Math.cos(a) + j * j * 0.095, h + (j === 9 ? 4 : 1.7) * wave, r * 49 * Math.sin(a)]
  }
  for (let i = 0; i < 22; i++) {
    for (let j = 1; j < rows.length; j++) {
      const base = sign > 0 ? '#dbb881' : '#caa16b'
      const value = [0, 0.68, 0.8, 0.93, 1, 1.02, 1, 0.88, 0.8, 0.98][j]
      b.quad(at(i, j - 1), at(i + 1, j - 1), at(i + 1, j), at(i, j), base, value + 0.045 * Math.cos(i * 2.1))
    }
    b.tri(at(i, 9), at(i + 1, 9), [8, 134, 0], '#a67d4c')
    if (i % 3 === 0) b.path([at(i, 5), at(i, 6), at(i, 7)], '#b28554')
  }
  for (const y of [118, 122, 126]) b.beam([6, y, 0], [6, y + 3.5, 0], 15.5, '#88532b', 15.5, 13)
  cord(
    b,
    [
      [7, 122, 11 * sign],
      [21, 112, 26 * sign],
      [29, 98, 33 * sign],
      [37, 78, 40 * sign],
    ],
    2.2,
    '#926332',
  )
  b.box(0, 120, 11 * sign, 11, 6, 7, '#865032', false)
}

export function cartFrame(b) {
  b.beam([0, 143, -157], [0, 143, 157], 16, heartwood, 16, 12)
  for (let j = -3; j <= 3; j++) b.box(-13, 148, j * 34, 408, 16, 33, j % 2 ? elm : '#a6683c', false)
  chest(b)
  for (const s of [-1, 1]) {
    b.at(3, 164, s * 53, s * 0.036, 1, () => grain(b, s))
    // Underframe, footboard brackets and wooden shafts to the ox yoke.
    b.box(-10, 122, s * 92, 412, 27, 25, walnut, false)
    b.box(0, 118, s * 90, 58, 30, 32, heartwood, false)
    b.beam([147, 149, 102 * s], [207, 77, 93 * s], 8, walnut, 7, 6)
    b.beam([229, 78, 93 * s], [242, 160, 105 * s], 6, chestnut, 7, 6)
    const shaft = (x) => [x, 154 + (x - 113) * 0.117, s * (109 - (x - 113) * 0.025)]
    b.beam(shaft(100), shaft(575), 13, chestnut, 8.8, 9)
    b.beam(shaft(565), shaft(577), 10, iron, 9, 9)
    for (const x of [171, 275, 482, 539]) {
      for (let j = 0; j < 3; j++) {
        const r = 14.4 - (x - 100) * 0.009
        b.beam(shaft(x + 4 * j), shaft(x + 4 * j + 3.6), r, j === 1 ? '#b5844a' : straw, r, 9)
      }
    }
    // Sideboards, rail tenons, edge wear, forged straps and pin heads.
    for (const y of [158, 182]) b.box(-8, y, 121 * s, 421, 23, 13, y === 158 ? '#9d5a31' : '#b67945', false)
    b.box(-60, 152, 124 * s, 324, 10, 19, heartwood, false)
    b.box(-63, 225, 123 * s, 322, 13, 15, walnut, false)
    b.box(-63, 238, 123 * s, 317, 3, 12, elm, false)
    for (const x of [-213, -107, -44, 82]) {
      b.box(x, 152, 127 * s, 15, 96, 16, chestnut, false)
      b.box(x, 216, 127 * s, 17, 11, 19, iron, false)
      b.ball(x, 222, 137 * s, 2.5, 2.5, 1.4, '#d3a667')
      b.box(x, 244, 127 * s, 15, 5, 16, elm, false)
    }
    for (const x of [-196, -88, 54, 110, 174]) {
      b.box(x, 142, 129 * s, 10, 51, 4, '#564740', false)
      for (const y of [149, 183]) b.ball(x, y, 132 * s, 2.2, 2.2, 1.6, '#d4ac71')
    }
    for (let i = 0; i < 7; i++) {
      const x = -206 + i * 52,
        y = (i % 2 ? 164 : 191) + 2 * Math.sin(i * 6)
      b.path(
        [
          [x, y, s * 128],
          [x + 31, y + 1, s * 128],
          [x + 47, y, s * 128],
        ],
        i % 3 ? '#86502f' : '#d79961',
      )
    }
    // Pegs on the seat with a muted cinnabar edge.
    b.box(148, 153, s * 94, 72, 45, 17, walnut, false)
    b.box(148, 196, s * 119, 103, 10, 10, russet, false)
    for (const x of [109, 183]) b.ball(x, 201, 126 * s, 3, 3, 2, '#d7a464')
  }
  b.box(149, 194, 0, 104, 11, 251, '#995530', false)
  b.box(152, 205, 0, 92, 3, 222, '#bd8953', false)
  b.box(223, 74, 0, 72, 11, 204, '#79432b', false)
  for (const x of [197, 221, 245]) b.box(x, 85, 0, 22, 2, 203, elm, false)
  b.box(-219, 144, 0, 14, 39, 256, walnut, false)
  b.box(-219, 183, 0, 15, 17, 257, elm, false)
  b.box(-219, 225, 0, 15, 13, 253, chestnut, false)
  for (const z of [-103, -66, 66, 103]) {
    b.box(-226, 143, z, 5, 58, 12, iron, false)
    b.ball(-229, 188, z, 1.6, 2.7, 2.7, straw)
  }
}
