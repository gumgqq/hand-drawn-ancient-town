import * as T from 'three'
import { basket, rosette } from './basketry.js'
import { silkLamp } from './finishes.js'
import { guard } from './guards.js'
import { resident } from './guests.js'
import { forget, Ink, TAU } from './ink.js'
import { crossings, extent, grade, hasRiver, inBounds, land } from './land.js'
import { oval } from './ornament.js'
import { courtStair, directions, LANTERN_STREET, roadEdges, stairShift } from './roads.js'
import { id, zAt } from './world.js'

const timber = '#713e2c',
  bamboo = '#b78349',
  straw = '#e2b76a',
  jade = '#477c74',
  vermilion = '#ad362c',
  paper = '#ffefcc',
  gold = '#dca051',
  blue = '#344e66'
const sides = [-1, 1]

// Fine fittings use thousandths of a game lot, as in the basket drawings.
function post(b, x, h, z = 0) {
  b.beam([x, 0, z], [x, 34, z], 28, '#706453', 22, 8)
  b.beam([x, 21, z], [x, h, z], 11, timber, 7, 8)
  for (const y of [36, h - 18]) b.beam([x, y, z], [x, y + 7, z], 12, gold, 11, 8)
  oval(b, x, h + 5, z, 12, 17, 12, gold, 8)
}
// Painted shop marks. Each stroke follows the same folded surface as its
// hanging, so the front remains legible even at a low camera angle.
const marks = {
  茶: [
    [1, 2, 9, 2],
    [3, 1, 3.3, 3],
    [7, 1, 6.7, 3],
    [5, 2.7, 3, 4.7, 1, 5.7],
    [5, 2.7, 7, 4.6, 9, 5.3],
    [2, 6, 8, 5.8],
    [5, 4.7, 5, 9],
    [3.5, 6.8, 1.7, 8.4],
    [6.6, 6.8, 8.6, 8.2],
  ],
  酒: [
    [1.4, 1.2, 2.5, 2.3],
    [0.8, 3.9, 2.1, 4.8],
    [1.2, 8.2, 2.7, 5.9],
    [3.3, 1.5, 9.4, 1.3],
    [3.8, 3.5, 3.8, 9],
    [3.8, 3.5, 8.8, 3.3, 8.8, 9],
    [5.5, 1.4, 5.5, 4.2, 4.6, 5.9],
    [7, 1.3, 7, 5.3, 8.6, 5.2],
    [4, 6.8, 8.6, 6.6],
    [4, 8.6, 8.6, 8.4],
  ],
  書: [
    [2, 1.6, 7.8, 1.5, 7.8, 3.7, 2, 3.8],
    [1, 2.9, 9, 2.6],
    [1.8, 4.9, 8, 4.7],
    [5, 0.5, 5, 6],
    [1, 6, 9, 5.8],
    [2.5, 6.8, 2.5, 9.5],
    [2.5, 6.8, 7.6, 6.6, 7.6, 9.5],
    [2.5, 8.1, 7.6, 7.9],
    [2.5, 9.3, 7.6, 9.1],
  ],
  菱: [
    [5, 1, 9, 5, 5, 9, 1, 5, 5, 1],
    [5, 3, 7, 5, 5, 7, 3, 5, 5, 3],
  ],
}
function cloth(b, x, y, w, h, c, mark) {
  const at = (i, t) => [
    x + ((i - 3) * w) / 6 + t * t * 16,
    y - h * t + 4 * t * Math.cos(i * 2),
    6 * Math.cos(i * 2.4) + 14 * Math.sin(t * 5 + i * 0.22),
  ]
  for (let i = 0; i < 6; i++) {
    for (let j = 0; j < 5; j++) {
      const u = j / 5,
        v = (j + 1) / 5
      b.quad(at(i, u), at(i + 1, u), at(i + 1, v), at(i, v), c, 0.89 + 0.1 * Math.cos(i * 2.4 + j * 0.31))
    }
    for (const t of [0.06, 0.92]) b.line(at(i, t), at(i + 1, t), straw)
    b.line(at(i, 1), at(i + 1, 1), timber)
  }
  if (!mark) return
  const point = (u, v) => {
    const i = u * 0.6,
      t = 0.5 + ((v - 5) * w) / (9 * h),
      j = Math.floor(i)
    const a = at(j, t),
      d = at(j + 1, t)
    return [x + (u / 10 - 0.5) * w + t * t * 16, y - h * t, a[2] + (d[2] - a[2]) * (i - j) + 4]
  }
  for (const path of marks[mark]) {
    for (let j = 2; j < path.length; j += 2) {
      const x = path[j - 2],
        y = path[j - 1],
        dx = path[j] - x,
        dy = path[j + 1] - y
      const n = Math.ceil(Math.hypot(dx, dy))
      for (let k = 0; k < n; k++) {
        const at = (t) => point(x + (dx * t) / n, y + (dy * t) / n)
        b.beam(at(k), at(k + 1), w * 0.027, paper, w * (k === n - 1 ? 0.013 : 0.027), 4)
      }
    }
  }
}
function table(b) {
  for (const x of [-122, 122]) for (const z of [-38, 38]) b.box(x, 0, z, 14, 97, 14, timber, false)
  b.box(0, 59, 0, 251, 15, 29, timber, false)
  b.box(0, 91, 0, 293, 14, 104, '#aa6941')
  b.box(0, 96, 52, 285, 4, 3, straw, false)
}
function attendant(b, x, role) {
  if (b.rail) return
  b.at(x, 0, 0, x > 0 ? Math.PI + 0.16 : -0.16, 1000, () =>
    resident(b, 5, role, null, true, x > 0 ? 0.23 : -0.23),
  )
}
function night(b) {
  const at = (i) => [i * 131, 386 + i * i * 11, -18]
  for (const s of sides) post(b, s * 303, 462, -18)
  for (let i = -2; i <= 2; i++) {
    const [x, y, z] = at(i)
    b.beam([x, y, z], i === 2 ? [303, 444, -18] : at(i + 1), 3, timber)
    b.at(x, y - 16, z, 0, i % 2 ? 550 : 690, () => silkLamp(b))
    b.lamp(x, y - 61, z, 0.39)
  }
  b.beam([-303, 444, -18], at(-2), 3, timber)
  b.at(-205, 275, 0, 0, 1, () => cloth(b, 0, 0, 88, 174, blue, '酒'))
  b.beam([-303, 275, -18], [-145, 275, 0], 5, bamboo)
  table(b)
  for (const x of [-75, 75]) {
    basket(b, x, 105, 0, 57, 46, 39)
    for (let i = -1; i <= 1; i++) oval(b, x + i * 26, 149, i % 2 ? 13 : -14, 20, 16, 19, paper, 8)
  }
  attendant(b, 222, 'baker')
}
function books(b) {
  table(b)
  for (let i = 0; i < 4; i++)
    b.at(-78, 105 + i * 14, 0, Math.sin(i) * 0.09, 1, () => {
      b.box(0, 0, 0, 82, 12, 61, paper, false)
      b.box(0, 12, 0, 86, 2, 65, i % 2 ? blue : '#58747c', false)
      b.box(23, 14, 0, 11, 1, 43, straw, false)
      for (let j = -2; j <= 2; j++) b.line([-42, 3, j * 10], [-36, 15, j * 10], timber)
    })
  b.box(56, 105, 0, 106, 2, 74, paper, false)
  for (const x of [2, 110]) b.beam([x, 111, -46], [x, 111, 46], 8, bamboo)
  for (let i = 0; i < 7; i++) b.line([20 + i * 12, 108, -24], [20 + i * 12, 108, 18 + 5 * Math.cos(i)], blue)
  post(b, -284, 365)
  b.beam([-297, 338, 0], [-161, 338, 0], 6, bamboo)
  cloth(b, -220, 338, 92, 146, '#6a8078', '書')
  attendant(b, 222, 'scholar')
}
function port(b) {
  for (const [x, y] of [
    [-201, 0],
    [-34, 0],
    [-123, 118],
  ]) {
    b.box(x, y, 0, 154, 118, 109, '#ac6940')
    for (const h of [8, 99]) b.box(x, y + h, 0, 159, 11, 114, timber, false)
    for (const dx of [-53, 53]) b.box(x + dx, y, -1, 8, 120, 119, straw, false)
    for (const h of [40, 72]) b.line([x - 73, y + h, 56], [x + 73, y + h, 56], timber)
    b.box(x, y + 43, 56, 22, 38, 2, paper, false)
    b.line([x, y + 49, 58], [x, y + 73, 58], vermilion)
  }
  b.beam([127, 0, 0], [127, 137, 0], 25, timber, 33, 10)
  const coil = (i) => [127 + 43 * Math.cos(i * 0.42), 6 + i * 1.04, 45 * Math.sin(i * 0.42)]
  for (let i = 0; i < 75; i++) b.beam(coil(i), coil(i + 1), 8, i % 3 ? bamboo : straw)
  attendant(b, 249, 'neighbour')
}
function tea(b) {
  table(b)
  post(b, -299, 401)
  b.beam([-314, 371, 0], [-158, 371, 0], 6, timber)
  cloth(b, -233, 371, 106, 192, jade, '茶')
  for (const x of [-96, 87]) {
    b.beam([x, 105, 0], [x, 111, 0], 30, jade, 32, 10)
    b.beam([x, 111, 0], [x, 137, 0], 13, '#c7dcd0', 24, 12)
    b.beam([x, 137, 0], [x, 138, 0], 19, '#8f5229', 18, 12)
  }
  oval(b, 0, 137, 0, 38, 33, 33, jade)
  b.beam([0, 160, 0], [0, 175, 0], 28, '#b6c9ae', 13, 10)
  b.ball(0, 176, 0, 8, 9, 8, timber)
  b.beam([28, 137, 0], [60, 165, 0], 12, jade, 6, 8)
  b.path(
    [
      [-23, 145, 0],
      [-56, 167, 0],
      [-59, 136, 0],
      [-29, 128, 0],
    ],
    timber,
  )
  attendant(b, 230, 'elder')
}
function temple(b) {
  for (const s of sides) {
    post(b, 293 * s, 433)
    b.beam([309 * s, 410, 0], [180 * s, 410, 0], 6, bamboo)
    cloth(b, 244 * s, 410, 74, 192, s > 0 ? '#ba6036' : '#b38839')
    b.box(55 * s, 0, 0, 18, 68, 27, blue)
    b.path(
      [
        [56 * s, 91, 0],
        [92 * s, 129, 0],
        [92 * s, 152, 0],
        [65 * s, 134, 0],
      ],
      gold,
    )
  }
  oval(b, 0, 81, 0, 82, 58, 59, '#61674d')
  b.beam([0, 110, 0], [0, 123, 0], 70, '#926d3c', 69, 14)
  b.beam([0, 123, 0], [0, 124, 0], 62, '#ded1b4', 62, 14)
  for (const i of [-1, 0, 1]) {
    b.beam([13 * i, 124, 0], [19 * i, 210, 0], 2, vermilion)
    b.ball(19 * i, 211, 0, 3, 5, 3, gold)
  }
  attendant(b, -171, 'monk')
}
function grain(b) {
  for (const x of [-306, -190, -84, 25, 113]) b.beam([x, 0, -46], [x, 115, -46], 8, bamboo, 7)
  for (const h of [45, 93]) b.beam([-322, h, -46], [126, h, -46], 6, '#91582d')
  for (const x of [-214, -75, 63]) {
    basket(b, x, 0, 8, 65, 52, 68)
    oval(b, x, 63, 8, 61, 30, 45, straw)
    for (let i = -3; i <= 3; i++) {
      b.beam([x + i * 6, 65, 8], [x + i * 13, 140 + i * 4, 7 * i], 2, bamboo)
      oval(b, x + i * 13, 135 + i * 4, 7 * i, 7, 19, 7, i % 2 ? '#dca743' : '#f2cf70', 6)
    }
  }
  attendant(b, 218, 'farmer')
}
function silk(b) {
  for (const x of [-315, 139]) post(b, x, 356)
  b.beam([-336, 335, 0], [164, 335, 0], 8, bamboo)
  for (let i = 0; i < 4; i++)
    cloth(b, -262 + 111 * i, 329, 98, 256 - 25 * Math.sin(i * 1.7), [vermilion, straw, jade, blue][i])
  attendant(b, 242, 'woman')
}
function court(b) {
  for (const s of sides) {
    post(b, s * 233, 482)
    b.beam([s * 252, 444, 0], [s * 79, 444, 0], 7, gold)
    cloth(b, 155 * s, 444, 108, 221, vermilion, '菱')
    for (let i = -1; i <= 1; i++) b.beam([155 * s + i * 31, 227, 0], [162 * s + i * 30, 184, 0], 3, gold, 6)
    oval(b, 233 * s, 493, 0, 15, 23, 15, gold)
  }
  if (!b.rail) b.at(0, 0, 0, -Math.PI * 0.5, 1000, () => guard(b, 'post', 1))
}
function flowers(b) {
  for (let j = 0; j < 3; j++) {
    const x = -212 + j * 145
    basket(b, x, 0, 0, 69, 51, 69)
    for (let i = -2; i <= 2; i++) {
      const tip = [x + i * 24, 98 + 47 * Math.cos(i * 1.7 + j) ** 2, i % 2 ? 22 : -20]
      b.beam([x + i * 5, 53, 0], tip, 3, '#5a8441')
      b.tri([x, 61, 0], [x + i * 18, 78, 27], [x + i * 29, 116, -6], '#7b9f59')
      rosette(b, ...tip, 23, ['#bb4f50', '#f0aa8b', paper][j], -0.68)
    }
  }
  attendant(b, 232, 'woman')
}
function fish(b) {
  for (const x of [-242, -76]) {
    basket(b, x, 0, 0, 74, 58, 67)
    for (let i = -1; i <= 1; i++) {
      const z = i * 27
      oval(b, x + 8, 72, z, 43, 14, 13, i === 0 ? '#70959b' : '#a4baca', 8)
      b.tri([x - 22, 73, z], [x - 56, 79, z - 14], [x - 57, 80, z + 14], jade)
      b.ball(x + 35, 81, z + 6, 3, 3, 3, blue)
    }
  }
  b.beam([92, 0, 0], [92, 89, 0], 49, '#9b5540', 51, 10)
  b.finish(1, () => b.box(92, 22, 48, 36, 24, 9, vermilion, false))
  oval(b, 92, 103, 0, 58, 35, 56, '#403b36')
  b.beam([92, 115, 0], [92, 119, 0], 54, '#c9a577', 52, 12)
  attendant(b, 239, 'neighbour')
}
const models = { night, books, port, tea, temple, grain, silk, court, flowers, fish }

// Use the verge on the building side of a level lane. The inner edge of
// a quay leaves the cart track free. Avoid all bridge landings, existing
// balustrades, lantern brackets, steep treads and occupied water plots.
function place(m, ward, used) {
  const options = [...ward.frontage]
  const street = ward.sites.find((p) => p.t === 'lane')
  if (street) for (const dx of [-1, 1]) options.unshift({ ...street, dx, dr: 0 })
  const secondary = []
  for (const { x, r } of options) {
    if (Math.abs(r) === 2) continue
    for (const [dx, dr] of directions) secondary.push({ x, r, dx, dr })
  }
  let rail
  for (const { x, r, dx, dr } of [...options, ...secondary]) {
    const lot = m[id(x, r)]
    if (lot?.t !== 'lane' || used.has(id(x, r))) continue
    const edges = roadEdges(m, lot)
    const side = directions.findIndex(([u, v]) => u === -dx && v === -dr)
    if (edges[side] !== null) continue
    if (edges.some((v) => v > 0.025) && (courtStair(m, lot) != null || stairShift(m, lot))) continue
    if (lot.look === 5) {
      // On a continuous wooden balustrade, fit the counter to the rail cap.
      // Only wares and pennants sit on the shelf, never a resident.
      rail ??= {
        key: id(x, r),
        place: frame(x - dx * 0.427, r - dr * 0.427, grade(x, r) + 0.274, dx, dr, true),
      }
      continue
    }
    if (lot.look === LANTERN_STREET) {
      const open = edges.map((h) => Number(h !== null))
      const alongX = open[1] + open[3] > open[0] + open[2]
      const lampSide = Math.abs(x + r) % 2 ? 1 : -1
      if ((alongX ? dr : -dx) === lampSide) continue
    }
    used.add(id(x, r))
    const h = lot.look === 8 ? 0.051 : lot.look >= 6 ? 0.042 : 0.03
    return frame(x - dx * 0.423, r - dr * 0.423, grade(x, r) + h, dx, dr)
  }
  for (const shift of [0, 1, -1, 2, -2])
    for (const { x: u, r } of options) {
      if (Math.abs(r) !== 2) continue
      const x = u + shift,
        s = Math.sign(r),
        key = id(x, r)
      if (!inBounds(x, r) || used.has(key) || extent(x, s) < 3) continue
      if (crossings.some((p) => Math.abs(x - (p.x - s * p.slant)) < 1.14)) continue
      if (land.city === 'linan' && Math.abs(x + 13) <= 1) continue
      const inside = m[id(x, s)]
      if (hasRiver() ? inside || m[id(x, s * 3)]?.t === 'dock' : ['lane', 'gate', 'arch'].includes(inside?.t))
        continue
      used.add(key)
      return frame(x, s * 1.644, 0.006, 0, s)
    }
  if (rail) {
    used.add(rail.key)
    return rail.place
  }
}
function frame(x, r, y, dx, dr, rail = false) {
  const tilt = dr ? Math.atan((zAt(x + 0.3, r) - zAt(x - 0.3, r)) / 0.6) : 0
  return [x, y, zAt(x, r), Math.atan2(dx, dr) - tilt, rail]
}

// Three overlapping strips taper and become transparent as the steam rises.
// Only this tiny position buffer changes. The stalls remain a single batch.
function vapour(origin) {
  const g = new T.BufferGeometry(),
    colors = [],
    indices = []
  const count = 18
  for (let j = 0; j < 3; j++)
    for (let i = 0; i <= count; i++) {
      const f = i / count,
        k = colors.length / 4
      for (const side of sides) colors.push(1, 0.93, 0.8, 0.24 * (1 - f) ** 1.3)
      if (i < count) indices.push(k, k + 1, k + 2, k + 1, k + 3, k + 2)
    }
  const pos = new T.Float32BufferAttribute(new Float32Array((colors.length / 4) * 3), 3)
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 4))
  g.setAttribute('position', pos)
  g.setIndex(indices)
  const o = new T.Mesh(
    g,
    new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, depthWrite: false, transparent: true }),
  )
  o.position.set(...origin)
  o.frustumCulled = false
  o.userData.move = (time, night) => {
    o.material.opacity = 0.86 - 0.41 * night
    let k = 0
    for (let j = 0; j < 3; j++)
      for (let i = 0; i <= count; i++) {
        const f = i / count,
          a = f * 10 - time * 1.33 + (j * TAU) / 3
        const x = 0.086 * f * f + (0.012 + 0.044 * f) * Math.sin(a),
          z = 0.026 * Math.cos(a)
        for (const d of sides) pos.setXYZ(k++, x + d * (0.006 + 0.023 * f), 0.36 * f, z + d * 0.004)
      }
    pos.needsUpdate = true
  }
  return o
}
function butterfly(origin) {
  const b = new Ink()
  for (const s of sides) {
    b.tri([0, 0, -0.01], [s * 0.032, 0.012, -0.019], [s * 0.023, 0.015, 0.003], straw)
    b.tri([0, 0, -0.01], [s * 0.023, 0.015, 0.003], [0, 0, 0.018], paper)
    b.tri([0, 0, 0.018], [s * 0.023, 0.015, 0.003], [s * 0.017, 0.009, 0.019], gold)
  }
  const o = b.build(false, false)
  o.userData.move = (time, night) => {
    o.visible = night < 0.7
    o.position.set(
      origin[0] + 0.12 * Math.cos(time * 1.5),
      origin[1] + 0.065 * Math.sin(time * 2.73),
      origin[2] + 0.075 * Math.sin(time * 1.5),
    )
    o.rotation.y = -time * 1.5
    o.scale.x = 0.66 + 0.33 * Math.sin(25 * time)
  }
  return o
}

export class WardArt {
  constructor(scene) {
    this.scene = scene
    this.focus = new Map()
    this.lamps = []
    this.moving = []
  }
  set(m, report) {
    const used = new Set(),
      sites = []
    for (const ward of report.wards) {
      if (!ward.formed) continue
      const frame = place(m, ward, used)
      if (frame) sites.push([ward.id, ...frame])
    }
    const key = JSON.stringify(sites)
    if (key === this.key) return
    this.dispose()
    this.key = key
    if (!sites.length) return
    const b = new Ink(1420)
    for (const [kind, x, y, z, angle, rail] of sites) {
      this.focus.set(kind, { point: [x, y + 0.18, z], yaw: angle })
      b.rail = rail
      b.at(x, y, z, angle, rail ? 0.00086 : 0.001, () => {
        b.box(0, -22, 0, 680, 24, 134, '#8c6d48', false)
        models[kind](b)
        if (kind === 'fish') this.moving.push(vapour(b.point(92, 119, 0)))
        if (kind === 'flowers') this.moving.push(butterfly(b.point(-76, 278, 0)))
      })
    }
    this.group = b.build(false, true, 3)
    this.group.userData.wards = sites.map(([kind]) => kind)
    this.lamps = this.group.userData.lamps ?? []
    for (const obj of this.moving) this.group.add(obj)
    this.scene.add(this.group)
    this.update(0, 0)
  }
  update(time, night) {
    for (const obj of this.moving) obj.userData.move(time, night)
  }
  dispose() {
    this.focus.clear()
    if (this.group) forget(this.group)
    for (const obj of this.moving) obj.material?.dispose()
    this.group = null
    this.key = null
    this.moving = []
    this.lamps = []
  }
}
