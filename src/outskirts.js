import {
  bounds,
  hasRiver,
  land,
  plots,
  extent,
  peak,
  grade,
  mountainous,
  CAPITAL,
  PORT,
  MARSH,
  SNOW,
} from './land.js'
import { directions, roadLink } from './roads.js'
import { suitable, localPlant } from './habitat.js'

// Retain the old downtown plan. Outside it, leave space between settlements
// instead of stretching the palace or scattering houses across every field.
const edge = 16
export function centre() {
  const lots =
    bounds.r > edge ? plots.filter(({ x, r }) => Math.max(Math.abs(x), Math.abs(r)) <= edge) : plots
  const radius = Math.min(edge, bounds.r)
  return { x: radius, r: radius, plots: lots, extended: bounds.r > radius }
}

// Flood inwards from both public streets. A parent chain is a route home
// across legal slopes, even when a cove, an edited hill or the palace wings
// interrupt a straight road. Only the few chosen routes will be built.
function approaches(m) {
  const open = new Map()
  const queue = []
  for (const { x, r } of plots) {
    const key = x + ',' + r
    if (Math.abs(r) < 3 || (m[key] && m[key].t !== 'lane') || peak(x, r)) continue
    if (m[x - 1 + ',' + r]?.t === 'palace' || m[x + 1 + ',' + r]?.t === 'palace') continue
    const p = { x, r }
    if (Math.abs(r) === 3 && grade(x, r) === 0) queue.push(p)
    else open.set(key, p)
  }
  for (const p of queue)
    for (const [dx, dr] of directions) {
      const x = p.x + dx,
        r = p.r + dr,
        key = x + ',' + r
      const next = open.get(key)
      if (!next || !roadLink(x, r, p.x, p.r)) continue
      next.prev = p
      open.delete(key)
      queue.push(next)
    }
  return queue
}

export function outskirts(m, put, rand, style) {
  const { kind } = land
  const river = hasRiver(),
    hills = mountainous(),
    fields = kind === 3 || style === 'hamlet',
    port = river && (kind === PORT || style === 'wharf'),
    wet = kind === 2 || kind === MARSH,
    garden = style === 'garden'
  const int = (n) => Math.floor(rand() * n)
  const routes = approaches(m)
  const empty = (x, r) =>
    !m[x + ',' + r] && m[x - 1 + ',' + r]?.t !== 'palace' && m[x + 1 + ',' + r]?.t !== 'palace'
  const place = (x, r, t, detail) => {
    if (empty(x, r)) put(x, r, t, detail)
  }
  function pave(x, r) {
    const look =
      grade(x, r) > 0.5 && hills
        ? 8
        : (wet || port) && Math.abs(r) <= 5
          ? 5
          : fields || Math.abs(r) > 15
            ? 3
            : garden
              ? 4
              : style === 'market' && Math.abs(r) <= 8
                ? 7
                : 1
    place(x, r, 'lane', { look })
  }
  const townSide = int(2) ? 1 : -1
  const wards = []
  for (const bank of [-1, 1])
    for (const side of [-1, 1]) {
      // Continue a road from the old town and open a second entrance further
      // along the bank. Keep their destinations apart, on usable headlands.
      const outerX = edge + 2 + int(3),
        outerR = 13 + int(7),
        innerX = 5 + int(7),
        innerR = 18 + int(4)
      let village,
        outer,
        villageCost = Infinity,
        outerCost = Infinity
      for (const p of routes) {
        const x = p.x * side,
          r = p.r * bank
        if (r < 9 || x < 3 || x > 21) continue
        const margin = Math.max(0, r + 2 - extent(p.x, bank))
        if (x > edge) {
          const cost = Math.abs(x - outerX) + Math.abs(r - outerR) + margin
          if (cost < outerCost) {
            outer = p
            outerCost = cost
          }
        } else if (x <= 13 && r > edge) {
          const cost = Math.abs(x - innerX) + Math.abs(r - innerR) + margin
          if (cost < villageCost) {
            village = p
            villageCost = cost
          }
        }
      }
      // A distant hamlet can share a road with a neighbouring ward. Reserve
      // all these paths before any compound can occupy a shared approach.
      for (let p = village; p; p = p.prev) pave(p.x, p.r)
      const turn = 6 + int(5)
      let street = outer
      while (street?.prev && Math.abs(street.r) > turn) {
        pave(street.x, street.r)
        street = street.prev
      }
      let start = street
      if (street) {
        // Step sideways at the market before descending to the waterfront.
        // A blocked turn falls back to the surveyed route.
        const shift = int(3)
        for (let i = 0; i < shift; i++) {
          const next = routes.find((q) => q.x === start.x + side && q.r === start.r)
          if (!next || !roadLink(start.x, start.r, next.x, next.r)) break
          pave(start.x, start.r)
          start = next
        }
        while (start.prev) {
          pave(start.x, start.r)
          start = start.prev
        }
        pave(start.x, start.r)
      }
      wards.push({ bank, side, outer, village, street, start })
    }
  for (const { bank, side, outer, village, street, start } of wards) {
    const busy = side * bank === townSide
    const shade = (fields ? ['ochre', 'jade'] : ['ink', 'jade', 'ochre'])[int(fields ? 2 : 3)]
    if (street) {
      const { x, r } = street
      const quay = river
        ? port || busy
          ? ['dock', 'dock', 'fish', 'granary']
          : ['tea', 'willow', 'fishing', 'gallery']
        : ['inn', 'post', 'tea', 'home']
      for (const [i, dx] of [-2, -1, 1, 2].entries()) {
        const u = start.x + dx * side
        place(u, bank * 3, quay[i])
        if (m[u + ',' + bank * 3]?.t === 'dock') place(u, bank, 'pier', { level: i === 0 ? 1 : 0 })
        if (i !== 1) place(u, bank * 4, i === 0 ? 'home' : port ? 'dye' : localPlant(u, bank * 4))
        if (!river && i !== 1) place(u, bank, i === 0 ? 'herbs' : i === 2 ? 'home' : 'elm')
      }
      // The cross lane runs toward the town. Goods sit along the lane,
      // workshops and attached houses one plot back from the corner.
      const shops = garden
        ? ['academy', 'library', 'florist', 'tea']
        : port
          ? ['granary', 'dye', 'silk', 'silk']
          : fields
            ? ['granary', 'home', 'home', 'windmill']
            : hills
              ? ['post', 'inn', 'herbs', 'tea']
              : busy
                ? ['fruit', 'bun', 'stage', 'wine']
                : ['silk', 'silk', 'dye', 'inn']
      for (let i = 1; i <= 7; i++) {
        const u = x - side * i
        if (Math.abs(r) > extent(u, bank) || peak(u, r) || !roadLink(u, r, u + side, r)) break
        if (!empty(u, r)) break
        pave(u, r)
        if (!m[u + ',' + r]) break
        place(u, r - bank, shops[i - 1] ?? localPlant(u, r - bank))
        if (i < 4) place(u, r + bank, 'home', { shade, level: busy && !fields ? 2 : 1 })
      }
      for (const j of [-2, -1, 0, 1, 2]) {
        const u = (j <= 0 ? start.x : x) + side,
          v = r + j * bank
        place(u, v, j === 0 ? 'court' : j === 1 ? 'tea' : localPlant(u, v))
      }
    }

    // Rows of crops or a tree belt sit behind the houses. At high elevations
    // a mountain inn or a monastery replaces the farm and its threshing floor.
    for (const p of [outer, village]) {
      if (!p) continue
      const { x, r } = p
      const high = hills && grade(x, r) >= 1.5
      const crop = ['rice', 'hedge'].find((t) => suitable(t, x, r))
      const farm = !high && crop && (fields || (!garden && (p === village || wet)))
      const shrine = high && !busy
      const inn = !farm && !shrine && (high || (busy && !garden))
      const school = !farm && !inn && !shrine && (garden || kind === CAPITAL || bank < 0)
      const go = int(2) ? 1 : -1
      const at = (u, v, t, detail) => place(x + go * u, r + bank * v, t, detail)
      at(0, 1, shrine ? 'temple' : inn ? 'post' : farm ? 'granary' : school ? 'academy' : 'shrine')
      at(-1, 1, shrine ? 'pine' : school ? 'library' : inn ? 'inn' : 'court')
      at(1, 1, high ? 'pine' : farm && busy ? 'windmill' : localPlant(x + go, r + bank))
      for (const i of [0, -1, -2]) {
        if (shrine || ((inn || school) && i === 0)) at(-1, i, localPlant(x - go, r + i * bank))
        else at(-1, i, high && kind !== SNOW ? 'lodge' : 'home', { shade })
        if (i === -1) at(1, i, shrine || school ? 'pavilion' : inn ? 'tea' : 'home')
        else if (!school || i === 0) at(1, i, localPlant(x + go, r + i * bank))
      }
      const breadth = 2 + int(2)
      for (let u = 2; u <= breadth + 1; u++)
        for (let v = -1; v <= 1; v++) {
          const depth = farm ? v : v + u - 2
          const a = x + go * u,
            b = r + bank * depth
          if (!farm && rand() < 0.28) continue
          at(u, depth, farm ? crop : localPlant(a, b))
        }
    }
  }
}
