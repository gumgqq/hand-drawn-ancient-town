// The storehouses face the rising and setting sun. Doors open onto the
// centre path; opposing high sills keep the stored paper above the damp.
import { roof } from './craft.js'
import { ancientCypress } from './groves.js'
import { TAU } from './ink.js'

const sides = [-1, 1]
const white = '#dfd8bc',
  ash = '#797969',
  russet = '#794330',
  dark = '#583929'
const slate = '#485c64'

function opening(b, door, open) {
  const z = 0.188
  if (door) {
    for (const s of sides) {
      b.box(0.045 * s, 0.076, z, 0.089, 0.26, 0.015, '#89432a')
      b.box(0.099 * s, 0.071, z, 0.017, 0.285, 0.036, dark, false)
      for (const y of [0.117, 0.296]) b.box(s * 0.069, y, z + 0.009, 0.052, 0.012, 0.005, '#48473c', false)
      b.ball(0.019 * s, 0.213, z + 0.014, 0.009, 0.012, 0.005, '#c69b50')
    }
    b.box(0, 0.334, z, 0.241, 0.028, 0.036, russet, false)
    for (let i = 0; i < 3; i++)
      b.box(0, 0, 0.242 + 0.033 * i, 0.208, 0.061 - 0.02 * i, 0.037, '#bcae91', '#807568')
    return
  }
  b.box(0, 0.153, z, 0.154, 0.183, 0.012, dark, false)
  b.box(0, 0.162, z + 0.004, 0.131, 0.162, 0.009, open ? '#423c30' : '#b9a174', false)
  for (const y of [0.209, 0.274]) b.line([-0.068, y, 0.199], [0.068, y, 0.199], '#966745')
  for (let j = -2; j <= 2; j++) b.box(j * 0.024, 0.158, z + 0.011, 0.009, 0.167, 0.008, russet, false)
  b.box(0, 0.137, z, 0.177, 0.019, 0.038, '#927553', false)
  if (open) {
    b.quad([-0.077, 0.33, z], [0.077, 0.33, z], [0.077, 0.284, 0.268], [-0.077, 0.284, 0.268], '#875134')
    for (const s of sides) {
      b.line([0.062 * s, 0.193, 0.2], [0.062 * s, 0.284, 0.268], dark)
      b.line([0.032 * s, 0.33, z], [0.032 * s, 0.284, 0.268], '#b48453')
    }
  }
}

function storehouse(b, outer) {
  const bays = outer ? 3 : 5
  const w = bays * 0.205 + 0.047
  b.box(0, 0, 0, w + 0.089, 0.056, 0.46, ash)
  b.box(0, 0.056, 0, w + 0.104, 0.021, 0.475, '#c5b99f', '#94846b')
  b.box(0, 0.077, 0, w, 0.319, 0.37, white, false)
  for (const s of sides) {
    b.at(0, 0, 0, s === 1 ? 0 : Math.PI, 1, () => {
      b.box(0, 0.077, 0.186, w, 0.041, 0.016, ash, false)
      b.box(0, 0.364, 0.187, w, 0.036, 0.036, russet, false)
      for (let j = 0; j < bays; j++) {
        const k = j - (bays - 1) / 2
        b.at(k * 0.205, 0, 0, 0, 1, () => opening(b, k === 0 && s > 0, (j + Number(outer) + s) % 3 === 0))
        b.box(k * 0.205, 0.375, 0.21, 0.048, 0.03, 0.059, '#653a2e', false)
      }
      for (let j = 0; j <= bays; j++)
        b.box((j - bays / 2) * 0.205, 0.081, 0.187, 0.015, 0.305, 0.02, russet, false)
    })
    // The plaster end walls step up under dark fired-tile copings.
    const x = s * (w / 2 + 0.012)
    for (let i = 0; i < 3; i++) {
      const d = 0.446 - i * 0.147,
        y = 0.077 + (i ? 0.35 + (i - 1) * 0.076 : 0)
      b.box(x, y, 0, 0.037, i ? 0.076 : 0.35, d, white, false)
      b.box(x, y + (i ? 0.074 : 0.348), 0, 0.057, 0.019, d + 0.027, slate, '#4c4944')
    }
    b.box(x, 0.074, 0, 0.05, 0.059, 0.452, ash, false)
    b.at(x, 0, 0, (s * Math.PI) / 2, 1, () => {
      b.box(0, 0.249, 0.021, 0.163, 0.108, 0.011, '#a99a7c', false)
      for (let i = -2; i <= 2; i++) b.box(0.028 * i, 0.26, 0.027, 0.017, 0.086, 0.008, '#514d41', false)
    })
  }
  roof(b, 0.398, w + 0.008, 0.553, 0.148, 0.894, outer ? '#52696c' : slate)
}

function wharf(b) {
  for (const s of sides) {
    b.box(s * 0.159, 0.048, 1.012, 0.039, 0.042, 0.619, dark, false)
    for (const z of [0.948, 1.267]) {
      b.beam([s * 0.18, -0.024, z], [s * 0.18, 0.183, z], 0.026, dark, 0.022, 8)
      for (const y of [0.139, 0.151])
        b.beam([s * 0.18, y, z], [s * 0.18, y + 0.009, z], 0.026, '#b28a51', 0.026, 8)
    }
  }
  for (let j = 0; j < 11; j++)
    b.box(0, 0.087, 0.747 + j * 0.054, 0.361, 0.034, 0.053, j % 3 ? '#a47750' : '#976846', '#644731')
  for (const s of sides) {
    b.box(s * 0.088, 0.121, 0.954, 0.114, 0.092, 0.178, '#93663f')
    b.box(s * 0.088, 0.21, 0.954, 0.119, 0.015, 0.181, '#bc905f')
    for (const z of [0.903, 1.005]) b.box(s * 0.088, 0.127, z, 0.122, 0.101, 0.011, '#67533a', false)
  }
  for (let i = 0; i < 2; i++) {
    const point = (j) => [
      0.059 * Math.cos((TAU * j) / 12),
      0.132 + i * 0.012,
      1.18 + 0.051 * Math.sin((TAU * j) / 12),
    ]
    for (let j = 0; j < 12; j++) b.beam(point(j), point(j + 1), 0.006, '#c49c63', 0.006, 4)
  }
}

export function archiveHouses(b) {
  for (const s of sides) {
    for (const outer of [true, false]) {
      const x = s * (outer ? 1.068 : 0.388)
      b.at(x, 0.117, outer ? -0.021 : -0.086, (-s * Math.PI) / 2, 0.88, () => storehouse(b, outer))
    }
    b.at(s * 1.493, 0.098, -0.028, 0, 0.41, () => ancientCypress(b, 0))
    // The outer doors face the gap between the stores. Turn the walk
    // around the south gables to meet the landing, clear of the steps.
    for (let i = 0; i < 4; i++) {
      b.box(s * 0.708, 0.113, -0.021 + 0.146 * i, 0.137, 0.011, 0.144, '#b2a88e', '#8f8c72')
      b.box(s * (0.22 + 0.16 * i), 0.113, 0.565, 0.158, 0.011, 0.144, '#b8b298', '#8f8c72')
    }
  }
  for (let i = 0; i < 9; i++) b.box(0, 0.113, -0.549 + 0.148 * i, 0.279, 0.013, 0.146, '#b8b298', '#8f8c72')
  wharf(b)
}
