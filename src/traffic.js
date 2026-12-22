import { dykeWalk, dykeDeck } from './causeway.js'
import { bounds, land, crossings, channels, hasRiver } from './land.js'
import { clamp, zAt } from './world.js'
import { bridgeHalfWidth, bridgePoint, spanPosition } from './terrain.js'
import { locate, walkingHeight } from './events.js'
import { bridgePhases, visit } from './workplaces.js'

// Clearance includes wide sleeves, bundles, parasols and carrying poles.
// The same centres are used for advancing the route and resolving contacts.
const sizes = {
  cat: 0.078,
  dog: 0.09,
  lady: 0.183,
  porter: 0.204,
  fan: 0.14,
  light: 0.123,
  child: 0.11,
  youngster: 0.068,
  herbalist: 0.12,
  farmer: 0.12,
  traveller: 0.108,
  scholar: 0.126,
  clerk: 0.134,
  carpenter: 0.13,
  teaMaster: 0.143,
  baker: 0.132,
  florist: 0.135,
  angler: 0.125,
  watchman: 0.118,
  weaver: 0.141,
  teller: 0.138,
  doctor: 0.13,
  musician: 0.128,
  potter: 0.125,
  pinwheel: 0.126,
}
export function clearance(p) {
  return Math.max(
    0.071,
    (p.rainCover ? 0.156 : p.life?.cargo ? 0.12 : (sizes[p.job] ?? 0.091)) * (p.body?.scale.x ?? 1),
  )
}
const bankZ = (x, s) => zAt(x, 2.1 * s)
function avenue(x, s, dir, offset) {
  const tangent = Math.atan2(bankZ(x + 0.025, s) - bankZ(x - 0.025, s), 0.05)
  return { x, y: 0.023, z: bankZ(x, s) + offset, angle: (dir > 0 ? 0 : Math.PI) - tangent, bank: s }
}
const crossingLength = 4.2
function crossRoute(slot, time, bridge, prev) {
  const pass = crossings[slot % crossings.length]
  const length = crossingLength,
    approach = bridge ? 3.15 : 1.15
  const span = length + 2 * approach
  // The shared tempo keeps the distance between walkers steady on deck.
  const phase = bridge
    ? bridgePhases[slot % bridgePhases.length]
    : Math.floor(slot / crossings.length) * 0.5 + (slot % crossings.length) * 0.137
  const turn = (time * 0.268 + phase * 2 * span + approach - 1.15) % (span * 2)
  let back = turn > span
  let u = (back ? span * 2 - turn : turn) - approach
  let resume
  const direction = back ? -1 : 1
  if (bridge && !prev?.goal.pass) {
    const entered = back ? length - u : u
    if (entered >= -0.62 && entered <= length) {
      // With two per lane, leave a clear stretch behind the leader. Anyone
      // arriving too early continues along the bank instead of blocking it.
      const lane = bridge.lanes[direction]
      // Allow the approach when the leader will clear the exit first.
      const full = lane.length >= 2 && (entered >= 0 || lane.every((d) => d < length + entered + 0.12))
      if (full || lane.some((d) => Math.abs(d - entered) < 0.9) || (entered < 0 && bridge.royal)) {
        const gap = Math.max(0.52, -entered)
        const next = back ? approach + length + gap : 2 * span - approach + gap
        resume = time + (next - turn) / 0.268
        u = back ? length + gap : -gap
        back = !back
      } else if (entered >= 0) lane.push(entered)
    }
  }
  const side = (back ? -1 : 1) * (bridge ? bridgeHalfWidth() * 0.36 : 0.149)
  if (u < 0 || u > length) {
    const s = u < 0 ? -1 : 1,
      dir =
        Math.abs(pass.x - s * pass.slant - bounds.center) + approach + 0.18 >= bounds.max - bounds.center
          ? -s * Math.sign(pass.x)
          : slot % 2
            ? 1
            : -1
    const gap = Math.abs(u < 0 ? u : u - length)
    // Blend the wider bridge lanes into the quay, meeting at the turnaround.
    const offset = bridge ? side * Math.min(1, (approach - gap) / 0.72) : side
    const x = pass.x - s * pass.slant + dir * s * gap + offset
    const point = avenue(x, s, dir * (back ? -1 : 1), s * clamp(offset, -0.149, 0.149) * Math.min(1, gap * 3))
    if (u < 0 !== back) point.approach = gap
    if (resume != null) point.resume = resume
    return point
  }
  const t = u / length
  const [x, y, z] = bridgePoint(t, side, pass)
  const a = bridgePoint(t - 0.002, side, pass),
    b = bridgePoint(t + 0.002, side, pass)
  return { x, y, z, pass, direction, angle: Math.atan2(a[2] - b[2], b[0] - a[0]) + (back ? Math.PI : 0) }
}
// Small animals roam the same unobstructed lanes as residents. Integrate
// their rests into the path clock so they never jump forward after sniffing.
function roam(p, time) {
  const n = p.index,
    period = 7.8 + n * 0.63,
    rest = p.job === 'cat' ? 2.3 : 1.6
  const t = time + n * 1.77,
    phase = t % period
  const walking = t - Math.floor(t / period) * rest - Math.max(0, phase - (period - rest))
  const edge = bounds.max - bounds.center - 0.28
  const u = (walking * p.pace + (1.07 + n * 0.685) * edge) % (4 * edge)
  const dir = u < 2 * edge ? 1 : -1
  const x = bounds.center + edge - Math.abs(u - 2 * edge)
  const q = avenue(x, n % 2 ? -1 : 1, dir, dir * (0.147 + 0.038 * Math.sin(walking * 0.95 + n)))
  q.still = phase >= period - rest
  // On the first frame, or after a long pause, each animal resumes at
  // the phase of its own walk instead of all six striking the same pose.
  q.step = (walking * p.pace * p.strideRate) / p.body.scale.x
  return q
}
function target(p, i, time, bridge) {
  if (p.pet) return roam(p, time)
  if (p.dyke != null) return dykeWalk(p.dyke, time)
  const speed = p.speed * (0.268 + (i % 9) * 0.016)

  if (p.life?.trip) return p.life.trip.walk(time, speed)
  if (p.workplace) {
    const point = visit(p.workplace, time, speed, i * 0.921, true)
    point.bank = p.workplace.bank
    return point
  }
  if (p.route) {
    // Turn just inside the branch, leaving the through lane clear.
    const end = p.route.at(-1).d,
      entry = Math.min(0.39, end * 0.4)
    const point = locate(p.route, entry + ((time * speed + p.phase) % (2 * (end - entry))))
    point.axis = { x: point.x, z: point.z, angle: point.angle }
    point.x += Math.sin(point.angle) * 0.14
    point.z += Math.cos(point.angle) * 0.14
    return point
  }
  if (p.crossing != null || (!p.assignment && i === 0))
    return crossRoute(p.crossing ?? 0, time, bridge, p.motion)
  const slot = p.avenue ?? i,
    s = slot % 2 ? 1 : -1
  const limit = bounds.max - bounds.center - 0.09,
    start = (0.13 + Math.floor(slot / 2) * 0.618033989 + (s > 0 ? 0.37 : 0)) % 1,
    f = (time * (0.235 + speed * 0.27) + start * 4 * limit) % (4 * limit),
    dir = f > 2 * limit ? -1 : 1
  const x = limit - Math.abs(2 * limit - f)
  return avenue(x + bounds.center, s, dir, 0.125 * dir * Math.min(1, (limit - Math.abs(x)) * 5))
}

function confine(q) {
  const { goal: g } = q
  if (g.bank) {
    const edge = bankZ(q.x, g.bank)
    const room = q.yielding || q.bypass ? 0.329 : 0.24
    q.z = clamp(q.z, edge - room, edge + room)
    q.x = clamp(q.x, bounds.min - 0.1, bounds.max + 0.1)
    q.y = channels(g.bank).some((u) => Math.abs(u - q.x) < 0.75) ? 0.038 : 0.023
  } else if (g.dyke) {
    const [x, y] = dykeDeck(q.z)
    q.x = clamp(q.x, x - 0.209, x + 0.209)
    q.y = y + 0.01
  } else if (g.pass) {
    // The foot of the bridge opens out into the whole street. Leave room
    // for someone stepping aside as the litter swings around the corner.
    const apron = q.yielding ? 0.062 : 0
    const t = clamp(spanPosition(q.x, q.z), -apron, 1 + apron)
    const [cx, y] = bridgePoint(t, 0, g.pass)
    const half = hasRiver() ? bridgeHalfWidth(t) : 0.49
    const max = q.yielding
      ? half - 0.168 + Math.max(0, Math.abs(t - 0.5) - 0.44) * 1.85
      : clamp(half - 0.11 - q.radius, 0.155, half - 0.218)
    q.x = clamp(q.x, cx - max, cx + max)
    q.z = bridgePoint(t, q.x - cx, g.pass)[2]
    q.y = y + 0.005
    q.t = t
  } else {
    // The guide follows the stair interpolation. Keep the body in the
    // unobstructed centre of a tile when passing railings and doorposts.
    const centre = q.yielding && g.axis ? g.axis : g
    const space = centre === g ? 0.157 : 0.316
    const dx = q.x - centre.x,
      dz = q.z - centre.z
    const len = Math.hypot(dx, dz)
    if (len > space) {
      q.x = centre.x + (dx * space) / len
      q.z = centre.z + (dz * space) / len
    }
    q.y = g.y
  }
}

function push(a, b, fixed) {
  const reach = a.radius + b.radius
  let dx = a.x - b.x,
    dz = a.z - b.z
  if (Math.abs(dx) >= reach || Math.abs(dz) >= reach || Math.abs(a.y - b.y) > 0.31) return false
  const dd = dx * dx + dz * dz
  if (dd >= reach * reach) return false
  const len = Math.sqrt(dd)
  if (len < 1e-7) {
    dx = 1
    dz = 0
  } else {
    dx /= len
    dz /= len
  }
  // In a narrow lane, slide to the chosen verge rather than letting
  // the moving procession push a walker lengthwise into the next person.
  if (fixed && a.yielding && a.goal.axis) {
    const axis = a.goal.axis
    dx += (a.goal.x - axis.x) * 2.5
    dz += (a.goal.z - axis.z) * 2.5
    const n = Math.hypot(dx, dz) || 1
    dx /= n
    dz /= n
  }
  // Give pedestrians on the ramp priority over through traffic.
  // With railings on both sides they have less room to sidestep.
  const diff = reach - len + 0.0003
  const share = fixed ? 1 : a.goal.pass && b.goal.bank ? 0.25 : b.goal.pass && a.goal.bank ? 0.75 : 0.5
  a.x += dx * diff * share
  a.z += dz * diff * share
  if (!fixed) {
    b.x -= dx * diff * (1 - share)
    b.z -= dz * diff * (1 - share)
  }
  return true
}
export function obstacles(wagon, party) {
  const out = []
  function along(o, from, to, radius) {
    const a = o.rotation.y,
      x = Math.cos(a),
      z = -Math.sin(a)
    for (let d = from; d <= to + 0.001; d += 0.1)
      out.push({ x: o.position.x + x * d, z: o.position.z + z * d, y: o.position.y, radius })
  }
  if (wagon.visible) {
    along(wagon, -0.13, 0.17, 0.195)
    along(wagon, 0.27, 0.67, 0.124)
    out[0].cart = true
  }
  if (party.visible)
    party.children.forEach((o) => {
      if (!o.visible) return
      if (o.userData?.seat) {
        const start = out.length
        along(o, -0.2, 0.2, 0.174)
        out[start + 2].royal = true
        // The four porters, including those on a lower part of the arch.
        const a = o.rotation.y,
          c = Math.cos(a),
          s = Math.sin(a)
        for (const { body } of o.userData.seat.crew) {
          const p = body.position
          out.push({
            x: o.position.x + c * p.x + s * p.z,
            y: o.position.y + p.y,
            z: o.position.z - s * p.x + c * p.z,
            radius: 0.083,
          })
        }
      } else along(o, 0, 0, 0.108)
    })
  return out
}
function begin(p, i, time, dt, hazards, centre, bridge, fair) {
  const prev = p.motion
  const clock = prev ? prev.clock + dt * prev.rate : time
  const g = target(p, i, clock, bridge)
  // Move to the rail before reaching the carrying party on a narrow bridge.
  const distance = centre
    ? Math.min(
        Math.hypot(centre.x - g.x, centre.z - g.z),
        prev ? Math.hypot(centre.x - prev.x, centre.z - prev.z) : Infinity,
      )
    : Infinity
  const yielding = distance < 2.1
  if (g.pass && distance < 1.47) {
    const t = spanPosition(g.x, g.z)
    const [x] = bridgePoint(t, 0, g.pass)
    const lateral = g.x - x
    const verge = bridge ? bridgeHalfWidth(t) - 0.18 : 0.309
    g.x += Math.sign(lateral) * (verge - Math.abs(lateral)) * clamp((1.47 - distance) / 0.68, 0, 1)
    g.z = bridgePoint(t, g.x - x, g.pass)[2]
  }
  if (!g.pass && yielding) {
    const blend = clamp((2.1 - distance) / 0.98, 0, 1)
    if (g.bank) {
      const edge = bankZ(g.x, g.bank)
      const side = g.approach != null ? g.bank : (prev?.z ?? g.z) < bankZ(prev?.x ?? g.x, g.bank) ? -1 : 1
      g.z += (edge + side * 0.306 - g.z) * blend
    } else if (g.axis) {
      // Stay at the same edge during the entire pass, even if the route
      // turns back or the shopkeeper changes direction behind the sedan.
      const { x, z, angle } = g.axis
      const nx = Math.sin(angle),
        nz = Math.cos(angle)
      const side = ((prev?.x ?? g.x) - x) * nx + ((prev?.z ?? g.z) - z) * nz < 0 ? -1 : 1
      g.x += (x + nx * side * 0.29 - g.x) * blend
      g.z += (z + nz * side * 0.29 - g.z) * blend
    }
  }
  // Move towards the inner side before meeting the ox cart. Without
  // anticipation the shaft can pin a walker against the edge of the street.
  if (g.bank === -1 && hazards[0]?.cart) {
    const dist = Math.abs(g.x - hazards[0].x)
    const k = clamp((1.66 - dist) * 1.9, 0, 1)
    g.z += k * (bankZ(g.x, -1) + 0.197 - g.z)
  }
  // Leave room at an alley mouth for the cart's full wheelbase.
  if (!g.bank && !g.pass && hazards[0]?.cart) {
    const edge = bankZ(g.x, -1)
    const dist = Math.abs(g.x - hazards[0].x)
    const k = clamp((1.77 - dist) * 2, 0, 1)
    if (g.z < edge + 0.15 && g.z > edge - 0.68) {
      const shift = (edge - 0.65 - g.z) * k * clamp((edge + 0.15 - g.z) * 10, 0, 1)
      // A commuter must wait for the cart before leaving the alley. If
      // the route clock advances here, the next guide jumps onto the quay.
      if (g.surface && shift < -0.04 && Math.sin(g.angle) < -0.5) g.still = g.waitCart = true
      g.z += shift
      if (g.axis) g.axis.z += shift
    }
  }
  if (!g.bank && !g.pass && prev) {
    // Blend the lateral target when changing lanes at the end of a cul-de-sac.
    const dx = g.x - prev.goal.x,
      dz = g.z - prev.goal.z
    const len = Math.hypot(dx, dz)
    if (len > dt * 0.82) {
      g.x = prev.goal.x + (dx * dt * 0.82) / len
      g.z = prev.goal.z + (dz * dt * 0.82) / len
    }
  }
  // Shift BOTH streams towards the open side of a street event ahead
  // of contact. Preserve passing order even when the performers stand still.
  let bypass = 0
  if (fair && g.bank === 1 && !yielding) {
    const gap = Math.max(fair.left - g.x, g.x - fair.right, 0)
    bypass = clamp((1.28 - gap) / 0.89, 0, 1)
    const edge = bankZ(g.x, 1)
    const lane = Math.cos(g.angle) < 0 ? -0.297 : -0.099
    g.z += (edge + lane - g.z) * bypass
  }
  const radius = clearance(p)
  const q = {
    goal: g,
    clock: g.resume ?? clock,
    rate: 1,
    yielding,
    bypass,
    radius: yielding ? Math.min(0.085, radius) : radius - bypass * Math.max(0, radius - 0.09),
    x: g.x,
    z: g.z,
    y: g.y,
    step: prev?.step ?? g.step ?? 0,
  }
  if (prev) {
    // Keep a short-lived steering displacement. A stopped walker queues
    // instead of snapping to the other side of a slower neighbour.
    const dx = g.x - prev.x,
      dz = g.z - prev.z,
      dist = Math.hypot(dx, dz)
    const advance = dt * (p.speed * 0.47 + 0.16)
    if (dist > advance) {
      q.x = prev.x + (dx * advance) / dist
      q.z = prev.z + (dz * advance) / dist
    }
  }
  confine(q)
  return q
}
export function walkCrowd(people, time, dt, hazards = []) {
  if (dt === 0 && people.every((p) => p.motion?.spec === land)) return people.map((p) => p.motion)
  const centre = hazards.find((h) => h.royal)
  // River maps have a single bridge. Reserve both directions before
  // processing any arrivals so list order and changes in the roster don't
  // give a newcomer priority over someone partway across.
  let bridge
  if (hasRiver()) {
    const pass = crossings[0]
    const royal = centre && Math.abs(centre.x - pass.x) < 1.35 && Math.abs(centre.z - zAt(centre.x, 0)) < 2.55
    bridge = { lanes: { 1: [], '-1': [] }, royal }
  }
  for (const p of people) {
    if (!p.motion || p.motion.spec !== land || dt < 0 || dt > 0.2) p.motion = null
    if (bridge && p.motion?.goal.pass) {
      const { t, goal } = p.motion
      bridge.lanes[goal.direction].push((goal.direction > 0 ? t : 1 - t) * crossingLength)
    }
  }
  let fair
  for (const h of hazards)
    if (h.street) {
      fair ??= { left: Infinity, right: -Infinity }
      fair.left = Math.min(fair.left, h.x - h.radius)
      fair.right = Math.max(fair.right, h.x + h.radius)
    }
  const points = people.map((p, i) => begin(p, i, time, dt, hazards, centre, bridge, fair))
  // Resolve all neighbours before committing a frame. Overshoot is bounded
  // by the app's simulation time cap, even on a slow display.
  for (let iter = 0; iter < 16; iter++) {
    let contact = false
    for (let i = 0; i < points.length; i++) {
      const a = points[i]
      for (let j = i + 1; j < points.length; j++) if (push(a, points[j], false)) contact = true
      for (const h of hazards) if (push(a, h, true)) contact = true
    }
    if (!contact) break
    for (const q of points) confine(q)
  }
  for (const [i, q] of points.entries()) {
    const p = people[i],
      prev = p.motion,
      g = q.goal
    if (g.axis) q.y = walkingHeight(g.surface ?? p.route ?? p.workplace?.route, q.x, q.z, q.y)
    q.spec = land
    if (p.pet && !prev) q.moving = g.still ? 0 : 1
    if (prev) {
      const advance = Math.hypot(q.x - prev.x, q.z - prev.z, q.y - prev.y)
      const lag = (g.x - q.x) * Math.cos(g.angle) - (g.z - q.z) * Math.sin(g.angle)
      // Keep some forward intent after yielding. Otherwise two agents can
      // wait forever with their route clocks frozen at a tight bend.
      q.delay = !g.still && lag > 0.085 ? (prev.delay ?? 0) + dt : 0
      q.rate = g.still
        ? 1
        : clamp(1 - (lag - 0.018) * 11, q.delay > 0.9 && (lag < 0.36 || q.bypass) ? 0.25 : 0, 1)
      // Let the carrying party clear the landing before starting a
      // crossing. Never stop an agent who is already on the deck.
      if (g.waitCart) q.rate = 0
      if (g.approach < 0.58 && centre && Math.hypot(centre.x - g.x, centre.z - g.z) < 0.98) q.rate = 0
      if (p.pet) {
        const rate = prev.moving ?? 1
        q.moving =
          rate + (clamp(advance / (Math.max(dt, 0.001) * (p.pace * 0.9)), 0, 1) - rate) * Math.min(1, dt * 8)
      }
      q.step +=
        Math.min(advance, dt * 0.67) *
        (p.pet ? p.strideRate / p.body.scale.x : ['youngster', 'pinwheel', 'child'].includes(p.job) ? 32 : 24)
      if (!p.pet && (g.still || advance < 0.0002)) q.step += Math.sin(-q.step * 2) * Math.min(0.45, dt * 5)
      const delta = g.angle - prev.angle
      q.angle = prev.angle + Math.atan2(Math.sin(delta), Math.cos(delta)) * Math.min(1, dt * 14)
    } else q.angle = g.angle
    q.slope = 0
    if (g.pass && hasRiver() && q.t > 0.1 && q.t < 0.9)
      q.slope = (g.pass.rise * Math.PI * Math.cos(((q.t - 0.1) * Math.PI) / 0.8)) / 3.36
    p.motion = q
  }
  return points
}
