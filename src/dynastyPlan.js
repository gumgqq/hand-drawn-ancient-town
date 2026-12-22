import { hash, extent, plots, land } from './land.js'
import { reserveSite } from './sitePlans.js'
import { capitalSuburbs } from './capitalSuburbs.js'

// Fixed coordinates within the city walls. The main cross streets at
// ±2 and their rights of way are supplied by the terrain.
export function dynastyPlan(city, m, put) {
  const locked = new Set()
  const at = (x, r, t, extra) => {
    const k = x + ',' + r
    if (!m[k] && !locked.has(k)) put(x, r, t, extra)
  }
  const monument = (x, r, key, plaza) => reserveSite(m, locked, put, x, r, key, plaza)
  const row = (r, a, b, t, look = 0) => {
    for (let x = a; x <= b; x++) at(x, r, t, { look })
  }
  const line = (x, a, b, t, look = 0) => {
    for (let r = a; r <= b; r++) at(x, r, t, { look })
  }
  function ring(cx, w, north, south, look) {
    for (const s of [-1, 1]) {
      for (const r of [north, south]) at(cx + s * w, r, 'sentry', { look: 0 })
      line(cx + s * w, north + 1, south - 1, 'wall', look)
    }
    for (const r of [north, south]) row(r, cx - w, cx + w, 'wall', look)
  }
  const sides = [-1, 1]
  const home = (x, r, look = 0) => at(x, r, 'home', { look })
  if (city === 'changan') {
    // A broad, straight arterial avenue separates the symmetrical wards.
    // The Daming Palace stands to the north-east of this earlier axis.
    monument(5, -12, 'hanyuan')
    monument(5, -8, 'danfeng')
    monument(9, 9, 'dayan', true)
    if (land.survey === 1) {
      // Jianfu Temple in Kaihua, its pagoda across the cross street in
      // Anren. Both stand immediately east of the three-lane avenue.
      at(2, -3, 'temple', { look: 0 })
      monument(2, -1, 'xiaoyan')
      line(2, 0, 1, 'lane', 0)
    } else monument(-4, 5, 'xiaoyan')
    monument(-9, -4, 'xishi')
    if (land.size >= 3) {
      monument(12, 15, 'ziyun')
      // Qujiang cuts off the last ward. Enter the lodge from the south
      // through a garden gate, keeping its water frontage free.
      at(13, 16, 'arch')
      at(13, 15, 'lane', { look: 4 })
      at(9, 15, 'pavilion')
      at(11, 15, 'plum')
      at(14, 15, 'garden')
      at(15, 15, 'pine')
      at(-4, 3, 'lane', { look: 3 })
      for (const x of [-12, -3]) at(x, -7, 'lane', { look: 3 })
    }
    row(-3, -10, -8, 'lane', 3)
    at(-10, -5, 'silk')
    at(-8, -5, 'wine')
    at(-4, 4, 'lane', { look: 3 })
    at(0, 16, 'gate')
    at(0, -6, 'gate')
    at(0, -16, 'gate')
    ring(0, 16, -16, 16, 0)
    ring(5, 5, -14, -8, 0)
    for (const x of [11, 14]) {
      for (const r of [-13, -10, -7]) row(r, x - 1, x + 1, 'home')
      at(x, -12, 'elm')
      at(x, -9, 'court')
    }
    for (const s of sides) {
      for (let j = 2; j < 16; j++) {
        const x = s * j
        if (j % 4 !== 0) at(x, 0, j % 3 ? 'home' : 'elm', { look: 0 })
        at(x, -1, j % 4 === 0 ? 'arch' : j % 3 ? 'silk' : 'tea', { look: 0 })
        if (j % 2) at(x, 1, j % 5 ? 'elm' : 'post')
        if (j % 3 === 0) at(x, -14, 'pine')
      }
    }
    line(5, -11, -3, 'lane', 0)
    line(0, -5, 15, 'lane', 0)
    for (const s of sides) {
      line(s, -5, 15, 'lane', 3)
      for (const x of [6, 12]) line(x * s, -5, 15, 'lane', 3)
      for (const x of [3, 7]) line(x, -13, -10, 'pine')
      for (const r of [-6, 6, 12]) row(r, -15, 15, 'lane', 3)
      for (const r of [-3, 3, 5, 7, 9, 11, 13, 15]) at(2 * s, r, 'elm')
      // The two markets have their own entrances and central stalls.
      at(s * 9, -5, 'arch')
      row(-4, s * 9 - 1, s * 9 + 1, s === 1 ? 'silk' : 'wine')
      for (const i of [-1, 0, 1]) at(s * 9 + i, -3, ['bun', 'fruit', 'tea'][i + 1])
      for (const u of [4, 9, 14]) {
        const cx = s * u
        for (const cr of [4, 9, 14]) {
          if (cx === 9 && cr === 9) continue
          for (const off of [-1, 0, 1]) home(cx + off, cr - 1)
          for (const off of [-1, 1])
            at(cx + off, cr, hash(cx + off, cr) < 0.45 ? 'elm' : 'court', { look: 0 })
          at(cx, cr + 1, 'arch', { look: 0 })
          if (cr === 9) row(cr + 2, cx - 1, cx + 1, 'wall', 2)
        }
        if (u !== 9) for (const j of [-1, 0, 1]) home(cx + j, -4)
      }
    }
    for (let x = -14; x <= -3; x += 4) {
      row(-12, x - 1, x + 1, 'court')
      row(-10, x - 1, x + 1, 'home')
      at(x, -9, 'arch')
      at(x, -11, 'plum')
    }
    row(-8, -15, -1, 'lane', 0)
    if (land.survey === 1) {
      // Walk around the corner towers, along the western face of the
      // palace, between the northern city gate and the inner avenue.
      line(-1, -15, -7, 'lane', 0)
      for (const r of [-15, -7]) at(0, r, 'lane', { look: 0 })
    }
    // Keep the main avenue open. Infill the side wards with craftsmen and courts.
    for (const s of sides) {
      for (const a of [4, 9, 14])
        for (const r of [4, 9, 14]) {
          if (a * s === 9 && r === 9) continue
          for (const j of [-1, 1])
            at(
              s * a + j,
              r + 1,
              ['silk', 'tea', 'herbs', 'post', 'home', 'home', 'home', 'fruit'][
                Math.floor(hash(a * j, r + s) * 8)
              ],
            )
        }
      for (const a of [5, 8, 11, 14]) {
        at(s * a, 1, 'bun')
        at(s * a, -7, a === 8 ? 'stage' : 'court')
        at(s * a, -5, 'tea')
      }
    }
    if (land.survey === 1) {
      // Both flights of the pagoda land on paving. The temple is set
      // back beside the southern approach, clear of the central steps.
      at(9, 7, 'lane', { look: 0 })
      at(9, 11, 'lane', { look: 0 })
      at(7, 11, 'temple')
    } else at(9, 11, 'temple')
    at(7, 9, 'pine')
    at(11, 9, 'pine')
    at(0, -9, 'hall')
    at(-4, -6, 'drum')
    at(4, -6, 'bell')
  } else if (city === 'shuntian') {
    // The ceremonial sequence, axial courts and red side galleries are
    // distinct from the low grey, east-west courtyard streets.
    monument(0, -8, 'taihe')
    monument(0, -3, 'wumen')
    monument(9, 10, 'qinian', true)
    if (land.size >= 3) {
      // Keep both landings of the Yinding crossing clear of the walls.
      at(-6, -16, 'lane', { look: 1 })
      row(-14, -12, -6, 'lane', 1)
      for (const x of [-8, -7, -5, -4]) at(x, -16, x % 2 ? 'elm' : 'plum')
      line(-10, -7, -3, 'lane', 1)
      line(10, -13, -3, 'lane', 1)
      for (const s of sides) {
        // Connect the southern rows to the two clear avenues by the walls.
        line(s * 15, 3, 14, 'lane', 1)
        line(s * 4, 7, 14, 'lane', 1)
        line(s * 9, 3, 4, 'lane', 1)
        for (const x of [4, 8]) line(s * x, 0, 1, 'lane', 1)
        for (const r of [7, 11]) at(s, r, 'lane', { look: 1 })
      }
      if (land.survey === 1) {
        row(-6, -9, -8, 'lane', 0)
        // Approach the altar from the west, between the lines of pines.
        row(7, 7, 9, 'lane', 0)
        at(9, 8, 'lane', { look: 0 })
        at(9, 12, 'lane', { look: 0 })
        // The Drum Tower ends the vista. Bring the northern road around
        // its two wings and join the forecourt to the Yinding landing.
        row(-17, -2, 2, 'lane', 1)
        for (const s of sides) {
          at(s * 2, -16, 'gate', { look: 0 })
          at(s * 2, -15, 'lane', { look: 1 })
        }
        row(-14, -6, 2, 'lane', 1)
        at(0, -12, 'lane', { look: 0 })
      }
      line(9, 6, 7, 'pine')
    }
    if (land.survey !== 1) at(0, -16, 'gate', { look: 0 })
    for (const r of [-13, 5, 8, 16]) at(0, r, 'gate', { look: 0 })
    ring(0, 16, -16, 16, 0)
    ring(0, 5, -13, -3, 1)
    // Leave the forecourt open between the north gate and the Drum Tower.
    row(-14, -1, 1, 'lane', 1)
    ring(0, 11, -14, 5, 0)
    line(0, -7, 15, 'lane', 6)
    // A high roof immediately behind the central summit merged with the
    // three-tier pavilion. Keep the middle low and frame the hill at its ends.
    if (land.geography && land.size >= 3) {
      for (const s of sides) {
        at(s * 3, -10, 'hall', { look: 0 })
        at(s, -10, 'chrysanthemum')
      }
      at(0, -10, 'peony')
    } else {
      for (const r of [-11, -10]) at(0, r, 'hall', { look: 0 })
    }
    monument(0, -15, 'gulou')
    monument(-8, land.survey === 1 ? -10 : -8, 'beihai', true)
    for (const s of sides) {
      at(s * 3, 0, 'temple', { look: 0 })
      for (let j = 1; j < 16; j++) {
        const x = s * j
        if (j < 10) at(x, -1, j === 1 ? 'arch' : j % 4 === 0 ? 'hall' : 'pine', { look: 0 })
        if (j !== 3) at(x, 0, j % 4 === 0 ? 'lane' : j % 3 === 0 ? 'elm' : 'court', { look: 0 })
        if (j % 2 === 1) at(x, 1, j === 1 ? 'pine' : 'home', { look: 0 })
      }
    }
    for (const s of sides) {
      for (const x of [2, 4]) {
        for (const r of [-11, -9, -7, -5]) at(s * x, r, 'court', { look: 0, shade: 'ochre' })
        line(s * x, -6, -4, 'wall', 1)
      }
      for (const r of [-13, -10, -7, -4, 7, 11, 14]) {
        const lo = r < 0 ? 6 : 2,
          hi = r < 0 ? 10 : 14
        for (let i = lo; i <= hi; i++) {
          if (r > 0 && s === 1 && i > 5 && i < 13 && r < 14) continue
          at(s * i, r, 'lane', { look: 1 })
          if (i % 5 !== 0) home(s * i, r + 1)
          if (i % 3 !== 0) at(s * i, r - 1, 'court', { look: 0 })
        }
      }
      for (const x of [12, 14]) line(s * x, -13, 4, 'lane', 1)
      for (let r = -13; r < 4; r += 2) at(13 * s, r, r % 3 ? 'home' : 'elm', { look: 0 })
      for (const r of [3, 4, 6, 9, 12, 14]) at(s, r, 'pine')
      for (const x of [3, 5, 7, 9]) at(x * s, 3, x === 5 ? 'wine' : 'silk')
    }
    // Narrow shops outside the palace and temple precincts.
    for (const s of sides) {
      for (let i = 2; i <= 14; i++) {
        if (i !== 9) at(i * s, 6, ['inn', 'silk', 'wine', 'tea', 'home', 'fruit', 'herbs', 'post'][i % 8])
        if (i > 6 && s > 0) continue
        at(i * s, 9, i % 4 === 0 ? 'elm' : i % 3 === 1 ? 'court' : 'home')
        at(i * s, 12, i % 3 === 0 ? 'tea' : 'home')
      }
      for (const a of [6, 9, 13]) line(s * a, 3, 7, 'lane', 1)
    }
    at(9, 13, 'arch')
    for (const x of [6, 12]) line(x, 7, 12, 'pine')
    for (const r of [7, 12]) for (const x of [7, 8, 10, 11]) at(x, r, 'pine')
    at(-8, 10, 'granary')
  } else {
    // A curving Qinhuai river, a stepped wall following the hills and
    // the palace towards the east. The south gate has three closed courts.
    monument(6, -9, 'fengtian')
    monument(-4, -10, 'jiming')
    line(-4, -9, -8, 'lane', 8)
    at(-4, -11, 'pine')
    monument(-8, -4, 'chaotian')
    row(-3, -9, -7, 'lane', 0)
    monument(-1, 14, 'jubao')
    const changgan = land.survey === 1
    monument(changgan ? 1 : 3, changgan ? 19 : 15, 'baoen', true)
    at(6, -5, 'gate', { look: 0 })
    if (land.size >= 3) {
      // The hill path leaves by the narrow gate west of Xuanwu Lake.
      at(-7, -14, 'arch')
      line(-7, -13, -8, 'lane', 8)
      at(-4, -7, 'lane', { look: 8 })
      at(-7, -15, 'lane', { look: 8 })
      at(-7, -16, 'lane', { look: 8 })
      row(-16, -6, 1, 'lane', 4)
      at(2, -16, 'pavilion')
      at(3, -16, 'bamboo')
      at(4, -16, 'plum')
    }
    ring(6, 4, -12, -5, 1)
    line(6, -8, -3, 'lane', 0)
    for (const r of [8, 10, 12]) at(-1, r, 'gate', { look: 0 })
    for (const x of [-2, 0]) line(x, 8, 14, 'wall')
    line(-1, 3, 13, 'lane', 0)
    row(8, -12, 10, 'wall')
    if (land.size >= 3) for (const x of [-12, 12]) line(x, -6, 5, 'lane', 0)
    for (const s of sides) {
      let last
      for (let x = -15; x <= 15; x++) {
        let depth = s < 0 ? Math.min(14, extent(x, s) - 2) : Math.max(4, 8 - Math.max(0, Math.abs(x) - 11))
        // Skirt the southern shore of Xuanwu and turn below Zhongshan.
        if (land.geography && s < 0) {
          if (x >= -6 && x <= 5) depth = x < -4 ? 13 : x < 2 ? 12 : 11
          if (x > 5) depth = Math.max(8, 12 - Math.max(0, x - 7))
        }
        if (s < 0 || Math.abs(x) > 10) {
          const r = s * depth
          if (last != null) line(x, Math.min(last, r), Math.max(last, r), 'wall')
          else at(x, r, 'wall')
          last = r
        }
      }
      line(s * 15, -8, 4, 'wall')
      for (const x of [-10, -6, 10]) line(x, -8, 7, 'lane', 0)
      for (let x = -13; x <= 13; x++) {
        const quay = ['tea', 'willow', 'home', 'fish', 'silk', 'gallery', 'dock', 'home', 'willow']
        if (Math.abs(x) > 1) at(x, 3 * s, quay[Math.floor(hash(x, s) * quay.length)], { look: 0 })
      }
      for (const x of [-11, -7, 4, 9]) at(x, s, 'pier', { level: 0 })
      for (const x of [-11, -8, -4, 4, 7, 12]) row(5 * s, x - 1, x + 1, 'home')
    }
    for (const s of sides) {
      at(6 + s * 2, -7, 'courtHall', { look: 0 })
      line(6 + s * 3, -10, -7, 'pine')
      at(6 + s * 2, -10, 'hall', { look: 0 })
      at((changgan ? 1 : 3) + s * 2, changgan ? 19 : 14, 'pine')
    }
    at(3, changgan ? 20 : 13, 'temple')
    for (const s of sides) {
      line(s * 12, -6, 6, 'lane', 0)
      row(s * 6, -12, 1, 'lane', 1)
      for (let i = 2; i < 13; i++) {
        if (i < 3 || i > 5) at(s * i, 4, ['silk', 'wine', 'tea', 'home', 'fruit', 'bun', 'inn', 'dye'][i % 8])
        at(s * i, -4, i % 4 === 1 ? 'willow' : 'home')
      }
    }
    at(-5, 4, 'academy')
    at(-4, 4, 'library')
    at(-3, 4, 'arch')
  }
  if (land.size >= 3) capitalSuburbs(city, m, put)
  if (city === 'nanjing') {
    for (const { x, r } of plots) {
      if (
        Math.abs(x) > 16 ||
        Math.abs(r) > 16 ||
        (r < 0 && r >= -12 && x >= 2 && x <= 10) ||
        (r > 7 && Math.abs(x + 1) < 3) ||
        Math.abs(r) >= extent(x, Math.sign(r)) - 1
      )
        continue
      const rural = r > 8 || Math.abs(x) > 12
      if (hash(x * 7, r + 22) > (rural ? 0.3 : 0.71)) continue
      const pool = rural
        ? ['elm', 'bamboo', 'pine', 'peach', 'pavilion']
        : ['bamboo', 'elm', 'tea', 'wine', 'court', 'home', 'home', 'plum']
      at(x, r, pool[Math.floor(hash(x - 9, r + 14) * pool.length)], { look: 0 })
    }
  }
  return m
}
