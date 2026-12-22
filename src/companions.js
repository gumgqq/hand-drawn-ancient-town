import { builds, makeLeg, stride } from './petGait.js'
import { portrait, eyes, blink, eyePivot, tongue } from './petFaces.js'
import { AnimalInk, loft, mix, profileAt, stroke } from './fauna.js'

// Fur colours are painted on the same rings as the body, including the
// irregular borders of the white bib, tabby stripes and saddle patches.
const milk = '#fff1d9',
  ginger = '#b96a37',
  charcoal = '#3e3b38'
export const coats = [
  { name: '橘白猫', fur: '#dea05d', mark: '#a5562b', ear: '#c87a3d', eyes: '#819466' },
  { name: '黄毛犬', dog: true, fur: '#da9d54', mark: '#97592f', ear: '#ac6432' },
  { name: '狸花猫', fur: '#9f8870', mark: '#453630', ear: '#695445', eyes: '#b8974a' },
  { name: '黑背犬', dog: true, fur: '#383536', mark: '#c6834c', ear: '#423633' },
  { name: '三花猫', fur: milk, mark: charcoal, ear: ginger, eyes: '#769b86' },
  { name: '花斑犬', dog: true, fur: milk, mark: '#915132', ear: '#76422d', drop: true },
]
export const companionCount = (n) => (n < 1 ? 0 : n < 12 ? 2 : n < 36 ? 4 : 6)

function part(draw) {
  const b = new AnimalInk()
  b.at(0, 0, 0, 0, 0.001, draw)
  return b.build()
}

// Each section pairs the dorsal and ventral contours. From the shoulder on,
// the same surface rises up the nape and folds under the jaw. Repose the
// neck in the same topology for lowered heads, including every fur stroke.
function torso(b, i, lower) {
  const { dog, fur, mark } = coats[i]
  const { height: h, width, front, rear } = builds[i]
  const hip = rear + 2
  const belly = h * (dog ? 0.457 : 0.491),
    waist = belly + (dog ? 7.18 : 3.37)
  const ruff = dog ? 1.28 : 0
  const profile = [
    [hip - 16, h - 15, hip - 16, h - 15.04, 0.04],
    [hip - 14, h - 7.8, hip - 13, h - 23, 8.28],
    [hip - 8, h - 2.18, hip - 7, belly + 2.96, 13.8],
    [hip + 0.7, h + (dog ? 0.2 : 2.1), hip + 1, belly + 1.93, 15.9],
    [hip + 9, h + (dog ? 0.09 : 2.77), hip + 8, waist - 2.63, 15.03],
    [-11, h + (dog ? -1.82 : 0.21), -11, waist + 0.8, dog ? 12.41 : 13.21],
    [0, h - 1.38, 0, waist - 1.97, 13.97],
    [10, h - 0.38, 10, belly + 0.74, 15.67],
    [front - 10, h + 1.15, front - 6, belly - 0.68, 16.48],
    [front - 5, h + (lower ? 1.59 : 4.25), front + 2, belly - 0.71, 16.55],
    ...(lower
      ? [
          [front + 4, h + 0.71, front + 10, belly + 1.04, 15.68],
          [front + 14, h - 6.04, front + 17, belly + 2.72, 14.19],
          [front + 25, h - 16.62, front + 21, belly - 0.65, 13.12],
          [front + 33, 40.72, front + 25, 23.82, 10.15],
          [front + 33, 30.6, front + 33, 30.58, 0.05],
        ]
      : [
          [front + 0.42, h + (dog ? 12.75 : 9.51), front + 10.27, belly + 3.42, 15.2 + ruff],
          [front + 6.1, h + (dog ? 19.91 : 14.47), front + 15.36, belly + 10.45, 14.41 + ruff],
          [front + 12.1, h + (dog ? 22.58 : 16.55), front + 19.92, h - 9.01, 13.77 + ruff],
          [front + 19, h + (dog ? 15.17 : 11.17), front + 23, h - 2.54, 10.3],
          [front + 22, h + 5.42, front + 22, h + 5.35, 0.05],
        ]),
  ]
  const section = (j, t, extra = 0) => {
    const [x, y, a, r, w] = profileAt(profile, j)
    const c = Math.cos(t),
      s = Math.sin(t),
      k = (1 + c) * 0.5
    // Scapula, loin and hip ridges carry into the near leg. The chest
    // tapers below the ribs and flares into the ruff behind the jaw.
    const sternum = Math.max(0, -c)
    const flank = Math.sin(t) ** 2
    const shoulder = 1.16 * Math.exp(-((j - 8.97 - 0.34 * c) ** 2) * 2.7)
    const thigh = 0.74 * Math.exp(-((j - 3.15 + 0.53 * c) ** 2) * 1.17)
    const ridge = (shoulder + thigh) * flank
    const nape = Math.max(0, Math.min(1, (j - 9.4) * 0.37))
    return [
      a + (x - a) * k + extra * sternum * nape,
      r + (y - r) * k + extra * c,
      s * (w * width * (1 - 0.119 * sternum) + ridge + extra),
    ]
  }
  const marking = (j, t, [x, y, z]) => {
    const ripple =
      1.42 * Math.sin(x * 0.41 + z * 0.23) +
      1.09 * Math.cos(y * 0.72 - z * 0.31) +
      0.73 * Math.sin(x * 0.89 + 0.53 * y)
    const signed = (cx, cy, r) => 0.5 + (r - Math.hypot(x - cx, y - cy) + ripple) / 4.3
    const back = Math.cos(t)
    let pigment = fur
    if (i === 4) {
      pigment = mix(milk, ginger, Math.max(signed(5, h - 8, 16), z < 0 ? signed(-34, h - 19, 13) : 0))
      pigment = mix(pigment, charcoal, Math.max(signed(-25, h - 6, 16), z < 0 ? signed(23, h - 6, 9) : 0))
    } else if (i === 5) {
      pigment = mix(
        milk,
        mark,
        Math.max(signed(-23, h - 9, 18), signed(-5, h, 13), z < 0 ? signed(10, h - 14, 9) : 0),
      )
    } else if (i === 3) {
      pigment = mix(fur, mark, (-0.36 - back + 0.041 * ripple + 0.115 * Math.sin(j * 1.52)) * 2.26)
      pigment = mix(pigment, '#231f20', 0.12 + 0.36 * Math.max(0, back) ** 2)
    } else if (i === 1) {
      // Ochre guard hairs on the spine, creamy gold along the flanks.
      const saddle = Math.max(0, back + 0.07 * Math.cos(j * 1.3 + z * 0.19))
      pigment = mix(fur, mark, 0.083 + 0.57 * saddle ** 4)
      pigment = mix(pigment, '#fae1ad', (0.34 - back + 0.044 * ripple) * 0.68)
    } else {
      const grain = 0.103 * Math.sin(x * 0.7 + y * 0.92 + z * 1.27) + 0.041 * Math.cos(z * 1.44 + x * 0.59)
      pigment = mix(fur, mark, 0.145 + grain + 0.28 * Math.max(0, back) ** 3)
      pigment = mix(pigment, milk, (-back - 0.19) * 0.57)
    }
    const bib = Math.min(1, Math.max(0, (j - 8.47) * 0.29))
    const ivory = i === 3 ? '#d49053' : i === 2 ? '#e5cfaf' : milk
    const colour = mix(pigment, ivory, (-back - 0.742 + bib * 0.66 + ripple * 0.058) * 2.17)
    return colour.multiplyScalar(0.96 + 0.044 * back + 0.023 * ripple)
  }
  loft(
    b,
    42,
    28,
    (u, t) => section(14 * u, t),
    (u, t, p) => marking(14 * u, t, p),
  )
  for (const s of [-1, 1]) {
    if (i === 0 || i === 2) {
      // Broken mackerel markings bend round the ribs. Let a few short
      // secondary bars split from the broader ones as the coat turns.
      const bars = [
        [1.96, 0.92, 0.124, -0.21],
        [2.61, 1.52, 0.166, 0.21],
        [3.13, 1.13, 0.094, -0.18],
        [3.72, 1.71, 0.131, 0.46],
        [4.57, 1.89, 0.174, -0.41],
        [5.31, 1.07, 0.14, -0.25],
        [6.22, 1.82, 0.184, -0.21],
        [6.82, 0.98, 0.082, 0.05],
        [7.44, 1.34, 0.117, -0.24],
        [8.18, 1.73, 0.179, 0.22],
        [8.95, 1.11, 0.135, 0.41],
        [9.64, 0.84, 0.106, -0.12],
      ]
      for (const [k, [start, length, weight, lean]] of bars.entries()) {
        const phase = k * 1.98 + i * 0.31 + s * 0.32
        const twist = Math.sin(phase)
        const curve = (u, v = 0, lift = 0.21) => {
          const a =
            start + lean * u - (0.16 + 0.17 * twist) * Math.sin(3.58 * u) + 0.087 * Math.sin(u * 6 + phase)
          const t = 0.032 + 0.33 * Math.max(0, twist) + length * u
          return section(a + weight * v * (1 + 0.12 * Math.sin(phase + 11 * u)), s * t, lift)
        }
        stroke(b, (u, v) => curve(u, v * 1.68, 0.095), mix(mark, fur, 0.59), 10)
        stroke(b, (u, v) => curve(u, v, 0.184), mix(mark, fur, 0.105 + 0.15 * Math.abs(twist)), 11)
        if (k % 3 !== 1)
          stroke(
            b,
            (u, v) => curve(0.37 + 0.62 * u, 0.55 * v + (2.4 + 0.84 * twist) * u, 0.165),
            mix(mark, fur, 0.28),
            7,
          )
        for (let n = 0; n < 3; n++) {
          const begin = 0.28 + n * 0.187 + twist * 0.05
          stroke(
            b,
            (u, v) => curve(begin + 0.23 * u, -1.14 + 0.115 * v - 0.68 * u, 0.25),
            mix(fur, mark, 0.54),
            5,
          )
        }
      }
    }
    for (let k = 0; k < 143; k++) {
      const j = 1.85 + b.rand() * 10.7
      const a = s * (0.19 + 2.47 * b.rand())
      const c = marking(j, a, section(j, a))
      const len = 0.28 + 0.295 * b.rand()
      const neck = j > 9.1
      stroke(
        b,
        (u, v) =>
          section(
            j - u * len,
            a + s * (u * (neck ? 0.31 : 0.174) + v * (neck ? 0.026 : 0.019)),
            0.15 + u * (neck ? 1.19 : 0.24),
          ),
        mix(c, k % 4 ? milk : mark, k % 4 && i === 3 ? 0.047 : 0.169),
        4,
      )
    }
  }
}

// The tail changes shape along its length. A hinge at the root provides
// the sweep, with a second weighted bend reserved for the much lighter tip.
const tailSet = [-0.036, -0.233, 0.449, -0.106, 0.193, 0.16]
function tail(b, i, flick) {
  const { dog, drop, fur, mark } = coats[i]
  const path =
    i === 3
      ? [
          [0, 0, 4.84],
          [-12, 0.11, 5.93],
          [-21, 2.91, 6.37],
          [-31, 8.29, 5.89],
          [-39, 15.89, 5.34],
          [-43.3, 24.27, 4.5],
          [-44.3, 31.41, 3.34],
          [-43.17, 36.05, 2.04],
          [-41.24, 39.1, 0.07],
        ]
      : i === 2
        ? [
            [0, 0, 4.92],
            [-12, 1.17, 4.7],
            [-25.3, 5.22, 4.41],
            [-35.41, 14.19, 4.33],
            [-40.06, 24.9, 4.13],
            [-40.4, 35.75, 3.88],
            [-38.44, 44.47, 3.73],
            [-34.2, 49.87, 3.63],
            [-29.7, 51.41, 3.31],
            [-26.54, 50.62, 3.2],
            [-24.68, 50.03, 2.63],
            [-23.43, 49.04, 0.04],
          ]
        : drop
          ? [
              [0, 0, 4.4],
              [-10, -4, 6.68],
              [-19, -4.48, 6.76],
              [-31, -1.78, 5.32],
              [-40, 4.93, 3.35],
              [-47, 12.43, 0.04],
            ]
          : dog
            ? [
                [0, 0, 4.3],
                [-9, 5.4, 5.11],
                [-13, 13, 5.72],
                [-11, 21.5, 6.46],
                [-5, 28.61, 6.02],
                [5, 30.2, 5.75],
                [14, 27.83, 5.46],
                [21.3, 24.59, 4.07],
                [26, 18.8, 2.54],
                [28.61, 14.74, 0.25],
              ]
            : [
                [0, 0, 4.62],
                [-12, 1.9, 4.37],
                [-23, 10, 3.96],
                [-29.7, 21.89, 3.8],
                [-31.68, 34.35, 3.55],
                [-31.4, 45.36, 3.27],
                [-34.42, 53.6, 3.11],
                [-38.38, 56.82, 3.02],
                [-43.14, 56.35, 2.74],
                [-45.42, 53.92, 2.51],
                [-46.06, 51.7, 1.82],
                [-46.24, 49.79, 0.05],
              ]
  const last = path.length - 1
  const surface = (u, t, extra = 0) => {
    const j = u * last
    const [x, y, r] = profileAt(path, j)
    const [a, d] = profileAt(path, Math.min(last, j + 0.01))
    const [v, k] = profileAt(path, Math.max(0, j - 0.01))
    const angle = Math.atan2(d - k, a - v)
    const plume = dog ? 1.09 - 0.22 * Math.cos(t) : 1
    const size = r * plume + extra
    const curl = flick * (u * u * (3 - 2 * u))
    return [
      x - size * Math.sin(angle) * Math.cos(t) + curl * (dog ? 2.5 : 5),
      y + size * Math.cos(angle) * Math.cos(t) - curl * 6,
      Math.sin(t) * size + Math.sin(u * 4.3) * 2.64 + curl * 15,
    ]
  }
  const hue = (u, t) => {
    const shade = u + 0.009 * Math.cos(3 * t + u * 8)
    let c = drop ? mark : fur
    if (!dog) {
      const bar =
        0.27 +
        0.48 * Math.cos(shade * 42.8 - 1.2 + 1.23 * Math.sin(shade * 9.35) + 0.68 * Math.cos(t + shade * 2.6))
      c = mix(i === 4 ? ginger : fur, i === 4 ? charcoal : mark, bar)
    }
    if (i === 2 || i === 3) return mix(c, i === 3 ? '#211e1b' : mark, (u - 0.72) * 6)
    return mix(c, milk, (shade - (dog ? 0.69 : 0.85)) * 10)
  }
  loft(b, 35, 12, surface, hue)
  for (let j = 0; j < (dog ? 125 : 38); j++) {
    const t = 2.399 * j,
      u = 0.052 + b.rand() * 0.816
    const colour = mix(hue(u, t), j % 3 ? milk : mark, i === 3 ? 0.047 : 0.19)
    stroke(
      b,
      (k, v) => surface(u + 0.128 * k, t + 0.17 * k + v * 0.052, 0.16 + k * (dog ? 1.45 : 0.33)),
      colour,
      4,
    )
  }
}

function flexible(draw) {
  const group = part((b) => draw(b, false))
  const mesh = group.children[0]
  const alternate = part((b) => draw(b, true)).children[0].geometry
  for (const field of ['position', 'normal'])
    mesh.geometry.morphAttributes[field] = [alternate.attributes[field]]
  mesh.updateMorphTargets()
  return group
}

// Only the ears flex. Store their second pose once in the head mesh,
// so a flick neither adds a draw call nor rebuilds the fur in motion.
function earPose(head, spans, index) {
  const mesh = head.children[0]
  const geo = mesh.geometry
  const alert = geo.attributes.position.clone()
  for (const [first, last, s] of spans) {
    for (let j = first; j < last; j++) {
      const x = alert.getX(j),
        y = alert.getY(j),
        z = alert.getZ(j)
      if (index === 5 || index === 1) {
        const fall = index === 5 ? Math.max(0, 0.011 - y) : Math.max(0, 0.012 - y)
        alert.setXYZ(j, x - 0.21 * fall, y + 0.081 * fall, z + s * fall * 0.116)
      } else {
        const lift = Math.max(0, y - 0.007) * (s > 0 ? 1 : 0.42)
        alert.setXYZ(j, x - 0.375 * lift, y - 0.117 * lift, z + s * 0.275 * lift)
      }
    }
  }
  geo.morphAttributes.position = [alert]
  mesh.updateMorphTargets()
}
export function companion(index) {
  const coat = coats[index],
    { dog } = coat
  const form = builds[index]
  const body = flexible((b, lower) => torso(b, index, lower))
  const earSpans = []
  const head = part((b) => portrait(b, coat, index, earSpans)),
    gaze = part((b) => eyes(b, coat))
  const brush = flexible((b, flick) => tail(b, index, flick))
  earPose(head, earSpans, index)
  const trunk = body.children[0]
  body.add(head, brush)
  head.add(gaze)
  const pant = index === 1 && part(tongue)
  if (pant) head.add(pant)
  gaze.position.y = eyePivot
  body.scale.setScalar(dog ? 1.17 : 0.96)
  const legs = []
  for (const d of [-1, 1])
    for (const s of [-1, 1]) {
      const limb = makeLeg(part, coat, index, s, d)
      body.add(limb.leg)
      legs.push(limb)
    }
  let lastStep, lastMoving
  function pose(step, time, moving = 1) {
    const look = time + index * 1.38
    gaze.scale.y = blink(look)
    const flick = Math.max(0, Math.cos(look * 1.83 + 0.3 * Math.sin(look * 2.67))) ** 26
    const bounce = index === 1 || coat.drop ? (0.5 + 0.5 * Math.sin(step * 2 - 0.9)) * moving : 0
    head.children[0].morphTargetInfluences[0] = Math.max(flick, 0.69 * bounce)
    const sniff = (1 - moving) * (0.5 + 0.5 * Math.cos(look * 2.6)) ** 2
    if (pant) {
      // Draw the tongue back inside the muzzle before sniffing the ground.
      const out = moving * (0.54 + 0.46 * Math.sin(look * 1.43) + 0.064 * Math.sin(look * 9.4))
      pant.visible = out > 0.14
      pant.scale.y = Math.max(0.01, out)
      pant.position.set(-0.0017 * (1 - out), -0.00792 * (1 - out), 0)
    }
    const sway = Math.sin(step) * moving
    const rise = 0.00084 * Math.cos(2 * step - 0.35) * moving + 0.00057 * Math.cos(look * 2.8) * (1 - moving)
    trunk.position.y = rise
    trunk.rotation.z = 0.021 * sway * (dog ? 0.46 : 1)
    trunk.morphTargetInfluences[0] = sniff
    const h = form.height + (dog ? 13.6 : 6.72),
      low = dog ? (coat.drop ? 29.6 : 31.2) : 26.5
    head.position.set(
      0.001 * (form.front + 18.5 + 13.15 * sniff),
      0.001 * (h + (low - h) * sniff) + rise + 0.001 * sway,
      0.00128 * sway,
    )
    head.rotation.set(
      0.052 * Math.sin(look * 1.6),
      0.175 * Math.sin(look * 1.36) + 0.31 * (1 - moving) * (1 - sniff) * Math.sin(look * 2.8),
      -0.085 -
        (dog ? 0.748 : 0.948) * sniff +
        0.026 * Math.cos(step * 2) * moving +
        0.048 * Math.sin(look * 1.94),
    )
    brush.position.set(0.001 * (form.rear - 5), 0.001 * (form.height - 10) + rise - 0.00067 * sway, 0)
    brush.rotation.x = (dog ? 0.52 : 0.19) * Math.sin(look * (dog ? 5.92 : 2.5))
    brush.rotation.z =
      (dog ? 0.09 : 0.135) * Math.cos(look * (dog ? 4.1 : 2.42)) + 0.161 * sniff + tailSet[index]
    brush.children[0].morphTargetInfluences[0] = 0.5 + 0.5 * Math.sin(look * (dog ? 5.92 : 2.84) - 1.8)
    // A resting animal can turn its head without uploading four leg meshes.
    if (moving === lastMoving && (!moving || step === lastStep)) return
    for (const limb of legs) stride(limb, step, moving)
    lastStep = step
    lastMoving = moving
  }
  pose(0, 0)
  const strideRate = (2 * Math.PI * 1000) / form.length
  const pace = form.tempo * form.length * 0.001 * body.scale.x
  return {
    body,
    head,
    gaze,
    brush,
    legs,
    pose,
    index,
    strideRate,
    pet: true,
    job: dog ? 'dog' : 'cat',
    pace,
    speed: pace / 0.308,
  }
}
