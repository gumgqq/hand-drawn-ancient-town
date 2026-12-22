import { monument } from './songBuildings.js'
import { needsPool } from './habitat.js'
import { seasonal } from './phenology.js'
import { bamboo, willow, shadeTree } from './groves.js'
import { rampart } from './rampart.js'
import { lanternRoom } from './beacon.js'
import { oldPine } from './relief.js'
import { lakeStone, floweringPeach } from './garden.js'
import { fishMarket, marketStall } from './market.js'
import { paintedLintel, silkLamp, ridgeEnd, eaveBell, towerSpire, windowFrame, valance } from './finishes.js'
import { guard } from './guards.js'
export { guard }
import { theatre } from './theatre.js'
import { lakesidePavilion } from './lakesidePavilions.js'
import { teaGuests } from './guests.js'
import { street } from './paving.js'
import { specimen } from './botany.js'
import { fishingPavilion } from './fishing.js'
import { countryYard, farmhouse, villageHouse, yardGoods } from './farmhouses.js'
import { artisanHouse } from './artisanHouses.js'
import { bazaarHouse } from './bazaarHouses.js'
import { literatiHouse } from './literatiHouses.js'
import { cargoHouse, warehouseGoods } from './cargoHouse.js'
import { shopShade, shopGoods } from './teaSilk.js'
import { trade } from './trades.js'
import { special } from './special.js'
import { grade, hasRiver, land } from './land.js'
import { pierDepth, pigments } from './blocks.js'
import { fitBuilding } from './lotFit.js'
import { lotSections } from './plotGeometry.js'
import { TAU, tone, washPanel } from './ink.js'
import { market, plant } from './world.js'
const wood = '#925236',
  beam = '#6b3927',
  paper = '#fff1ca',
  red = '#b33d29',
  gold = '#f1b54e',
  stone = '#b9b29a'
const tiles = ['#667982', '#536974', '#697576', '#546467', '#73858b']
const eaves = '#364a51'
const frost = ['#dae5e9', '#e4eef1', '#d4e2e8', '#b4c6ce', '#8a9ea7', '#6d8288']

export function lantern(b, x, y, z, s = 1, power = s) {
  return b.part('lantern', () => {
    b.lamp(x, y - 0.066 * s, z, power * b.scale)
    b.at(x, y, z, 0, s, () => silkLamp(b))
  })
}
// Each roof face is lofted along a curved slope between the ridge and
// upturned eaves. Ridge caps, hip rafters and tile seams follow that surface.
export function roof(b, h, w, d, lift, cap = 0.55, hue = tiles[1]) {
  b.part('roof', () =>
    b.finish(3, () => {
      const v = b.look ?? 0
      const imperial = hue === '#e9a43e' || hue === '#fab43b'
      const pale = ['lake', 'snow', 'pier', 'mountain'].includes(b.region)
      if (v === 1) {
        lift *= 1.27
        // A pyramidal roof has one summit, even on the steep variant.
        if (cap) cap = Math.min(0.93, cap + 0.28)
        if (!b.fixedTile)
          hue = imperial
            ? '#da9034'
            : hue === gold
              ? '#d57a2f'
              : pale
                ? '#4c716f'
                : b.region === 'farm'
                  ? '#a58753'
                  : '#48796f'
      } else if (v === 2) {
        cap = cap > 0.1 ? cap * 0.42 : 0
        lift *= 1.13
        if (!b.fixedTile)
          hue = imperial ? '#deb053' : pale ? '#525963' : b.region === 'farm' ? '#937052' : '#8e594b'
      }
      // Group the bright, glazed imperial roofs inside the Beijing palace
      // walls. Leave the surrounding hutongs and the blue altar distinct.
      if (
        land.city === 'shuntian' &&
        b.site &&
        Math.abs(b.site.x) <= 5 &&
        b.site.r <= -3 &&
        b.site.r >= -13 &&
        ['sentry', 'hall', 'gate', 'court'].includes(b.site.t) &&
        !b.site.landmark &&
        !(b.site.t === 'court' && b.site.shade !== 'ochre')
      )
        hue = '#db9a32'
      const W = w / 2,
        D = d / 2,
        R = W * cap,
        rise = lift * [0.32, 0.19, 0.61][v]
      const courses = !cap && w > 0.57 && lift > 0.2 ? 5 : 3
      // Snow clings in the pans and thins toward the tips of raised tiles.
      const tile = (r, u, seam = 0) => {
        if (!b.snow) return hue
        const row = (r + 0.5) / courses
        const exposure = Math.abs(2 * u - 1) ** 2 * row + seam
        const tint = Math.floor(5 * row + exposure + 0.41 * Math.sin(u * 33 + r))
        return frost[Math.max(0, tint)] ?? hue
      }
      const ridge = [
        [-R, h + lift, 0],
        [R, h + lift, 0],
        [R, h + lift, 0],
        [-R, h + lift, 0],
      ]
      const edges = [
        [-W, h, D],
        [W, h, D],
        [W, h, -D],
        [-W, h, -D],
      ]
      for (let j = 0; j < 4; j++) {
        const k = (j + 1) % 4
        function p(t, u) {
          const axis = (i) =>
            (1 - t) * (ridge[j][i] * (1 - u) + ridge[k][i] * u) +
            t * (edges[j][i] * (1 - u) + edges[k][i] * u)
          return [axis(0), h + lift * (1 - t) ** 1.7 + rise * (2 * u - 1) ** 4 * t ** 2, axis(2)]
        }
        const n = Math.min(38, Math.max(j % 2 ? 8 : 12, 2 * Math.ceil((j % 2 ? d : w) * 6)))
        // Raised barrel tiles lie on the same curved surface as the roof.
        for (let i = 1; i < n; i += 2) {
          const u = i / n,
            radius = 0.155 / n
          for (let k = 0; k < courses; k++) {
            const triad = (t) => {
              const pos = p(t, u)
              pos[1] += 0.012
              return [p(t, u - radius), pos, p(t, u + radius)]
            }
            const [l, m, r] = triad(k / courses),
              [L, M, R] = triad((k + 1) / courses)
            const ridgeTile = tile(k, u, 0.52)
            // Layer ink into each valley and leave a thread of light along the crown.
            washPanel(b, l, L, M, m, ridgeTile, 0.78, 1.32, 0.94, 1)
            washPanel(b, m, M, R, r, ridgeTile, 1.08, 0.66, 0.94, 1)
            if (k === courses - 1) b.tri(L, M, R, imperial ? '#c08237' : '#657774')
          }
          const end = p(1, u)
          const chip = (a) => [
            end[0] + Math.cos(a) * 0.016 * (j % 2 ? 0 : 1) + 0.004 * Math.sin((j * Math.PI) / 2),
            end[1] - 0.014 + Math.sin(a) * 0.014,
            end[2] + Math.cos(a) * 0.016 * (j % 2 ? 1 : 0) + 0.004 * Math.cos((j * Math.PI) / 2),
          ]
          for (let q = 0; q < 6; q++)
            b.tri(
              chip((TAU * q) / 6),
              chip((TAU * (q + 1)) / 6),
              [end[0], end[1] - 0.014, end[2]],
              imperial ? '#b57632' : q % 2 ? '#41545a' : '#536966',
            )
        }
        for (let a = 0; a < n; a++)
          for (let r = 0; r < courses; r++) {
            const A = p(r / courses, a / n),
              B = p(r / courses, (a + 1) / n),
              C = p((r + 1) / courses, (a + 1) / n),
              F = p((r + 1) / courses, a / n)
            const tint = 0.955 + 0.084 * b.rand()
            // A muted line of ink collects under the lap. Interpolate the
            // seam on the actual two triangles, not the analytic roof above.
            washPanel(b, A, F, C, B, tile(r, (a + 0.5) / n), tint, tint, 0.82, 1.12)
            if (w > 0.64) {
              const seam = (t, u) => {
                const k = Math.max(0, t + u - 1)
                return A.map(
                  (v, i) =>
                    v * (1 - t - u + k) + F[i] * (t - k) + B[i] * (u - k) + C[i] * k + (i === 1 ? 0.0013 : 0),
                )
              }
              const hue = b.snow ? '#a2adb2' : imperial ? '#a66b32' : '#3b4d51'
              for (const lap of [0.405, 0.881]) {
                const t = lap + 0.054 * (a % 2)
                const u = a % 2 ? 0.18 : 0.025,
                  v = a % 2 ? 0.975 : 0.82
                b.line(seam(t, u), seam(t, v), hue)
              }
            }
            if (a === 0) b.beam(A, F, 0.017, eaves, 0.017, 4)
            else if (a % 2 === 0) b.line(A, F, '#3d5056')
            if (r === courses - 1) {
              const below = (v, drop) => [v[0], v[1] - drop, v[2]]
              washPanel(b, F, C, below(C, 0.036), below(F, 0.036), imperial ? '#863828' : beam, 0.71, 1.29)
              b.line(F, C, eaves)
              b.line(below(F, 0.028), below(C, 0.028), imperial ? '#dbad6a' : '#ad794e')
            }
          }
        const corner = p(1, 0)
        if (w > 0.57) {
          const [cx, cy, cz] = corner
          b.path(
            [
              [cx * 0.9, cy - 0.019, cz * 0.9],
              [cx, cy + 0.032, cz],
              [cx * 1.044, cy + 0.062, cz * 1.044],
            ],
            '#d9a84f',
          )
          b.beam([cx * 0.87, cy - 0.075, cz * 0.87], [cx, cy - 0.02, cz], 0.017, red, 0.011, 4)
        }
        if (v === 2 && w > 0.6) eaveBell(b, ...corner)
        b.beam(corner, [corner[0] * 1.045, corner[1] + 0.046, corner[2] * 1.045], 0.021, eaves, 0.008)
      }
      if (cap) {
        const y = h + lift,
          ornate = w > 0.76 && R > 0.093
        b.beam([-R - 0.015, y, 0], [R + 0.015, y, 0], 0.026, eaves)
        if (v === 1 || imperial) {
          const trim = b.snow ? '#cfdbda' : imperial ? '#cd9552' : '#788a80'
          b.beam([-R, y + 0.023, 0], [R, y + 0.023, 0], 0.012, trim, 0.012, 6)
          for (const s of [-1, 1]) b.line([-R, y + 0.017, s * 0.022], [R, y + 0.017, s * 0.022], '#ba9c62')
        }
        for (const s of [-1, 1]) {
          if (ornate) ridgeEnd(b, s * R, y, s, v === 1, imperial)
          else b.beam([s * R, y, 0], [s * (R + 0.049), y + 0.065, 0], 0.028, eaves, 0.009)
        }
        if (ornate) {
          const joints = Math.max(1, Math.min(6, Math.round(R / 0.088) - 1))
          for (let i = -joints; i <= joints; i++) {
            const x = (R * i) / (joints + 1)
            b.beam([x - 0.005, y, 0], [x + 0.005, y, 0], 0.028, imperial ? '#9e7646' : '#76837d', 0.028, 6)
          }
        }
      }
    }),
  )
  return lift
}
export function rail(b, w, z, y, h = 0.115) {
  b.box(0, y + h, z, w + 0.025, 0.023, 0.026, red, false)
  b.line([-w * 0.5, y + h + 0.023, z], [w * 0.5, y + h + 0.023, z])
  b.box(0, y + 0.022, z, w, 0.012, 0.016, '#ac6940', false)
  for (let k = -4; k <= 4; k++) {
    const x = (k * w) / 8
    b.box(x, y, z, 0.02, h + 0.018, 0.02, wood, false)
    if (k % 2 === 0) b.box(x, y + h + 0.022, z, 0.029, 0.014, 0.031, '#d39c54', false)
    if (k < 4)
      for (const s of [-1, 1])
        b.path(
          [
            [x, y + h * 0.63, z],
            [x + w / 16, y + h * (0.63 + s * 0.26), z],
            [x + w / 8, y + h * 0.63, z],
          ],
          '#c88048',
        )
  }
}
function corbel(b, x, h, z, painted) {
  return b.part('beam', () => {
    const enamel = painted ? '#40776a' : '#74411f'
    b.box(x, h - 0.088, z + 0.019, 0.046, 0.036, 0.052, beam, false)
    b.box(x, h - 0.074, z + 0.046, 0.101, 0.018, 0.029, enamel, false)
    for (const s of [-1, 1])
      b.box(x + s * 0.04, h - 0.056, z + 0.041, 0.024, 0.025, 0.062, painted ? gold : '#ba7941', false)
    b.box(x, h - 0.036, z + 0.047, 0.128, 0.014, 0.06, painted ? red : wood, false)
  })
}
function windowBay(b, x, y, z, w, h, d, door, lit) {
  if (door) return b.box(x, y, z, w, h, d, beam)
  b.finish(2, () => b.box(x, y, z, w, h, d, tone(lit, '#82624b', '#ffd781')))
  b.lamp(x, y + 0.47 * h, z + 0.023, 0.21)
}
function lattice(b, x, y, z, w, h, door, lit) {
  return b.part('window', () => {
    windowFrame(b, x, y, z, w, h, door, lit)
    const frame = tone(lit, '#d8aa6b', '#793d23')
    const f = (u, v) => [x + u * w, y + v * h, z + 0.016]
    if (door) {
      for (const s of [-1, 1]) {
        b.ball(x + s * w * 0.095, y + h * 0.44, z + 0.02, 0.009, 0.011, 0.007, gold)
        for (const v of [0.2, 0.72])
          b.path(
            [
              f(s * 0.07, v - 0.138),
              f(s * 0.42, v - 0.138),
              f(s * 0.42, v + 0.138),
              f(s * 0.07, v + 0.138),
              f(s * 0.07, v - 0.138),
            ],
            '#b67740',
          )
      }
      b.box(x, y, z + 0.029, w * 1.17, 0.026, 0.061, '#b9a284', false, 2)
    } else {
      b.box(x, y - 0.013, z + 0.01, w + 0.022, 0.019, 0.038, beam, false)
      b.line(f(-0.5, 0.78), f(0.5, 0.78), frame)
      for (let j = -1; j <= 1; j++) {
        const u = j * 0.305
        b.path([f(u - 0.145, 0.88), f(u, 0.774), f(u + 0.145, 0.88), f(u, 0.993), f(u - 0.145, 0.88)], frame)
      }
    }
  })
}
export function floor(b, w, d, h, front, c, t, lit) {
  const z = d / 2
  b.part('wall', () => b.box(0, 0, 0, w, h, d, c))
  for (let side of [0, Math.PI, Math.PI / 2, -Math.PI / 2]) {
    b.at(0, 0, 0, side, 1, () => {
      const W = Math.sin(side) ** 2 > 0.5 ? d : w,
        Z = W === w ? z : w / 2
      for (let i = -1; i <= 1; i++) {
        const x = i * W * 0.32,
          isDoor = i === 0 && side === 0
        const height = h * (isDoor ? 0.85 : 0.5),
          y = isDoor ? 0.005 : h * 0.26
        windowBay(b, x, y, Z, W * 0.23, height, 0.021, isDoor, lit)
        lattice(b, x, y, Z, W * 0.23, height, isDoor, lit)
        if (!isDoor) {
          for (let n = -1; n <= 1; n++)
            b.line(
              [x + n * W * 0.058, y, Z + 0.012],
              [x + n * W * 0.058, y + height, Z + 0.012],
              tone(lit, '#f6ce8c', wood),
            )
          b.line(
            [x - W * 0.11, y + height * 0.56, Z + 0.013],
            [x + W * 0.11, y + height * 0.56, Z + 0.013],
            tone(lit, '#efd5a0', wood),
          )
        } else b.line([0, 0.01, Z + 0.012], [0, height, Z + 0.012], wood)
      }
      for (let a of [-0.5, -0.165, 0.165, 0.5]) {
        b.box(a * W, 0, Z, 0.034, h, 0.034, front ? red : wood, false)
        if (Math.abs(a) === 0.5 || side === 0) corbel(b, a * W, h, Z, front)
        if (side === 0) b.box(a * W, 0, Z, 0.052, 0.043, 0.052, stone, false)
      }
      b.box(0, h - 0.048, Z, W + 0.03, 0.043, 0.044, beam, false)
    })
  }
  if (front) {
    paintedLintel(b, w, h, z)
    for (const s of [-1, 1]) {
      if (t === 'silk') lantern(b, s * 0.397, h - 0.013, z + 0.071, 0.58)
      else lantern(b, s * w * 0.435, h - 0.015, z + 0.061, 0.83)
    }
  }
  if (t === 'silk' || t === 'tea') {
    b.at(0, 0, z, 0, 1, () => {
      shopShade(b, t === 'tea', b.look)
      shopGoods(b, t === 'tea', b.look)
    })
  }
}
export function tree(b, t) {
  return b.part('finish', () => {
    if (t === 'rock') return lakeStone(b)
    if (t === 'peach') return floweringPeach(b)
    if (t === 'bamboo') return bamboo(b, 0)
    if (t === 'pine') return oldPine(b)
    if (t === 'willow') return willow(b)
    shadeTree(b, 'elm', 0)
  })
}
function pagoda(b, t, roads) {
  let tower = t === 'tower',
    gate = t === 'gate'
  let y = 0.11
  if (!gate) b.box(0, 0.012, 0, 0.85, 0.1, 0.79, stone)
  if (gate) {
    // Leave headroom for the canopy when the leading porters climb first.
    const lift = Math.max(0, Math.max(0, ...(roads ?? [])) * 0.56 - 0.06)
    for (let i of [-1, 1]) b.box(0.377 * i, 0, 0, 0.215, 0.815 + lift, 0.674, '#b1aa8d')
    // Dressed voussoirs around the gateway, with recessed stone joints.
    for (const s of [-1, 1]) {
      const edge = (j, r) => [
        Math.cos((Math.PI * j) / 12) * r,
        0.54 + lift + Math.sin((Math.PI * j) / 12) * r,
        0.351 * s,
      ]
      for (let j = 0; j < 12; j++) {
        const a = edge(j, 0.267),
          d = edge(j + 1, 0.267)
        b.quad(a, d, edge(j + 1, 0.351), edge(j, 0.351), j % 2 ? '#d5c7ae' : '#c0b599')
        b.quad(a, d, [d[0], d[1], 0], [a[0], a[1], 0], '#80745f')
        b.line(a, edge(j, 0.351), '#9b876d')
        const p = edge(j, 0.347),
          q = edge(j + 1, 0.347)
        b.quad(p, q, [q[0], 0.83 + lift, s * 0.344], [p[0], 0.83 + lift, s * 0.344], stone)
      }
      for (const u of [-1, 1]) {
        for (let j = 1; j * 0.106 <= 0.54 + lift; j++)
          b.line([u * 0.27, j * 0.106, s * 0.339], [u * 0.483, j * 0.106, s * 0.339], '#958776')
        lantern(b, 0.397 * u, 0.76 + lift, s * 0.375, 0.85)
      }
    }
    y = 0.348 + lift
    b.box(0, y + 0.47, 0, 0.93, 0.135, 0.697, stone)
    for (let s of [-1, 1])
      for (let j = -3; j <= 3; j++) b.box(0.136 * j, y + 0.601, 0.306 * s, 0.09, 0.08, 0.08, stone)
    y += 0.62
  }
  const n = tower ? [5, 7, 3][b.look ?? 0] : gate ? 1 : 3
  for (let i = 0; i < n; i++) {
    const w = tower ? 0.68 - i * (0.395 / n) : 0.83 - 0.12 * i,
      // Compact the upper galleries of ordinary towers so that even the
      // seven-storey variant stays below the dedicated city landmarks.
      h = tower ? (i === 0 ? 0.31 : n === 7 ? 0.207 : 0.261) : 0.39
    b.at(0, y, 0, 0, 1, () => {
      floor(b, w * 0.83, w * 0.75, h, true, red, '', true)
      const lift = roof(
        b,
        h,
        w + 0.23,
        w + 0.18,
        tower ? (i === n - 1 ? 0.187 : 0.144) : 0.259,
        tower ? 0 : 0.48,
        tiles[i % 2],
      )
      if (tower && i === n - 1) b.part('roof', () => towerSpire(b, h + lift))
      if (!tower) {
        b.box(0, 0, 0, w + 0.06, 0.055, w, wood)
        for (let a = 0; a < 4; a++) b.at(0, 0, 0, (a * Math.PI) / 2, 1, () => rail(b, w, w * 0.48, 0))
      }
    })
    y += h + (tower ? 0.087 : 0.15)
  }
}
// Water left behind by a receding bank, with a shallow gravel edge.
function gardenPool(b, willow) {
  const point = (i, radius, y) => {
    const a = (i * TAU) / 24
    const r = radius * (1 + Math.sin(3 * a) * 0.06 + Math.cos(5 * a) * 0.035)
    return [r * Math.cos(a), y, 0.91 * r * Math.sin(a)]
  }
  const rim = (i) => point(i, 0.392, 0.016)
  b.finish(4, () => {
    for (let i = 0; i < 24; i++)
      b.tri([0, 0.016, 0], rim(i + 1), rim(i), '#74aaa0', 0.96 + 0.04 * Math.sin((i * TAU) / 24))
  })
  for (let i = 0; i < 24; i++) {
    b.quad(rim(i), rim(i + 1), point(i + 1, 0.436, -0.008), point(i, 0.436, -0.008), '#918a67')
    if (i % 5 < 2) b.ball(...rim(i), 0.051, 0.037, 0.047, i % 2 ? '#afab8b' : '#777b67')
    if (i % 8 < 3) b.line(point(i, 0.33, 0.019), point(i + 1, 0.33, 0.019), '#cce2c5')
  }
  if (willow) b.ball(0, 0.012, 0, 0.207, 0.047, 0.184, '#8a9555')
}

export function building(b, t, q, night, style = 'capital', shade, v = 0) {
  b.look = v
  b.fixedTile = !!shade
  b.region = style
  b.snow = style === 'snow'
  b.accent = q.accent
  if (b.site?.landmark) return monument(b, b.site.landmark, night, roof, lantern)
  if (t === 'stage') return theatre(b, v, q.opera, night, roof, lantern, corbel)
  if (t === 'fish') return fishMarket(b, v, lantern)
  if (t === 'fishing') return fishingPavilion(b, v, q.angling, roof, lantern)
  if (t === 'dock') return cargoHouse(b, v, night)
  if (t === 'home' && countryYard(style))
    return villageHouse(b, v, night, pigments[shade]?.[1] ?? tiles[1], false)
  if (farmhouse(b, t, v, night)) return
  if (bazaarHouse(b, t, v, night) || artisanHouse(b, t, v, night) || literatiHouse(b, t, v, night)) return
  if (trade(b, t, v, night)) return
  if (special(b, t, q, night)) return
  if (t === 'lane') return street(b, q.roads, v, q.lampSide, lantern, q.approach, q.courtStair)
  if (t === 'palace') {
    palace(b)
    return
  }
  if (t === 'sentry') {
    watch(b, 0)
    return
  }
  if (t === 'wall') {
    rampart(b, 1)
    return
  }
  if (plant(t)) {
    specimen(b, t, v, tree)
    // Draw the new bank last so the original stem and flowers keep their seed.
    if (b.site && needsPool(t, b.site.x, b.site.r)) gardenPool(b, t === 'willow')
  } else if (market(t)) marketStall(b, t, roof)
  else if (['tower', 'gate', 'hall'].includes(t)) pagoda(b, t, q.roads)
  else if (t === 'garden') lakesidePavilion(b, false, night)
  else {
    const court = t === 'court',
      wine = t === 'wine',
      thatch = t === 'tea',
      counter = (thatch && !q.tea) || t === 'silk'
    let hue = thatch ? '#d5a158' : tiles[Math.floor(b.rand() * tiles.length)]
    const regional = t === 'home' || t === 'court' || t === 'silk' || t === 'tea'
    if (regional && style === 'mountain') hue = '#536660'
    if (regional && style === 'farm') hue = '#d2a34e'
    if (regional && style === 'valley') hue = thatch ? '#dc9f4a' : '#705052'
    if (regional && (style === 'lake' || style === 'pier')) hue = '#394d57'
    if (style === 'capital') {
      if (t === 'silk') hue = '#588e87'
      if (t === 'wine') hue = '#8c6572'
      if (t === 'court') hue = '#6283a1'
    }
    hue = pigments[shade]?.[1] ?? hue
    b.box(0, 0.006, 0, 0.846, 0.058, counter ? 0.88 : court ? 0.84 : 0.678, stone, true, 4)
    if (counter)
      b.part('base', () => {
        b.box(0, 0, 0.461, 0.228, 0.033, 0.052, stone)
        for (const z of [0.22, 0.32, 0.416]) b.line([-0.419, 0.065, z], [0.419, 0.065, z], '#96896f')
      })
    b.at(0, 0.064, counter ? -0.087 : court ? -0.166 : 0, 0, 1, () => {
      floor(
        b,
        0.76,
        counter ? 0.48 : court ? 0.405 : 0.54,
        0.425,
        wine || t === 'silk',
        style === 'mountain'
          ? '#c79357'
          : style === 'farm'
            ? '#efd097'
            : style === 'capital'
              ? paper
              : '#fffbed',
        q.tea ? '' : t,
        night,
      )
      roof(
        b,
        0.424,
        counter || q.tea ? 0.895 : 0.986,
        counter ? 0.696 : court ? 0.56 : 0.777,
        0.255,
        thatch ? 0.62 : 0.56,
        hue,
      )
      if (regional && (style === 'lake' || style === 'pier')) {
        for (let s of [-1, 1]) {
          b.box(0.385 * s, 0, -0.034, 0.029, 0.522, 0.553, '#fffbec')
          b.box(0.385 * s, 0.51, -0.034, 0.053, 0.033, 0.59, eaves)
          b.box(0.385 * s, 0.543, -0.034, 0.029, 0.068, 0.31, '#fffbec', false)
          b.box(0.385 * s, 0.605, -0.034, 0.053, 0.027, 0.323, eaves, false)
        }
      }
      if (wine) {
        b.box(0, 0.542, 0, 0.789, 0.054, 0.614, wood)
        b.at(0, 0.58, 0, 0, 1, () => {
          floor(b, 0.624, 0.457, 0.412, true, '#ffe1af', '', night)
          rail(b, 0.72, 0.31, 0)
          rail(b, 0.72, -0.31, 0)
          roof(b, 0.404, 0.974, 0.707, 0.276, 0.54, tiles[1])
        })
        b.beam([0.45, 0, 0.225], [0.45, 1.067, 0.225], 0.012, wood)
        b.box(0.47, 0.646, 0.225, 0.154, 0.399, 0.022, '#df4a2a')
        for (let k = 0; k < 3; k++) b.box(0.47, 0.734 + k * 0.078, 0.225, 0.053, 0.014, 0.025, paper, false)
      }
    })
    if (court) {
      for (let s of [-1, 1]) {
        b.box(s * 0.393, 0.06, 0.154, 0.049, 0.232, 0.493, paper)
        b.box(s * 0.269, 0.06, 0.389, 0.269, 0.232, 0.047, paper)
        b.box(s * 0.393, 0.28, 0.154, 0.072, 0.046, 0.493, eaves)
        b.box(s * 0.269, 0.28, 0.389, 0.269, 0.046, 0.071, eaves)
      }
      b.box(0, 0.06, 0.388, 0.272, 0.261, 0.046, wood)
      b.at(0, 0.302, 0.388, 0, 0.41, () => roof(b, 0, 0.835, 0.552, 0.24))
      b.at(0.17, 0.05, 0.147, 0, 0.552, () =>
        tree(b, q.flowers ? 'peach' : (q.accent ?? (b.snow ? 'pine' : 'elm'))),
      )
    }
  }
  if (q.fair || q.temple) {
    for (let s of [-1, 1]) b.box(0.43 * s, 0, 0.295, 0.027, 0.656, 0.027, beam, false)
    b.line([-0.43, 0.644, 0.29], [0.43, 0.644, 0.29])
    for (let i = -2; i <= 2; i++) lantern(b, i * 0.183, 0.647, 0.29, 0.64)
  }
  if (q.tea) teaGuests(b)
  if (q.flowers)
    for (let i = 0; i < 12; i++) {
      const p = [0.65 * b.rand() - 0.325, 0.075, 0.1 + b.rand() * 0.23]
      seasonal(b, 'peach', p, () => b.ball(...p, 0.019, 0.009, 0.025, '#ed8e81'), 'fallen')
    }
  if (q.temple) {
    b.box(0.39, 0.027, 0.365, 0.093, 0.37, 0.091, stone)
    lantern(b, 0.39, 0.501, 0.365, 0.79)
  }
}

// Stand in the building's local coordinates so a slight turn of the
// facade never pushes a stationary resident into its columns or steps.
const posts = {
  palace: [0.415, 0.06, 0.54],
  gate: [0.377, 0, 0.464],
  sentry: [0.377, 0, 0.476],
  courtHall: [0.252, 0.094, 0.36],
  customs: [0.252, 0.094, 0.36],
}
export function watchPosts(b, t) {
  if (!posts[t]) return
  const court = t === 'palace' && b.site?.plaza
  const [x, y, z] = court
    ? [0.684, 0.081, 1.36]
    : t === 'gate' && b.site?.wings
      ? [0.364, 0.009, 0.45]
      : posts[t]
  for (const side of [-1, 1]) {
    if (t === 'palace')
      b.part('base', () => {
        b.box(x * side, y - 0.06, z - 0.03, 0.237, 0.046, 0.212, '#c9bda4', true, 4)
        b.box(x * side, y - 0.014, z - 0.023, 0.245, 0.014, 0.214, '#eee4c3', true, 4)
      })
    b.at(side * x, y + 0.002, z, -Math.PI / 2, 1, () => guard(b, 'post', -side))
  }
}

export function palace(b) {
  const marble = '#eee4c3',
    tile = '#e9a43e'
  b.part('base', () => b.box(0, 0.005, 0, 2.63, 0.21, 0.824, marble, true, 12))
  b.box(0, 0.208, 0, 2.69, 0.056, 0.882, '#fff2d6', true, 12)
  for (let i = -1; i <= 1; i++)
    b.at(i * 0.739, 0.264, -0.044, 0, 1, () => floor(b, 0.733, 0.563, 0.626, true, '#bd4825', '', true))
  for (let s of [-1, 1]) {
    for (let i = -4; i <= 4; i++) {
      const x = 0.289 * i
      b.beam([x, 0.256, s * 0.338], [x, 0.96, s * 0.338], 0.044, '#b72d19', 0.039, 7)
      b.beam([x, 0.25, s * 0.338], [x, 0.308, s * 0.338], 0.063, marble, 0.054, 10)
      b.beam([x, 0.31, s * 0.338], [x, 0.322, s * 0.338], 0.051, gold, 0.051, 8)
      b.box(x, 0.816, s * 0.348, 0.121, 0.058, 0.094, '#377369', false)
      b.box(x, 0.873, s * 0.348, 0.167, 0.047, 0.142, gold, false)
      if (i % 2 !== 0) lantern(b, x, 0.79, s * 0.387, 1.25)
      if (Math.abs(i) > 0) b.box(x, 0.248, s * 0.414, 0.033, 0.194, 0.035, marble, false)
    }
    for (let side of [-1, 1]) b.box(0.787 * side, 0.394, 0.416 * s, 1.013, 0.035, 0.043, marble, false)
    b.box(0, 0.906, 0.365 * s, 2.479, 0.055, 0.074, '#397479')
  }
  for (let i = 0; i < 5; i++) b.box(0, 0.048 * i, 0.546 - 0.037 * i, 0.512, 0.056, 0.085, marble, true, 4)
  roof(b, 0.957, 2.855, 1.095, 0.394, 0.644, tile)
  b.box(0, 1.102, 0, 2.117, 0.25, 0.61, red)
  for (let s of [-1, 1]) {
    b.box(0, 1.257, s * 0.319, 2.171, 0.078, 0.072, '#327369')
    for (let i = -4; i <= 4; i++) b.box(i * 0.233, 1.124, s * 0.34, 0.041, 0.198, 0.046, gold, false)
    for (let k = -4; k < 4; k++) {
      const x = (k + 0.5) * 0.289
      b.path(
        [
          [x - 0.112, 0.933, 0.406 * s],
          [x - 0.049, 0.91, 0.411 * s],
          [x, 0.93, 0.411 * s],
          [x + 0.049, 0.91, 0.411 * s],
          [x + 0.112, 0.933, 0.406 * s],
        ],
        '#f6cb69',
      )
      b.quad(
        [x - 0.022, 0.919, 0.413 * s],
        [x, 0.899, 0.413 * s],
        [x + 0.022, 0.919, 0.413 * s],
        [x, 0.939, 0.413 * s],
        gold,
      )
    }
    b.box(0, 0.703, s * 0.434, 0.427, 0.163, 0.029, '#9e6830', false)
    b.box(0, 0.713, s * 0.452, 0.404, 0.142, 0.012, '#144648', false)
    // Gilt lozenges set in the central lintel and the two veranda bays.
    for (const f of [-1, 1]) {
      const q = (i, r) => [
        0.112 * f + 0.035 * Math.cos((i * TAU) / 8) * r,
        0.785 + 0.039 * Math.sin((i * TAU) / 8) * r,
        s * 0.463,
      ]
      for (let i = 0; i < 8; i++) b.tri(q(i, 1), q(i + 1, 1), q(i + 0.5, 0.36), gold)
      b.path(
        [
          [-0.196, 0.784 + f * 0.056, 0.463 * s],
          [0.196, 0.784 + f * 0.056, 0.463 * s],
        ],
        '#d7a047',
      )
      for (let j = 1; j <= 3; j++) {
        const x = f * (0.289 * j + 0.1445)
        b.box(x, 0.288, s * 0.41, 0.249, 0.091, 0.018, '#cdbd9b', false)
        b.box(x, 0.3, s * 0.424, 0.206, 0.068, 0.012, marble, false)
        b.box(x, 0.392, s * 0.419, 0.246, 0.016, 0.052, '#efe1b9', false)
      }
    }
    b.quad(
      [-0.043, 0.784, s * 0.464],
      [0, 0.83, s * 0.464],
      [0.043, 0.784, s * 0.464],
      [0, 0.738, s * 0.464],
      gold,
    )
    b.ball(0, 0.785, s * 0.464, 0.021, 0.021, 0.009, '#984528')
  }
  roof(b, 1.338, 2.562, 0.987, 0.479, 0.675, '#fab43b')
}
export function watch(b, angle) {
  const grey = b.snow ? '#a3acaa' : '#a39e8e'
  b.box(0, 0, 0, 0.743, 0.085, 0.741, grey)
  b.box(0, 0.076, 0, 0.697, 0.026, 0.695, stone, false)
  b.box(0, 0.099, 0, 0.649, 0.552, 0.649, grey, false)
  // Offset the masonry joints by half a block between courses.
  for (let side = 0; side < 4; side++)
    b.at(0, 0, 0, (side * Math.PI) / 2, 1, () => {
      for (let i = 0; i < 6; i++) {
        const h = 0.103 + i * 0.088
        b.line([-0.325, h, 0.325], [0.325, h, 0.325], '#837b6a')
        for (let j = 0; j < 3; j++) {
          const u = -0.279 + j * 0.216 + (i % 2) * 0.106
          b.line([u, h, 0.325], [u, h + 0.088, 0.325], '#837b6a')
        }
      }
      for (const k of [-1, 1]) {
        b.box(k * 0.18, 0.477, 0.325, 0.052, 0.105, 0.006, '#564836', false)
        b.box(k * 0.18, 0.577, 0.325, 0.084, 0.022, 0.04, stone, false)
        b.box(k * 0.18, 0.45, 0.327, 0.073, 0.024, 0.035, stone, false)
      }
    })
  b.box(0, 0.623, 0, 0.687, 0.045, 0.692, '#847d6d', false)
  b.box(0, 0.664, 0, 0.731, 0.055, 0.735, stone)
  b.at(0, 0.701, 0, angle, 0.787, () => {
    floor(b, 0.698, 0.67, 0.48, true, wood, '', true)
    roof(b, 0.466, 1.075, 1.07, 0.315, 0.404, tiles[0])
  })
  for (let s of [-1, 1]) {
    b.beam([0.339 * s, 0.581, 0], [0.339 * s, 1.249, 0], 0.011, beam)
    b.beam([s * 0.339, 1.244, 0], [s * 0.339, 1.289, 0], 0.018, '#c5994e', 0.004, 6)
    const cloth = (i, t) => [
      s * (0.339 + i * (0.057 - 0.006 * t)),
      1.245 - 0.148 * t - 0.009 * i + 0.012 * Math.sin(i * 1.37),
      0.047 * Math.sin(i * 1.5),
    ]
    for (let i = 0; i < 5; i++) {
      for (const [lo, hi, tint] of [
        [0, 0.075, '#d49546'],
        [0.075, 0.91, red],
        [0.91, 1, '#d49546'],
      ]) {
        b.quad(
          cloth(i, lo),
          cloth(i, hi),
          cloth(i + 1, hi),
          cloth(i + 1, lo),
          tint,
          0.91 + 0.12 * Math.cos(i),
        )
      }
    }
  }
}
// Geometry is drafted in local grid coordinates, then bent along the river.
// Contiguous cells share a plinth, continuous beams and roof ridges.
// Dye, tied cord and a small split tail distinguish merchants' banners.
// The bracket and cloth stay over the shopfront, above passing heads.
function shopBanner(b, w, d, type, x, r) {
  const swatches = ['#416466', '#ae4832', '#965132', '#415969', '#b8793d']
  const pick = Math.abs(Math.round(x * 13 + r * 7))
  const cloth = type === 'tea' ? swatches[0] : type === 'wine' ? swatches[1] : swatches[pick % 5]
  const a = w * 0.375,
    z = d / 2 + 0.172
  b.part('beam', () => {
    b.beam([a, 0.27, d / 2], [a, 0.745, z], 0.009, wood, 0.007, 6)
    b.beam([a - 0.158, 0.694, z], [a + 0.027, 0.694, z], 0.006, wood)
    b.ball(a, 0.758, z, 0.014, 0.018, 0.014, gold)
  })
  b.part('finish', () => {
    const point = (u, v) => [
      a - 0.016 - 0.123 * u,
      0.689 - v * 0.241 - 0.012 * u,
      z + 0.021 * Math.sin(u * 4.3 + v),
    ]
    for (let j = 0; j < 6; j++) {
      const u = j / 6,
        v = u + 1 / 6,
        end = (t) => 0.95 + Math.abs(t - 0.5) * 0.17
      b.quad(
        point(u, 0),
        point(v, 0),
        point(v, end(v)),
        point(u, end(u)),
        cloth,
        0.91 + 0.09 * Math.cos(u * 5),
      )
      for (const y of [0.07, 0.836])
        b.quad(point(u, y), point(u, y + 0.029), point(v, y + 0.029), point(v, y), '#dab173')
    }
    for (const u of [0.12, 0.88]) b.beam(point(u, 0.97), point(u, 1.128), 0.004, '#bf863c')
    b.quad(point(0.5, 0.21), point(0.86, 0.45), point(0.5, 0.72), point(0.14, 0.45), '#f3d2a0')
  })
}
export function blockHouse(b, g, anchor, night) {
  b.look = g.look
  b.fixedTile = !!g.shade
  b.region = g.style
  b.snow = g.style === 'snow'
  const water = g.t === 'pier',
    flat = g.base,
    dir = Math.sign(anchor.r)
  const dockside = g.style === 'pier' || water,
    stilt = dockside ? 0.133 : 0
  const color =
    pigments[g.shade]?.[1] ??
    (g.style === 'farm'
      ? '#d2a052'
      : g.style === 'valley'
        ? '#705052'
        : g.style === 'mountain'
          ? '#526c60'
          : dockside || g.style === 'lake'
            ? '#414e53'
            : tiles[1])
  const business = ['wine', 'tea', 'silk', 'dock'].includes(g.t) || ['临河客栈', '街市客栈'].includes(g.name)
  const rural = g.t === 'home' && g.high === 1 && countryYard(g.style)
  if (rural && g.cells.length === 1) {
    const angle = (g.bays[0].front ?? (dir > 0 ? 2 : 0)) * (Math.PI / 2)
    b.at(0, 0.009, 0, angle, 0.979, () => villageHouse(b, g.look, night, color, g.shop))
    return fitBuilding(b, anchor)
  }
  for (const cell of g.cells) {
    const x = cell.x - anchor.x,
      z = cell.r - anchor.r,
      low = grade(cell.x, cell.r) - flat
    if (water) {
      if (g.look === 1) {
        b.at(x, 0, z, 0, 1, () => {
          for (const side of [-1, 1]) rail(b, 0.94, side * 0.288, 0.061)
        })
      } else if (g.look === 2) {
        for (const s of [-1, 1]) {
          b.box(x + s * 0.43, 0.044, z - dir * 0.26, 0.044, 0.413, 0.044, wood)
          lantern(b, x + s * 0.43, 0.476, z - dir * 0.26, 0.86)
        }
      }
      for (const s of [-1, 1]) {
        const u = x + s * 0.43
        b.box(x, -0.034, z + s * 0.245, 0.98, 0.058, 0.061, beam, false, 4)
        for (const sign of [-1, 1]) {
          const v = z + sign * 0.255
          b.beam([u, -0.229, v], [u, 0.162, v], 0.043, '#653c29', 0.034, 8)
          b.beam([u, 0.113, v], [u, 0.139, v], 0.038, '#ad8752', 0.038, 8)
          b.beam([u, 0.159, v], [u, 0.166, v], 0.034, '#c39156', 0.031, 8)
          b.beam([u, -0.134, v], [x + s * 0.257, 0.003, v], 0.022, '#744329', 0.023, 4)
        }
        // Water houses stand on a second course of joists above the pier.
        if (cell.level > 0) {
          for (const side of [-1, 1]) b.box(u, 0.06, z + side * 0.246, 0.053, 0.141, 0.059, wood, false)
          b.box(x, 0.166, z + s * 0.246, 0.997, 0.037, 0.057, beam, false)
        }
      }
      for (let i = -4; i <= 4; i++) {
        const u = x + i * 0.11
        b.box(
          u,
          0.018,
          z,
          0.108,
          0.042,
          pierDepth - 0.012,
          ['#b17c46', '#bc8a56', '#b68a5c', '#ba834d'][(i + 4) % 4],
          false,
        )
        b.line([u - 0.054, 0.061, z - 0.306], [u - 0.054, 0.061, z + 0.306], '#82532e')
        b.line([u + 0.014, 0.061, z - 0.18], [u + 0.026, 0.061, z + 0.164], '#ce9b62')
      }
      if (!cell.level && g.look !== 1) {
        const u = x + dir * 0.253,
          v = z - dir * 0.161
        for (let j = 0; j < 3; j++) {
          const R = 0.058 + j * 0.011
          const loop = (i) => [
            u + R * Math.cos((i * TAU) / 12),
            0.067 + j * 0.004,
            v + 0.86 * R * Math.sin((i * TAU) / 12),
          ]
          for (let i = 0; i < 12; i++) b.beam(loop(i), loop(i + 1), 0.006, '#dbb475', 0.006, 4)
        }
        b.path(
          [
            [u, 0.069, v],
            [u + 0.06, 0.074, v - 0.06],
            [u + 0.128, 0.062, v - 0.044],
          ],
          '#966737',
        )
      }
    } else {
      b.box(x, low + 0.009, z, 0.999, 0.074 - low, 0.991, stone, false, lotSections(cell.x, cell.r))
      if (stilt)
        for (let dx of [-0.392, 0.392])
          for (let dz of [-0.325, 0.325]) b.box(x + dx, 0.057, z + dz, 0.056, stilt, 0.064, wood)
    }
  }
  for (const { x, r, w, d, n, front } of g.bays) {
    if (!n) continue
    const side = front === 1 || front === 3
    // Recess the ground-floor frontage on commercial rows so the display
    // stays on the apron rather than projecting onto the adjacent road.
    const display = g.t === 'tea' || g.t === 'silk' || g.t === 'dock' || rural
    const frontage = side ? d : w
    const W = rural ? frontage * 0.955 - 0.115 : frontage - (display ? 0.16 : 0.07),
      D = water ? 0.59 : (side ? w : d) - (display ? 0.415 : 0.143),
      F = 0.401
    const commercial = business || front != null
    const facing = front != null ? (front * Math.PI) / 2 : dir > 0 ? Math.PI : 0
    b.at(x - anchor.x, 0.069 + stilt, r - anchor.r, facing, 1, () => {
      for (let j = 0; j < n; j++) {
        const y = j * F
        // Split the masonry at the river warp's control points. A single wide
        // face can otherwise span a bend and protrude through the windows.
        const plaster =
          g.t === 'dock' || g.style === 'mountain' ? '#bb8b62' : g.style === 'farm' ? '#efd29c' : '#fff3d3'
        const cols = Math.round(W) * 2,
          rows = Math.max(2, Math.round(D) * 2)
        for (let a = 0; a < cols; a++)
          for (let z = 0; z < rows; z++) {
            const u = (a + 0.5) / cols - 0.5,
              v = (z + 0.5) / rows - 0.5
            b.part('wall', () =>
              b.box(
                u * (W - 0.01),
                y,
                v * (D - 0.012),
                (W - 0.01) / cols,
                F,
                (D - 0.012) / rows,
                plaster,
                false,
              ),
            )
          }
        b.box(0, y + F - 0.056, 0, W + 0.036, 0.057, D + 0.036, wood, false)
        for (let side = 0; side < 4; side++) {
          const length = side % 2 ? D : W,
            Z = (side % 2 ? W : D) / 2
          b.at(0, y, 0, (side * Math.PI) / 2, 1, () => {
            // A paired display leaves the central bay open on both narrow
            // and wide rows. Keep its doorway on that same axis.
            const count = Math.max(2, Math.round(length * 3)),
              bays = display && side === 0 && count % 2 === 0 ? count + 1 : count,
              span = length / bays
            for (let k = 0; k < bays; k++) {
              const cx = (k + 0.5) * span - length / 2
              const entrance = !side && !j && k === Math.floor(bays / 2)
              b.box(cx - span / 2, 0, Z, 0.032, F, 0.038, commercial ? red : wood, false)
              windowBay(
                b,
                cx,
                entrance ? 0 : 0.092,
                Z,
                span * 0.654,
                entrance ? 0.317 : 0.203,
                0.024,
                entrance,
                night,
              )
              for (let t of [-1, 0, 1])
                b.line(
                  [cx + t * span * 0.164, 0.092, Z + 0.014],
                  [cx + t * span * 0.164, 0.294, Z + 0.014],
                  entrance ? wood : '#efc48b',
                )
              lattice(b, cx, entrance ? 0 : 0.092, Z, span * 0.654, entrance ? 0.317 : 0.203, entrance, night)
              if (k % 2 === 0) corbel(b, cx - span / 2, F, Z, commercial)
              if (k % 3 === 0 && commercial && !side && (!display || j))
                lantern(b, cx, 0.349, Z + 0.057, 0.82)
            }
          })
        }
        if (j < n - 1) {
          b.box(0, y + F - 0.044, 0, W + 0.09, 0.061, D + 0.106, color)
          for (let s of [-1, 1]) rail(b, W, D * s * 0.537, y + F)
        }
      }
      if (rural) {
        b.at(0, 0, D / 2, 0, 0.66, () => yardGoods(b, g.look, commercial))
        if (commercial) lantern(b, -W * 0.31, 0.359, D / 2 + 0.051, 0.562)
      } else if (commercial) {
        if (!water && (g.row || (front != null && Math.round(x + r) % 3 === 0)))
          shopBanner(b, W, D, g.t, x, r)
        if (display) {
          b.at(0, 0, D / 2, 0, 1, () => shopShade(b, g.t === 'tea', g.look, W * 0.88))
          for (const s of [-1, 1]) lantern(b, s * W * 0.47, 0.335, D / 2 + 0.117, 0.58)
          const stands = Math.min(2, Math.round(W))
          for (let i = 0; i < stands; i++) {
            const u = W * ((i + 0.5) / stands - 0.5)
            b.at(u, 0.014, D / 2 + 0.01, 0, 0.66, () => {
              if (g.t === 'dock') warehouseGoods(b, g.look)
              else shopGoods(b, g.t === 'tea', g.look)
            })
          }
        } else {
          b.box(0, 0.287, D / 2 + 0.084, W * 0.92, 0.044, 0.139, '#cb5937')
          b.box(0, 0.219, D / 2 + 0.161, W * 0.91, 0.073, 0.021, '#dd693f', false)
          b.part('finish', () => valance(b, W * 0.91, D / 2 + 0.175, false))
        }
      }
      const high = n > 2,
        cap = high ? 0.27 : Math.max(0.25, 1 - (0.57 * D) / W)
      const ridgeLift = roof(
        b,
        n * F,
        W + (display ? 0.052 : 0.116),
        D + 0.164,
        0.238 + 0.096 * D,
        cap,
        color,
      )
      if (n === 4 && hasRiver() && (water || Math.abs(r) === 3)) {
        // Seat the gallery over the ridge, clear of the main roof.
        b.box(0, n * F + ridgeLift - 0.122, 0, 0.408, 0.128, 0.408, wood, false)
        b.at(0, n * F + ridgeLift, 0, 0, 0.9, () => lanternRoom(b, night, color))
      } else if (g.name === '大宅第' || ['临河客栈', '街市客栈'].includes(g.name)) {
        b.box(0, n * F + 0.084, 0, W * 0.77, 0.165, D * 0.694, red)
        roof(b, n * F + 0.234, W * 0.866, D * 0.846, 0.266, cap, color)
      }
    })
  }
  fitBuilding(b, anchor)
}
