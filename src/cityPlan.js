import { dynastyPlan } from './dynastyPlan.js'
import { land, bounds, plots, hasRiver, hash } from './land.js'
import { reserveSite } from './sitePlans.js'
import { capitalSuburbs } from './capitalSuburbs.js'

// Negative rows are north. Build the axis and monuments first, then the
// enclosures and lanes, finally individual wards. The middle two streets
// and their crossing are owned by the terrain and always remain walkable.
const wards = {
  linan: [
    'silk tea inn fish dye home home wine gallery herbs',
    'osmanthus bamboo loquat camellia peach',
    'garden gallery pavilion tea lotus willow',
  ],
  kaifeng: [
    'wine inn silk dye bun tea herbs home home court',
    'elm ginkgo crabapple pine',
    'dock fish willow tea fruit wine silk',
  ],
  yingtian: [
    'home court inn tea herbs library shrine granary home',
    'elm ginkgo bamboo plum chrysanthemum',
    'library tea herbs inn court',
  ],
  daming: [
    'post home court granary inn herbs kiln home',
    'elm pine ginkgo plum',
    'post wine tea granary home',
  ],
  henan: [
    'home court florist tea academy wine inn home',
    'peony peony pine bamboo plum maple',
    'willow pavilion tea garden florist',
  ],
}
export function planCapital(m, put) {
  // Keep the walled city and its monuments at their original coordinates.
  // The extra land belongs to the roads and settlements beyond the gates.
  const city = land.city,
    n = Math.min(bounds.r, 16),
    size = Math.min(land.size || 0, 2)
  if (['changan', 'shuntian', 'nanjing'].includes(city)) return dynastyPlan(city, m, put)
  const south = city === 'linan',
    fortress = city === 'daming',
    west = city === 'henan'
  const d = south ? 1 : -1,
    hall = 6 + size * 2,
    gate = 4 + size,
    half = fortress ? 3 : city === 'yingtian' ? 2 : 3 + size
  const reserved = new Set()
  const at = (x, r, t, extra) => {
    const key = x + ',' + r
    if (!m[key] && !reserved.has(key)) put(x, r, t, extra)
  }
  const site = (x, r, key) => reserveSite(m, reserved, put, x, r, key)
  if (size === 2 && south) {
    // On the new map the last dry terrace of Yuelun Hill overlooks the
    // tidal reach. Its north steps join the existing hillside walk.
    const terrace = land.survey === 1 ? 16 : 10
    site(-8, terrace, 'liuhe')
    if (land.survey === 1) at(-8, terrace - 1, 'lane', { look: 4 })
    at(-8, 9, 'lane', { look: 4 })
    at(-11, -7, 'lane', { look: 4 })
    site(-11, -8, 'lingyin')
    // Keep the ridgeline of the hall clear against the forest.
    at(-11, -9, 'bamboo')
  }
  if (size === 2 && city === 'kaifeng') {
    // A paved forecourt leaves the five portals visible from the avenue.
    for (const s of [-1, 1]) at(s, -5, 'lane', { look: 0 })
    if (land.survey === 1) {
      // Jingming ward is outside the eastern palace wall. Keep the
      // lantern street open from the palace-side lane to the next avenue.
      site(8, -8, 'fanlou')
      for (let x = 7; x <= 9; x++) at(x, -7, 'lane', { look: 7 })
      at(8, -6, 'bun')
      at(9, -6, 'fruit')
      // The temple faces Bianhe Street directly, east of Zhou Bridge.
      site(4, -3, 'xiangguo')
      for (let x = 2; x <= 5; x++) at(x, -5, 'lane', { look: 1 })
      at(3, -4, 'bookshop')
      at(4, -4, 'tea')
      at(5, -4, 'incense')
    } else {
      site(4, -4, 'fanlou')
      at(4, -3, 'lane', { look: 7 })
      at(3, -3, 'fruit')
      at(5, -3, 'bun')
      site(7, -5, 'xiangguo')
    }
  }
  const row = (r, a, b, t, extra) => {
    for (let x = a; x <= b; x++) at(x, r, t, extra)
  }
  const street = (x, a, b, look) => {
    for (let r = a; r <= b; r++) at(x, r, 'lane', { look })
  }
  if (fortress || city === 'yingtian') site(0, d * hall, fortress ? 'banrui' : 'guide')
  else {
    for (const x of [-1, 1]) reserved.add(x + ',' + d * hall)
    at(0, d * hall, 'palace', { look: 0 })
  }
  const front = { kaifeng: 'xuande', daming: 'shunyu', henan: 'wufeng' }[city]
  if (front) site(0, d * gate, front)
  else at(0, d * gate, 'gate', { look: south ? 2 : 0 })
  // Keep the central passage free for the procession in every map size.
  if (fortress) at(0, n - 2, 'gate')
  street(0, south ? -n + 1 : -hall + 1, south ? hall - 1 : n - 1, 6)
  if (fortress) {
    site(0, n, 'jingfeng')
    for (const x of [-2, 2]) at(x, -gate, 'gate')
  } else if (!south) at(0, n, 'gate')
  for (const s of [-1, 1]) {
    at(s * half, d * gate, 'sentry')
    if (hall + 1 < n - 1 && !fortress) at(s * half, d * (hall + 1), 'sentry')
    for (let j = gate + 1; j <= hall; j++) at(s * half, d * j, 'wall')
    for (let j = gate + 1; j < hall; j++) at(s, d * j, j % 2 ? 'pine' : 'lane', { look: 0 })
    if (half > 2) at(s * 2, d * hall, fortress ? 'gate' : south ? 'osmanthus' : 'bell')
  }
  row(d * gate, -half, half, 'wall', { look: 1 })
  if (!size && !south && !fortress) for (const s of [-1, 1]) at(s * half, -hall - 1, 'wall')
  if (hall + 1 < n - 1 && !fortress) row(d * (hall + 1), -half, half, 'wall', { look: 2 })

  if (city === 'kaifeng') {
    site(n - 2, -n + 2, 'tie')
    if (size === 2) {
      // Keep the western garden outside the city wall.
      if (bounds.r > n) {
        row(-12, -15, -13, 'lane', { look: 4 })
        for (const x of [-7, 7]) street(x, 8, 15, 1)
      }
      if (land.geography) {
        if (land.survey === 1) {
          // Bring the northern approach across the dry strip in the
          // moat to the cross street just behind the palace wall.
          street(0, -15, -13, 1)
          // Turn the entrance onto the south return of the wall. The
          // gate opens along the rows, with a dry landing on each side.
          at(-14, -4, 'gate')
          at(-14, -3, 'lane', { look: 1 })
          at(-14, -5, 'lane', { look: 4 })
          row(-6, -17, -14, 'lane', { look: 4 })
        } else at(-12, -7, 'gate')
        for (let r = -15; r < -3; r++) at(-12, r, 'wall')
        for (const r of [-15, -4]) row(r, -15, -12, 'wall')
      }
      for (const s of [-1, 1]) {
        street(10 * s, -14, -3, 1)
        street(4 * s, 3, 14, 7)
        street(12 * s, 3, 14, 1)
        street(6 * s, -12, -3, 0)
        row(-12, -13, 13, 'lane', { look: 1 })
        for (let j = 7; j <= 14; j++) {
          at(s * j, -3, ['silk', 'wine', 'tea', 'fruit'][j % 4])
          at(s * j, 3, ['fish', 'dock', 'dock', 'willow'][j % 4])
          if (j % 3 === 0) at(s * j, 1, 'pier', { level: 1 })
        }
        for (const x of [4, 10]) street(s * x, 5, 14, 7)
        row(8, -13, 13, 'lane', { look: 7 })
        row(12, -13, 13, 'lane', { look: 1 })
        for (const r of [7, 9, 11, 13]) {
          for (const x of [2, 6, 7, 8, 12]) at(x * s, r, r === 7 ? 'silk' : r === 11 ? 'home' : 'court')
        }
        for (const x of [7, 9, 11]) row(-8, x * s - 1, x * s + 1, 'home')
      }
    }
    at(n - 3, -n + 2, 'temple')
    if (size === 2) {
      at(14, -12, 'lane', { look: 1 })
      at(n - 2, -n + 3, 'lane', { look: 0 })
      at(n - 1, -n + 2, 'pine')
    } else at(n - 2, -n + 3, 'pine')
    at(1, -3, 'peony')
    row(-3, 2, 5, 'silk')
    at(2, 3, 'stage')
    at(1, 3, 'bun')
    at(3, 3, 'fruit')
    at(4, 3, 'wine')
    at(2, 5, 'temple')
    at(-3, 3, 'fish')
    row(3, -6, -4, 'dock')
  } else if (south) {
    // Sunset Hill is southeast of the three lanterns, east of Su Causeway.
    // Old towns keep the same restoration plot even after demolition.
    site(land.estuary ? -8 : -n + 2, 3, 'leifeng')
    if (land.estuary) at(-n + 2, 3, 'gallery', { look: 1 })
    if (size === 2) {
      if (bounds.r > n) {
        // A fork at the bamboo grove leaves Lingyin accessible by foot.
        at(-10, -5, 'lane', { look: 4 })
        street(-9, -9, -7, 8)
        street(7, 7, 14, 1)
      }
      for (const s of [-1, 1]) {
        for (let x = -14; x <= -5; x++) at(x, 5 * s, x % 4 ? 'bamboo' : 'garden')
        street(-10, -10, -3, 4)
        street(-9, 3, 9, 0)
        street(14, -12, 12, 1)
        for (const x of [6, 11]) street(x, -13, 12, 4)
        for (const r of [6, 9, 12]) {
          row(s * r, 7, 9, 'home')
          row(s * r, 12, 13, 'court')
          at(10, s * r, 'osmanthus')
          at(14, s * r, 'loquat')
        }
      }
      for (const x of [-3, 2, 4]) street(x, -13, -4, 1)
      for (const r of [-12, -9, -7]) row(r, -6, 10, 'lane', { look: 4 })
    }
    site(2, 3, 'deshou')
    if (size === 2) {
      at(2, 4, 'bamboo')
      at(3, 4, 'osmanthus')
    }
    at(3, 3, 'gallery')
    at(1, 3, 'lotus')
    at(-n + 1, 3, 'willow')
    at(-n + 2, 4, 'temple')
    at(-n + 3, 3, 'pavilion')
    at(-n + 1, -3, 'lotus')
    row(-3, -n + 2, -4, 'willow')
    row(-3, 1, 3, 'silk')
    at(4, -3, 'fish')
    row(-3, 5, 6, 'dock')
    at(1, -6, 'drum')
  } else if (city === 'yingtian') {
    site(3, 5, 'yingtian')
    at(4, 5, 'library')
    at(2, 5, 'bamboo')
    row(6, 2, 4, 'court')
    at(3, 3, 'arch')
    at(2, 3, 'chrysanthemum')
    at(4, 3, 'tea')
    at(-3, 3, 'post')
    at(-4, 3, 'inn')
    for (let x = -n + 1; x < n; x++)
      if (Math.abs(x) > half + 1 || gate > 4) at(x, -3, Math.abs(x) === 4 ? 'gate' : 'wall')
  } else if (fortress) {
    for (const s of [-1, 1]) {
      at(s, 3, 'post')
      at(s * 2, 3, 'drum')
      at(s * 2, -3, 'courtHall')
      row(5, s * 3 - 1, s * 3 + 1, 'granary')
    }
  } else {
    site(3, 5, 'dule')
    at(4, 5, 'bamboo')
    row(6, 2, 4, 'peony')
    row(3, 2, 4, 'peony')
    at(-4, 3, 'florist')
    at(-3, 3, 'willow')
    at(-4, 5, 'pavilion')
    row(6, -5, -3, 'peony')
  }

  function enclosure(w, back, front) {
    for (const s of [-1, 1]) {
      for (const r of [back, front]) at(s * w, r, 'sentry')
      for (let r = back + 1; r < front; r++) {
        if (land.geography && city === 'kaifeng' && s < 0 && r >= -15 && r <= -4) continue
        at(s * w, r, 'wall')
      }
    }
    if (back < 0) at(0, back, 'gate')
    row(back, -w, w, 'wall')
    row(front, -w, w, 'wall')
  }
  if (fortress) {
    // A small map shares the north curtain of the two inner courts.
    const back = n - 2
    for (const s of [-1, 1]) {
      if (back >= hall + 2) at(s * half, -hall - 1, 'sentry')
    }
    if (back >= hall + 2) row(-hall - 1, -half, half, 'wall', { look: 1 })
    enclosure(n - 2, -back, n - 2)
    enclosure(n, -n, n)
  } else if (!south) enclosure(n, -n, n)
  else {
    row(-n, -n + 4, n - 1, 'wall')
    for (let r = -n + 1; r < n - 1; r++) at(n - 1, r, 'wall')
  }
  for (const s of [-1, 1]) {
    const lane = s * (fortress ? 4 : 5 + size)
    street(lane, -n + 1, n - 1, west ? 4 : 1)
    if (half > 2) at(s, d * 3, south ? 'osmanthus' : 'elm')
  }
  row(-d * 4, -n + 1, n - 1, 'lane', { look: city === 'kaifeng' ? 7 : west ? 4 : 0 })
  if (size) {
    // The high western rim of the lake ends among the wooded peaks.
    // Stop the street where it meets the north-south lane.
    if (south && size === 2) {
      at(-9, -13, 'pine')
      at(-8, -13, 'bamboo')
    }
    row(-d * (n - 3), south && size === 2 ? -7 : -n + 2, n - 2, 'lane', { look: 1 })
  }
  if (hasRiver()) {
    for (const x of south ? [5, 6] : west ? [-6, 6] : [-6, -5, -4, 5, 6])
      at(x, south ? -1 : 1, 'pier', { level: 0 })
  }
  if (bounds.r > 16) capitalSuburbs(city, m, put)
  const [houses, plants, market] = wards[city].map((line) => line.split(' '))
  for (const { x, r } of plots) {
    const ax = Math.abs(x),
      ar = Math.abs(r),
      edge = Math.max(ax, ar)
    if (edge > n) continue
    if (Math.sign(r) === d && ar >= gate && ar <= hall + 1 && ax < half) continue
    const highStreet = ar === 3 || ar === 1
    const outer = edge >= 8 && !highStreet
    const garden = (west && r >= 5 && ax < 6) || (south && x < -2)
    const thriving = size === 2 && (south || city === 'kaifeng')
    const streetFront =
      thriving &&
      [
        [x, r - 1],
        [x, r + 1],
        [x - 1, r],
        [x + 1, r],
      ].some(([u, v]) => m[u + ',' + v]?.t === 'lane')
    const chance = highStreet
      ? 0.96
      : thriving && streetFront
        ? 0.87
        : outer
          ? thriving
            ? edge > 14
              ? 0.21
              : garden
                ? 0.41
                : 0.5
            : 0.3 - size * 0.06
          : garden
            ? 0.65
            : 0.71
    if (hash(x + 18, r) > chance) continue
    const pool =
      hash(x, r + 22) < (garden ? 0.59 : highStreet || streetFront ? 0.12 : outer ? 0.48 : 0.26)
        ? plants
        : highStreet || (streetFront && hash(x + 2, r + 63) < 0.21)
          ? market
          : houses
    const t = pool[Math.floor(hash(x + 41, r - 12) * pool.length)]
    at(x, r, t, t === 'home' && hash(x + 31, r) < 0.23 ? { level: 2 } : {})
  }
  return m
}
