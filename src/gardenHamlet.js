import { field, grade, hash, land, SNOW } from './land.js'
import { suitable } from './habitat.js'
import { reachableLanes, roadLink, roadLot } from './roads.js'
import { id, occupant } from './world.js'

// A few neighbouring families share a well or a workshop. Reserve the
// frontage for doors, and plant small contiguous strips behind the yards.
// The caller supplies a newly generated town, never a saved or edited map.
export function gardenHamlet(m, seed, style) {
  const native = land.kind === 3
  const villages = style === 'hamlet' || !style || style === 'native'
  const rear = villages ? 5 : 8
  const empty = (x, r) => Math.abs(r) >= 4 && roadLot(x, r) && !occupant(m, x, r)
  const spots = []
  for (const { x, r } of reachableLanes(m)) {
    if (Math.abs(r) < rear || (r < 0 && Math.abs(x) < 4) || m[id(x, r)].t !== 'lane') continue
    for (const side of [-1, 1]) {
      // A short bend in a dirt lane follows a contour of the hillside.
      // Avoid turning a broad stretch of planted rice into a bare road.
      const plots = []
      for (let i = 0; i < 4; i++) {
        const u = x + side * i
        if (i && (!empty(u, r) || !roadLink(u, r, u - side, r) || field(u, r))) break
        for (const bank of [-1, 1]) {
          const v = r + bank
          if (empty(u, v) && roadLink(u, v, u, r) && !field(u, v))
            plots.push({ x: u, r: v, bank, i })
        }
      }
      if (plots.length < 3) continue
      const score =
        hash(x + seed * 3, r * 7 + side) * 3 + plots.length + (field(x, r + 2) || field(x, r - 2) ? 1 : 0)
      spots.push({ x, r, side, plots, score })
    }
  }
  const settled = []
  const services = ['well', 'oilPress', 'silkworm', 'granary', 'joiner', 'shrine']
  const limit = villages ? 13 : 7
  for (const spot of spots.sort((a, b) => b.score - a.score)) {
    const { x, r, side, plots } = spot
    if (settled.some((p) => Math.abs(p.x - x) < 8 && Math.abs(p.r - r) < 5)) continue
    const span = plots.at(-1).i
    if (plots.some((p) => !empty(p.x, p.r))) continue
    let blocked = false
    for (let i = 1; i <= span; i++) if (!empty(x + i * side, r)) blocked = true
    if (blocked) continue
    const number = settled.length
    settled.push(spot)
    for (let i = 1; i <= span; i++) {
      const u = x + i * side
      m[id(u, r)] = { t: 'lane', x: u, r, look: !native && grade(u, r) > 0.65 ? 8 : 3 }
    }
    const service = services[number % services.length]
    const look = Math.floor(hash(seed - x, r) * 3)
    for (const [j, p] of plots.entries()) {
      const { x: u, r: v, bank, i } = p
      const workshop = service === 'silkworm' && (land.kind === SNOW || grade(u, v) > 0.7) ? 'well' : service
      // Break up long blocks with a workshop, a change of roof, or a garden.
      const t = j === 1 ? workshop : j === 5 ? 'court' : 'home'
      const lot = { x: u, r: v, t, look: (look + i + (bank > 0 ? 1 : 0)) % 3 }
      if (t === 'home' && i === 2) lot.shade = bank < 0 ? 'ink' : 'ochre'
      m[id(u, v)] = lot
      const y = v + bank
      if (!empty(u, y) || !roadLink(u, v, u, y) || field(u, y)) continue
      const crop = (i === 0 ? ['peach', 'bamboo', 'pine'] : ['rice', 'hedge']).find((t) => suitable(t, u, y))
      if (crop) m[id(u, y)] = { x: u, r: y, t: crop, look: (number + (bank > 0 ? 1 : 0)) % 3 }
    }
    if (settled.length === limit) break
  }
}
