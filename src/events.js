import { Tales } from './tales.js'
import { climateFor } from './climate.js'
import { id, zAt, footprint, occupant, random, clamp } from './world.js'
import { land, bounds, crossings, hasRiver, raised } from './land.js'
import {
  frontRow,
  reachableLanes,
  roadConnection,
  roadHeight,
  roadLot,
  roadSurface,
  stairStart,
} from './roads.js'
import { bridgePoint } from './terrain.js'

// Share a surface cache among branches of the same street network. The
// cache leaves with its routes on a town or terrain change.
const surfaces = new WeakMap()
export function walkingHeight(route, x, z, fallback) {
  return surfaces.get(route)?.(x, z, fallback) ?? fallback
}

// Find a clear corridor on each side of a gate. Streets on the river are
// always public. Buildings, outcrops and side wings obstruct the procession.
function walk(m, start, finish) {
  const queue = [[start]],
    seen = new Set()
  while (queue.length) {
    const route = queue.shift(),
      [x, r] = route.at(-1),
      k = id(x, r)
    if (seen.has(k)) continue
    seen.add(k)
    const block = occupant(m, x, r)
    if (
      (Math.abs(r) !== 2 && !roadLot(x, r)) ||
      x < bounds.min ||
      x > bounds.max ||
      (block && !['lane', 'arch'].includes(block.t))
    )
      continue
    if (finish(x, r)) return route
    if (Math.abs(r) <= 2) continue
    for (const [i, j] of [
      [0, -Math.sign(r)],
      [1, 0],
      [-1, 0],
      [0, Math.sign(r)],
    ]) {
      if (roadConnection(m, x, r, x + i, r + j)) queue.push([...route, [x + i, r + j]])
    }
  }
}
// A climb is built into the lower plot, not halfway up the next lot.
// Keep a level approach and rise only along the stone treads.
function roadRise(m, a, b, put) {
  if (!a || !b) return
  const [x, r] = a,
    [u, v] = b,
    low = roadHeight(m, x, r),
    high = roadHeight(m, u, v)
  if (Math.abs(high - low) <= 0.025) return
  const start = stairStart(Math.abs(high - low))
  for (const t of low < high ? [start, 0.5] : [0.5, 1 - start]) {
    const h = t < 0.5 ? low : t > 0.5 ? high : Math.max(low, high)
    put([x + (u - x) * t, h + 0.042, zAt(x + (u - x) * t, r + (v - r) * t)])
  }
}
function waypoint(list, v, cell) {
  const last = list.at(-1)
  const d = last ? Math.hypot(...v.map((a, i) => a - last.v[i])) : 0
  if (!last || d > 0.001) list.push({ v, d: (last?.d || 0) + d, cell })
}
// Residents use the parts of newly paved streets reachable from a riverbank.
// Walk each contiguous stretch out and back, with heights interpolated on slopes.
export function streetRoutes(m) {
  const routes = []
  for (const node of reachableLanes(m)) {
    const { x, r, prev } = node
    const path = prev ? [...prev.path] : [{ v: [x, 0.024, zAt(x, Math.sign(r) * 2.1)], d: 0 }]
    if (prev) roadRise(m, [prev.x, prev.r], [x, r], (v) => waypoint(path, v))
    waypoint(path, [x, roadHeight(m, x, r) + 0.042, zAt(x, r)], [x, r])
    if (node.leaf) routes.push(path)
    else node.path = path
  }
  if (raised()) {
    const surface = roadSurface(m)
    for (const path of routes) surfaces.set(path, surface)
  }
  return routes
}
// After crossing the public right of way, continue into a connected
// street. Branches sharing an entrance count as one destination.
function tourDistrict(m, put, exit, bank, trip) {
  const edge = bounds.max - bounds.center - 0.6
  const offset = exit - bounds.center
  const preferred = (exit > 0 ? -1 : 1) * (trip % 2 ? -1 : 1)
  const dir = edge - preferred * offset >= 4.5 ? preferred : -preferred
  const reach = Math.min(edge - dir * offset, bounds.x * 0.93)
  const choices = new Map()
  for (const path of streetRoutes(m)) {
    const x = path[0].v[0],
      across = (x - exit) * dir
    // On inland maps the centre blocks lead back towards the crossing.
    if (
      Math.abs(path[0].v[2] - zAt(x, bank * 2.1)) > 0.01 ||
      Math.abs(path[1].v[2] - zAt(x, bank * 3)) > 0.01 ||
      across < -0.05 ||
      across > reach + 0.5
    )
      continue
    // For a winding street, turn on a full plot before the walk becomes
    // too long, never on an intermediate stair or in the middle of a slope.
    let last = path.length - 1
    while (last > 0 && (!path[last].cell || path[last].d > bounds.r * 1.45)) last--
    if (last < 1) continue
    const length = path[last].d
    if (length < 1.6 || across + length < reach * 0.75) continue
    if (!choices.has(x) || choices.get(x).at(-1).d < length) choices.set(x, path.slice(0, last + 1))
  }
  const streets = [...choices.values()].sort((a, b) => b.at(-1).d - a.at(-1).d)
  const route = streets.length ? streets[Math.floor(trip / 2) % streets.length] : null
  const end = route ? route[0].v[0] : exit + dir * reach
  alongStreet(put, exit, end, bank)
  if (route) for (const p of route) put(p.v, p.cell)
}
function alongStreet(put, from, to, bank) {
  const steps = Math.max(1, Math.ceil(Math.abs(to - from) * 4))
  for (let i = 1; i <= steps; i++) {
    const x = from + ((to - from) * i) / steps
    put([x, 0.025, zAt(x, bank * 2.1)])
  }
}
export function royalPath(m, trip = 0) {
  const all = Object.values(m)
  const clear = (p) => footprint(p).every(([x, r]) => roadLot(x, r))
  for (const p of all.filter((p) => p.t === 'palace' && clear(p))) {
    const s = Math.sign(p.r),
      landing = frontRow(p),
      exit = landing - s
    const gates = all.filter(
      (g) => g.t === 'gate' && Math.sign(g.r) === s && Math.abs(g.r) < Math.abs(landing),
    )
    for (let i = 0; i < gates.length; i++) {
      const g = gates[(trip + i) % gates.length]
      const back = g.r + s,
        front = g.r - s
      if (
        !clear(g) ||
        !roadConnection(m, p.x, landing, p.x, exit) ||
        !roadConnection(m, g.x, g.r, g.x, back) ||
        !roadConnection(m, g.x, g.r, g.x, front)
      )
        continue
      const from = exit === g.r && p.x === g.x ? [] : walk(m, [p.x, exit], (x, r) => x === g.x && r === back)
      const to = walk(m, [g.x, front], (_, r) => Math.abs(r) === 2)
      if (!from || !to) continue
      const list = [],
        put = (v, cell) => waypoint(list, v, cell)
      // The gate, terrace and first tread must occur in this order even
      // where a river bend compresses the distance between two rows.
      put([p.x, roadHeight(m, p.x, landing) + 0.03, zAt(p.x, landing - s * 0.426)], [p.x, landing])
      let prev = [p.x, landing]
      for (let [x, r] of [...from, [g.x, g.r], ...to]) {
        roadRise(m, prev, [x, r], put)
        put([x, roadHeight(m, x, r) + (m[id(x, r)]?.t === 'lane' ? 0.042 : 0.027), zAt(x, r)], [x, r])
        prev = [x, r]
      }
      const origin = to.at(-1)[0]
      // Alternate the nearest intersection with more distant north-south
      // streets, never inventing a second crossing on a river map.
      const passes = [...crossings].sort((a, b) => Math.abs(a.x - origin) - Math.abs(b.x - origin))
      const pass = passes[trip % passes.length]
      alongStreet(put, origin, pass.x - s * pass.slant, s)
      for (let i = 1; i <= 32; i++) put(bridgePoint(s < 0 ? i / 32 : 1 - i / 32, 0, pass))
      tourDistrict(m, put, pass.x + s * pass.slant, -s, trip)
      if (raised()) surfaces.set(list, roadSurface(m))
      return list
    }
  }
}
export function locate(route, distance) {
  const len = route.at(-1).d
  if (distance < 0 || distance > 2 * len) return null
  const back = distance > len,
    d = back ? len * 2 - distance : distance
  let lo = 1,
    hi = route.length - 1
  while (lo < hi) {
    const mid = (lo + hi) >>> 1
    if (route[mid].d < d) lo = mid + 1
    else hi = mid
  }
  const a = route[lo - 1],
    b = route[lo]
  const u = (d - a.d) / (b.d - a.d)
  const [x, y, z] = a.v.map((v, i) => v + u * (b.v[i] - v))
  return {
    x,
    y: walkingHeight(route, x, z, y),
    z,
    angle: Math.atan2(a.v[2] - b.v[2], b.v[0] - a.v[0]) + (back ? Math.PI : 0),
  }
}
export class Events {
  constructor(rng = Math.random) {
    this.rng = rng
    this.clock = 0
    this.next = 24 + rng() * 29
    this.lightStart = Infinity
    this.mode = 0
    this.tales = new Tales(rng)
  }
  set(m, mode, climate = climateFor(land.kind)) {
    if (this.spec !== land) {
      this.travel = null
      this.trip = 0
      this.m = null
      this.spec = land
    }
    this.tales.set(m, mode, climate, this.clock)
    if (m !== this.m) {
      // New roads and gates are options for the next outing. Keep the
      // procession on its current route unless the player changes that corridor.
      const interrupted =
        this.travel != null &&
        this.path.some(({ cell }) => cell && occupant(m, ...cell)?.t !== occupant(this.m, ...cell)?.t)
      if (interrupted) {
        this.travel = null
        this.next = this.clock + 24
      }
      if (this.travel == null) this.path = royalPath(m, this.trip) ?? null
      else if (raised()) surfaces.set(this.path, roadSurface(m))
      this.m = m
    }
    if (mode !== this.mode) {
      this.mode = mode
      this.lightStart = mode === 2 ? this.clock + 1.2 : Infinity
      this.batch = null
    }
  }
  // Reserve one seasonal encounter per festival window. A change of
  // weather or a single edit may open a site but must not requeue it.
  setFestival(f, fresh = false) {
    if (fresh || f !== this.festival) {
      this.festival = f
      this.tales.preferred = f && f.tale !== this.tales.active?.id ? f.tale : null
    }
    this.tales.tryPreferred(this.clock, this.travel != null)
  }
  begin() {
    if (!this.path) return '请在皇宫与主街之间设城门，留出通路，遇坡铺路接阶'
    if (this.travel != null) return '仪仗已在途中'
    if (this.tales.active?.street) this.tales.active = null
    this.travel = 0
    return hasRiver() ? '御驾出宫 · 仪仗将过桥' : '御驾出宫 · 仪仗将穿过长街'
  }
  update(t) {
    const dt = t - this.clock
    this.clock = t
    let message
    if (this.path && this.travel == null && t >= this.next && !this.tales.active?.street)
      message = this.begin()
    if (this.travel != null) {
      this.travel += dt * 0.52
      if (this.travel > this.path.at(-1).d * 2 + 2.62) {
        this.travel = null
        this.trip++
        this.path = royalPath(this.m, this.trip) ?? null
        this.next = t + 85 + this.rng() * 100
      }
    }
    if (t >= this.lightStart) {
      const r = random(Math.floor(this.rng() * 4294967295))
      const center = (r() - 0.5) * 6
      this.batch = Array.from({ length: 16 + Math.floor(11 * r()) }, () => ({
        x: center + (r() - 0.5) * 7.7,
        z: (r() - 0.5) * 4.2,
        depart: t + r() * 4,
        life: 10 + 5 * r(),
        size: 0.65 + r() * 0.68,
        wind: r() * 1.1 + 0.38,
      }))
      this.lightStart = t + 26 + 16 * this.rng()
    }
    this.lights = []
    for (let o of this.batch || []) {
      const u = (t - o.depart) / o.life
      if (u < 0 || u > 1) continue
      this.lights.push({
        x: o.x + o.wind * u + Math.sin(7 * u + o.x) * 0.23,
        z: o.z + 0.16 * Math.cos(u * 10 + o.x),
        u,
        y: 0.48 + u * 10.48,
        scale: o.size * clamp(Math.min(8 * u, 5 * (1 - u)), 0, 1),
      })
    }
    this.tales.update(t, this.travel != null)
    return message
  }
}
