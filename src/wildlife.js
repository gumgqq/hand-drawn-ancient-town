import { model } from './pageant.js'
import { street } from './fairs.js'
import { oval as print } from './ornament.js'
import { zAt } from './world.js'
import { deer } from './sikaDeer.js'
import { bound, snowHare } from './hare.js'
import { MathUtils } from 'three'

// Measure the actual bend, including the shorter reach on streets with
// intersections. Both animals and tracks use distances along this curve.
function lane({ event, group }, reach) {
  const center = event.position[0],
    scale = event.travelScale ?? 1
  const start = center - reach * scale,
    width = 2 * reach * scale
  const z = (x) => zAt(x, 2.265)
  const arc = [0],
    steps = 96
  for (let i = 1; i <= steps; i++) {
    const x = start + (width * i) / steps
    arc.push(arc[i - 1] + Math.hypot(width / steps, z(x) - z(x - width / steps)))
  }
  const length = arc[steps]
  function at(distance) {
    if (!length) return center + distance
    let a = 0,
      b = steps
    while (b - a > 1) {
      const mid = (a + b) >> 1
      if (distance > arc[mid]) a = mid
      else b = mid
    }
    return start + (width * (a + (distance - arc[a]) / (arc[b] - arc[a]))) / steps
  }
  function place(o, distance, side, height = 0) {
    const x = at(distance)
    const yaw = -Math.atan2(z(x + 0.02) - z(x - 0.02), 0.04)
    const dx = x + side * Math.sin(yaw) - group.position.x
    const dz = z(x) + side * Math.cos(yaw) - group.position.z
    const a = group.rotation.y,
      c = Math.cos(a),
      s = Math.sin(a)
    o.rotation.y = yaw - a
    o.position.set(c * dx - s * dz, height, s * dx + c * dz)
  }
  return { length, place, offset: (d) => (scale ? (at(d) - center) / scale : 0) }
}

// One soft body wash and four smaller contact marks per animal. Use the
// existing instanced plane, so the encounter adds no shadow draw calls.
export const wildlifeFootprints = 10
function contacts(stage, pair) {
  const paws = pair.map(
    (o) => o.userData.legs?.map((l) => l.paw) ?? o.children.filter((c) => c.name === '鹿蹄'),
  )
  stage.shadows = (batch, offset, matrix) => {
    if (!stage.group.visible) return offset
    stage.group.updateMatrix()
    for (let i = 0; i < pair.length; i++) {
      const o = pair[i]
      o.updateMatrix()
      const mark = (x, z, width, depth) => {
        matrix
          .makeScale(width, 1, depth)
          .setPosition(x, 0.002, z)
          .premultiply(o.matrix)
          .premultiply(stage.group.matrix)
        batch.setMatrixAt(offset++, matrix)
      }
      const rabbit = !!o.userData.legs
      const air = rabbit ? MathUtils.smoothstep(o.userData.head.position.y, 0.138, 0.213) : 0
      mark(-0.006, 0, 1.86 - 0.57 * air, 1.12 - 0.33 * air)
      for (const foot of paws[i]) {
        const { x, y, z } = foot.position
        const radius = 1 - MathUtils.smoothstep(y, 0, rabbit ? 0.05 : 0.021)
        if (radius > 0) mark(x + (rabbit ? -0.013 : 0), z, radius * (rabbit ? 0.36 : 0.246), radius * 0.248)
      }
    }
    return offset
  }
}

function grazing(stage, road, move) {
  const pair = [deer(true), deer(false)]
  stage.group.add(...pair)
  contacts(stage, pair)
  const steps = pair.map((o, i) => {
    o.scale.setScalar(i ? 0.89 : 1)
    const stride = o.userData.stride * o.scale.x
    return { stride, count: Math.floor(road.length / stride) }
  })
  const legs = Math.max(1, Math.min(4, steps[0].count))
  return (t, k, u) => {
    const phase = u * legs,
      lap = Math.min(legs - 1, Math.floor(phase)),
      p = phase - lap
    const f = MathUtils.smoothstep(p, 0, 0.713)
    const center = (road.length * (lap + f)) / legs
    move(road.offset(center), k, 0.47)
    pair.forEach((o, i) => {
      const { stride, count } = steps[i]
      // Rest only between full strides. Delay the doe a little so the
      // noses don't dip and the ears don't flick at the same instant.
      const a = Math.round((count * lap) / legs),
        b = Math.round((count * (lap + 1)) / legs)
      const v = MathUtils.clamp((p - 0.019 * i) / 0.713, 0, 1)
      const distance = stride * (a + (b - a) * v * v * (3 - 2 * v))
      const pace = b > a ? 4 * v * (1 - v) : 0
      const look =
        MathUtils.smoothstep(p, 0.56 + 0.061 * i, 0.807 + 0.044 * i) *
        (1 - MathUtils.smoothstep(p, 0.841 + 0.04 * i, 1))
      road.place(o, (0.5 - i) * 0.618 + distance + 0.5 * (road.length - count * stride), i ? 0.053 : -0.039)
      o.userData.pose(distance / o.scale.x, pace, look, t)
    })
  }
}

// Impressions are anchored to each landing, even when playback skips a hop.
function tracks(group, hare) {
  const trail = []
  for (let i = 0; i < 6; i++) {
    const o = model((b) => {
      for (const { home, side, hind } of hare.userData.legs) {
        const x = (home - (hind ? 34 : 14)) * 0.001,
          z = side * (hind ? 0.043 : 0.028)
        print(b, x, 0, z, hind ? 0.032 : 0.015, 0.001, 0.01, '#939694', 8)
      }
    })
    group.add(o)
    trail.push(o)
  }
  return trail
}
function bounding(stage, road, move) {
  const pair = [snowHare(), snowHare(true)]
  stage.group.add(...pair)
  contacts(stage, pair)
  const trails = pair.map((o) => tracks(stage.group, o))
  const count = Math.max(1, Math.round(road.length / 0.204))
  const stride = road.length / count
  return (t, k, u) => {
    const phase = u * count
    const center = phase * stride
    move(road.offset(center), k, 0.47)
    pair.forEach((o, i) => {
      const scale = i ? 0.51 : 0.57
      // A small delay, entirely within the rest between successive bounds.
      const step = phase - i * 0.146
      const x = (0.5 - i) * 0.44,
        z = i ? 0.053 : -0.039
      road.place(o, x + bound(step) * stride, z)
      o.scale.setScalar(scale)
      o.userData.pose(step, stride / scale, t + i * 1.71)
      const last = Math.floor(step + 0.43)
      for (const [j, p] of trails[i].entries()) {
        const n = last - j
        p.visible = n >= 0 && stride > 0.06
        if (p.visible) road.place(p, x + n * stride, z, 0.003)
        p.scale.setScalar(scale * (1 - j * 0.143))
      }
    })
  }
}
export function wildlife(stage) {
  const rabbit = stage.event.id === 'hares'
  const road = lane(stage, rabbit ? 1.32 : 1.9)
  const move = street(stage, rabbit ? 20 : 14, rabbit ? 0.116 : 0.233, rabbit ? 0.61 : 0.52)
  const play = (rabbit ? bounding : grazing)(stage, road, move)
  const duration = stage.event.end - stage.event.start
  return (t, k) => play(t, k, MathUtils.clamp(t / duration, 0, 1))
}
export { ducks } from './mandarin.js'
