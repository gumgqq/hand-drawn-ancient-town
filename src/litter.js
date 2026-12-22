import { Ink, TAU } from './ink.js'
import { face, adultFace, eyeHeight } from './attire.js'
import { oval } from './ornament.js'
import { bands, headwear, whiskers } from './robes.js'
import { marchingLegs } from './guards.js'

// All carvings, costumes and fittings are drafted in thousandths of a lot.
// +X is the front. The carrying poles meet the inside shoulder of each porter.
const sides = [-1, 1],
  skin = '#e4ab7d',
  lacquer = '#8a2e22',
  cinnabar = '#b74228',
  dark = '#522a24',
  ink = '#27232a',
  glint = '#f6ce78',
  gold = '#cd8d40',
  bronze = '#925727',
  silk = '#e5a53b',
  teal = '#2f6261',
  ivory = '#ffebbd',
  lining = '#ac4326'
function part(draw) {
  const b = new Ink()
  b.at(0, 0, 0, 0, 0.001, () => draw(b))
  return b.build(false, false)
}
function stroke(b, pts, thickness, c) {
  for (let j = 1; j < pts.length; j++) b.beam(pts[j - 1], pts[j], thickness, c, thickness, 5)
}

// Cuffs hang below the forearms. The back of the wide sleeve pools on the armrest.
function sleeve(b, s) {
  const sections = [
    [-13, 324, 30, 11, 11],
    [0, 315, 37, 27, 18],
    [19, 297, 46, 34, 21],
    [40, 294, 45, 31, 22],
    [54, 296, 37, 25, 20],
    [58, 297, 35, 24, 19],
    [61, 298, 33, 21, 18],
  ]
  const edge = (i, j) => {
    const [x, y, z, h, r] = sections[i],
      a = (TAU * j) / 16
    return [x - 4 * Math.cos(a), y + h * Math.cos(a), s * (z + r * Math.sin(a) * (j % 2 ? 0.95 : 1))]
  }
  for (let i = 1; i < sections.length; i++)
    for (let j = 0; j < 16; j++) {
      b.quad(
        edge(i - 1, j),
        edge(i, j),
        edge(i, j + 1),
        edge(i - 1, j + 1),
        i === 6 ? ivory : i === 5 ? bronze : silk,
        0.97 - 0.04 * (j % 2),
      )
      if (j === 3 || j === 6 || j === 8) b.line(edge(i - 1, j), edge(i, j), '#be7726')
      if (i === 6) b.tri(edge(i, j), edge(i, j + 1), [60, 298, s * 32], lining)
    }
  b.beam([57, 303, s * 30], [69, 302, s * 14], 10, ivory, 8, 9)
  oval(b, 70, 302 + s * 2, 9 * s, 10, 7, 15, skin)
  oval(b, 67, 308, 10 * s, 5, 3, 8, '#f0bf91')
}

function emperor(b) {
  for (const s of sides) {
    oval(b, 83, 213, s * 28, 34, 9, 15, ink)
    b.box(84, 204, s * 28, 56, 4, 24, '#be946a', false)
  }
  // The skirt folds down over his knees onto a raised footboard.
  bands(b, [
    [214, 0, 0, 62],
    [214, 35, 63, 62, bronze, 0.05],
    [220, 37, 65, 61, lining, 0.05],
    [224, 37, 65, 61, glint, 0.05],
    [248, 39, 60, 59, silk, 0.052],
    [263, 58, 58, 41, silk, 0.032],
    [275, 61, 53, 29, silk, 0.02],
    [282, 32, 39, 0, gold],
    [286, 32, 39, 0, dark],
    [294, 33, 40, 0, dark],
    [296, 34, 40, 0, glint],
    [324, 33, 42, 0, silk],
    [337, 29, 35, 0, silk],
    [343, 19, 23, 0, bronze],
    [346, 17, 21, 0, ivory],
    [359, 15, 16, 2, skin],
  ])
  for (let j = -2; j <= 2; j++) {
    const p = [98, 223, j * 15]
    b.path([p, [95 - Math.abs(j) * 2, 244, j * 14], [94 - Math.abs(j) * 2, 262, j * 12]], '#c28333')
  }
  for (const s of sides) {
    sleeve(b, s)
    stroke(
      b,
      [
        [21, 339, s * 17],
        [30, 330, s * 12],
        [34, 324, 0],
      ],
      1.25,
      glint,
    )
    b.beam([31, 319, s * 6], [32, 313, s * 12], 2, bronze)
  }
  oval(b, 34, 320, 0, 2.1, 8, 8, '#bd6626')
  oval(b, 36, 320, 0, 1.4, 5, 5, glint)
  // Narrow moustache and separate strands of beard leave both cheeks visible.
  b.at(2, 367, 0, 0, 1, () => {
    face(b, 4, 0, adultFace * 1000, '#ecb384', false, false, { job: 'emperor' })
    whiskers(b, 4, 0, adultFace * 1000, 'emperor')
    oval(b, -13, -3, 0, 17, 25, 31, ink)
    b.at(0, -207, 0, 0, 1, () => headwear(b, 'clerk'))
    for (const s of sides) {
      b.beam([5, -1, 30 * s], [16, -20, 20 * s], 2.2, ink, 1)
      b.beam([12, -16, 22 * s], [27, -28, 9 * s], 1.4, ink, 2.2)
    }
  })
}

// Embroidered curtain drawn in to a gold clasp. The pleats continue below it.
function curtain(b, s) {
  const rows = [
    [206, -127, 31, 115],
    [227, -129, 30, 116],
    [305, -131, 15, 121],
    [314, -132, 12, 120],
    [321, -131, 15, 120],
    [389, -115, 31, 123],
    [466, -98, 56, 125],
  ]
  const point = (i, j) => {
    const [y, x, w, z] = rows[i]
    return [x + w * (j / 6 - 1), y, s * (z + Math.cos(j * Math.PI * 0.83) * (i === 3 ? 2 : 5))]
  }
  for (let i = 1; i < rows.length; i++)
    for (let j = 0; j < 12; j++)
      b.quad(
        point(i - 1, j),
        point(i, j),
        point(i, j + 1),
        point(i - 1, j + 1),
        i === 3 || i === 4 || j === 11 ? gold : i === 1 ? lacquer : cinnabar,
        [1, 0.88, 0.76, 0.93][j % 4],
      )
  oval(b, -119, 313, 127 * s, 7, 7, 4, glint)
  b.beam([-119, 310, s * 127], [-113, 289, s * 131], 1.6, gold)
  b.beam([-113, 289, s * 131], [-107, 261, s * 132], 3, glint, 5)
}

function carriage(b) {
  for (const s of sides) {
    const z = s * 86
    b.beam([-406, 181, z], [406, 181, z], 9, dark, 9, 12)
    for (const f of sides) {
      for (const [x, r, w, hue] of [
        [178, 11, 14, bronze],
        [260, 10, 6, gold],
        [276, 11, 64, '#74352c'],
        [343, 10, 5, gold],
        [390, 10, 14, bronze],
        [404, 10, 4, glint],
      ])
        b.beam([x * f, 181, z], [(x + w) * f, 181, z], r, hue, r, 10)
      oval(b, 408 * f, 181, z, 6, 9, 9, gold)
    }
  }
  for (const [y, w, h, d, c] of [
    [171, 301, 7, 148, bronze],
    [178, 354, 13, 171, lacquer],
    [191, 361, 5, 269, gold],
    [196, 352, 12, 262, cinnabar],
    [208, 359, 4, 269, dark],
    [212, 346, 4, 254, bronze],
    [216, 326, 3, 233, '#b45b31'],
  ])
    b.box(0, y, 0, w, h, d, c, false)
  b.box(48, 219, 0, 218, 2, 141, '#98452d', false)
  b.box(-58, 219, 0, 138, 23, 172, dark, false)
  b.box(-58, 242, 0, 142, 6, 175, bronze, false)
  oval(b, -36, 249, 0, 76, 13, 85, '#b23825', 16)
  b.box(-89, 239, 0, 16, 111, 170, dark, false)
  b.box(-77, 247, 0, 21, 96, 155, '#b4442d', false)
  oval(b, -85, 346, 0, 15, 18, 83, lacquer)
  b.box(-152, 215, 0, 8, 249, 226, '#903829', false)
  for (const s of sides) {
    const z = s * 122
    for (const x of [-151, 131]) {
      b.beam([x, 209, z], [x, 473, z], 7, lacquer, 6, 10)
      for (const y of [220, 237, 408, 431, 447]) b.beam([x, y, z], [x, y + 6, z], 9, bronze, 9, 9)
      b.beam([x, 440, z], [x, 460, z], 10, dark, 18, 8)
    }
    for (const x of [-98, -42, 12, 67, 118]) {
      b.beam([x, 217, z], [x, 251, z], 4.5, lacquer, 4, 7)
      oval(b, x, 241, z, 6, 7, 6, gold, 7)
    }
    for (const y of [226, 253]) {
      b.beam([-155, y, z], [141, y, z], y === 253 ? 6 : 4, lacquer)
      b.line([-146, y + 5, z], [133, y + 5, z], gold)
    }
    for (let j = -5; j <= 5; j++) {
      const x = 29 * j
      b.quad(
        [x - 9, 202, s * 132],
        [x, 207, s * 132],
        [x + 9, 202, s * 132],
        [x, 197, s * 132],
        j % 2 ? bronze : glint,
      )
    }
    curtain(b, s)
    b.beam([-92, 271, 77 * s], [31, 271, 77 * s], 7, bronze)
    b.beam([24, 246, 77 * s], [24, 274, 77 * s], 6, lacquer)
  }
  b.at(-23, 16, 0, 0, 1, () => emperor(b))
}

// A ribbed silk canopy with a scalloped green valance. The stitches and
// lobes follow the cloth itself so they read in both profile and plan.
function canopy(b) {
  const n = 60
  const rim = (i, r, y) => {
    const a = (i * TAU) / n,
      corner = Math.sin(2 * a) ** 2
    const f = 1 - 0.012 * Math.cos(12 * a) + 0.17 * r * corner
    return [-22 + 196 * f * r * Math.cos(a), y + r * (12 + 13 * Math.cos(a)), 163 * f * r * Math.sin(a)]
  }
  for (let i = 0; i < n; i++) {
    const fan = i % 5,
      shade = [0.84, 0.94, 1, 0.98, 0.91][fan]
    const p = (j, r, y) => rim(j, r, y - Math.min(r, 1) * Math.cos((j * TAU) / 5) * 2)
    const bands = [
      [0.01, 544],
      [0.25, 533],
      [0.53, 507],
      [0.79, 487],
      [0.898, 481],
      [0.927, 479],
      [0.97, 477],
      [1, 474],
      [1, 468],
    ]
    for (let j = 1; j < bands.length; j++) {
      const [r, h] = bands[j - 1],
        [d, k] = bands[j]
      b.quad(
        p(i, r, h),
        p(i, d, k),
        p(i + 1, d, k),
        p(i + 1, r, h),
        j === 5 || j === 8 ? bronze : j === 7 ? glint : silk,
        shade,
      )
      if (!fan) b.line(p(i, r, h + 1), p(i, d, k + 1), '#a6682e')
    }
    const flap = (j, k) => rim(j, 0.986, 469 - k * (12 + 5.5 * (1 - Math.cos((j * TAU) / 5))))
    b.quad(flap(i, 0), flap(i, 1), flap(i + 1, 1), flap(i + 1, 0), teal, shade)
    b.line(flap(i, 1), flap(i + 1, 1), glint)
    if (fan === 2) {
      const tip = rim(i + 0.5, 1, 449)
      b.quad(rim(i - 0.1, 1, 455), rim(i + 0.5, 1, 462), rim(i + 1.1, 1, 455), tip, glint)
      for (const s of sides)
        b.tri(rim(i + 0.5, 1, 452), rim(i + 0.5 + 0.62 * s, 1, 457), rim(i + 0.5 + 1.41 * s, 1, 455), gold)
      const petal = (u, r) => p(i + 0.5 + u, r, 488 + 90 * (0.79 - r) + 10 * Math.max(0, r - 0.79))
      for (const s of sides) {
        b.quad(
          petal(0, 0.867),
          petal(0.51 * s, 0.814),
          petal(0.89 * s, 0.744),
          petal(0.32 * s, 0.779),
          bronze,
        )
        b.tri(petal(1.41 * s, 0.854), petal(1.25 * s, 0.805), petal(0.48 * s, 0.856), glint)
      }
      b.quad(petal(0, 0.819), petal(-0.22, 0.749), petal(0, 0.639), petal(0.22, 0.749), glint)
    }
    if (!fan) b.beam(rim(i, 0.96, 463), rim(i, 0.96, 449), 1.75, bronze, 2.6)
  }
  for (const s of sides) {
    b.beam([-151, 465, 122 * s], [131, 473, 122 * s], 6, dark, 6, 8)
    b.beam([-151, 468, 119 * s], [-24, 523, 0], 6, bronze, 5, 7)
    b.beam([131, 473, 119 * s], [-24, 523, 0], 6, bronze, 5, 7)
  }
  b.beam([-151, 465, -122], [-151, 465, 122], 6, dark)
  b.beam([131, 473, -122], [131, 473, 122], 5, bronze)
  for (const [y, r, d, h, col] of [
    [535, 32, 26, 6, bronze],
    [541, 26, 18, 5, glint],
    [546, 15, 10, 10, teal],
  ])
    b.beam([-22, y, 0], [-22, y + h, 0], r, col, d, 16)
  oval(b, -22, 559, 0, 12, 12, 12, gold, 12)
  b.beam([-22, 566, 0], [-22, 578, 0], 8, glint, 1.7, 10)
}

function tassel(b) {
  b.beam([0, 1, 0], [0, -15, 0], 1.4, bronze)
  oval(b, 0, -18, 0, 5.7, 6.7, 5.7, glint)
  oval(b, 0, -28, 0, 7.3, 8.5, 7.3, cinnabar)
  b.beam([0, -32, 0], [0, -36, 0], 7, gold, 7, 10)
  for (let i = 0; i < 7; i++) {
    const a = (TAU * i) / 7,
      x = Math.cos(a),
      z = Math.sin(a)
    b.beam([x * 4, -36, z * 4], [x * 7, -68 - 4 * x, z * 7], 3.1, i % 2 ? lacquer : cinnabar, 2.3)
  }
}

function porter(side) {
  const o = part((b) => {
    bands(b, [
      [61, 0, 0],
      [62, 41, 48, 0, ink, 0.03],
      [70, 42, 49, 0, teal, 0.05],
      [74, 43, 49, 0, gold, 0.04],
      [110, 32, 37, 0, lining, 0.044],
      [119, 33, 38, 0, dark],
      [126, 34, 38, 0, bronze],
      [132, 36, 38, 0, dark],
      [158, 32, 39, 1, cinnabar],
      [169, 22, 27, 1, cinnabar],
      [177, 16, 19, 2, ivory],
      [189, 16, 17, 3, skin],
    ])
    for (const s of sides) {
      b.beam([16, 168, 21 * s], [36, 134, 3 * s], 3.6, '#eabc83', 2)
      // The inside hand steadies the padded pole. The other holds the sash.
      const inner = s === -side,
        hand = inner ? [47, 181, s * 46] : [27, 116, s * 38]
      const elbow = inner ? [21, 129, s * 64] : [-7, 119, s * 61]
      b.beam([0, 156, s * 31], elbow, 19, cinnabar, 16, 10)
      b.beam(elbow, hand, 15, teal, 10, 9)
      b.beam(
        elbow,
        hand.map((v, i) => v * 0.67 + elbow[i] * 0.33),
        16,
        lining,
        13,
        10,
      )
      b.beam(
        hand.map((v, i) => v * 0.8 + elbow[i] * 0.2),
        hand,
        12,
        ivory,
        10,
        9,
      )
      oval(b, ...hand, 12, 12, 11, skin)
      oval(b, hand[0] - 4, hand[1] + 6, hand[2] - 7 * s, 6, 8, 5, skin, 7)
    }
    b.box(34, 116, 0, 4, 11, 20, glint, false)
    face(b, 7, eyeHeight * 1000, adultFace * 1000, '#d99972')
    oval(b, -14, 208, 0, 18, 25, 32, ink)
    bands(b, [
      [216, 34, 33],
      [218, 37, 35, 0, ink],
      [224, 38, 36, 0, teal],
      [229, 37, 35, 0, '#374550'],
      [239, 33, 30, -4, ink],
      [249, 24, 19, -9, ink],
      [252, 0, 0, -12, ink],
    ])
    oval(b, -37, 222, 0, 9, 8, 9, teal)
    for (const d of [-1, 1])
      b.quad([-39, 224, 0], [-43, 219, d * 6], [-55, 194, d * 16], [-45, 191, d * 8], ink)
  })
  o.name = '抬辇人'
  return marchingLegs(o)
}

export const shoulder = 0.303
export function litter() {
  const frame = part((b) => {
    carriage(b)
    canopy(b)
  })
  frame.name = '御辇'
  const pendants = []
  for (const s of sides)
    for (const x of [-1, 1]) {
      const drop = part(tassel)
      drop.position.set(-0.01 + x * 0.141, 0.473 + x * 0.006, s * 0.122)
      frame.add(drop)
      pendants.push(drop)
    }
  const crew = []
  for (const end of sides) for (const side of sides) crew.push({ body: porter(side), end, side })
  return { frame, crew, pendants }
}
