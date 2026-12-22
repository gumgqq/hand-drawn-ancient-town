import { TAU } from './ink.js'
import { oval } from './ornament.js'

// Small fittings use thousandths of a tile. Rim, stave and weave share one profile.
const cane = '#825032',
  straw = '#eabd72',
  reed = '#ac733e'
export function basket(b, x, y, z, rx, rz, h) {
  const at = (i, t, k = 1) => {
    const a = (TAU * i) / 16,
      r = (0.73 + 0.27 * t + 0.06 * Math.sin(t * Math.PI)) * k
    return [x + rx * r * Math.cos(a), y + h * t, z + rz * r * Math.sin(a)]
  }
  const rows = [0, 0.09, 0.34, 0.61, 0.86, 0.93, 1]
  for (let i = 0; i < 16; i++) {
    for (let j = 1; j < rows.length; j++) {
      const a = rows[j - 1],
        d = rows[j]
      b.quad(
        at(i, a),
        at(i + 1, a),
        at(i + 1, d),
        at(i, d),
        [cane, reed, '#ce9856', '#bb8646', cane, straw][j - 1],
        i % 2 ? 0.92 : 1,
      )
      b.line(at(i, d), at(i + 1, d), j === 6 ? cane : '#f1c277')
    }
    b.path([at(i, 0), at(i + 0.18, 0.61, 1.02), at(i, 1)], cane)
    b.tri([x, y, z], at(i, 0), at(i + 1, 0), reed)
    b.tri([x, y + h * 0.76, z], at(i, 1), at(i + 1, 1), '#6e412a')
  }
}
function blade(b, a, d, r, c) {
  const t = Math.atan2(d[2] - a[2], d[0] - a[0]),
    mid = a.map((v, i) => v * 0.45 + d[i] * 0.55)
  mid[1] += r * 0.62
  for (const s of [-1, 1]) {
    const p = [mid[0] + s * r * Math.sin(t), mid[1] - 0.64 * r, mid[2] - s * r * Math.cos(t)]
    b.tri(a, mid, p, c, s > 0 ? 0.75 : 0.98)
    b.tri(p, mid, d, c, s > 0 ? 0.87 : 1.19)
  }
  b.path([a, mid, d], '#a7af67')
}
export function rosette(b, x, y, z, r, c, tilt = 0) {
  const tip = (a, k, l) => [
    x + r * Math.cos(a) * k,
    y + r * (Math.sin(a) * k * Math.sin(tilt) + l * Math.cos(tilt)),
    z + r * (Math.sin(a) * k * Math.cos(tilt) - l * Math.sin(tilt)),
  ]
  for (let j = 0; j < 10; j++) {
    const t = j * 2.4,
      k = j < 6 ? 1 : 0.63,
      h = j < 6 ? 0.37 : 0.69
    const base = tip(t, 0.05, 0),
      crease = tip(t, k * 0.86, h * 0.63)
    for (const s of [-1, 1]) {
      const edge = tip(t + s * 0.49, k * 0.78, h),
        end = tip(t + s * 0.21, k, h + 0.07)
      b.tri(base, edge, crease, c, s > 0 ? 0.91 : 0.71)
      b.tri(crease, edge, end, c, 1.13)
      b.tri(crease, end, tip(t, k * 0.96, h), c, 1.08)
    }
  }
  b.ball(...tip(0, 0, 0.66), r * 0.27, r * 0.29, r * 0.27, '#eab04c')
}
export function flowers(b) {
  basket(b, 81, 69, 64, 53, 45, 43)
  // The two ends of the handle meet the right hand.
  const p = (i) => [
    78 + 49 * Math.cos((Math.PI * i) / 10),
    111 + 35 * Math.sin((Math.PI * i) / 10),
    63 - 15 * Math.sin((Math.PI * i) / 10),
  ]
  for (let i = 0; i < 10; i++) b.beam(p(i), p(i + 1), 2.4, cane)
  for (let j = 0; j < 15; j++) {
    const a = j * 2.4,
      c = Math.cos(a),
      s = Math.sin(a)
    blade(
      b,
      [81, 103, 64],
      [81 + (51 + (j % 4) * 4) * c, 109 + (j % 5) * 8, 64 + 54 * s],
      10,
      j % 2 ? '#537455' : '#83964c',
    )
  }
  for (let j = 0; j < 9; j++) {
    const a = j * 2.4,
      k = Math.sqrt((j + 0.3) / 9),
      x = 81 + 43 * k * Math.cos(a),
      z = 64 + 38 * k * Math.sin(a),
      y = 146 - 28 * k + Math.sin(5 * a) * 8
    b.beam([81, 101, 64], [x, y, z], 1.5, '#68773e')
    b.at(x, y, z, -a, 1, () =>
      rosette(b, 0, 0, 0, 15 + (j % 3), ['#be3644', '#fee6be', '#ec917f', '#da6376', '#edb440'][j % 5], -0.5),
    )
  }
}
function medicinalPlants(b) {
  for (let j = 0; j < 11; j++) {
    const a = j * 2.4,
      c = Math.cos(a),
      s = Math.sin(a),
      reach = 35 + (j % 3) * 10,
      h = 205 + Math.sin(a * 3) * 17 + (j % 4) * 9
    const p = (t) => [-72 - 23 * t + c * reach * t * 0.74, 149 + (h - 149) * t, s * reach * t]
    b.beam(p(0), p(1), 1.8, '#738047', 1, 4)
    for (let k = 0; k < 4; k++) {
      const start = p(0.4 + k * 0.16),
        t = a + k * 2.86
      blade(
        b,
        start,
        [start[0] + Math.cos(t) * 26 - 9, start[1] + (k + 1) * 6, start[2] + Math.sin(t) * 32],
        8 + (k % 2) * 3,
        ['#487558', '#749849', '#a0ae53'][(j + k) % 3],
      )
    }
    if (j % 3 === 0) rosette(b, ...p(1), 8, j % 2 ? '#b88ab3' : '#fff1ce', -0.6)
  }
}
function sheaf(b) {
  for (let j = 0; j < 15; j++) {
    const a = j * 2.4,
      c = Math.cos(a),
      s = Math.sin(a),
      h = 211 + 33 * Math.sin(j * 4.3)
    const root = [-62 + c * 13, 66, 22 * s],
      knot = [-82 + 11 * c, 140, 20 * s],
      tip = [-108 + 19 * c, h, 44 * s]
    b.beam(root, knot, 4, j % 2 ? '#c8933b' : '#e4bb62', 3, 4)
    b.beam(knot, tip, 2.7, j % 2 ? '#bd8d35' : '#e8bd5a', 1, 4)
    if (j % 2) blade(b, knot, [-124 + c * 53, h - 19, 72 * s], 6, '#a59d45')
    // Heavy ears bend away from the centre of the sheaf.
    const p = (t) => [tip[0] - (29 - c * 17) * t, tip[1] + 39 * t - 59 * t * t, tip[2] + 18 * t * s]
    b.path([p(0), p(0.4), p(1)], cane)
    for (let k = 0; k < 7; k++) {
      const [x, y, z] = p(k / 6)
      b.ball(x, y - 4, z + (k % 2 ? 2 : -2), 4.8, 9, 4.8, k % 2 ? '#e5a938' : '#f7d678')
    }
  }
  for (const y of [98, 132, 139])
    b.beam([-67 - (y - 98) * 0.32, y, 0], [-69 - (y - 98) * 0.32, y + 5, 0], 27, cane, 27, 12)
}
export function harvest(b, job) {
  for (const s of [-1, 1]) {
    b.beam([-76, 152, s * 31], [-4, 167, s * 24], 4, cane)
    b.beam([-4, 167, s * 24], [24, 125, s * 29], 4, '#a96b3b')
  }
  if (job === 'farmer') {
    for (const s of [-1, 1]) b.beam([-74, 154, s * 31], [-77, 136, s * 18], 3, cane)
    return sheaf(b)
  }
  const fishing = job === 'angler'
  basket(b, -69, 76, 0, 39, 49, fishing ? 69 : 87)
  if (!fishing) return medicinalPlants(b)
  b.beam([-69, 143, 0], [-69, 152, 0], 32, straw, 22, 12)
  b.beam([-69, 151, 0], [-69, 155, 0], 22, cane, 21, 12)
  b.beam([-69, 155, 0], [-69, 156, 0], 16, '#513122', 16, 12)
}
export function produce(b, s) {
  const x = 162 * s
  basket(b, x, 42, 46, 52, 47, 59)
  for (let j = 0; j < 7; j++) {
    const a = (j * TAU) / 6,
      r = j === 6 ? 0 : 29,
      u = x + r * Math.cos(a),
      v = 46 + r * Math.sin(a),
      h = j === 6 ? 120 : 103
    oval(b, u, h, v, 16, 15, 16, s > 0 ? (j % 2 ? '#d45527' : '#b73e2d') : j % 2 ? '#a4b246' : '#759645', 7)
    blade(b, [u, h + 12, v], [u + 13 * Math.cos(a), h + 19, v + 13 * Math.sin(a)], 5, '#547443')
  }
}
