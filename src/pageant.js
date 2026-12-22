import { oval } from './ornament.js'
import * as T from 'three'
import { Ink, TAU } from './ink.js'
import { marcher } from './guards.js'
import { parasol } from './figures.js'
import { zAt } from './world.js'

export function model(draw, unlit = false) {
  const b = new Ink()
  draw(b)
  return b.build(unlit, false)
}
const gold = '#f7be47',
  red = '#c83021',
  rust = '#8c251c',
  white = '#fff4c9',
  black = '#2d2524'
function mane(b, snow) {
  // A ring of scalloped tufts frames the brows and cheeks.
  for (let j = 0; j < 16; j++) {
    const a = (j * TAU) / 16
    b.ball(
      -0.031,
      0.088 * Math.cos(a),
      0.099 * Math.sin(a),
      0.044,
      0.039,
      0.042,
      snow ? '#f5faff' : j % 2 ? red : '#ed7129',
    )
  }
  b.ball(0, 0, 0, 0.094, 0.093, 0.109, snow ? '#e5ecf0' : red)
  for (const s of [-1, 1]) {
    b.ball(-0.014, 0.086, 0.092 * s, 0.034, 0.053, 0.034, snow ? '#d6e2ee' : gold)
    b.ball(0.014, 0.089, 0.093 * s, 0.012, 0.034, 0.021, snow ? '#b5c0cd' : rust)
    b.ball(0.066, 0.031, 0.06 * s, 0.038, 0.048, 0.046, gold)
    oval(b, 0.084, 0.028, 0.064 * s, 0.026, 0.038, 0.036, white)
    oval(b, 0.101, 0.024, 0.071 * s, 0.018, 0.027, 0.023, black)
    b.ball(0.117, 0.037, 0.072 * s, 0.008, 0.008, 0.009, '#fffdf1')
    b.beam([0.065, 0.075, 0.026 * s], [0.055, 0.084, 0.105 * s], 0.017, snow ? '#fbfeff' : '#fff6ce', 0.011)
    b.ball(0.067, -0.035, 0.053 * s, 0.033, 0.023, 0.047, snow ? '#ecf4fc' : '#f67828')
  }
  b.ball(0.093, -0.009, 0, 0.029, 0.019, 0.036, snow ? '#49373a' : '#792520')
  b.ball(0.041, 0.095, 0, 0.023, 0.026, 0.023, gold)
  b.ball(0.057, 0.097, 0, 0.014, 0.017, 0.014, red)
  b.beam([0.089, -0.056, -0.056], [0.089, -0.056, 0.056], 0.012, white)
  b.line([0.096, -0.048, -0.05], [0.096, -0.048, 0.05], black)
  if (!snow)
    for (let i = -4; i <= 4; i++)
      b.beam(
        [0.078, -0.076, 0.012 * i],
        [0.065, -0.153 + 0.004 * Math.abs(i), 0.018 * i],
        0.006,
        white,
        0.002,
      )
}
function dancer() {
  const body = model((b) => {
    for (let j = 0; j < 6; j++) {
      const y = 0.187 - 0.023 * Math.sin(j * 0.61)
      oval(b, 0.067 - j * 0.052, y, 0, 0.081, 0.09, 0.101, j % 2 ? red : '#db4921', 14)
      const trim = (i, d) => [
        0.046 - j * 0.052 + 0.012 * Math.cos(i * 1.57),
        y + d * Math.sin((i * TAU) / 24),
        d * Math.cos((i * TAU) / 24),
      ]
      for (let i = 0; i < 12; i++) {
        b.quad(trim(i, 0.093), trim(i + 1, 0.093), trim(i + 1, 0.104), trim(i, 0.104), i % 2 ? gold : white)
        b.line(trim(i, 0.104), trim(i + 1, 0.104), '#aa3424')
      }
      for (const s of [-1, 1]) {
        b.ball(0.065 - j * 0.052, y - 0.038, 0.085 * s, 0.038, 0.039, 0.018, j % 2 ? gold : white)
        b.tri(
          [0.031 - j * 0.052, y - 0.045, 0.09 * s],
          [0.088 - j * 0.052, y - 0.045, 0.09 * s],
          [0.042 - j * 0.052, y - 0.104, 0.089 * s],
          red,
        )
      }
    }
    b.ball(-0.241, 0.226, 0, 0.037, 0.045, 0.037, gold)
  })
  const head = model((b) => mane(b, false))
  body.add(head)
  body.userData.face = head
  const legs = []
  for (const x of [-0.155, 0.071])
    for (const s of [-1, 1]) {
      const leg = model((b) => {
        b.beam([0, 0, 0], [0, -0.092, 0], 0.035, '#a62721', 0.027, 8)
        b.beam([0, -0.078, 0], [0, -0.1, 0], 0.032, gold, 0.026)
        b.ball(0.009, -0.112, 0, 0.044, 0.019, 0.033, '#36251d')
      })
      body.add(leg)
      leg.position.set(x, 0.131, 0.042 * s)
      legs.push(leg)
    }
  body.userData.step = (t) => {
    const hop = 0.5 + 0.5 * Math.sin(t * 6)
    head.position.set(0.131, 0.239 + hop * 0.066, 0)
    head.rotation.set(0.17 * Math.sin(7 * t), 0.32 * Math.cos(3 * t), 0.28 * Math.sin(t * 6))
    legs.forEach((o, j) => {
      const a = 8 * t + j * Math.PI + (j > 1 ? 0.8 : 0)
      o.rotation.z = 0.39 * Math.sin(a)
      o.position.y = 0.131 * Math.cos(o.rotation.z) + 0.024 * Math.max(0, Math.cos(a))
    })
  }
  return body
}
function snowLion() {
  const body = model((b) => {
    b.ball(0, 0.093, 0, 0.103, 0.128, 0.099, '#f5fbfd')
    for (const s of [-1, 1]) b.ball(0.062, 0.032, s * 0.068, 0.074, 0.035, 0.041, '#e2eff7')
    b.beam([0, 0.143, 0], [0, 0.176, 0], 0.108, red, 0.093, 10)
    b.ball(0.1, 0.14, 0, 0.026, 0.03, 0.032, red)
    b.tri([0.105, 0.144, 0], [0.11, 0.141, 0.034], [0.125, 0.056, 0.058], red)
    b.tri([0.105, 0.144, 0], [0.11, 0.141, -0.034], [0.119, 0.069, -0.045], red)
    b.at(0.012, 0.246, 0, 0, 1, () => mane(b, true))
  })
  return body
}
export function procession(stage) {
  const { event, group, focus } = stage
  const {
    id,
    position: [cx],
    site,
  } = event
  if (id === 'snow') {
    const side = Math.sign(site.r) || -1
    const lions = event.bases.map((base, i) => {
      const o = snowLion()
      group.add(o)
      o.position.set(...base)
      o.rotation.y = (side * Math.PI) / 2 - 0.25 * (i ? 1 : -1)
      return o
    })
    focus.position.lerpVectors(lions[0].position, lions[1].position, 0.5)
    focus.position.y += 0.19
    stage.yaw = side === 1 ? Math.PI + 0.08 : 0.08
    stage.zoom = 16
    stage.tilt = 0.87
    return (t, k) => {
      lions.forEach((o, i) => {
        o.scale.setScalar((i ? 0.8 : 0.91) * k)
        stage.hazards.push({ ...o.position, radius: 0.121 * k })
      })
    }
  }
  const patrol = id === 'patrol',
    actors = patrol ? [marcher('patrol'), marcher('patrol', -1), marcher('patrol')] : [dancer()]
  group.add(...actors)
  if (!patrol)
    stage.reply = (lead, t) => {
      const face = actors[0].userData.face
      const attention = lead?.reaction
      if (!attention) return
      const q = lead.motion,
        lion = actors[0]
      const dx = q.x - lion.position.x,
        dz = q.z - lion.position.z
      const angle = Math.atan2(-dz, dx) - lion.rotation.y
      const side = Math.atan2(Math.sin(angle), Math.cos(angle))
      const w = attention.weight * Math.max(0, 1 - Math.hypot(dx, dz) / 2.3)
      face.rotation.y += Math.max(-1.08, Math.min(1.08, side)) * w
      face.rotation.z -= w * (0.2 + 0.23 * Math.sin(2 * t))
    }
  stage.zoom = patrol ? 13.5 : 16
  stage.tilt = patrol ? 0.65 : 0.88
  stage.yaw = patrol ? -2.15 : -Math.PI + 0.47
  return (t, k) => {
    const progress = t / (event.end - event.start)
    const x = cx + (2.46 - 4.92 * progress) * (event.travelScale ?? 1)
    actors.forEach((o, i) => {
      const xx = x + (i - (actors.length - 1) / 2) * 0.355
      o.position.set(xx, 0.022, zAt(xx, 2.265))
      o.rotation.y = Math.PI - Math.atan2(zAt(xx + 0.02, 2.265) - o.position.z, 0.02)
      o.scale.setScalar(k)
      o.userData.step(patrol ? t * 6.2 + i * 0.39 : t)
      stage.hazards.push({ ...o.position, street: true, radius: (patrol ? 0.125 : 0.206) * k })
      if (!patrol)
        for (const s of [-1, 1])
          stage.hazards.push({ ...o.position, x: xx + 0.119 * s, street: true, radius: 0.139 * k })
    })
    focus.position.set(x, 0.235, zAt(x, 2.265))
  }
}
export function rainWalk(stage, people) {
  const walkers = people.filter((p) => ['neighbour', 'woman', 'elder', 'granny', 'youngster'].includes(p.job))
  const players = []
  for (let i = 0; i < walkers.length; i += 2) {
    const person = walkers[i],
      color = ['#d35331', '#ffcb73', '#8fb299', '#d27777', '#688a96'][(i / 2) % 5]
    const umbrella = model((b) => parasol(b, color))
    stage.group.add(umbrella)
    person.rainCover = true
    const arm = person.arms.find(([, s]) => s === 1)?.[0]
    players.push({ person, umbrella, arm, phase: i * 1.31 })
  }
  stage.zoom = 11
  stage.tilt = 0.95
  stage.dispose = () => {
    for (const { person } of players) delete person.rainCover
  }
  let lead
  stage.afterWalk = (t, k) => {
    for (const { person, umbrella, arm, phase } of players) {
      const body = person.body
      umbrella.position.copy(body.position)
      umbrella.quaternion.copy(body.quaternion)
      umbrella.scale.copy(body.scale)
      umbrella.position.y += 0.005 * Math.sin(t * 4 + phase)
      umbrella.scale.x *= k
      umbrella.scale.z *= k
      if (arm) arm.rotation.z = 1.06
    }
    if (!lead) lead = players.find((p) => p.person.motion?.goal?.bank && !p.person.workplace) ?? players[0]
    if (lead) {
      stage.focus.position.copy(lead.person.body.position)
      stage.focus.position.y += 0.195
    }
  }
  return () => {}
}
