import { venues } from './residents.js'
import { id, zAt, buildingGrade } from './world.js'
import { land, bounds, crossings, hasRiver } from './land.js'
import { locate, walkingHeight } from './events.js'
import { roadLink } from './roads.js'
import { bridgeHalfWidth } from './terrain.js'

// Give one participant per trade a stretch of public street beside a real
// shop. Other residents continue to use the bridge and cross-town routes.
const entrance = (route) => route[0].v.join(',')
export function workplaces(m, streets, roles) {
  const stops = new Map(),
    assignments = new Map()
  const landing = hasRiver() ? bridgeHalfWidth() + 0.2 : 0.72
  for (const route of streets)
    for (const { cell, d } of route) {
      // Waypoints on stair flights and the quay have no landing.
      if (!cell) continue
      const key = id(...cell)
      if (m[key]?.t === 'lane') stops.set(key, { route, d })
    }
  // Only assign trades that can work from the streetside.
  const local = [
    'teaMaster',
    'baker',
    'weaver',
    'potter',
    'carpenter',
    'doctor',
    'juggler',
    'teller',
    'watchman',
    'florist',
    'scholar',
    'musician',
  ]
  const sites = Object.values(m).sort((a, b) => Math.abs(a.r) - Math.abs(b.r))
  const used = new Set(),
    entrances = new Set()
  for (const job of local) {
    const index = roles.indexOf(job)
    if (index < 0) continue
    for (const p of sites) {
      if (!venues[job].includes(p.t)) continue
      let spot
      if (Math.abs(p.r) === 3 && buildingGrade(p) < 0.025) {
        const key = id(p.x, Math.sign(p.r) * 2)
        // Keep working and waiting spots off the landing, even on oblique bridges.
        if (used.has(key) || crossings.some((c) => Math.abs(c.x - Math.sign(p.r) * c.slant - p.x) < landing))
          continue
        const dir = p.x < 0 ? 1 : -1
        spot = { key, bank: Math.sign(p.r), start: p.x + dir * 1.68, dir: -dir, d: 1.68 }
      } else {
        for (const [dx, dr] of [
          [0, -Math.sign(p.r)],
          [-1, 0],
          [1, 0],
          [0, Math.sign(p.r)],
        ]) {
          const key = id(p.x + dx, p.r + dr)
          if (
            stops.has(key) &&
            !used.has(key) &&
            !entrances.has(entrance(stops.get(key).route)) &&
            roadLink(p.x, p.r, p.x + dx, p.r + dr)
          ) {
            spot = { key, ...stops.get(key) }
            break
          }
        }
      }
      if (!spot) continue
      used.add(spot.key)
      if (spot.route) entrances.add(entrance(spot.route))
      assignments.set(index, { ...spot, site: p })
      break
    }
  }
  return assignments
}

// Travel at constant speed, then pause for a service or performance.
export function visit(spot, time, speed, phase, twoWay = false) {
  const setback = twoWay && spot.route ? Math.min(0.46, spot.d * 0.5) : 0
  const stretch = Math.min(spot.d - setback, 1.9)
  const span = stretch / speed
  const t = (time + phase) % (span * 2 + 3.2)
  const returning = t > span + 3.2,
    still = t >= span && !returning
  const traveled = returning ? (span * 2 + 3.2 - t) * speed : Math.min(stretch, t * speed)
  // Slip to the return lane while standing at the shop, easing back
  // to the middle near the other end of the short walk.
  const side = twoWay ? Math.max(-1, Math.min(1, (span + 2.65 - t) * 2)) * Math.min(1, traveled * 5) : 1
  if (spot.bank) {
    const x = spot.start + traveled * spot.dir,
      r = spot.bank * 2.1 + 0.16 * (twoWay ? side * spot.dir : spot.bank)
    const facing =
      (spot.dir * (returning ? -1 : 1) > 0 ? 0 : Math.PI) -
      Math.atan((zAt(x + 0.01, r) - zAt(x - 0.01, r)) / 0.02)
    return { x, y: 0.019, z: zAt(x, r), angle: still ? spot.bank * 1.12 : facing, still }
  }
  const { route, d } = spot
  const dist = Math.min(d, Math.max(0, d - stretch + traveled))
  const pt = locate(route, dist)
  if (twoWay) pt.axis = { x: pt.x, z: pt.z, angle: pt.angle }
  pt.x += Math.sin(pt.angle) * 0.124 * side
  pt.z += Math.cos(pt.angle) * 0.124 * side
  pt.y = walkingHeight(route, pt.x, pt.z, pt.y)
  pt.angle += returning ? Math.PI : still ? -0.65 : 0
  pt.still = still
  return pt
}

// A tree of streets should not be counted once for every leaf. Each
// entrance has its own budget and a shopkeeper uses one of those places.
function branches(streets) {
  const groups = new Map()
  for (const route of streets) {
    const key = entrance(route)
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key).push(route)
  }
  for (const paths of groups.values()) paths.sort((a, b) => b.at(-1).d - a.at(-1).d)
  return groups
}

export const maxWalkers = 88
export function streetCapacity(population, streets, level = 1) {
  // Two public avenues, limited crossings and only the connected side roads.
  let extra = 0
  for (const paths of branches(streets).values()) extra += Math.min(3, paths[0].at(-1).d * 0.56)
  return Math.min(
    land.city ? maxWalkers : 70,
    Math.ceil(population * 0.29 * (1 + 0.045 * (level - 1))),
    Math.floor(bounds.x * 3.54 + crossings.length * 2 + extra + (land.city === 'linan' ? 6 : 0)),
  )
}

// Fill both directions first, then interleave the second walkers on busy
// streets. Offset the return stream so the two sides don't march in pairs.
export const bridgePhases = [0, 0.209, 0.547, 0.802, 0.102, 0.369, 0.645, 0.928]
export function streetTraffic(people, streets, work) {
  const groups = branches(streets)
  const occupied = new Set([...work.values()].filter((s) => s.route).map((s) => entrance(s.route)))
  const places = []
  for (let pass = 0; pass < 3; pass++) {
    for (const [key, paths] of groups) {
      if (occupied.has(key) && pass !== 1) continue
      const route = paths[pass % paths.length]
      if (route.at(-1).d > pass * 2.6) places.push({ route, pass })
    }
  }
  let lakeside = 0,
    next = 0,
    crossing = 0,
    avenue = 0
  const slots = Math.min(
    hasRiver() ? bridgePhases.length : 2 * crossings.length,
    Math.ceil(people.length * 0.2),
  )
  for (const [i, p] of people.entries()) {
    p.workplace = work.get(i)
    p.route = undefined
    p.crossing = undefined
    p.dyke = undefined
    p.avenue = undefined
    let assignment
    if (p.workplace) {
      // The stop can stay in place while a demolished lane moves its approach.
      const path = p.workplace.route?.map(({ cell }) => cell?.join(',')).join('/') ?? ''
      assignment = 'shop/' + p.workplace.key + '/' + path
    } else if (
      land.city === 'linan' &&
      land.size >= 2 &&
      lakeside < 6 &&
      i % 4 === 1 &&
      !['lady', 'porter', 'fan'].includes(p.job)
    ) {
      p.dyke = lakeside++
      assignment = 'dyke/' + p.dyke
    } else if (
      (i % 5 === 2 || i % 5 === 4 || (i > 1 && i % 5 === 1)) &&
      next < places.length &&
      !['lady', 'porter'].includes(p.job)
    ) {
      const { route, pass } = places[next++]
      p.route = route
      p.phase = (0.23 + pass * 0.67) * route.at(-1).d
      assignment = 'street/' + route.map((a) => a.v.join(',')).join('/') + '/' + pass
    } else if (
      crossing < slots &&
      (i % 4 === 0 || i % 5 === 3) &&
      !['lady', 'porter', 'fan'].includes(p.job)
    ) {
      p.crossing = crossing++
      assignment = 'crossing/' + p.crossing
    } else {
      p.avenue = avenue++
      assignment = 'avenue/' + p.avenue
    }
    if (p.assignment !== assignment) p.motion = null
    p.assignment = assignment
  }
}
