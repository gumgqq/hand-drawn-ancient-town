import { grade, hasRiver, land, peak, CAPITAL, CLIFF, SNOW, PORT, AUTUMN, MARSH } from './land.js'
import { buildingGrade, valid, rowAt, id } from './world.js'
import { axisOffset } from './plotGeometry.js'

// The first three indices are the original stone, brick and mosaic saves.
export const roads = ['石板街', '青砖巷', '花砖路', '夯土道', '汀步径', '木栈道', '御街', '灯市街', '山石阶']
export const LANTERN_STREET = 7
const maxRise = 0.5 + 1e-6
export const stairStart = (rise) => Math.max(0.04, 0.172 - Math.max(0, rise - maxRise) * 0.56)
export const stairWidth = 0.596
export const courtStairWidth = 0.768
export const stairCount = (rise) => Math.max(2, Math.ceil(rise / 0.083))
export const directions = [
  [0, 1],
  [1, 0],
  [0, -1],
  [-1, 0],
]

export function localRoad(x, r) {
  switch (land.kind) {
    case CAPITAL:
      return x === 0 ? 6 : Math.abs(r) === 5 && r > 0 ? LANTERN_STREET : Math.abs(x) <= 2 ? 2 : 1
    case CLIFF:
      return Math.abs(r) > 3 ? 8 : 0
    case PORT:
      return Math.abs(r) === 3 || x < 0 ? 5 : 1
    case SNOW:
      return x === 0 ? 6 : r < 0 ? 8 : LANTERN_STREET
    case AUTUMN:
      return x === 0 ? 0 : r < 0 ? 8 : x < 0 ? 3 : 4
    case MARSH:
      return Math.abs(x) <= 1 ? 0 : 5
    case 1:
      return Math.abs(r) > 3 ? 8 : 4
    case 2:
      return r < 0 ? 5 : 4
    case 3:
      return 3
    default:
      return r < 0 ? LANTERN_STREET : Math.abs(r) === 3 ? 2 : 1
  }
}

// A half-plot rise takes seven treads. Larger drops need a detour
// with a landing, since a single tile cannot hold the extra stone treads.
export function roadLink(x, r, u, v) {
  return Math.abs(grade(x, r) - grade(u, v)) <= maxRise
}

// A nine-lot court meets the street one row in front of its anchor.
// Only its central landing opens onto the approach, never the two wings.
export function frontRow(p) {
  return p.plaza ? p.r - Math.sign(p.r) : p.r
}

function roadPlot(m, x, r) {
  const p = m[id(x, r)]
  if (p || !land.city) return p
  const court = m[id(x, r + Math.sign(r))]
  if (court?.plaza && court.t === 'palace') return court
}

// Only widen the flight facing the court. A cross street on the same
// plot still has its normal width and stonework.
export function courtStair(m, { x, r, t }) {
  if (t !== 'lane' || !land.city || !r) return
  const court = roadPlot(m, x, r + Math.sign(r))
  if (court?.plaza && court.t === 'palace') return r > 0 ? 0 : 2
}

export function roadHeight(m, x, r) {
  const p = roadPlot(m, x, r)
  return p ? buildingGrade(p) : grade(x, r)
}

// A road may climb only from a plot that can actually carry steps.
// Gate openings face along the rows and the public quay stays level.
export function roadConnection(m, x, r, u, v) {
  const a = roadPlot(m, x, r)?.t,
    b = roadPlot(m, u, v)?.t
  if (x !== u && ((a && a !== 'lane') || (b && b !== 'lane'))) return false
  if (a === 'palace' && v !== r - Math.sign(r)) return false
  if (b === 'palace' && r !== v - Math.sign(v)) return false
  const rise = roadHeight(m, u, v) - roadHeight(m, x, r)
  if (Math.abs(rise) <= 0.025) return true
  if (!a || !b || !['lane', 'gate', 'arch'].includes(rise > 0 ? a : b)) return false
  // A palace terrace may be higher than the middle plot because of a
  // raised wing. Extend its approach only when the ground itself connects.
  return (
    Math.abs(rise) <= maxRise ||
    ((rise > 0 ? b : a) === 'palace' &&
      (rise > 0 ? a : b) === 'lane' &&
      roadLink(x, r, u, v) &&
      Math.abs(rise) <= 1.3 + 1e-6)
  )
}

export const roadLot = (x, r) => valid(x, r) && !peak(x, r)

// Both residents and new frontages use this tree. Start at the two public
// streets, never at the far end of an isolated road or above a broken stair.
export function reachableLanes(m) {
  const eligible = (x, r) => ['lane', 'arch'].includes(m[id(x, r)]?.t) && roadLot(x, r)
  const queue = [],
    seen = new Set()
  for (const { x, r } of Object.values(m))
    if ((Math.abs(r) === 3 || (!hasRiver() && Math.abs(r) === 1)) && eligible(x, r)) {
      if (!roadConnection(m, x, r, x, Math.sign(r) * 2)) continue
      queue.push({ x, r, leaf: true })
      seen.add(id(x, r))
    }
  for (const p of queue) {
    // Keep the original route order, including the preference at a fork.
    for (const [u, w] of [
      [0, 1],
      [0, -1],
      [1, 0],
      [-1, 0],
    ]) {
      const x = p.x + u,
        r = p.r + w,
        k = id(x, r)
      if (seen.has(k) || !eligible(x, r) || !roadConnection(m, p.x, p.r, x, r)) continue
      seen.add(k)
      p.leaf = false
      queue.push({ x, r, prev: p, leaf: true })
    }
  }
  return queue
}

// A hillside entry narrows toward the door. The same lateral shift
// drives the tread mesh and the walk height directly under a foot.
export function stairShift(m, { x, r, t }) {
  if (t !== 'lane' || !r) return 0
  const dir = Math.sign(r)
  const door = m[id(x, r + dir)]
  if (!['lingyin', 'liuhe', 'chaotian'].includes(door?.landmark)) return 0
  return Math.max(-0.194, Math.min(0.194, axisOffset(door, -dir * 0.5)))
}

export function roadEdges(m, { x, r }) {
  return directions.map(([dx, dr]) => {
    const nx = x + dx,
      nr = r + dr,
      other = roadPlot(m, nx, nr)
    // The last lane climbs up to a hillside landmark, without extending
    // the walking graph into the hall or turning a side wall into a door.
    const approach =
      !dx &&
      other?.landmark &&
      !other.plaza &&
      r === nr - Math.sign(nr) &&
      ['temple', 'tower', 'hall'].includes(other.t) &&
      m[id(x, r)]?.t === 'lane'
    if (
      (approach ||
        Math.abs(nr) === 2 ||
        (['lane', 'gate', 'arch', 'palace'].includes(other?.t) && roadLot(nx, nr))) &&
      roadConnection(m, x, r, nx, nr)
    )
      return roadHeight(m, nx, nr) - roadHeight(m, x, r)
    return null
  })
}

// Steering, turning and carrying a litter all take feet off the route's
// centre line. Sample the same bent tile and treads used by the mesh.
export function roadSurface(m) {
  const tiles = new Map()
  return (x, z, fallback) => {
    const row = rowAt(x, z),
      u = Math.round(x),
      v = Math.round(row),
      key = id(u, v)
    let tile = tiles.get(key)
    if (!tile) {
      const p = roadPlot(m, u, v)
      if (!p || !['lane', 'arch', 'gate', 'palace'].includes(p.t)) return fallback
      const base = buildingGrade(p)
      const floor = base + (p.t === 'lane' ? 0.042 : p.t === 'palace' ? 0.03 : 0.027)
      const steps = []
      const shift = stairShift(m, p),
        court = courtStair(m, p)
      if (p.t !== 'palace')
        roadEdges(m, p).forEach((rise, i) => {
          if (!(rise > 0.025)) return
          const start = stairStart(rise),
            count = stairCount(rise)
          steps.push({
            dir: directions[i],
            width: i === court ? courtStairWidth : stairWidth,
            shift: directions[i][1] === Math.sign(p.r) ? shift : 0,
            start,
            count,
            length: (0.5 - start) / count,
            height: rise / count,
          })
        })
      tile = { floor, steps, landing: base + 0.042 }
      tiles.set(key, tile)
    }
    let y = tile.floor
    for (const {
      dir: [dx, dr],
      start,
      count,
      length,
      height,
      shift,
      width,
    } of tile.steps) {
      const d = ((x - u) * dx + (row - v) * dr - start) / length
      // Lift a foot just before each riser, then rest it on the tread.
      const n = Math.floor(d)
      const lateral = (x - u - (shift * (n + 1)) / count) * dr - (row - v) * dx
      if (Math.abs(lateral) > width / 2) continue
      const tread = Math.min(count, n + 1 + Math.max(0, (d - n - 0.3) / 0.7))
      if (tread > 0)
        y = Math.max(y, tile.floor + Math.min(1, tread) * (tile.landing - tile.floor) + tread * height)
    }
    return y
  }
}
