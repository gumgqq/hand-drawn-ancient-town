// The water gardens share the painted water, moonlight and shadow pass
// with the town. Their foundations are in lake/peak cells, never in a lot
// the player can use for a house or a navigable lane.
import { moonTower } from './moonLantern.js'
import { xiaoying } from './xiaoying.js'
import { TAU } from './ink.js'
import { land, isPool, peak } from './land.js'
import { LandscapeInk, terrace } from './terraces.js'
import { roof, lantern, rail } from './craft.js'
import { ancientCypress, willow, orchard } from './groves.js'
import { pavilion } from './gardenPavilions.js'
import { archiveHouses } from './huangce.js'
import { lakeStone } from './garden.js'
import { oldPine } from './relief.js'
import { pondLotus } from './lotus.js'
import { shrub } from './fringe.js'

// Keep the north rim outside the ferries' lane. To its south-west, lay
// out an equilateral triangle from the midpoint of the two northern stones.
export const xiaoyingCentre = [-10.31, 2.02]
const halfSpan = 0.45,
  skew = 0.03
const northX = -11.16,
  northZ = 3.1
export const moonStones = [
  [northX - halfSpan, northZ + skew],
  [northX + halfSpan, northZ - skew],
  [northX + skew * Math.sqrt(3), northZ + halfSpan * Math.sqrt(3)],
]
// Survey frames use world positions, not bank-relative plot rows.
// Each entry supplies x, z, pitch, bearing, visible width, height and lift.
export const vistas = {
  xihu: [-11.92, 0, 1.04, 0.17, 17.56, 10.25, 0.38],
  santan: [-10.53, 2.67, 0.768, -0.306, 2.96, 2.035, 0.012],
  qiantang: [8.5, 16.55, 0.89, 0.14, 27.3, 11.2, 0.21],
  gushan: [-10.38, -2.49, 0.47, 0.29, 3.51, 1.91, 0.32],
  qujiang: [11.81, 12.65, 0.74, 0.69, 9.52, 5.91, 0.38],
  zhuque: [0, 2.2, 0.52, 0.08, 14, 10.6, 0.4],
  xuanwu: [-0.61, -14.64, 0.77, -2.82, 13.3, 7.41, 0.31],
  huangce: [-0.68, -14.01, 0.76, -0.635, 4.12, 2.52, 0.23],
  qinhuai: [3.8, 0.64, 0.61, 1.33, 11.8, 7.45, 0.47],
  jinming: [-15.36, -8.56, 0.85, -0.38, 8.32, 5.85, 0.32],
  wudian: [-15.18, -8.52, 0.755, -0.072, 3.7, 2.67, 0.205],
  yujie: [0, -1.7, 0.62, 0.06, 10.41, 8.59, 0.3],
  jingshan: [0, -11, 1.056, 0.137, 5.32, 2.65, 0.53],
  shichahai: [-6.43, -15.62, 0.86, 2.68, 12.42, 6.92, 0.32],
  yinding: [-6, -15, 0.576, -1.269, 2.13, 1.32, 0.172],
}
const sides = [-1, 1]
const stone = '#c2b69a',
  chalk = '#ebdec1',
  wood = '#96432e',
  moss = '#849362'
function ring(b, y, h, r, end, c, n = 20) {
  b.beam([0, y, 0], [0, y + h, 0], r, c, end, n)
}

function island(b, w, d, h, steps = false) {
  // Recess the bank into the landing before the first downward tread.
  // Taper the cut back into the shore on either side of the stair cheeks.
  const edge = (i, k, y) => {
    const a = (TAU * i) / 44,
      f = 1 + 0.048 * Math.cos(3 * a) + 0.026 * Math.sin(7 * a) + 0.021 * Math.cos(11 * a)
    const x = f * w * Math.cos(a)
    let z = f * d * Math.sin(a)
    if (steps && z > 0) {
      const t = Math.min(1, Math.max(0, (Math.abs(x + 0.18) - 0.25) / 0.46))
      z = Math.min(z, 0.57 + 0.17 * t * t * (3 - 2 * t))
    }
    return [k * x, y, k * z]
  }
  // Share the colours and lighting normals across the four bands and
  // the flat summit, using the same smooth surface pass as the mainland.
  const sample = (pos, hue, wash = 1) => ({ pos, hue, wash, lift: 1, x: 0, y: 0, z: 0 })
  const centre = sample([0, h, 0], moss)
  const section = (i) => {
    const a = (TAU * i) / 44,
      swell = 0.056 * Math.cos(5 * a) + 0.046 * Math.sin(8 * a),
      wash = 0.98 + 0.062 * Math.cos(7 * a)
    return [
      sample(edge(i, 1, -0.035), '#626958', wash),
      sample(edge(i, 0.969, h * (0.33 + swell)), '#898571', wash),
      sample(edge(i, 0.943, h * (0.68 + swell)), '#878e5e', wash),
      sample(edge(i, 0.902, h * (0.91 + 0.45 * swell)), '#8e9562', wash),
      sample(edge(i, 0.86, h), moss, wash),
    ]
  }
  const first = section(0)
  let left = first
  for (let i = 0; i < 44; i++) {
    const right = i === 43 ? first : section(i + 1)
    const points = [left[4], centre, right[4]]
    for (let j = 0; j < 4; j++)
      points.push(left[j], left[j + 1], right[j], right[j], left[j + 1], right[j + 1])
    b.patches.push({ start: b.v.length, points })
    for (const p of points) {
      b.vertex(b.v, p.pos)
      b.tint(b.c, p.hue, 1, p.wash)
    }
    const [x, , z] = left[4].pos,
      lip = left[2].pos
    const bladeLength = 0.092 + 0.069 * b.rand()
    left = right
    if (z > 0 && x > -0.46 && x < 0.26) continue
    if (b.rand() < 0.6) {
      b.at(...edge(i, 0.965, 0.027), Math.atan2(-z * w * w, x * d * d) + 1.57, 0.53 + b.rand() * 0.83, () => {
        b.ball(0, 0, 0, 0.134, 0.083, 0.081, ['#778172', '#847e6c', '#988e74'][i % 3], 0.39)
        b.ball(0.107, -0.004, -0.028, 0.072, 0.056, 0.071, '#989381', 0.29)
        if (i % 3) b.ball(-0.011, 0.067, -0.004, 0.079, 0.025, 0.047, '#788751', 0.29)
      })
    }
    if (i % 3 === 0) {
      b.at(...lip, i, 1, () => {
        for (let j = 0; j < 12; j++) {
          const a = j * 2.39,
            len = bladeLength * (0.36 + b.rand() * 0.64)
          const u = Math.sin(a),
            v = Math.cos(a),
            lift = len * (0.76 + b.rand())
          const blade = (t, offset) => [
            len * (0.08 + t * t) * u + offset * v,
            -0.016 + lift * t * (2 - 1.17 * t),
            len * (0.08 + t * t) * v - offset * u,
          ]
          const l = blade(0.4, -0.006),
            r = blade(0.4, 0.006),
            p = blade(0.74, -0.003),
            q = blade(0.74, 0.003)
          const c = ['#627044', '#838d55', '#a59a60'][j % 3]
          b.quad(blade(0, -0.007), blade(0, 0.007), r, l, c, 0.86)
          b.quad(l, r, q, p, c)
          b.tri(p, q, blade(1, 0), c, 1.07)
        }
      })
    }
  }
}

function gardenSteps(b) {
  // The upper flight lands on the island. A level flagstone crosses the
  // grass before the lower flight descends to the actual waterline.
  const slabs = [
    [0.302, 0.234],
    [0.366, 0.208],
    [0.494, 0.19, 0.192],
    [0.622, 0.151],
    [0.686, 0.112],
    [0.75, 0.073],
    [0.814, 0.034],
  ]
  // A worn bevel catches the light along the nose. Leave the joint in
  // shadow and darken the two bottom stones close to the water.
  for (const [z, h, depth = 0.064] of slabs) {
    const hue = h < 0.1 ? '#969684' : h < 0.18 ? '#acaa92' : '#bdb398'
    const back = z - depth / 2,
      front = z + depth / 2
    const end = (s) => {
      const x = -0.18 + 0.157 * s
      return [
        [x, -0.016, back],
        [x, h, back],
        [x, h, front - 0.005],
        [x, h - 0.004, front],
        [x, -0.016, front],
      ]
    }
    const l = end(-1),
      r = end(1)
    b.quad(l[1], r[1], r[2], l[2], hue)
    b.quad(l[2], r[2], r[3], l[3], hue, 1.09)
    b.quad(l[3], r[3], r[4], l[4], hue, 0.83)
    for (const p of [l, r]) {
      b.quad(p[0], p[1], p[2], p[4], hue, 0.84)
      b.tri(p[2], p[3], p[4], hue, 0.84)
    }
  }
  for (const s of sides) {
    const x = -0.18 + s * 0.178
    b.box(x, -0.015, 0.555, 0.047, 0.196, 0.196, '#948f7a', false)
    b.box(x, 0.181, 0.555, 0.055, 0.014, 0.205, '#b2a68b', false)
    for (const z of [0.478, 0.628]) {
      b.box(x, 0.195, z, 0.04, 0.097, 0.04, stone, false)
      b.box(x, 0.292, z, 0.047, 0.011, 0.047, '#a79e87', false)
      b.beam([x, 0.303, z], [x, 0.316, z], 0.017, stone, 0.026, 8)
      b.beam([x, 0.316, z], [x, 0.337, z], 0.026, '#d3c9ae', 0.006, 8)
    }
    b.box(x, 0.253, 0.553, 0.024, 0.027, 0.15, stone, false)
    b.beam([x, 0.28, 0.492], [x, 0.28, 0.614], 0.014, '#cbc1a6', 0.014, 8)
    // Pockets of moss and cobbles where the stone cheeks meet the bank.
    const z = 0.573 + s * 0.021
    b.ball(x + s * 0.073, 0.032, z, 0.078, 0.074, 0.081, '#888a77', 0.28)
    b.ball(x + s * 0.059, 0.09, z - 0.012, 0.05, 0.019, 0.045, '#747f4f', 0.26)
    b.ball(x + s * 0.042, 0.014, z + 0.08, 0.05, 0.039, 0.056, '#85836f', 0.3)
  }
}

function westLake(b) {
  // Keep the centre free for ferries and the dragon boat. The harbour
  // building strip starts beyond the open water, on the far side of the islet.
  for (const [x, z] of moonStones) b.at(x, -0.163, z, x, 0.4, moonTower)
  b.at(-10.38, -0.163, -2.49, 0.14, 1, () => {
    island(b, 1.4, 0.665, 0.181, true)
    b.at(-0.18, 0.18, 0.017, 0, 0.79, () =>
      pavilion(b, { n: 6, tile: '#526a6d', border: '#394e53', tea: true }),
    )
    b.at(0.44, 0.17, 0.205, 0.4, 0.389, () => lakeStone(b))
    b.at(-0.788, 0.167, 0.227, -0.75, 0.251, () => lakeStone(b))
    b.at(-0.9, 0.174, 0.06, 0, 0.61, () => ancientCypress(b, 1))
    b.at(0.84, 0.17, 0, 0, 0.72, () => willow(b))
    b.at(0.41, 0.177, -0.16, 0, 0.69, () => orchard(b, 'plum', 1))
    gardenSteps(b)
    for (const [x, z, k] of [
      [-0.98, -0.13, 0.32],
      [-0.8, -0.24, 0.24],
      [-0.61, 0.29, 0.17],
      [0.52, 0.03, 0.2],
      [0.68, 0.24, 0.15],
      [0.99, 0.069, 0.27],
    ])
      b.at(x, 0.159, z, x, k, () => shrub(b, x < -0.7))
    for (const [x, z, r, flower] of [
      [0.76, 0.635, 0.093, true],
      [0.89, 0.602, 0.076],
      [0.83, 0.741, 0.068],
      [0.56, 0.706, 0.089],
      [0.61, 0.81, 0.053, true],
      [0.45, 0.788, 0.055],
    ])
      pondLotus(b, x, 0, z, r, flower, x > 0.7)
  })
  b.at(xiaoyingCentre[0], -0.163, xiaoyingCentre[1], 0, 1.55, xiaoying)
}

function lotusShoal(b, x, z, count) {
  for (let i = 0; i < count; i++) {
    const u = x + (b.rand() - 0.5) * 0.69,
      v = z + (b.rand() - 0.5) * 0.38,
      r = 0.045 + b.rand() * 0.052
    pondLotus(b, u, 0.016, v, r, i % 5 === 0, i % 10 === 0)
  }
}

// The soffit follows a tighter arc than the flagstones. The voussoirs run
// across the opening up to a continuous string course below the parapet.
function arch(b, length, width, rise, vermilion = false) {
  const n = 24,
    post = vermilion ? '#a83726' : '#c9bea4'
  const l = width / 2
  const point = (i, x, dy = 0) => {
    const t = (i * 2) / n - 1
    return [x, 0.041 + rise * (1 - t * t) + dy, (t * length) / 2]
  }
  const foot = (i, x) => {
    const t = (i * 2) / n - 1
    const p = point(i, x)
    p[1] = Math.max(-0.042, p[1] - 0.084 - 0.197 * t ** 4)
    return p
  }
  for (let i = 0; i < n; i++) {
    const j = i + 1
    b.quad(point(i, -l), point(j, -l), point(j, l), point(i, l), i % 5 === 2 ? '#c6bba3' : '#cfc5ac')
    b.quad(foot(i, -l), foot(i, l), foot(j, l), foot(j, -l), '#776759')
    if (i % 2 === 1) b.line(point(i, -l + 0.019), point(i, l - 0.019), '#ab9f87')
    for (const s of sides) {
      const x = s * l
      const low = foot(i, x),
        next = foot(j, x)
      b.quad(point(i, x), point(j, x), next, low, i % 3 ? '#b2a58c' : '#aa9b82')
      b.line(low, next, '#70634e')
      if (i % 2 === 0) b.line(point(i, x, -0.014), low, '#837964')
      // A projecting rim and a darker inner lip run up both edges.
      for (const [h, r, c] of [
        [-0.004, 0.015, stone],
        [0.038, 0.009, post],
        [0.122, 0.012, post],
      ])
        b.beam(point(i, x, h), point(j, x, h), r, c, r, 4)
      if (!vermilion) {
        const panel = (j, h) => point(j, x + s * 0.003, h)
        b.quad(panel(i, 0.027), panel(j, 0.027), panel(j, 0.087), panel(i, 0.087), stone)
        b.line(panel(i, 0.085), panel(j, 0.085), '#9b9076')
        if (i % 3 === 1) {
          const a = point(i - 0.36, x + s * 0.005, 0.058)
          b.path(
            [
              a,
              point(i + 0.5, x + s * 0.006, 0.077),
              point(j + 0.36, x + s * 0.005, 0.058),
              point(i + 0.5, x + s * 0.006, 0.041),
              a,
            ],
            '#a09278',
          )
        }
      }
      if (i % 3 === 0 || j === n) {
        const k = j === n ? j : i
        const [cx, y, z] = point(k, x)
        b.box(cx, y - 0.005, z, 0.038, 0.155, 0.038, post, false)
        b.box(cx, y + 0.144, z, 0.048, 0.018, 0.047, vermilion ? '#b68043' : stone, false)
        b.beam(point(k, x, 0.159), point(k, x, 0.18), 0.016, stone, 0.023, 8)
        b.beam(point(k, x, 0.18), point(k, x, 0.202), 0.023, chalk, 0.006, 8)
      }
    }
  }
  if (!vermilion)
    for (const s of sides) {
      const end = length / 2
      b.box(0, -0.036, s * (end - 0.037), width + 0.034, 0.079, 0.12, '#928970', false)
      for (const v of sides) {
        b.box(v * l, 0.031, s * (end - 0.026), 0.072, 0.061, 0.107, stone, '#91826a')
        b.box(v * l, 0.088, s * (end - 0.026), 0.081, 0.018, 0.109, chalk, false)
      }
    }
}

function waterPalace(b) {
  b.at(-15.18, 0.015, -8.9, 0, 1, () => {
    // Separate the five roof silhouettes, leaving the terrace, parapets
    // and bridge anchored to the shoreline. Steps meet each scaled plinth.
    const main = 0.91,
      corner = 0.565
    b.box(0, -0.036, 0, 2.14, 0.156, 1.82, '#918874', true, 12)
    b.box(0, 0.112, 0, 2.21, 0.054, 1.89, stone, true, 11)
    for (const s of sides) {
      b.at(0, 0, 0, (s * Math.PI) / 2, 1, () => rail(b, 1.84, 1.072, 0.16))
      for (const u of sides) {
        b.at(0.714 * s, 0.166, 0.535 * u, Math.PI * +(u > 0), corner, () =>
          pavilion(b, { n: 4, tile: '#52746b', border: '#3f554e', closed: true }),
        )
        b.at(s * 0.658, 0, 0, 0, 1, () => rail(b, 0.811, u * 0.907, 0.166))
        for (let i = 0; i < 2; i++)
          b.box(
            s * 0.714,
            0.166,
            u * (0.535 - 0.28 * corner - 0.014 - 0.034 * i),
            0.16,
            0.034 - 0.017 * i,
            0.037,
            stone,
            '#87735c',
          )
      }
    }
    // Raised central court. Four small flights link the bays to the flagstones.
    b.box(0, 0.166, 0, 0.793, 0.069, 0.69, '#a09178')
    b.box(0, 0.235, 0, 0.821, 0.034, 0.71, stone)
    for (let n = 0; n < 4; n++)
      b.at(0, 0.166, 0, (n * Math.PI) / 2, 1, () => {
        const start = 0.28 * main,
          tread = (0.535 - start) / 5
        for (let i = 0; i < 5; i++)
          b.box(0, 0, start + (i + 0.5) * tread, 0.274, 0.17 - i * 0.036, tread + 0.001, stone, '#8b7c64')
        const limit = n % 2 ? 1.064 : 0.895
        for (let j = 0; j < 4; j++)
          b.box(
            0,
            0,
            0.535 + ((j + 0.5) * (limit - 0.535)) / 4,
            0.315,
            0.005,
            (limit - 0.535) / 4,
            '#d0c0a2',
            '#a99980',
          )
      })
    b.at(0, 0.268, 0, 0, main, () =>
      pavilion(b, { n: 4, tile: '#cd9039', border: '#537367', tiers: 2, closed: true }),
    )
    b.at(0, 0.104, 1.573, 0, 1, () => arch(b, 1.4, 0.44, 0.137, true))
    for (const s of sides) {
      b.box(s * 0.3, 0, 2.19, 0.066, 0.65, 0.063, wood)
      lantern(b, s * 0.311, 0.54, 2.228, 0.678)
    }
    b.box(0, 0.602, 2.19, 0.74, 0.07, 0.076, wood)
    // Keep the entrance roof over the two bridge columns, clear of the central hall.
    b.at(0, 0, 2.19, 0, 1, () => {
      for (const s of sides) {
        b.box(s * 0.3, 0, 0, 0.089, 0.172, 0.09, stone, false)
        b.box(s * 0.3, 0.635, 0, 0.162, 0.045, 0.122, '#436358', false)
        b.beam([s * 0.3, 0.458, 0], [s * 0.166, 0.603, 0], 0.025, wood, 0.021, 6)
      }
      b.box(0, 0.55, 0, 0.219, 0.102, 0.088, '#354939', '#c09c5d')
      roof(b, 0.68, 0.898, 0.352, 0.16, 0.67, '#53716f')
    })
    for (let i = 0; i < 5; i++) b.box(0, 0, 2.27 + 0.024 * i, 0.46, 0.142 - 0.027 * i, 0.05, stone)
  })
}

function archiveIsland(b) {
  b.at(-0.68, 0.016, -14.06, 0, 1, () => {
    island(b, 1.936, 1.048, 0.118)
    archiveHouses(b)
  })
}

function imperialHill(b) {
  // Use the actual terraced surface (including erosion and seam blending)
  // for the plinth, rather than the nominal height of a mountain cell.
  const survey = new LandscapeInk()
  for (let x = -2; x <= 2; x++) {
    const tier = Math.abs(x)
    const surface = terrace(survey, x, -11, true)
    const y = surface[4][4].pos[1] + [0.61, 0.399, 0.194][tier]
    const k = [1.04, 0.833, 0.702][tier]
    // Blend a wooded summit into each existing mountain face. The shared
    // boundary stays at the true ground height on all four sides.
    const hill = surface.map((row) =>
      row.map(({ pos: [u, h, v] }) => {
        const t = Math.max(Math.abs(u - x), Math.abs(v + 11))
        const shoulder = Math.min(1, Math.max(0, (0.499 - t) / 0.265))
        const top = y - 0.052 - 0.088 * b.rand() - 0.13 * t
        return [u, h + (top - h) * shoulder, v]
      }),
    )
    for (let i = 0; i < 8; i++)
      for (let j = 0; j < 8; j++) {
        const a = hill[i][j],
          c = hill[i + 1][j],
          d = hill[i + 1][j + 1],
          e = hill[i][j + 1]
        b.quad(a, e, d, c, ['#64754f', '#65775b', '#718657', '#788151'][(i * 3 + j * 7 + tier) % 4])
        if ((i === 2 || i === 6) && (j === 2 || j === 6)) {
          b.at(a[0], a[1] - 0.035, a[2], j + x, 0.218 + b.rand() * 0.107, () => oldPine(b, true))
        }
        if ((j === 1 || j === 7) && i > 1 && i < 7)
          b.ball(...a, 0.089, 0.074, 0.071, i % 2 ? '#748355' : '#545e45')
      }
    // Two short landings follow the shoulder of each summit. Carry the
    // stone down to the slope, even when the neighbouring ridge was lowered.
    for (const s of sides) {
      const edge = s > 0 ? 7 : 1
      const base = hill[4][edge][1]
      const landing = y - 0.092 * k
      const turn = (x < 0 ? -1 : 1) * s
      const z = -11 + s * (0.32 * k + 0.079)
      for (let j = 0; j < 4; j++) {
        const top = y + (0.055 - 0.041 * j) * k
        b.box(x, 0, z - s * (0.088 - j * 0.024), 0.168 * k, top, 0.025, '#b7a486', '#86785e')
      }
      b.box(x, 0, z + s * 0.033, 0.189 * k, landing, 0.086, '#a39376', '#786b53')
      for (let j = 0; j < 7; j++) {
        const top = landing + ((Math.max(0, base - 0.025) - landing) * (j + 1)) / 8
        b.box(x + turn * (0.091 * k + j * 0.031), 0, z + s * 0.033, 0.032, top, 0.084, '#a49678', '#73684e')
      }
      // Small crags and uneven masses of shrubs break up the retaining wall.
      for (let j = 0; j < 7; j++) {
        const u = x + (j - 3) * 0.095
        const h = base + (landing - base) * (0.2 + 0.18 * b.rand())
        const d = -11 + s * (0.392 + b.rand() * 0.033)
        b.beam([u, 0, d - s * 0.023], [u + 0.018 * s, h, d], 0.081, j % 2 ? '#73785a' : '#6b7453', 0.052, 6)
        b.ball(u, h, d, 0.063, 0.042 + b.rand() * 0.022, 0.053, j % 3 ? '#546845' : '#707c4b', 0.29)
      }
    }
    b.at(x, y, -11, 0, k, () => {
      ring(b, -(y + 0.05) / k, (y + 0.05) / k, 0.435, 0.333, '#8e896e', 12)
      ring(b, -0.131, 0.028, 0.35, 0.349, '#afa385', 12)
      ring(b, -0.041, 0.044, 0.354, 0.36, stone, 12)
      pavilion(
        b,
        [
          { n: 4, tile: '#d8922f', border: '#437269', tiers: 3, closed: true },
          { n: 8, tile: '#33806d', border: '#cca059', tiers: 2, closed: true },
          { n: 8, tile: '#3a6e9b', border: '#6a5162', tiers: 2, round: true, closed: true },
        ][tier],
      )
    })
  }
}

// Hand-sculpted shorelines and pre-geography saves take priority. Never
// place a water pavilion on a player's filled plot or a hill on a house.
function wet(x1, x2, r1, r2) {
  for (let x = x1; x <= x2; x++) for (let r = r1; r <= r2; r++) if (!isPool(x, r)) return false
  return true
}
export function vistaIntact(key) {
  switch (key) {
    case 'huangce':
      return wet(-3, 1, -15, -13)
    case 'wudian':
      return wet(-16, -14, -10, -7)
    case 'jingshan':
      return [-2, -1, 0, 1, 2].every((x) => peak(x, -11))
    case 'yinding':
      return isPool(-6, -15)
    case 'shichahai':
      return isPool(-8, -15)
    case 'xuanwu':
      return isPool(0, -14)
    case 'jinming':
      return isPool(-15, -9)
    case 'qujiang':
      return isPool(12, 13)
    default:
      return true
  }
}
export function lakeGardens(landing) {
  if (!land.city) return
  const b = new LandscapeInk(land.seed + 504)
  switch (land.city) {
    case 'linan':
      if (land.size >= 2) westLake(b)
      break
    case 'changan':
      if (wet(10, 11, 13, 14)) lotusShoal(b, 10.7, 13.91, 19)
      if (wet(13, 14, 12, 12)) lotusShoal(b, 13.61, 12.02, 15)
      break
    case 'nanjing':
      if (vistaIntact('huangce')) archiveIsland(b)
      break
    case 'kaifeng':
      if (vistaIntact('wudian')) waterPalace(b)
      break
    case 'shuntian':
      if (landing === 'bridge') b.at(-8, 0, -7.514, 0, 1, () => arch(b, 2.1, 0.382, 0.19))
      if (vistaIntact('jingshan')) imperialHill(b)
      if (vistaIntact('yinding')) b.at(-6, 0, -15, 0, 1, () => arch(b, 0.94, 0.496, 0.198))
      break
  }
  if (b.v.length) return b.build(false, true, 3)
}
