import { TAU } from './ink.js'
import { oval } from './ornament.js'
import { model } from './pageant.js'
import { walker, walkPose } from './figures.js'
import { appearance, clothes, coiffure } from './attire.js'
import { zAt, clamp } from './world.js'
import { hasRiver } from './land.js'
import { silkLamp } from './finishes.js'

const ink = '#422e26',
  red = '#bd3025',
  amber = '#eeae44',
  cream = '#ffedbe',
  jade = '#36786b',
  cinnabar = '#d74929'
const arc = (a, r, h) => [r * Math.cos(a), h, r * Math.sin(a)]

// Keep scenes on the towpath, clear of steps and the bridge approaches.
export function street(stage, zoom, h, tilt = 0.57) {
  const { event, group, hazards, focus } = stage
  const x = event.position[0]
  const row = 2.265
  const path = (u) => zAt(u, row)
  const angle = (u) => -Math.atan2(path(u + 0.02) - path(u - 0.02), 0.04)
  stage.zoom = zoom
  stage.yaw = Math.PI - 0.32
  stage.tilt = hasRiver() ? tilt : Math.max(tilt, 0.91)
  return (distance, k, radius = 0.16) => {
    const a = x + distance * (event.travelScale ?? 1),
      z = path(a)
    group.position.set(a, 0.025, z)
    group.rotation.y = angle(a)
    group.scale.setScalar(k)
    focus.position.set(a, h, z)
    for (let d = -radius; d <= radius + 0.001; d += 0.1)
      hazards.push({
        x: a + d * Math.cos(group.rotation.y),
        y: 0.025,
        z: z - d * Math.sin(group.rotation.y),
        radius: (event.id === 'bridal' ? 0.2 : 0.151) * k,
        street: true,
      })
  }
}

function tassel(b, x, y, z) {
  b.beam([x, y, z], [x, y - 0.044, z], 0.002, amber)
  b.ball(x, y - 0.036, z, 0.009, 0.009, 0.009, amber)
  for (let i = -2; i <= 2; i++)
    b.beam(
      [x, y - 0.041, z],
      [x + i * 0.006, y - 0.088 + 0.003 * Math.cos(i), z + 0.006 * Math.sin(i)],
      0.003,
      i % 2 ? red : cinnabar,
      0.002,
    )
}
function ribbon(b, x, y, z, s) {
  for (let i = 0; i < 10; i++) {
    const a = (i * TAU) / 10
    oval(
      b,
      x + 0.018 * Math.cos(a),
      y + 0.018 * Math.sin(a),
      z,
      0.014,
      0.013,
      0.01,
      i % 2 ? cinnabar : red,
      6,
    )
  }
  b.ball(x, y, z + 0.012 * s, 0.016, 0.016, 0.013, '#f65833')
  for (const j of [-1, 1]) {
    const p = (u, v) => [
      x + j * (0.05 * u + 0.012 * Math.sin(u * 6) + v),
      y - 0.112 * u,
      z + s * (0.003 + 0.012 * Math.sin(u * 3)),
    ]
    for (let i = 0; i < 5; i++)
      b.quad(
        p(i / 5, -0.009),
        p(i / 5, 0.009),
        p((i + 1) / 5, 0.009),
        p((i + 1) / 5, -0.009),
        red,
        0.9 + 0.1 * i,
      )
  }
}
function palanquin() {
  const cab = model((b) => {
    b.box(0, 0.108, 0, 0.323, 0.036, 0.264, ink)
    b.box(0, 0.14, 0, 0.303, 0.023, 0.25, amber)
    b.box(0, 0.155, 0, 0.287, 0.233, 0.236, red)
    for (const s of [-1, 1]) {
      const z = 0.123 * s
      b.beam([-0.446, 0.17, s * 0.081], [0.446, 0.17, s * 0.081], 0.008, '#7e462c', 0.008, 9)
      b.box(0, 0.208, z, 0.222, 0.137, 0.011, amber)
      b.box(0, 0.214, z * 1.05, 0.207, 0.124, 0.01, '#69242a')
      for (let j = -3; j <= 3; j++)
        for (const d of [-1, 1]) {
          const p = (u) => [(j + d * (u - 0.5)) * 0.025, 0.215 + u * 0.121, s * 0.136]
          b.line(p(0), p(1), '#ffd178')
        }
      for (const j of [-1, 1]) {
        b.box(j * 0.138, 0.146, z, 0.017, 0.258, 0.019, '#913421')
        b.line([j * 0.142, 0.15, 0.136 * s], [j * 0.142, 0.4, 0.136 * s], amber)
        for (let i = 0; i < 5; i++) {
          const top = [j * 0.028 * i, 0.371, 0.142 * s],
            knot = [j * 0.116, 0.257, 0.144 * s]
          b.beam(top, knot, 0.02, i % 2 ? '#e54a32' : '#b42828', 0.012, 7)
          b.beam(knot, [j * (0.079 + 0.017 * i), 0.16, 0.142 * s], 0.011, red, 0.019)
        }
        b.ball(0.116 * j, 0.257, 0.158 * s, 0.018, 0.016, 0.01, amber)
      }
      ribbon(b, 0, 0.35, s * 0.155, s)
      const panel = (u, v) => [s * 0.146, v, u]
      for (const d of [-1, 1]) {
        b.line(panel(0.106 * d, 0.164), panel(0.106 * d, 0.36), amber)
        b.line(panel(0.098 * d, 0.164), panel(0.098 * d, 0.36), '#e88643')
      }
      for (let i = 0; i < 8; i++) {
        const p = (a, d) => panel(Math.cos(a) * d, 0.266 + Math.sin(a) * d),
          a = (i * TAU) / 8
        b.quad(p(a, 0.014), p(a - 0.27, 0.053), p(a, 0.071), p(a + 0.27, 0.053), amber)
        b.line(p(a, 0.074), p(a + TAU / 8, 0.074), cream)
      }
      b.ball(s * 0.149, 0.266, 0, 0.008, 0.015, 0.015, amber)
      for (const y of [0.158, 0.37]) b.line([-0.14, y, z * 1.23], [0.14, y, z * 1.23], cream)
    }
    for (let j = 0; j < 32; j++) {
      const p = (i, r, h) => {
        const a = (i * TAU) / 32,
          d = r / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a)))
        return [d * Math.cos(a), h + ((0.034 * r) / 0.181) * Math.sin(2 * a) ** 4, d * Math.sin(a) * 0.89]
      }
      const rings = [
        [0.183, 0.37],
        [0.182, 0.388],
        [0.105, 0.424],
        [0.042, 0.477],
        [0, 0.492],
      ]
      for (let k = 0; k < 4; k++)
        b.quad(
          p(j, ...rings[k]),
          p(j + 1, ...rings[k]),
          p(j + 1, ...rings[k + 1]),
          p(j, ...rings[k + 1]),
          k === 0 ? amber : j % 2 ? '#ba2922' : '#e34627',
        )
      if (j % 4 === 0)
        b.path(
          rings.map((r) => p(j, ...r)),
          cream,
        )
    }
    oval(b, 0, 0.489, 0, 0.031, 0.031, 0.031, amber)
    b.beam([0, 0.49, 0], [0, 0.545, 0], 0.012, amber, 0.002)
  })
  for (const x of [-0.175, 0.175])
    for (const s of [-1, 1]) {
      const fringe = model((b) => {
        tassel(b, 0, 0, 0)
        b.at(0, 0, 0, 0, 0.39, () => silkLamp(b))
      })
      fringe.position.set(x, 0.401, s * 0.153)
      cab.add(fringe)
    }
  return cab
}
export function bridal(stage) {
  const cab = palanquin()
  const carry = street(stage, 16, 0.265, 0.49)
  stage.group.add(cab)
  const team = []
  for (const s of [-1, 1])
    for (const d of [-1, 1]) {
      const p = walker(4, 'neighbour')
      p.body.position.set(s * 0.343, 0, d * 0.128)
      stage.group.add(p.body)
      team.push(p)
    }
  const confetti = Array.from({ length: 24 }, (_, i) => {
    const petal = model((b) =>
      b.quad(
        [-0.012, 0, 0],
        [0, 0.004, 0.008],
        [0.013, 0, 0],
        [0, -0.003, -0.009],
        i % 3 ? '#f79785' : amber,
      ),
    )
    stage.group.add(petal)
    return petal
  })
  return (t, k) => {
    carry(3.4 * (t / (stage.event.end - stage.event.start) - 0.5), k, 0.43)
    for (const p of team) {
      walkPose(p, t * 5)
      for (const [a, s] of p.arms) a.rotation.z = s * p.body.position.z < 0 ? 1.21 : 0.2 * Math.cos(t * 5)
    }
    cab.position.y = 0.005 * Math.sin(t * 10)
    cab.rotation.x = 0.026 * Math.sin(t * 5)
    cab.children.slice(-4).forEach((o, i) => (o.rotation.z = 0.27 * Math.sin(5 * t + i * 0.3)))
    confetti.forEach((o, i) => {
      const u = (t * 0.45 + i * 0.3819) % 1
      o.position.set(0.46 - u * 0.88, 0.65 * (1 - u), 0.236 * Math.cos(i * 4) + 0.065 * Math.sin(6 * u + i))
      o.rotation.set(t * 6 + i, i, t * 4)
      o.scale.setScalar(Math.sin(u * Math.PI))
    })
  }
}
function fishLamp(hue) {
  const fish = model((b) => {
    oval(b, 0, 0, 0, 0.106, 0.06, 0.047, hue, 16)
    for (const s of [-1, 1]) {
      const p = (u, v, h = 0) => [
        0.106 * u,
        0.06 * v,
        s * (0.047 * Math.sqrt(Math.max(0, 1 - u * u - v * v)) + h),
      ]
      for (let i = -2; i < 2; i++)
        for (let j = -1; j <= 1; j++) {
          const x = i * 0.26 + 0.078 * (j % 2),
            y = j * 0.387
          b.path(
            Array.from({ length: 7 }, (_, m) =>
              p(x - 0.132 * Math.sin((m * Math.PI) / 6), y + 0.202 * Math.cos((m * Math.PI) / 6), 0.002),
            ),
            cream,
          )
        }
      oval(b, ...p(0.594, 0.242, 0.002), 0.015, 0.015, 0.006, cream, 8)
      b.ball(...p(0.594, 0.24, 0.009), 0.008, 0.01, 0.005, ink)
      b.path([p(0.35, 0.81, 0.002), p(0.28, 0.12, 0.004), p(0.382, -0.72, 0.003)], '#923327')
      b.quad(p(0.16, -0.05), p(0.12, -0.39), [-0.046, -0.049, 0.064 * s], [-0.029, -0.02, 0.071 * s], amber)
      b.line(p(0.12, -0.18), [-0.041, -0.04, 0.071 * s], cream)
    }
    for (let j = 0; j < 6; j++)
      b.tri(
        [0.029 - 0.017 * j, 0.054, 0],
        [0.023 - 0.017 * j, 0.052, 0],
        [-0.026 - 0.014 * j, 0.083 - j * 0.005, 0],
        j % 2 ? amber : '#ef672f',
      )
    b.beam([0.097, 0, 0], [0.109, 0, 0], 0.016, amber, 0.018, 10)
    tassel(b, 0.042, -0.044, 0)
  }, true)
  const tail = model((b) => {
    for (const s of [-1, 1]) {
      const p = (n, d) => [
        (-0.086 + 0.011 * Math.sin(n)) * d,
        s * (0.002 + 0.014 * n) * d,
        0.013 * Math.sin(n * 0.8) * d,
      ]
      for (let j = 0; j < 5; j++) {
        b.tri([0, 0, 0], p(j, 1), p(j + 1, 1), j % 2 ? hue : amber)
        b.line([0, 0, 0], p(j, 1), cream)
      }
    }
  }, true)
  tail.position.x = -0.075
  fish.add(tail)
  fish.userData.wag = (t) => (tail.rotation.y = 0.64 * Math.sin(t * 4))
  return fish
}
export function fishlight(stage, flares) {
  const move = street(stage, 14, 0.331, 0.6)
  const party = [cinnabar, '#29a095', '#ff9c35'].map((color, i) => {
    const lamp = fishLamp(color),
      p = walker(i * 3 + 2, i === 1 ? 'woman' : 'neighbour')
    const pole = model((b) => b.beam([0.071, 0.116, 0.047], [0.071, 0.426, 0.047], 0.004, ink))
    p.body.add(pole)
    p.body.position.x = (1 - i) * 0.384
    stage.group.add(lamp, p.body)
    return { p, lamp }
  })
  const glow = flares(stage, party.length, 0xffbb51, 0.45)
  // The attendants keep the pole in their right hand. Only the one
  // passing a waving neighbour raises the free sleeve to answer.
  stage.reply = (lead, t) => {
    const r = lead?.reaction
    if (r?.gesture !== 'wave' || r.age < 0.42) return
    const { position, rotation } = stage.group
    const dx = lead.motion.x - position.x,
      dz = lead.motion.z - position.z
    const along = dx * Math.cos(rotation.y) - dz * Math.sin(rotation.y)
    const greeting = r.weight * clamp((r.age - 0.42) / 0.36, 0, 1)
    for (const { p } of party) {
      const u = clamp(1 - Math.abs(along - p.body.position.x) / 0.47, 0, 1)
      const w = greeting * u * u * (3 - 2 * u)
      const arm = p.arms[0][0]
      arm.rotation.z += (2.12 + 0.21 * Math.sin(t * 8) - arm.rotation.z) * w
      arm.rotation.y = w * (0.57 + 0.31 * Math.sin(t * 9))
    }
  }
  return (t, k) => {
    move(3.6 * (t / (stage.event.end - stage.event.start) - 0.5), k, 0.51)
    party.forEach(({ p, lamp }, i) => {
      walkPose(p, t * 5.3 + i)
      p.arms[0][0].rotation.y = 0
      p.arms[1][0].rotation.z = 1.25
      lamp.position.set(p.body.position.x + 0.071, 0.472 + 0.009 * Math.sin(4 * t + i), 0.047)
      lamp.rotation.z = 0.145 * Math.sin(4 * t + i)
      lamp.userData.wag(t + i)
      glow(i, lamp.position.x, lamp.position.y, 0.047, k * (0.84 + 0.11 * Math.sin(5 * t + i)))
    })
  }
}

export function cuju(stage) {
  const locate = street(stage, 19, 0.198, 0.53)
  const ball = model((b) => {
    oval(b, 0, 0, 0, 0.032, 0.032, 0.032, '#d58037', 14)
    for (let i = 0; i < 8; i++) {
      const a = (i * TAU) / 8
      const p = (j) =>
        arc(
          a + Math.sin(j * 0.48) * 0.31,
          0.033 * Math.sin((j * Math.PI) / 10),
          0.033 * Math.cos((j * Math.PI) / 10),
        )
      b.path(
        Array.from({ length: 11 }, (_, j) => p(j)),
        i % 2 ? cream : ink,
      )
    }
    for (const s of [-1, 1]) b.ball(0, s * 0.031, 0, 0.012, 0.005, 0.012, red)
  })
  stage.group.add(ball)
  stage.interest = ball.position.clone()
  const kids = [walker(1, 'youngster'), walker(2, 'youngster')]
  kids.forEach((p, i) => {
    p.body.position.x = i ? 0.337 : -0.337
    p.body.rotation.y = i ? Math.PI : 0
    stage.group.add(p.body)
  })
  return (t, k) => {
    locate(0, k, 0.42)
    const turn = t / 1.13,
      u = turn % 1,
      sign = Math.floor(turn) % 2 ? -1 : 1
    ball.position.set((2 * u - 1) * 0.272 * sign, 0.05 + 1.24 * u * (1 - u), 0)
    ball.rotation.set(0.28, turn, -turn * 7)
    stage.interest
      .copy(ball.position)
      .multiplyScalar(k)
      .applyQuaternion(stage.group.quaternion)
      .add(stage.group.position)
    kids.forEach((p, i) => {
      const f = Math.max(0, Math.cos(Math.PI * (turn - i))) ** 14
      walkPose(p, 0.02, t)
      p.legs[0].rotation.z = 0.11 + f * 0.95
      p.body.rotation.z = 0.17 * f
      for (const [arm, d] of p.arms) {
        arm.rotation.z = 0.21 + d * f * 0.65
        arm.rotation.x = d * (0.3 + f * 0.3)
      }
    })
  }
}

function teaSet() {
  return model((b) => {
    for (const s of [-1, 1])
      for (const t of [-1, 1]) {
        b.box(s * 0.059, 0, t * 0.161, 0.017, 0.112, 0.017, ink)
        b.box(s * 0.059, 0.024, t * 0.161, 0.023, 0.007, 0.023, amber)
      }
    b.box(0, 0.082, 0, 0.122, 0.036, 0.331, '#844529')
    b.box(0, 0.108, 0, 0.164, 0.014, 0.392, '#ab6037')
    b.box(0, 0.12, 0, 0.173, 0.006, 0.4, '#d99952')
    for (let j = -2; j <= 2; j++) b.line([j * 0.028, 0.127, -0.196], [j * 0.028, 0.127, 0.196], '#915530')
    for (const z of [-0.061, 0.026]) {
      b.beam([0, 0.126, z], [0, 0.133, z], 0.037, amber, 0.039, 14)
      b.beam([0, 0.131, z], [0, 0.163, z], 0.014, '#343f3c', 0.034, 16)
      b.beam([0, 0.163, z], [0, 0.165, z], 0.035, rimColor, 0.035, 16)
      b.beam([0, 0.165, z], [0, 0.166, z], 0.031, '#83502d', 0.031, 16)
    }
    for (const z of [-0.143, 0.119]) {
      const c = z > 0 ? '#74aca0' : '#ebe1be'
      oval(b, 0, 0.165, z, 0.036, 0.043, 0.036, c)
      b.beam([0, 0.187, z], [0, 0.213, z], 0.019, c, 0.013, 10)
      b.beam([0, 0.211, z], [0, 0.221, z], 0.021, ink, 0.005, 12)
      if (z > 0) {
        b.beam([0.021, 0.16, z], [0.058, 0.205, z], 0.012, c, 0.006, 9)
        b.path(
          [
            [-0.02, 0.194, z],
            [-0.05, 0.196, z],
            [-0.054, 0.169, z],
            [-0.025, 0.15, z],
          ],
          jade,
        )
      }
    }
  })
}
const rimColor = '#deae58'
export function tea(stage) {
  const locate = street(stage, 21, 0.166, 0.52)
  stage.yaw = Math.PI - 0.67
  const bench = teaSet()
  const master = model((b) => {
    const a = { ...appearance(4, 'neighbour'), color: jade }
    clothes(b, a)
    coiffure(b, a)
    for (const s of [-1, 1]) {
      b.beam([0, 0.068, s * 0.021], [0, 0.012, s * 0.022], 0.016, ink)
      b.beam([-0.01, 0.009, s * 0.022], [0.029, 0.009, s * 0.022], 0.012, ink)
      b.beam([0, 0.158, s * 0.03], [0.04, 0.15, s * 0.05], 0.018, jade, 0.02, 8)
    }
    b.beam([0.04, 0.15, 0.05], [0.085, 0.168, 0.05], 0.021, jade, 0.014, 8)
    b.ball(0.083, 0.17, 0.05, 0.013, 0.011, 0.013, '#dfae81')
  })
  master.position.x = -0.119
  // Acknowledge a visitor's salute with a short bow over the tea table.
  stage.reply = (lead) => {
    const r = lead?.reaction
    const nod = r?.gesture === 'salute' ? Math.sin(Math.PI * clamp((r.age - 0.63) / 1.22, 0, 1)) ** 2 : 0
    master.rotation.z = -0.13 * nod * (r?.weight ?? 0)
  }
  const wrist = model((b) => {
    b.beam([-0.079, -0.059, 0.012], [-0.014, -0.006, 0], 0.019, jade, 0.013, 9)
    b.beam([-0.019, -0.01, 0], [0, 0, 0], 0.013, cream, 0.012)
    b.beam([0, -0.044, 0], [0, 0.028, 0], 0.006, '#986434', 0.004)
    for (let j = 0; j < 9; j++) b.line([0, -0.042, 0], arc((j * TAU) / 9, 0.013, -0.06), amber)
    oval(b, 0, 0, 0, 0.013, 0.012, 0.012, '#dfa175')
  })
  const foam = model((b) => {
    for (let i = 0; i < 32; i++)
      b.ball(...arc(i * 2.399, 0.023 * Math.sqrt(i / 32), 0), 0.007, 0.003, 0.007, i % 3 ? cream : '#edce89')
  })
  master.add(wrist)
  stage.group.add(bench, master, foam)
  const steam = Array.from({ length: 6 }, () => {
    const w = model((b) => {
      for (let j = 0; j < 8; j++)
        b.line(
          [0.003 * Math.sin(j * 0.77), 0.004 * j, 0],
          [0.003 * Math.sin((j + 1) * 0.77), 0.004 * (j + 1), 0],
          '#fff9dd',
        )
    })
    stage.group.add(w)
    return w
  })
  return (t, k) => {
    locate(0, k, 0.19)
    const whisk = 0.5 + 0.5 * Math.sin(t * 1.4)
    wrist.position.set(
      -master.position.x + 0.009 * Math.sin(27 * t),
      0.23 + 0.003 * Math.cos(14 * t),
      -0.061 + 0.011 * Math.cos(27 * t),
    )
    wrist.rotation.z = 0.13 * Math.sin(27 * t)
    foam.position.set(0, 0.169, -0.061)
    foam.scale.setScalar(0.45 + 0.55 * whisk)
    steam.forEach((w, i) => {
      const u = (0.59 * t + i / 6) % 1
      w.position.set(
        0.012 * Math.sin(4 * u + i) + 0.022 * u,
        0.173 + 0.096 * u,
        (i % 2 ? 0.026 : -0.061) + 0.008 * Math.cos(i + t),
      )
      w.scale.setScalar(Math.sin(Math.PI * u))
    })
  }
}
