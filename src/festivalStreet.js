import { TAU, washPanel } from './ink.js'
import { tassel } from './festivalSilk.js'

const wood = '#70412e',
  gold = '#da9f50',
  straw = '#ffd892'
const sides = [-1, 1]

// The folded silk sits on the lintel, leaving the central opening clear.
// Work in the same thousandths of a plot as the carved stand and pendants.
export function canopy(b, cloth) {
  const roof = (u, t, side) => [
    (582 + 92 * t) * u,
    941 + (34 + t * 18) * u ** 4 - 95 * t * (1.48 - 0.48 * t),
    side * 132 * t,
  ]
  for (const side of sides) {
    for (let i = -12; i < 12; i++) {
      const u = i / 12,
        v = (i + 1) / 12
      for (let j = 0; j < 4; j++) {
        const t = j / 4,
          w = (j + 1) / 4
        washPanel(
          b,
          roof(u, t, side),
          roof(v, t, side),
          roof(v, w, side),
          roof(u, w, side),
          cloth,
          0.88 + t * 0.34,
          0.88 + w * 0.34,
          i % 2 ? 0.87 : 1.03,
          i % 2 ? 1.03 : 0.87,
        )
        if (i % 3 === 0) b.line(roof(u, t, side), roof(u, w, side), '#d9a45f')
      }
      if (side === 1) b.beam(roof(u, 0, side), roof(v, 0, side), 6, gold, 6, 4)
      // Bind the hem on the scalloped edge. The shallow folds and the
      // narrow band of braid share vertices to avoid shimmer in motion.
      const hem = (a, t) => {
        const [x, y, z] = roof(a, 1, side)
        const scallop = Math.sin(a * Math.PI * 8) ** 2
        return [x, y - t * (28 + 17 * scallop), z + side * t * (6 + 5 * scallop)]
      }
      for (let j = 0; j < 3; j++) {
        const a = u + j / 36,
          c = u + (j + 1) / 36
        b.quad(hem(a, 0), hem(c, 0), hem(c, 0.72), hem(a, 0.72), cloth, 0.68)
        b.quad(hem(a, 0.72), hem(c, 0.72), hem(c, 0.85), hem(a, 0.85), gold)
        b.quad(hem(a, 0.85), hem(c, 0.85), hem(c, 1), hem(a, 1), cloth, 0.56)
      }
    }
    for (const end of sides) {
      const edge = roof(end, 1, side)
      for (let j = 0; j < 4; j++) b.beam(roof(end, j / 4, side), roof(end, (j + 1) / 4, side), 6, wood, 6, 5)
      b.beam([535 * end, 821, 0], edge, 8, wood, 5, 5)
      b.beam([535 * end, 835, 0], roof(end, 0, side), 10, wood, 7, 5)
      tassel(b, edge[0], edge[1] - 25, edge[2], gold, 1.26)
    }
  }
}

// Wide paper lanterns for the autumn moon, folded facets for the woven
// rush lights and narrower painted shades at the blossom and willow fairs.
const shades = {
  spring: ['#d84227', '#f6b44c', 1.1, 0.91],
  lantern: ['#ef562d', '#ffd47d', 1, 1],
  shangsi: ['#e88985', '#ffce9b', 0.91, 1.14],
  qingming: ['#aabf74', '#f5da9f', 0.79, 1.23],
  dragon: ['#4a8970', '#fdc563', 1.02, 1.12],
  qixi: ['#bc829e', '#ffe1a3', 0.89, 1.08],
  moon: ['#ffe09b', '#f4a94a', 1.1, 1],
  chongyang: ['#eb9636', '#ffd171', 0.9, 1.06],
  winter: ['#f2c686', '#e86037', 0.84, 1.16],
  eve: ['#d43d26', '#f68332', 1.04, 0.97],
}

function shade(b, id, x, y, z, k, accent) {
  const [silk, light, w, h] = shades[id]
  const color = accent ? light : silk
  const facets = id === 'dragon' || id === 'qixi'
  const ring = facets
    ? [
        [17, 0],
        [49, 38],
        [16, 97],
      ]
    : [
        [18, 0],
        [40, 18],
        [48, 49],
        [40, 80],
        [18, 97],
      ]
  const n = facets ? 6 : 10
  const point = (i, j) => {
    const a = (TAU * i) / n,
      [r, d] = ring[j]
    return [x + k * Math.cos(a) * r * w, y - k * h * d, z + k * Math.sin(a) * r * w]
  }
  const foot = y - k * h * 97
  b.finish(2, () => {
    for (let i = 0; i < n; i++)
      for (let j = 1; j < ring.length; j++) {
        const a = point(i, j - 1),
          c = point(i, j)
        washPanel(
          b,
          a,
          point(i + 1, j - 1),
          point(i + 1, j),
          c,
          color,
          j === 1 ? 0.58 : 1.16,
          j === ring.length - 1 ? 0.62 : 1.16,
          0.92,
          1,
        )
        if (i % 2 === 0) b.line(a, c, '#c7803a')
      }
  })
  for (const v of [y, foot]) b.beam([x, v - 4 * k, z], [x, v + 4 * k, z], 19 * k, gold, 19 * k, 6)
  b.beam([x, foot, z], [x + 3 * k, foot - 42 * k, z], 4 * k, silk, 9 * k, 5)
  b.lamp(x, (y + foot) / 2, z, 0.34 * k)
}

// A light cord sags between its two supports. Fixed bulbs share the same
// vertex batch and the same night-light map as the rest of the street.
export function garland(b, id, a, c, n, sag) {
  const point = (t) => [
    a[0] + t * (c[0] - a[0]),
    a[1] + t * (c[1] - a[1]) - 4 * t * (1 - t) * sag,
    a[2] + t * (c[2] - a[2]),
  ]
  for (let j = 0; j < n * 2; j++) b.beam(point(j / (n * 2)), point((j + 1) / (n * 2)), 2.7, '#ac763b', 2.7, 4)
  for (let i = 0; i < n; i++) {
    const p = point((i + 0.5) / n),
      [x, y, z] = p
    const length = 18 + (i % 2) * 21
    b.beam(p, [x, y - length, z], 2.9, wood, 2.9, 4)
    shade(b, id, x, y - length, z, i % 2 ? 0.86 : 1.04, i % 2)
  }
}

export function lanternPost(b, x, y, z, cloth) {
  const beam = (lo, hi, w, r, c) => b.beam([x, lo, z], [x, hi, z], w, c, r, 8)
  beam(-90, 46, 36, 27, '#8a7d69')
  beam(43, y + 14, 15, 11, wood)
  for (const h of [48, y - 41]) {
    beam(h, h + 33, 17, 16, cloth)
    beam(h + 29, h + 34, 18, 18, gold)
  }
  beam(y + 9, y + 18, 19, 15, gold)
  b.ball(x, y + 29, z, 13, 17, 13, straw)
}

export function festiveLight(b, id, cloth) {
  lanternPost(b, 0, 707, 0, cloth)
  for (const s of sides) {
    b.beam([0, 582, 0], [s * 200, 674, 0], 8, wood, 6)
    b.beam([0, 664, 0], [s * 356, 680, 0], 12, wood, 9)
    b.beam([s * 356, 680, 0], [s * 450, 712, 0], 9, wood, 7)
    garland(b, id, [0, 657, 0], [s * 450, 712, 0], 2, 42)
    tassel(b, s * 450, 712, 0, cloth, 1.31)
  }
}
