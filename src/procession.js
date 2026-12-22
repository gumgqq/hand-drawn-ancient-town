import * as T from 'three'
import { locate, walkingHeight } from './events.js'
import { marcher } from './guards.js'
import { litter, shoulder } from './litter.js'
import { hasRiver } from './land.js'
import { bridgeHalfWidth, bridgePoint, spanPosition } from './terrain.js'
import { zAt } from './world.js'

const spacing = [0, 0.317, 0.589, 1.249, 1.946, 2.277, 2.584]
export const royalFootprints = spacing.length - 1 + 4
export function royalParty() {
  const party = new T.Group()
  party.visible = false
  for (const [j, offset] of spacing.entries()) {
    let o
    if (j === 3) {
      o = new T.Group()
      const seat = litter()
      o.userData.seat = seat
      o.add(seat.frame, ...seat.crew.map((c) => c.body))
    } else o = marcher(j === 0 || j === 6 ? 'banner' : 'escort', j < 3 ? 1 : -1)
    o.userData.offset = offset
    party.add(o)
  }
  return party
}

function ground(route, p, x, z) {
  if (!hasRiver()) return walkingHeight(route, x, z, p.y)
  const t = spanPosition(x, z)
  if (t <= 0.1 || t >= 0.9) return walkingHeight(route, x, z, p.y)
  const [centre, h] = bridgePoint(t)
  return Math.abs(x - centre) < bridgeHalfWidth(t) ? h : p.y
}

// Both pairs take upright steps. The poles bear on the inside shoulders,
// independent of the centre of the arch and of the ornaments' swing.
function carry(o, route, distance, p, turn, phase, t) {
  const { frame, crew, pendants } = o.userData.seat
  const yaw = o.rotation.y,
    cos = Math.cos(yaw),
    sin = Math.sin(yaw)
  const near = locate(route, Math.max(0, distance - shoulder * Math.cos(turn)))
  const far = locate(route, Math.max(0, distance + shoulder * Math.cos(turn)))
  const rock = 0.0036 * Math.cos(2 * phase)
  let front = 0,
    rear = 0,
    across = 0
  for (const { end, side, body } of crew) {
    const x = end * shoulder,
      z = side * 0.134
    const y = ground(route, end === 1 ? far : near, p.x + x * cos + z * sin, p.z - x * sin + z * cos) - p.y
    across += side * y * 0.5
    if (end === 1) front += 0.5 * y
    else rear += 0.5 * y
    body.position.set(x, y + rock, z)
    body.rotation.z = 0.018 * Math.sin(phase)
    body.userData.step(phase + side * 0.083)
  }
  const pitch = Math.atan2(front - rear, 2 * shoulder)
  // Pivot the frame at the height of the poles, not at street level.
  const roll = -Math.atan2(across, 0.268)
  frame.rotation.set(roll, 0, pitch, 'ZXY')
  frame.position.set(0, -0.181, 0).applyQuaternion(frame.quaternion)
  frame.position.y += 0.181 + 0.5 * (front + rear) + rock
  pendants.forEach((drop, i) => {
    drop.rotation.z = -pitch + 0.078 * Math.sin(phase + 0.3 * i) + 0.04 * Math.sin(3 * t)
    drop.rotation.x = -roll + 0.085 * Math.sin(4.1 * t + i * 2)
  })
}

export function parade(party, events, t) {
  party.visible = events.travel != null && !!events.path
  if (!party.visible) return
  const length = events.path.at(-1).d
  const turn = Math.PI * T.MathUtils.smoothstep(events.travel - length, 0.88, 1.74)
  const progress = Math.min(events.travel, length, 2 * length + 2.62 - events.travel)
  const palace = events.path[0].cell
  const entrance = palace && zAt(...palace)
  party.children.forEach((o, i) => {
    const d = progress - o.userData.offset
    const p = locate(events.path, d)
    // Wait until the rear feet of the carrying team clear the palace
    // steps and guards before revealing the whole litter.
    const clearance = 0.65 + (o.userData.seat ? shoulder : 0)
    o.visible = !!p && (!palace || Math.abs(p.x - palace[0]) > 0.5 || Math.abs(p.z - entrance) >= clearance)
    if (!o.visible) return
    const phase = events.travel * 21 + i * 0.31
    o.rotation.order = 'YXZ'
    o.rotation.y = p.angle + turn
    if (o.userData.seat) {
      const back = locate(events.path, Math.max(0, d - shoulder)),
        ahead = locate(events.path, Math.min(length, d + shoulder))
      // Bisect right-angle bends instead of snapping all four porters around a corner.
      o.rotation.y = Math.atan2(back.z - ahead.z, ahead.x - back.x) + turn
      o.position.set(p.x, p.y, p.z)
      carry(o, events.path, d, p, turn, phase, t)
    } else {
      o.userData.step(phase)
      o.position.set(p.x, p.y + 0.003 * Math.abs(Math.sin(phase)), p.z)
      o.rotation.z = 0.022 * Math.sin(phase)
    }
  })
}

export function partyShadows(party, batch, count, matrix) {
  if (!party.visible) return count
  function add(x, y, z) {
    matrix.makeScale(0.94, 1, 0.91).setPosition(x, y + 0.003, z)
    batch.setMatrixAt(count++, matrix)
  }
  for (const o of party.children) {
    if (!o.visible) continue
    const { x, y, z } = o.position
    if (!o.userData.seat) add(x, y, z)
    else {
      const c = Math.cos(o.rotation.y),
        s = Math.sin(o.rotation.y)
      for (const { body } of o.userData.seat.crew) {
        const p = body.position
        add(x + p.x * c + p.z * s, y + p.y, z + p.z * c - p.x * s)
      }
    }
  }
  return count
}
