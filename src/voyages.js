import { bend, bounds, hasRiver, PORT, MARSH } from './land.js'
import { banks, fairway, openEstuary } from './qiantang.js'

// Each hull is reused only after its stern and wake have cleared the water.
// Slots 0..5 are ferries, the remaining three are coastal junks.
export const ferries = 6,
  fleetSize = ferries + 3
const smooth = (x, a, b) => {
  const u = Math.max(0, Math.min(1, (x - a) / (b - a)))
  return u * u * (3 - 2 * u)
}
const sign = (rng) => (rng() < 0.5 ? -1 : 1)

// Two shipping lanes through the fixed 50-tile Qiantang. Average over
// the length of the vessel so small bends in the bank don't jerk the bow.
// Distances follow the curve, including a run-out for the full wake.
const lanes = new Map()
function passage(side) {
  if (lanes.has(side)) return lanes.get(side)
  const middle = (x) =>
    (fairway(x - 3, 0) +
      2 * fairway(x - 1.5, 0) +
      3 * fairway(x, 0) +
      2 * fairway(x + 1.5, 0) +
      fairway(x + 3, 0)) /
    9
  const points = []
  let length = 0
  for (let x = -19; x <= 36; x += 0.25) {
    const [a, b] = banks(x)
    const slope = middle(x + 0.5) - middle(x - 0.5)
    // Leave room on the outside of both lanes for the long sculls.
    // Bias the curve away from the headland and the inner sand spit.
    const wide = smooth(x, -6, -1)
    const gap = (0.59 + 0.14 * wide) * Math.hypot(1, slope) + 0.13 * wide * Math.max(0, b - a - 4.5)
    const bias = 0.75 * smooth(-x, 10, 15) - 0.135 * Math.exp(-((x + 6) ** 2) / 8)
    const z = middle(x) + bias + side * gap
    const last = points.at(-1)
    if (last) length += Math.hypot(x - last.x, z - last.z)
    points.push({ x, z, length })
  }
  const lane = { points, span: length / 2 }
  lanes.set(side, lane)
  return lane
}

function station(points, d) {
  let low = 0,
    high = points.length - 1
  while (high - low > 1) {
    const mid = (low + high) >> 1
    if (points[mid].length < d) low = mid
    else high = mid
  }
  const a = points[low],
    b = points[high]
  const t = (d - a.length) / (b.length - a.length)
  return [a.x + t * (b.x - a.x), a.z + t * (b.z - a.z)]
}

function steer(v) {
  const { points, span } = passage(v.side)
  const d = span + v.dir * v.u
  const [x, z] = station(points, d)
  const [bowX, bowZ] = station(points, d + 1.52 * v.dir)
  const [sternX, sternZ] = station(points, d - 1.52 * v.dir)
  v.x = x
  v.z = z
  v.yaw = (v.dir === 1 ? 0 : Math.PI) - Math.atan((bowZ - sternZ) / (bowX - sternX))
  // Project a point astern into hull-local coordinates. The first
  // 1.41 tiles run under the hull before the wake shader curves away.
  const [u, w] = station(points, d - 5.3 * v.dir)
  v.wakeCurve = ((u - x) * Math.sin(v.yaw) + (w - z) * Math.cos(v.yaw)) / (5.3 - 1.41) ** 2
}

export class Voyages {
  constructor(spec, rng = Math.random) {
    this.rng = rng
    this.enabled = hasRiver(spec)
    this.span = bounds.width / 2 + 1.35
    // At the port the quay extends farther into the outer water.
    // Marsh islands can reach the very edge, so only send shallow ferries.
    this.port = spec.kind === PORT
    this.estuary = openEstuary(spec)
    this.routeTypes = spec.kind === MARSH ? 1 : 2
    this.coast = bounds.r + (this.port ? 2.36 : 2.035)
    this.demand = (spec.kind === PORT ? 1.32 : spec.kind === MARSH ? 0.83 : 1) * (1 + (spec.size || 0) * 0.18)
    this.runs = []
    this.due = [0, 0]
  }
  get estuary() {
    return this.tidal
  }
  set estuary(open) {
    if (this.tidal === open) return
    this.tidal = open
    if (this.last === undefined) return
    // An earthwork can close or reopen the shipping channel mid-voyage.
    // Hold the displaced fleet for undo. Never move a cargo hull onto
    // the offshore track or interrupt a ferry in the town.
    const resume = this.moored
    this.moored = { runs: this.runs.filter((v) => v.big), due: this.due[1] }
    this.runs = this.runs.filter((v) => !v.big)
    if (resume) this.runs.push(...resume.runs)
    this.due[1] = resume?.due ?? 0
  }
  departure(big) {
    // Leave irregular stretches of quiet water between small groups.
    const r = this.rng()
    if (big && this.estuary) return 79 + 33 * r
    return big ? 27 + 43 * r : r < 0.18 ? 6 + 18 * r : r > 0.83 ? 26 + 69 * (r - 0.83) : 7 + 18 * r
  }
  launch(big, u, preferred) {
    const pool = []
    for (let i = big ? ferries : 0; i < (big ? fleetSize : ferries); i++) {
      if (!this.runs.some((v) => v.slot === i)) pool.push(i)
    }
    if (!pool.length) return false
    const rng = this.rng,
      cargo = big && this.estuary,
      gap = cargo ? 8.4 : big ? 3.3 : 2.15
    let side = preferred ?? sign(rng)
    const span = (s) => (cargo ? passage(s).span : this.span)
    const blocked = (s) => this.runs.some((v) => v.big === big && v.side === s && v.u - (u ?? -span(s)) < gap)
    if (blocked(side)) side = -side
    if (blocked(side)) return false
    const previous = this.runs.find((v) => v.big === big && v.side === side)
    const dir = big && !cargo ? (previous?.dir ?? (this.port ? -side : sign(rng))) : side
    const speed = cargo
      ? 0.32 + 0.022 * dir + rng() * 0.074
      : big
        ? 0.32 + rng() * 0.17
        : 0.262 + rng() * 0.157
    this.runs.push({
      big,
      slot: pool[Math.floor(rng() * pool.length)],
      side,
      dir,
      speed,
      u: u ?? -span(side),
      span: span(side),
      gap,
      offset: cargo ? 0 : (rng() - 0.5) * (big ? (this.port ? 0.04 : 0.21) : 0.12),
      phase: rng() * Math.PI * 2,
      stroke: rng() * 9,
    })
    return true
  }
  start(activity) {
    for (let i = 0; i < this.routeTypes; i++) {
      const big = i === 1
      if (big && this.estuary) {
        // Spread the opening scene along the visible reach. Adjacent
        // ships head in opposite directions, each on its own side.
        const count = Math.round((1.85 + this.rng() * 1.3) * activity)
        const dir = sign(this.rng)
        const order = count === 2 ? sign(this.rng) : 1
        for (let j = 0; j < count; j++) {
          const side = j % 2 ? -dir : dir
          const position = 1 - (2 * (j + 0.2 + this.rng() * 0.6)) / count
          this.launch(true, side * dir * order * 22 * position, side)
        }
        this.due[i] = this.departure(big) * (0.2 + 0.75 * this.rng())
        continue
      }
      const count = Math.max(
        big ? 0 : 1,
        Math.round((big ? 0.5 + this.rng() * 1.5 : 1.8 + this.rng() * 2.6) * this.demand * activity),
      )
      const end = this.span - 2.1
      for (let j = 0; j < count; j++) {
        this.launch(big, end * (1 - (2 * (j + 0.15 + this.rng() * 0.7)) / count))
      }
      this.due[+big] = this.departure(big) * (0.2 + 0.75 * this.rng())
    }
  }
  advance(dt, activity) {
    // In each lane older runs are always ahead. Approach a slower boat
    // gradually, keeping room for both hulls, the paddle and the wake.
    for (let i = 0; i < this.runs.length; i++) {
      const v = this.runs[i]
      let travel = dt * v.speed
      for (let j = i - 1; j >= 0; j--) {
        const lead = this.runs[j]
        if (lead.side !== v.side || lead.big !== v.big) continue
        travel = Math.min(travel, Math.max(0, lead.u - v.u - v.gap) * dt)
        break
      }
      v.u += travel
      v.motionSpeed = travel / dt
      v.stroke += travel / (v.big ? 0.4 : 0.335)
    }
    for (let i = this.runs.length - 1; i >= 0; i--)
      if (this.runs[i].u >= this.runs[i].span) this.runs.splice(i, 1)
    for (let i = 0; i < this.routeTypes; i++) {
      this.due[i] -= dt * this.demand * activity
      if (this.due[i] <= 0) this.due[i] = this.launch(!!i) ? this.departure(!!i) : 2 + this.rng() * 4
    }
  }
  update(time, night, weather, show) {
    if (!this.enabled) return this.runs
    const activity = (night ? 0.61 : 1) * (weather === 'rain' ? 0.74 : weather === 'snow' ? 0.57 : 1)
    if (this.last === undefined || time < this.last) {
      this.runs.length = 0
      this.moored = null
      this.start(activity)
    } else {
      // Game time stops during pause. Bound integration steps for coarse ticks.
      let dt = time - this.last
      while (dt > 0) {
        const step = Math.min(dt, 0.25)
        this.advance(step, activity)
        dt -= step
      }
    }
    this.last = time
    for (const v of this.runs) {
      if (v.big && this.estuary) {
        steer(v)
        continue
      }
      const x = v.dir * v.u
      v.x = x
      let slope
      if (v.big) {
        // Tall masts stay outside the two banks and away from the bridges.
        const t = x * 0.36 + v.phase
        const amplitude = this.port ? 0.024 : 0.092
        v.z = v.side * (this.coast + v.offset + amplitude * Math.sin(t))
        slope = v.side * 0.36 * amplitude * Math.cos(t)
      } else {
        const wide =
          show?.id === 'dragon'
            ? (1 - smooth(Math.abs(x - show.position[0]), 2.4, 4)) *
              smooth(Math.min(time - show.start, show.end - time), 0, 0.57)
            : 0
        const lane = 0.414 + v.offset + 0.023 * Math.sin(0.53 * x + v.phase)
        v.z = bend(x) + v.side * (lane + (0.613 - lane) * wide)
        slope = (bend(x + 0.01) - bend(x - 0.01)) / 0.02
      }
      v.yaw = (v.dir === 1 ? 0 : Math.PI) - Math.atan(slope)
    }
    return this.runs
  }
}
