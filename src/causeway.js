import { clamp, zAt } from './world.js'

// The walkable path is the centre of the same curved strip that is drawn.
export const dykeX = -13
export function dykeDeck(z, side = 0) {
  const end = zAt(dykeX, 1.62)
  const h =
    Math.abs(z) < 1.54
      ? 0.56 * Math.cos((z * Math.PI) / 3.08) ** 2
      : 0.095 * Math.sin((Math.abs(z) - 1.54) * 1.52) ** 2
  const ramp = clamp((end - Math.abs(z)) / 0.61, 0, 1)
  return [dykeX + 0.142 * Math.sin(z) + side, 0.015 + (0.012 + h) * ramp, z]
}

// Each walker traverses both shores, turning in a small arc on the landing.
// Equal speeds keep the two files evenly spaced on the raised central arch.
export function dykeWalk(slot, time) {
  const end = zAt(dykeX, 1.62) + 0.36
  const loop = end * 4
  const u = (time * 0.321 + ((slot + 0.29) * loop) / 6) % loop
  const dir = u < 2 * end ? 1 : -1
  const z = end - Math.abs(2 * end - u)
  const side = -dir * 0.137 * clamp((end - Math.abs(z)) / 0.26, 0, 1)
  const [x, y] = dykeDeck(z, side)
  const angle = Math.atan2(-dir, dir * 0.142 * Math.cos(z))
  return { x, y: y + 0.01, z, angle, dyke: true }
}
