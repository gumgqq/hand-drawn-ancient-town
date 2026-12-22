import { inEstuary } from './qiantang.js'
// Rows increase southwards. Heights are eighths of a tile. Negative
// marks reserve water (-1) or a crag (-2 to -6) instead of a foundation.
// Relief beyond the former walls continues the landscape without changing
// the foundations, water marks or elevations recorded in old towns.
export function capitalRelief(city, x, r, estuary, survey) {
  if (Math.abs(r) < 3) return
  const oval = (u, v, a, b) => ((x - u) / a) ** 2 + ((r - v) / b) ** 2 <= 1
  const outside = Math.abs(x) > 16 || Math.abs(r) > 16
  switch (city) {
    case 'linan':
      if (estuary && inEstuary(x, r)) return -1
      if (outside) {
        // Fold the western hills around both ends of the lake outlet.
        if (x <= -23 && Math.abs(r) >= 4 && Math.abs(r) <= 11)
          return -Math.round(2.1 + 2.5 * Math.sin((Math.abs(r) - 4) * 0.43) ** 2)
        // Leave a second bank below the bend of the Qiantang. Low slopes
        // between the western ridges shelter the lakeside gardens.
        if (!estuary && x >= -10) {
          const bank = x < 1 ? 16 - x * 0.5 : Math.max(10, 16 - 0.029 * (x - 1) ** 2)
          if (r >= Math.round(bank) && r <= Math.round(bank + 4 + 0.16 * x)) return -1
        }
        if (x < -7) {
          const north = Math.hypot((x + 15) * 0.74, r + 13 + 2 * Math.sin(x * 0.56))
          const south = Math.hypot((x + 17) * 0.81, r - 9 - 1.4 * Math.cos(x * 0.61))
          const ridge = Math.min(north, south + 1.5)
          if (ridge < 4.2) return -Math.round(6 - ridge)
          // Carry the southern plateau past the old map seam. Lose two
          // eighths per column instead of dropping ten at the same edge.
          const terrace = Math.min(r - 6, 10 - 3 * (r - 16)) - 2 * Math.max(0, -16 - x)
          return Math.max(0, terrace, Math.round(12 - ridge * 1.6))
        }
        break
      }
      // The lake already opens west. Fold the high ground round the
      // north and south shores, keeping the lake's eastern plain open.
      if (x <= -10 && r <= -9 && (x <= -13 || r <= -10)) return -3 - ((x * r + 2) % 3)
      if (x <= -12 && r >= 7 && r <= 10) return -2 - Math.abs((x + 3 * r) % 3)
      if (x < -8 && r <= -6) return Math.min(8, -r - 5)
      if (x <= -8 && r >= 7) return r - 6
      // The Phoenix Hill spur descends behind the southern palace.
      if (oval(-1.9, 14.9, 3.4, 1.8))
        return -Math.max(2, Math.round(4.8 - Math.hypot((x + 2) * 0.8, r - 14.4)))
      if (r >= 12 && x >= -6 && x <= 4 && r < 15)
        return Math.max(0, Math.round((r - 11) * 2.2 - Math.abs(x + 2) * 0.65))
      if (r >= 6 && r <= 11 && Math.abs(x) <= 5) return Math.min(4, r - 6)
      // Qiantang along the south-eastern margin.
      if (!estuary && x >= 1 && r >= Math.max(10, 16 - Math.round(0.029 * (x - 1) ** 2))) return -1
      break
    case 'changan':
      // Lower the north face of Longshou into a flat river plain. Keep
      // the north road on a dry tongue between the two backwaters.
      if (r < -16) {
        if (oval(-10, -22, 8.7, 1.2) || oval(9, -21.6, 6.2, 1.35)) return -1
        return Math.max(0, 7 + 2 * (r + 16))
      }
      // Longshou plateau, shallow transverse loess ridges, Qujiang.
      if (oval(12, 13, 3.5, 1.85) || oval(14, 11, 1.45, 2.2) || oval(10, 14, 2.1, 1.1)) return -1
      if (r <= -8) return Math.min(7, Math.round((-r - 8) * 1.55)) + (x >= 0 && x <= 10 && r <= -11 ? 1 : 0)
      if (r === -5 || r === 4 || r === 8 || r === 13) return x > 7 && x < 12 && r === 8 ? 0 : 1
      break
    case 'nanjing':
      // Outer Qinhuai below the barbican. The stone approach at x=-1
      // stays dry and carries the street across to Changgan.
      if (survey && x !== -1 && r === 15 && x >= -9 && x <= 8) return -1
      if (survey && r === 14 && ((x >= 5 && x <= 9) || (x >= -10 && x <= -6))) return -1
      if (outside) {
        // Beyond the two old ridges the high rock thins into wooded spurs.
        if (x >= 11 && r < -8) {
          const spur = Math.hypot((x - 15) * 0.86, (r + 13 + 0.35 * (x - 15)) * 0.75)
          if (spur < 5.4) return -Math.max(2, Math.round(5 - 0.6 * spur))
          const slope = Math.round(12 - 1.4 * spur)
          if (slope > 0) return slope
        }
        if (x < -11 && r <= -8 && oval(-14, -10, 5.5, 4.2)) return -2 - Math.abs((x + r) % 3)
        if (oval(0, -18, 4.2, 1.2) || oval(-3, -17, 2.2, 0.9) || oval(10, 19, 3.5, 1.6)) return -1
        break
      }
      // Xuanwu north of Jiming, and the Zhongshan range in the east.
      if (oval(-1, -14, 4.3, 1.48) || oval(2.2, -13.5, 2.1, 1.88) || oval(-3.5, -14.7, 2.3, 1.04)) return -1
      if (x >= 11 && r <= -9) {
        const crest = Math.hypot((x - 13.3) * 0.84, r + 12.5 + (x - 13) * 0.4)
        return -Math.max(2, Math.round(6 - crest + 0.5 * Math.sin(x * 1.8 + r)))
      }
      if (x <= -12 && r <= -8) return -2 - Math.abs((x + r) % 3)
      if (r <= -8 && x >= 9) return Math.min(9, (x - 9) * 2)
      if (r <= -8 && x < 0) {
        const summit = Math.hypot(x + 5, (r + 10) * 1.2)
        return Math.max(0, Math.round(4.5 - summit))
      }
      break
    case 'kaifeng':
      // Flat alluvial plain. Reserve a western pocket for Jinming pond.
      if (outside && (oval(-17, -9, 1.6, 2.1) || oval(10, 21, 4.3, 1.35) || oval(-10, -22, 3.8, 1.1)))
        return -1
      if (oval(-14.5, -8.6, 2.13, 2.53)) return -1
      if (r === -15 && x >= -10 && x <= 10 && x !== 0) return -1
      if (r === -14 && (x === -10 || x === 10)) return -1
      break
    case 'shuntian':
      // Keep the old northern wall dry. The road on the causeway divides
      // two more reaches of water beyond it, leaving room for a landing.
      if (r < -16 && (oval(-8, -17.4, 1.8, 1.38) || oval(-4, -17, 1.45, 1.12))) return -1
      if (outside && x < -8 && r < -10) {
        // A low ridge overlooks the north-western lake gardens.
        if (oval(-14, -20, 3.1, 1.7) || oval(-12, -19, 1.8, 1.6)) return -1
        const ridge = Math.hypot((x + 22) * 0.92, (r + 18) * 0.58)
        if (ridge < 2.7) return -Math.round(5 - ridge)
        return Math.max(0, Math.round(10 - 1.8 * ridge))
      }
      // West of the central axis, keep the White Pagoda's own three by
      // three island. Link the waters on each side around its footprint.
      if (x >= -9 && x <= -7 && Math.abs(r + (survey ? 10 : 8)) <= 1) return
      if (survey && Math.abs(x + 8) <= 2 && Math.abs(r + 10) <= 2) return -1
      // A short spit connects the south end of the island bridge to the west walk.
      if (survey && r === -6 && (x === -9 || x === -8)) return
      if (oval(-8, -9, 2.42, 3.54) || oval(-7, -5.6, 1.56, 2.24) || oval(-7, -12, 2.4, 1.18)) return -1
      if (r === -15 && x >= -10 && x <= -4) return -1
      if (r === -11 && Math.abs(x) <= 2) return -3 + Math.min(1, Math.abs(x))
      if (r === -12 && Math.abs(x) <= 3) return 3
      if (r === -10 && Math.abs(x) <= 3) return 2
      break
  }
}

export function validRelief(spec, { min, max }) {
  if (spec.geography !== undefined && (spec.geography !== 1 || !spec.city)) return false
  const base = spec.ridgeBase
  if (
    base !== undefined &&
    (!base ||
      typeof base !== 'object' ||
      Array.isArray(base) ||
      !Object.entries(base).every(
        ([k, v]) => spec.terrain?.[k] <= -2 && Number.isInteger(v) && v > 0 && v <= 48,
      ))
  )
    return false
  if (spec.terrain === undefined) return true
  if (!spec.terrain || typeof spec.terrain !== 'object' || Array.isArray(spec.terrain)) return false
  return Object.entries(spec.terrain).every(([key, n]) => {
    const [x, r] = key.split(',').map(Number)
    return (
      key === x + ',' + r &&
      Number.isInteger(x) &&
      Number.isInteger(r) &&
      x >= min &&
      x <= max &&
      r >= min &&
      r <= max &&
      Math.abs(r) !== 2 &&
      Number.isInteger(n) &&
      n >= -6 &&
      n <= 48
    )
  })
}
