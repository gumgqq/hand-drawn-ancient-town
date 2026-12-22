import { TAU } from './ink.js'
import { lantern } from './craft.js'

const dark = '#563728',
  oak = '#8e4e31',
  pine = '#bf8050',
  flax = '#dcac6e',
  both = [-1, 1]

// Use the same loft for the inner ribs and the planks. The forward end
// rises and narrows to meet the stem, while the stern has a flat transom.
function hull(b, v) {
  const sections = 12
  const pt = (u, t, s, inset = 0) => {
    const width = 0.216 - 0.145 * u * u - 0.031 * u
    return [
      s * (width * (0.38 + 0.87 * t - 0.25 * t * t) - inset),
      0.142 + 0.084 * u * u + 0.19 * t + 0.042 * t * u * u,
      0.387 * u + 0.032 * u * t,
    ]
  }
  b.part('wall', () => {
    const rows = v === 0 ? 2 : 5
    for (let j = 0; j < sections; j++) {
      const u = j / 6 - 1,
        d = (j + 1) / 6 - 1
      b.quad(pt(u, 0, -1), pt(u, 0, 1), pt(d, 0, 1), pt(d, 0, -1), oak)
      for (const s of both) {
        for (let k = 0; k < rows; k++) {
          const a = pt(u, k / 5, s),
            c = pt(d, k / 5, s)
          b.quad(
            a,
            c,
            pt(d, (k + 1) / 5, s),
            pt(u, (k + 1) / 5, s),
            [dark, oak, '#a86539', '#b97447', v === 2 ? '#873d29' : pine][k],
          )
          b.line(a, c, dark)
        }
        const p = pt(u, 1, s),
          q = pt(d, 1, s)
        b.beam(p, q, 0.015, dark, 0.015, 6)
        b.line([p[0], p[1] + 0.015, p[2]], [q[0], q[1] + 0.015, q[2]], flax)
      }
    }
    for (let j = -5; j <= 5; j++) {
      const u = j / 6
      for (const s of both)
        for (let t = 0; t < 3; t++)
          b.beam(pt(u, t / 3, s, 0.009), pt(u, (t + 1) / 3, s, 0.009), 0.011, oak, 0.011, 4)
      b.beam(pt(u, 0, -1), pt(u, 0, 1), 0.011, pine, 0.011, 4)
    }
    for (const s of both) {
      for (let j = 0; j < 5; j++)
        b.quad(
          pt(s, j / 5, -1),
          pt(s, j / 5, 1),
          pt(s, (j + 1) / 5, 1),
          pt(s, (j + 1) / 5, -1),
          oak,
          0.83 + 0.05 * j,
        )
      b.beam(pt(s, 1, -1), pt(s, 1, 1), 0.016, dark)
      b.beam([0, 0.2, s * 0.39], [0, 0.509, s * 0.43], 0.018, oak, 0.013, 6)
    }
    if (v !== 0)
      for (let j = -3; j < 4; j++) {
        const u = j * 0.24
        b.beam(pt(u, 0.69, -1), pt(u, 0.69, 1), 0.018, pine, 0.018, 4)
      }
  })
}

function sail(b) {
  b.beam([0, 0.146, 0.058], [0, 1.135, 0.058], 0.022, dark, 0.011, 7)
  b.part('finish', () => {
    const p = (u, t) => [
      0.023 + u * (0.331 - 0.106 * t),
      0.426 + 0.626 * t + u * (0.052 - 0.194 * t),
      0.069 + 0.056 * Math.sin(u * Math.PI) + 0.006 * Math.sin(t * TAU * 5),
    ]
    b.finish(1, () => {
      for (let k = 0; k < 5; k++)
        for (let i = 0; i < 6; i++) {
          const a = i / 6,
            d = (i + 1) / 6,
            t = k / 5,
            h = (k + 1) / 5
          b.quad(p(a, t), p(d, t), p(d, h), p(a, h), k === 4 ? '#c28c53' : '#e8cb91', 1 - 0.036 * (i % 2))
          b.line(p(a, t), p(d, t), '#955431')
        }
    })
    for (let i = 0; i <= 5; i++) {
      const t = i / 5
      b.beam([-0.034, p(0, t)[1], 0.064], p(0, t), 0.006, dark)
      for (let j = 0; j < 3; j++) b.beam(p(j / 3, t), p((j + 1) / 3, t), 0.006, '#936038', 0.006, 4)
    }
    for (const s of both) b.line([0, 1.09, 0.058], [0, 0.485, s * 0.42], '#806142')
    b.tri([0, 1.134, 0.058], [0, 1.063, 0.058], [-0.19, 1.082, 0.017], '#ab4632')
  })
}

function shelter(b) {
  // Ribs and woven strips follow the same bent bamboo canopy.
  b.part('roof', () => {
    const p = (i, z) => [0.205 * Math.cos((i * Math.PI) / 12), 0.337 + 0.211 * Math.sin((i * Math.PI) / 12), z]
    for (let i = 0; i < 12; i++) {
      b.quad(p(i, -0.228), p(i + 1, -0.228), p(i + 1, 0.111), p(i, 0.111), i % 2 ? '#b17c43' : '#b98752')
      b.line(p(i, -0.228), p(i, 0.111), '#88522f')
      for (const z of [-0.23, -0.114, 0, 0.113]) b.beam(p(i, z), p(i + 1, z), 0.008, dark, 0.008, 5)
    }
  })
}

export function shipyard(b, v) {
  b.part('base', () => {
    b.box(0, 0.004, 0, 0.903, 0.045, 0.902, '#8e7e68', false)
    b.finish(4, () => b.box(0, 0.048, 0.055, 0.539, 0.018, 0.873, '#4e8584', false))
    for (let j = -2; j <= 2; j++) b.box(0, 0.062, j * 0.151, 0.617, 0.045, 0.049, dark, false)
    for (const s of both) {
      b.box(s * 0.107, 0.093, 0, 0.034, 0.049, 0.789, oak, false)
      for (const z of [-0.21, 0.21]) b.beam([0.125 * s, 0.108, z], [0.055 * s, 0.181, z], 0.021, dark, 0.024, 4)
      for (let j = -5; j <= 5; j++) {
        const z = j * 0.082
        b.box(0.366 * s, 0.049, z, 0.202, 0.05, 0.081, j % 2 ? '#a36844' : '#b67b50', dark)
        if (j % 3 === 0) b.line([s * 0.287, 0.1, z], [s * 0.388, 0.1, z + 0.008], '#d4965f')
      }
      for (const z of [-0.386, 0.378]) b.beam([0.413 * s, 0, z], [0.413 * s, 0.195, z], 0.026, dark)
    }
  })
  hull(b, v)
  const h = [0.757, 0.847, 0.735][v]
  for (const s of both) {
    const x = 0.357 * s
    b.box(x, 0.098, -0.214, 0.047, h - 0.086, 0.054, oak)
    b.beam([x, 0.102, 0.093], [x, h - 0.143, -0.214], 0.016, dark)
    b.beam([x, 0.102, -0.406], [x, h - 0.238, -0.214], 0.015, dark)
    b.beam([x, h - 0.184, -0.214], [x * 0.61, h, -0.214], 0.014, oak)
    for (const y of [0.128, h - 0.06, h - 0.033]) b.box(x, y, -0.214, 0.056, 0.015, 0.061, flax, false)
  }
  b.box(0, h, -0.214, 0.867, 0.044, 0.061, dark)
  if (v === 1) {
    shelter(b)
    b.part('roof', () =>
      b.finish(3, () => {
        for (const s of both)
          for (let j = -9; j < 9; j++) {
            const p = (i, t) => [
              i * 0.05,
              h + 0.168 - 0.148 * t + 0.04 * (i / 9) ** 4 * t,
              -0.214 + 0.239 * t * s,
            ]
            b.quad(p(j, 0), p(j + 1, 0), p(j + 1, 1), p(j, 1), b.snow ? '#e3e8df' : '#50676c', j % 2 ? 0.84 : 1)
            b.line(p(j, 0), p(j, 1), '#3d4645')
            b.line(p(j, 1), p(j + 1, 1), dark)
          }
        b.box(0, h + 0.161, -0.214, 0.94, 0.024, 0.027, oak, false)
        for (const s of both) b.box(0.357 * s, h + 0.041, -0.214, 0.036, 0.122, 0.034, oak, false)
      }),
    )
  }
  if (v === 2) sail(b)
  const z = -0.165
  b.part('finish', () => {
    // A slung crossbar rests just above the unfinished frames.
    const lift = v === 1 ? 0.636 : 0.491
    b.beam([0, h, z - 0.078], [0, h, z + 0.019], 0.044, oak, 0.044, 10)
    for (const s of both) {
      b.line([s * 0.031, h, z], [s * 0.026, lift + 0.033, z], dark)
      b.line([0, lift + 0.035, z], [s * 0.216, lift, z], dark)
    }
    b.box(0, lift - 0.011, z, 0.466, 0.023, 0.028, pine)
    b.beam([0, lift + 0.033, z - 0.017], [0, lift + 0.033, z + 0.017], 0.027, oak, 0.026, 9)
    if (v === 0) for (const s of both) b.line([s * 0.199, lift, z], [s * 0.185, 0.322, z], dark)
    for (let j = 0; j < 4; j++)
      b.box(-0.348, 0.103 + j * 0.023, 0.196, 0.1, 0.021, 0.315, j % 2 ? pine : oak, false)
    for (let j = 0; j < 4; j++) {
      const p = (k) => [
        0.364 + (0.067 - j * 0.011) * Math.cos((k * TAU) / 12),
        0.108,
        0.194 + (0.076 - j * 0.011) * Math.sin((k * TAU) / 12),
      ]
      for (let k = 0; k < 12; k++) b.beam(p(k), p(k + 1), 0.006, flax, 0.006, 4)
    }
  })
  lantern(b, -0.276, h, -0.187, 0.61, 0.42)
}
