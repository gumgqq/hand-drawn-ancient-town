import { bounds, crossings, land } from './land.js'
import { clamp } from './world.js'
import { commoners } from './residents.js'
import { dykeX } from './causeway.js'

// All positions are live world coordinates. In particular a moving lion,
// lantern procession or racing boat can enter and leave someone's sight.
const response = {
  patrol: 'salute',
  bridal: 'salute',
  tea: 'salute',
  cuju: 'clap',
  lion: 'clap',
  dragon: 'cheer',
  fishlight: 'wave',
  deer: 'lean',
  hares: 'lean',
  snow: 'lean',
  carp: 'lean',
  ducks: 'lean',
  lotus: 'look',
  leaves: 'look',
  butterfly: 'look',
  firefly: 'look',
  kite: 'sky',
  doves: 'sky',
  bloom: 'sky',
  umbrella: 'greet',
}
const riverside = new Set(['lotus', 'carp', 'ducks', 'dragon'])
const smooth = (t) => {
  const x = clamp(t, 0, 1)
  return x * x * (3 - 2 * x)
}
const wrap = (angle) => Math.atan2(Math.sin(angle), Math.cos(angle))

function openVerge(p, crowd, hazards) {
  const q = p.motion
  // Never hold anyone in a crossing, on a ramp, or in an alley. Those
  // approaching from a side street can still turn and greet the players.
  if (
    !q.goal?.bank ||
    p.avenue == null ||
    q.yielding ||
    q.goal.approach != null ||
    q.x < bounds.min + 1 ||
    q.x > bounds.max - 1 ||
    (land.city === 'linan' && Math.abs(q.x - dykeX) < 1.18)
  )
    return false
  for (const c of crossings) if (Math.abs(q.x - c.x + q.goal.bank * c.slant) < 1.35) return false
  for (const h of hazards) {
    const room = h.radius + (h.royal ? 2 : h.street ? 0.44 : 0.72)
    if ((h.x - q.x) ** 2 + (h.z - q.z) ** 2 < room * room) return false
  }
  for (const other of crowd) {
    if (other === p || !other.motion) continue
    const dx = other.motion.x - q.x
    if (Math.abs(dx) > 0.77) continue
    if (dx * dx + (other.motion.z - q.z) ** 2 < 0.77 ** 2) return false
  }
  return true
}

function gesture(p, kind, i) {
  if (!commoners.includes(p.job)) return 'look'
  const young = p.job === 'youngster'
  if (kind === 'sky' && young) return 'point'
  if (kind === 'cheer') return young || i % 2 ? 'wave' : 'clap'
  if (kind === 'greet') return 'wave'
  if (kind === 'lean' && young) return 'point'
  return kind
}

function release(person) {
  const q = person.motion
  if (q?.walkingRate != null) {
    q.rate = q.walkingRate
    delete q.walkingRate
  }
  person.reaction = null
}

// The few people who notice an encounter are drawn from the current crowd.
// They keep their places and route clocks, even when they pause to applaud.
export class Bystanders {
  constructor() {
    this.active = new Set()
    this.seen = new WeakSet()
  }
  clear() {
    for (const p of this.active) release(p)
    this.active.clear()
    this.seen = new WeakSet()
    this.event = null
  }
  update(stage, crowd, time, dt, hazards) {
    const { event, focus, k } = stage
    if (this.event !== event || dt < 0 || dt > 0.2) {
      this.clear()
      this.event = event
    }
    if (!event || !response[event.id]) return
    const target = stage.interest ?? focus.position
    const parasols = event.id === 'umbrella' ? crowd.filter((p) => p.rainCover && p.motion) : null
    const kind = response[event.id]
    const reach = riverside.has(event.id) ? 3.92 : kind === 'sky' ? 4.6 : event.street ? 1.72 : 2.23
    const limit = event.street ? 4 : 6
    const eligible = (p) =>
      p.motion &&
      !p.pet &&
      !p.rainCover &&
      !p.motion.goal?.pass &&
      p.crossing == null &&
      p.dyke == null &&
      !p.motion.yielding
    const t = stage.t
    const elapsed = dt > 0 && dt <= 0.2 ? dt : 0
    for (const p of this.active) {
      if (!crowd.includes(p) || !eligible(p) || t >= p.reaction.until) {
        release(p)
        this.active.delete(p)
      }
    }
    // Select by distance, not creation order. Stagger first glances and
    // allow new passers-by to take over as the original audience leaves.
    if (k > 0.38 && event.end - time > 1.05 && this.active.size < limit) {
      const nearby = []
      for (const [i, p] of crowd.entries()) {
        if (!eligible(p) || this.seen.has(p)) continue
        const { x: px, z: pz, angle } = p.motion
        // In a shower there are several parasols in different streets.
        // Greet the closest one in sight, even far from the camera.
        let neighbour
        if (parasols?.length) {
          let best = Infinity
          for (const other of parasols) {
            const dx = other.motion.x - px,
              dz = other.motion.z - pz
            const d = dx * dx + dz * dz
            if (d >= best || dx * Math.cos(angle) - dz * Math.sin(angle) < -0.41) continue
            best = d
            neighbour = other
          }
          if (!neighbour) continue
        }
        const { x, z } = neighbour?.motion ?? target
        const dx = x - px,
          dz = z - pz,
          d2 = dx * dx + dz * dz
        if (d2 > reach * reach || d2 < 0.027) continue
        if (dx * Math.cos(angle) - dz * Math.sin(angle) < -0.41) continue
        nearby.push({ p, i, neighbour, score: d2 + (commoners.includes(p.job) ? 0 : 0.48) })
      }
      nearby.sort((a, b) => a.score - b.score)
      for (const { p, i, neighbour } of nearby) {
        const mix = ((i * 113 + (event.seed ?? 0)) % 257) / 257
        const start = t + 0.06 + 0.29 * mix
        p.reaction = {
          neighbour,
          gesture: gesture(p, kind, i),
          start,
          until: start + 2.83 + 1.96 * mix,
          weight: 0,
          phase: i * 2.39,
          turn: 0,
          pitch: 0,
          canPause: true,
        }
        this.seen.add(p)
        this.active.add(p)
        if (this.active.size >= limit) break
      }
    }
    let pauses = 0,
      lead = null,
      best = Infinity
    for (const p of this.active) {
      const q = p.motion,
        r = p.reaction,
        age = t - r.start
      const { x, y, z } = r.neighbour?.motion ?? target
      const dx = x - q.x,
        dz = z - q.z,
        distance = Math.hypot(dx, dz)
      const delta = wrap(Math.atan2(-dz, dx) - q.angle)
      r.age = age
      r.distance = distance
      const weight =
        k * smooth(age / 0.45) * smooth((r.until - t) / 0.58) * smooth((reach + 0.42 - distance) / 0.68)
      if (Math.abs(delta) > 2.58 || distance > reach + 0.24) r.until = Math.min(t + 0.4, r.until)
      r.weight = weight
      const gain = dt === 0 && age <= 0 ? 1 : 1 - Math.exp(-elapsed * 9)
      r.turn += gain * (clamp(delta, -1.61, 1.61) - r.turn)
      r.pitch +=
        gain * (clamp(Math.atan2(y - q.y - (r.neighbour ? 0 : 0.19), distance), -0.34, 0.54) - r.pitch)
      if (q.walkingRate != null) {
        q.rate = q.walkingRate
        delete q.walkingRate
      }
      if (!weight) continue
      const priority =
        distance + (r.gesture === 'salute' || r.gesture === 'clap' || r.gesture === 'wave' ? 0 : 0.8)
      if (priority < best && weight > 0.28) {
        lead = p
        best = priority
      }
      // The stop lasts less than a second, once. If traffic approaches,
      // give up the spot at once and finish the gesture while walking.
      if (r.canPause && age >= 0.34 && age < 1.57 && commoners.includes(p.job)) {
        if (pauses >= 2 || !openVerge(p, crowd, hazards)) r.canPause = false
        else {
          const rest = smooth((age - 0.34) / 0.22) * smooth((1.57 - age) / 0.28) * weight
          q.walkingRate = q.rate
          q.rate *= 1 - rest
          pauses++
        }
      }
    }
    return lead
  }
}
