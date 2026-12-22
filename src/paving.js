import { blossom, spray } from './botany.js'
import { lotSections } from './plotGeometry.js'
import { LANTERN_STREET, stairStart, stairWidth, stairCount, courtStairWidth } from './roads.js'

const ink = '#796d5e',
  moss = '#89a655'
const pairs = [-1, 1]
function deck(b, x, z, w, d, c, h = 0.032) {
  b.box(x, 0.006, z, w, h - 0.006, d, c, false, w > 0.53 && Math.abs(b.cos) > 0.5 ? (b.cuts ?? 1) : 1)
}
// Split the face and its bevel together. Only cross-bank strips need
// subdivision, otherwise an entire plank can cut across the next plot.
function strip(b, a, c, d, e, h, k = 1) {
  const span = Math.abs((a[0] - c[0]) * b.cos + (a[2] - c[2]) * b.sin)
  const n = Math.ceil(span * (b.cuts ?? 1))
  if (n <= 1) return b.quad(a, c, d, e, h, k)
  const lerp = (p, q, t) => p.map((v, j) => v + t * (q[j] - v))
  let left = a,
    right = e
  for (let i = 1; i <= n; i++) {
    const u = lerp(a, c, i / n),
      v = lerp(e, d, i / n)
    b.quad(left, u, v, right, h, k)
    left = u
    right = v
  }
}
function tile(b, x, z, w, d, c, h = 0.032) {
  const a = [x - w / 2, h, z - d / 2],
    u = [x - w / 2, h, z + d / 2],
    v = [x + w / 2, h, z + d / 2],
    e = [x + w / 2, h, z - d / 2]
  if (Math.abs(b.cos) > 0.5) strip(b, u, v, e, a, c)
  else strip(b, a, u, v, e, c)
}
function inlay(b, x, z, r, h, fill) {
  b.quad([x - r, h, z], [x, h, z + r], [x + r, h, z], [x, h, z - r], fill)
}
// Bevels are individual facets, with varied cut marks in the stone.
function lip(b, x, z, w, d, c, h = 0.032) {
  const u = w / 2,
    v = d / 2
  for (const s of pairs) {
    strip(
      b,
      [x - u, h, z + s * v],
      [x + u, h, z + s * v],
      [x + u + 0.004, h - 0.009, z + s * (v + 0.004)],
      [x - u - 0.004, h - 0.009, z + s * (v + 0.004)],
      c,
      s > 0 ? 0.82 : 0.96,
    )
    strip(
      b,
      [x + s * u, h, z - v],
      [x + s * u, h, z + v],
      [x + s * (u + 0.004), h - 0.009, z + v + 0.004],
      [x + s * (u + 0.004), h - 0.009, z - v - 0.004],
      c,
      s > 0 ? 0.77 : 0.95,
    )
  }
}
function paving(b, v) {
  const colors = [
    ['#c9bea9', '#d5cab5', '#c6b89e'],
    ['#7f938b', '#92a597', '#889d96'],
    ['#f3d2a1', '#bf7557', '#f9deb1'],
  ][v]
  deck(b, 0, 0, 1, 1, v === 1 ? '#536760' : ink, 0.022)
  const n = [4, 7, 4][v]
  for (let j = 0; j < n; j++) {
    const count = v === 0 ? 2 : v === 1 ? 4 : 4
    const shift = j % 2 && v !== 2 ? 0.5 : 0
    for (let i = 0; i < count + shift; i++) {
      const a = Math.max(0, (i - shift) / count),
        d = Math.min(1, (i + 1 - shift) / count)
      const x = (a + d - 1) / 2,
        z = (j + 0.5) / n - 0.5
      tile(
        b,
        x,
        z,
        d - a - 0.013,
        1 / n - 0.013,
        v === 2 ? colors[(i + j) % 2] : colors[Math.floor(b.rand() * 3)],
      )
      lip(b, x, z, d - a - 0.013, 1 / n - 0.013, colors[0])
      if (v < 2) {
        const w = d - a
        if ((j + 2 * i) % 4 === 1)
          b.tri(
            [x - 0.5 * w + 0.008, 0.034, z + 0.5 / n - 0.009],
            [x - 0.5 * w + 0.041, 0.034, z + 0.5 / n - 0.009],
            [x - 0.5 * w + 0.008, 0.034, z + 0.5 / n - 0.037],
            v ? '#496a63' : '#a59176',
          )
      }
      if (v < 2 && (i + j) % 3 === 1) {
        const w = d - a
        // Dry pigment sits on the face and follows its light, including at night.
        b.tri(
          [x - w * 0.33, 0.033, z + 0.018],
          [x - w * 0.11, 0.033, z - 0.009],
          [x + 0.01, 0.033, z - 0.012],
          v ? '#839a91' : '#c6b79e',
        )
      }
      if (v === 2) inlay(b, x, z, 0.093, 0.034, (i + j) % 2 ? '#f6c46a' : '#497f7a')
      if (v === 2) {
        inlay(b, x, z, 0.051, 0.036, (i + j) % 2 ? '#a3412a' : '#f9dfa6')
        inlay(b, x, z, 0.029, 0.038, '#e3a047')
      }
    }
  }
}
function dirt(b, open) {
  deck(b, 0, 0, 1, 1, b.snow ? '#dae7eb' : '#b2bb6c', 0.014)
  deck(b, 0, 0, 0.675, 0.675, '#d8ac6c', 0.024)
  for (let k = 0; k < 4; k++)
    if (open[k])
      b.at(0, 0, 0, (k * Math.PI) / 2, 1, () => {
        deck(b, 0, 0.418, 0.675, 0.164, '#d8ac6c', 0.024)
        for (const s of pairs) {
          for (const [z, next, x, u] of [
            [0.03, 0.29, 0.166, 0.148],
            [0.29, 0.5, 0.148, 0.16],
          ])
            b.quad(
              [s * x, 0.025, z],
              [s * u, 0.025, next],
              [s * (u + 0.013), 0.025, next],
              [s * (x + 0.013), 0.025, z],
              '#c49862',
            )
          if (!b.snow) spray(b, s * 0.4, 0.025, 0.259 + k * 0.044, k, 0.094, '#73964f')
        }
      })
  for (let i = 0; i < 21; i++) {
    const x = b.rand() * 0.94 - 0.47,
      z = b.rand() * 0.94 - 0.47
    b.ball(x, 0.024, z, 0.013 + b.rand() * 0.012, 0.009, 0.016, i % 2 ? '#c1935d' : '#f5ce80')
  }
}
function garden(b, open) {
  deck(b, 0, 0, 1, 1, b.snow ? '#e1edf7' : moss, 0.016)
  function stone(x, z, r, c) {
    b.beam([x, 0.013, z], [x, 0.034, z], r, '#727c64', r * 0.95, 8)
    b.beam([x, 0.034, z], [x, 0.04, z], r * 0.95, c, r * 0.86, 8)
  }
  stone(0, 0, 0.182, '#d9d7bf')
  for (let k = 0; k < 4; k++)
    b.at(0, 0, 0, (k * Math.PI) / 2, 1, () => {
      if (open[k]) stone(k % 2 ? 0.041 : -0.041, 0.342, 0.148, k % 2 ? '#bdb9ab' : '#e1ceae')
      for (let i = 0; i < 6; i++) {
        const x = 0.21 + b.rand() * 0.19,
          z = 0.24 + b.rand() * 0.16
        b.ball(x, 0.027, z, 0.074, 0.041, 0.062, b.snow ? '#f1f7ff' : i % 2 ? '#68904b' : '#9abe58')
        if (!b.snow && (i === 2 || i === 4)) {
          spray(b, x, 0.043, z, i, 0.086, '#608a41')
          blossom(b, x, 0.068, z, 0.044, k % 2 ? '#ffe6ca' : '#f38f74')
        }
      }
    })
}
function builtStreet(b, open, v, lampSide, lantern) {
  const timber = v === 5,
    imperial = v === 6,
    lamps = v === LANTERN_STREET
  const sideways = Number(open[1]) + Number(open[3]) > Number(open[0]) + Number(open[2])
  const turns = sideways ? 1 : 0
  deck(b, 0, 0, 1, 1, timber ? '#643e28' : imperial ? '#c9a775' : '#7b7c75', 0.018)
  b.at(0, 0, 0, (turns * Math.PI) / 2, 1, () => {
    const n = timber ? 8 : imperial ? 4 : lamps ? 5 : 6
    for (let j = 0; j < n; j++) {
      const z = (j + 0.5) / n - 0.5
      const colors = timber
        ? ['#cf9359', '#c1854b', '#e4ac6a']
        : imperial
          ? ['#d3c4a8', '#dacbac', '#d6c9b1']
          : lamps
            ? ['#bba89a', '#c3b7a4', '#d7b79c']
            : ['#a2adac', '#afb5b3', '#c7cec0']
      const c = colors[j % 3]
      const width = v === 8 ? 0.68 + 0.11 * b.rand() : 0.992
      tile(b, 0, z, width, 1 / n - 0.012, c)
      lip(b, 0, z, width, 1 / n - 0.012, c)
      if (timber)
        for (let i = 0; i < 3; i++) {
          const left = -0.455 + i * 0.052
          const d = z + (i - 1) * 0.024
          b.tri(
            [left, 0.033, d],
            [left + 0.21, 0.033, d + 0.009 * Math.sin(j + i)],
            [left + 0.54, 0.033, d - 0.009],
            i === 1 ? '#af7949' : '#cd9257',
          )
        }
      if (v === 8) {
        for (const s of pairs) b.ball(s * 0.427, 0.022, z, 0.065, 0.03, 0.072, j % 2 ? '#92a078' : '#8a9990')
      }
      if (timber) for (const s of pairs) inlay(b, s * 0.38, z, 0.016, 0.035, '#67402d')
    }
    if (imperial) {
      tile(b, 0, 0, 0.241, 1, '#c86946', 0.036)
      for (const s of pairs) tile(b, s * 0.157, 0, 0.035, 1, '#d7a446', 0.037)
      for (let j = -2; j <= 2; j++) {
        inlay(b, 0, j * 0.2, 0.088, 0.038, '#ddba7d')
        inlay(b, 0, j * 0.2, 0.058, 0.04, '#8f5538')
        inlay(b, 0, j * 0.2, 0.036, 0.042, '#ffd58a')
        for (const s of pairs) inlay(b, s * 0.211, j * 0.2, 0.022, 0.036, '#b9a384')
      }
    }
  })
  for (let k = 0; k < 4; k++)
    if (!open[k])
      b.at(0, 0, 0, (k * Math.PI) / 2, 1, () => {
        if (timber) {
          for (const x of [-0.456, 0, 0.456]) b.box(x, 0.025, 0.427, 0.051, 0.231, 0.054, '#805033')
          for (const x of [-0.456, 0, 0.456]) {
            b.box(x, 0.246, 0.427, 0.069, 0.017, 0.068, '#c98e4d', false)
            b.box(x, 0.157, 0.427, 0.058, 0.018, 0.057, '#e0ad61', false)
          }
          for (const h of [0.107, 0.213]) b.box(0, h, 0.427, 0.982, 0.028, 0.039, '#b17645')
        } else if (imperial || lamps) {
          tile(b, 0, 0.415, 0.99, 0.131, imperial ? '#8b4941' : '#696877', 0.041)
          for (let i = -3; i <= 3; i++) inlay(b, i * 0.142, 0.415, 0.044, 0.043, '#f5cd82')
        }
      })
  if (lamps) {
    // One slender bracket per plot. Alternate sides along a run of lamps.
    const x = lampSide ? 0.366 : -0.366
    const z = open[(turns + 1) % 4] || open[(turns + 3) % 4] ? 0.28 : 0
    b.at(0, 0, 0, (turns * Math.PI) / 2, 1, () =>
      b.at(x, 0, z, x > 0 ? Math.PI : 0, 1, () => {
        b.part('base', () => {
          b.beam([0, 0.026, 0], [0, 0.074, 0], 0.057, '#807d71', 0.047, 8)
          b.beam([0, 0.074, 0], [0, 0.095, 0], 0.043, '#ab9d84', 0.031, 8)
        })
        b.beam([0, 0.086, 0], [0, 0.439, 0], 0.019, '#6b3929', 0.013, 8)
        for (const y of [0.1, 0.373, 0.425]) b.beam([0, y, 0], [0, y + 0.009, 0], 0.02, '#b88846', 0.02, 8)
        b.beam([0, 0.342, 0], [0.065, 0.408, 0], 0.007, '#84442c', 0.009)
        b.path(
          [
            [0.006, 0.352, 0],
            [0.04, 0.377, 0],
            [0.054, 0.401, 0],
          ],
          '#d49b4e',
        )
        b.beam([-0.036, 0.41, 0], [0.113, 0.411, 0], 0.012, '#623924', 0.01, 6)
        b.beam([0.113, 0.411, 0], [0.141, 0.43, 0], 0.01, '#643a26', 0.004)
        b.ball(0, 0.441, 0, 0.016, 0.014, 0.016, '#b38d4d')
        lantern(b, 0.101, 0.393, 0, 0.64, 0.42)
      }),
    )
  }
}

export function street(b, edges, v, lampSide = 0, lantern, approach = 0, courtStair) {
  b.cuts = lotSections(b.site?.x, b.site?.r)
  const links = edges ?? [0, null, 0, null],
    open = links.map((h) => h !== null)
  if (!open.some(Boolean)) open[0] = open[2] = true
  else if (open.filter(Boolean).length === 1) open[(open.indexOf(true) + 2) % 4] = true
  if (v <= 2) paving(b, v)
  else if (v === 3) dirt(b, open)
  else if (v === 4) garden(b, open)
  else builtStreet(b, open, v, lampSide, lantern)

  roadSteps(b, links, v, approach, courtStair)
}

// Sloping stone cheeks and capped posts frame the long palace stair.
// Their outer faces end just short of the adjoining court and lanes.
function stairCheeks(b, start, rise) {
  for (const s of pairs) {
    const x = s * (courtStairWidth / 2 + 0.028)
    const side = (u, h) => [
      [u, h, start],
      [u, h + rise, 0.5],
    ]
    const [a, d] = side(x - 0.03, 0.119),
      [c, e] = side(x + 0.03, 0.119)
    b.quad(a, c, e, d, '#eadcbc')
    for (const [p, q] of [
      [a, d],
      [c, e],
    ]) {
      b.quad(p, q, [q[0], 0.018, q[2]], [p[0], 0.018, p[2]], '#bda989')
      b.line(p, q, '#988569')
    }
    for (const [z, h] of [
      [start + 0.028, 0.125],
      [0.464, rise + 0.101],
    ]) {
      b.box(x, 0.016, z, 0.067, h, 0.066, '#d0bd9c', false)
      b.box(x, h + 0.016, z, 0.074, 0.016, 0.072, '#ecddbd', false)
      b.ball(x, h + 0.048, z, 0.022, 0.028, 0.022, '#d3bf97')
    }
  }
}

// Steps belong to the lower cell. A gate and a street use the same landing.
export function roadSteps(b, links, v = 0, approach = 0, courtStair) {
  links.forEach((rise, k) => {
    if (!(rise > 0.025)) return
    const count = stairCount(rise)
    const start = stairStart(rise)
    const length = (0.5 - start) / count
    const direction = k === 0 ? 1 : k === 2 ? -1 : 0
    const shift = direction === Math.sign(b.site?.r) ? approach * direction : 0
    b.at(0, 0, 0, (Math.PI * k) / 2, 1, () => {
      for (let i = 0; i < count; i++) {
        const h = 0.032 + ((i + 1) * rise) / count,
          z = start + length * (i + 0.5)
        // Overlap adjoining treads internally, but stop at the plot edge.
        const depth = length + (i === count - 1 ? 0 : 0.002)
        deck(
          b,
          (shift * (i + 1)) / count,
          z,
          k === courtStair ? courtStairWidth : stairWidth,
          depth,
          k === courtStair ? '#dac9a8' : v === 5 ? '#c69256' : v === 6 ? '#ead9b1' : '#b9b6a7',
          h,
        )
      }
      if (k === courtStair) stairCheeks(b, start, rise)
    })
  })
}
