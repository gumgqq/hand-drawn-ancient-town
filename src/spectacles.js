import { Bystanders } from './reactions.js'
import { creature, loft, mix, oval as round, plume, profileAt, stroke } from './fauna.js'
import { oval } from './ornament.js'
import { bridal, fishlight, cuju, tea } from './fairs.js'
import { ducks, wildlife } from './wildlife.js'
import { dragon } from './dragon.js'
import * as T from 'three'
import { TAU, forget } from './ink.js'
import { model, procession, rainWalk } from './pageant.js'
import { clamp, random, river, zAt } from './world.js'
import { mountainous } from './land.js'

const gold = '#ffc355',
  pale = '#fff3c9',
  ink = '#293f49',
  vermilion = '#cc3524'
const smooth = (x) => T.MathUtils.smoothstep(x, 0, 1)
const circle = (a, r, y) => [r * Math.cos(a), y, r * Math.sin(a)]
const tint = ['#c7422d', '#388a87', '#eda039', '#535579', '#de7066']

function koi(red) {
  const goldLeaf = mix(red, '#ffd781', 0.53)
  function fan(b, point, n) {
    for (let j = 0; j < n; j++) {
      const a = j / n,
        d = (j + 1) / n
      for (let k = 0; k < 8; k++) {
        const t = k / 8,
          v = (k + 1) / 8
        b.quad(
          point(t, a),
          point(t, d),
          point(v, d),
          point(v, a),
          mix(red, pale, 0.32 * t * t + 0.1 * (j % 2) + 0.2 * Math.cos(a * 3) * t),
        )
      }
      b.path(
        Array.from({ length: 9 }, (_, k) => point(k / 8, a)),
        j === 0 ? '#ab4c26' : goldLeaf,
      )
    }
    b.path(
      Array.from({ length: n + 1 }, (_, j) => point(1, j / n)),
      pale,
    )
  }
  const fish = creature((b) => {
    const profile = [
      [-91, 2, 0.02, 0.02],
      [-81, 2, 9, 5],
      [-56, 0, 16, 11],
      [-26, 0, 27, 22],
      [9, 1, 38, 33],
      [38, 0, 36, 34],
      [63, -1, 25, 24],
      [81, 0, 11, 13],
      [86, 0, 0.02, 0.02],
    ]
    const scale = (u, t, lift = 0) => {
      const [x, y, h, w] = profileAt(profile, 8 * u)
      return [x * 0.001, (y + (h + lift) * Math.cos(t)) * 0.001, (w + lift) * Math.sin(t) * 0.001]
    }
    loft(
      b,
      40,
      28,
      (u, t) => scale(u, t),
      (u, t, [x, y, z]) => {
        const edge = 0.04 * Math.sin(z * 212 + u * 51) + 0.06 * Math.sin(y * 257 - u * 30)
        const blush = Math.max(
          0.19 - Math.abs(u - 0.29) - 0.09 * Math.sin(t * 2),
          0.128 - Math.abs(u - 0.55) + 0.052 * Math.sin(3 * t),
          0.081 - Math.abs(u - 0.74) - 0.046 * Math.sin(t * 2),
        )
        return mix(
          '#fff0cd',
          red,
          Math.min((blush + 0.49 * edge) * 28, (Math.cos(t) + 0.56 + 0.17 * Math.sin(u * 38) + edge) * 4),
        )
      },
    )
    fan(
      b,
      (u, v) => [
        0.025 - 0.067 * v - u * (0.034 + 0.004 * Math.sin(6 * v)),
        0.029 - 0.021 * v + u * (0.028 - 0.008 * v + 0.004 * Math.cos(5 * v)),
        0.004 * u * Math.sin(v * 4),
      ],
      10,
    )
    round(b, 0.082, 0, 0, 0.006, 0.007, 0.011, '#c67550', 10)
    for (const s of [-1, 1]) {
      const p = (x, y, z) => [x, y, z * s]
      round(b, ...p(0.061, 0.009, 0.023), 0.008, 0.008, 0.005, goldLeaf, 10)
      round(b, ...p(0.062, 0.01, 0.025), 0.0058, 0.006, 0.004, ink, 10)
      b.ball(...p(0.063, 0.012, 0.029), 0.0019, 0.0019, 0.0019, pale)
      b.path([p(0.087, 0, 0), p(0.086, 0.001, 0.009), p(0.078, -0.003, 0.015)], '#884531')
      b.path(
        [p(0.081, 0, 0.008), p(0.091, -0.004, 0.017), p(0.093, -0.012, 0.027), p(0.086, -0.017, 0.032)],
        '#ae592f',
      )
      for (let row = 0; row < 5; row++)
        for (let j = 0; j < 10; j++) {
          const k = 0.22 + j * 0.04 + 0.019 * (row % 2),
            t = 0.28 + row * 0.366
          stroke(
            b,
            (u, v) => scale(k - 0.021 * Math.sin(Math.PI * u) + v * 0.004, s * (t + 0.33 * (u - 0.5)), 0.58),
            j % 3 ? goldLeaf : '#ecac5e',
            6,
          )
        }
      for (let j = 0; j < 2; j++)
        stroke(
          b,
          (u, v) =>
            scale(0.67 + j * 0.012 - 0.038 * Math.sin(Math.PI * u) + v * 0.005, s * (0.73 + 1.65 * u), 0.62),
          j ? pale : '#b76535',
          12,
        )
      fan(
        b,
        (u, v) =>
          p(
            0.037 - 0.015 * v - u * (0.028 + 0.029 * v),
            -0.009 + 0.009 * v - 0.013 * u + 0.008 * Math.sin(u * 3),
            0.028 + u * (0.034 + 0.01 * Math.sin(Math.PI * v) - 0.01 * v),
          ),
        8,
      )
    }
  })
  const tail = creature((b) => {
    for (const s of [-1, 1])
      fan(
        b,
        (u, v) => [
          -u * (0.038 + 0.038 * Math.sin(v * 1.68) + 0.004 * Math.sin(6 * v)),
          s * v * (0.007 + 0.035 * u * u + 0.009 * u * Math.sin(v * 2)),
          0.009 * Math.sin(3 * u) * v * s + 0.007 * u * u,
        ],
        9,
      )
  })
  // Bend the body from the gills back. The rays, scale strokes and wash
  // move together. The tail follows the tangent with a small phase lag.
  const skin = fish.children.slice()
  for (const mesh of skin) {
    const { geometry: g } = mesh
    const { position, normal } = g.attributes
    const flex = position.clone(),
      tilt = normal?.clone()
    for (let i = 0; i < position.count; i++) {
      const r = Math.max(0, (0.032 - position.getX(i)) / 0.113)
      flex.setZ(i, position.getZ(i) + 0.018 * r * r)
      if (tilt) tilt.setX(i, normal.getX(i) + 0.318 * r * normal.getZ(i))
    }
    g.morphAttributes.position = [flex]
    if (tilt) g.morphAttributes.normal = [tilt]
    mesh.updateMorphTargets()
  }
  tail.position.x = -0.081
  fish.add(tail)
  fish.userData.wag = (t) => {
    const beat = t * 14.6 + 0.43 * Math.sin(4.3 * t)
    const bend = Math.sin(beat)
    for (const mesh of skin) mesh.morphTargetInfluences[0] = bend
    tail.position.z = 0.018 * bend
    tail.rotation.y = Math.atan(0.318 * bend) + 0.43 * Math.sin(beat - 1.07)
  }
  return fish
}
function lotus(hue) {
  return model((b) => {
    for (let i = 0; i < 9; i++) {
      const a = (TAU * i) / 9
      b.quad(
        circle(a, 0.021, 0.01),
        circle(a - 0.39, 0.082, 0.021),
        circle(a, 0.106, 0.064),
        circle(a + 0.39, 0.082, 0.021),
        hue,
        i % 2 ? 0.81 : 1,
      )
      b.tri(
        circle(a, 0.021, 0.009),
        circle(a - 0.47, 0.073, 0.046),
        circle(a, 0.052, 0.085),
        i % 2 ? gold : pale,
      )
    }
    b.beam([0, 0, 0], [0, 0.012, 0], 0.076, '#c27542', 0.089, 9)
    b.ball(0, 0.05, 0, 0.034, 0.05, 0.034, '#ffea69')
    b.ball(0.001, 0.094, 0, 0.011, 0.027, 0.011, '#fffbe2')
  }, true)
}
function ripples() {
  return model((b) => {
    for (let j = 0; j < 2; j++)
      for (let i = 0; i < 28; i++) {
        if ((i + j) % 7 === 0) continue
        const p = (i) => circle((i * TAU) / 28, 0.159 + 0.058 * j, 0.005)
        b.line(p(i), p(i + 1), '#fffae1')
      }
  }, true)
}
function riverSong(stage) {
  const { event, group, focus } = stage,
    cx = event.position[0]
  const lamps = event.id === 'lotus'
  const groupCount = lamps ? 10 : 5
  const items = Array.from({ length: groupCount }, (_, i) => {
    const o = lamps ? lotus(i % 2 ? '#ff9f81' : '#fd5555') : koi(i % 2 ? '#ef5a26' : '#e39523')
    const rings = ripples()
    group.add(o, rings)
    return { o, rings }
  })
  const glow = lamps ? flares(stage, groupCount, 0xffc25e, 0.35) : null
  stage.zoom = lamps ? 9 : 11.8
  stage.yaw = 0.26
  stage.tilt = lamps ? 0.78 : 0.61
  return (t, k) => {
    const progress = t / (event.end - event.start)
    const center = cx + (lamps ? 1.7 : 1.3) * (progress - 0.5)
    focus.position.set(center, lamps ? -0.1 : 0.025, river(center))
    for (const [i, { o, rings }] of items.entries()) {
      const u = (t * 0.45 + 0.2 * i) % 1,
        leap = clamp((u - 0.23) / 0.55, 0, 1),
        arc = 4 * leap * (1 - leap)
      const x = center + (lamps ? (i - 4.5) * 0.227 : (i - 2) * 0.359 + 0.55 * (leap - 0.5))
      const z = river(x) + 0.106 * Math.cos(3 * i + t * 0.73)
      o.scale.setScalar(k * (lamps ? 0.86 + 0.09 * Math.sin(i) : 1))
      o.position.set(x, lamps ? -0.153 + 0.005 * Math.sin(4 * t + i) : -0.236 + 0.409 * arc, z)
      o.rotation.y = lamps ? i + 0.53 * t : -Math.atan2(river(x + 0.025) - river(x - 0.025), 0.05)
      o.rotation.z = lamps ? 0.076 * Math.sin(i + t) : Math.atan2(1.634 * (1 - 2 * leap), 0.55)
      if (lamps) glow(i, x, -0.088, z, k * (0.76 + 0.18 * Math.cos(t * 3 + i)))
      else o.userData.wag(t + i)
      rings.position.set(x, -0.153, z)
      const w = lamps
        ? 0.49 + 0.034 * Math.sin(t * 4 + i)
        : u < 0.23
          ? 0.5 + 2 * u
          : u > 0.77
            ? 0.24 + (u - 0.77) * 2.4
            : 0
      rings.scale.setScalar(k * w)
      rings.visible = w > 0
    }
  }
}

// One instanced glow per flock, with soft edges in the scene's own colour space.
function flares(stage, n, color, size) {
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: { hue: { value: new T.Color(color) } },
    vertexShader: `varying vec2 p;void main(){
     p=uv*2.-1.;vec4 center=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
     center.xy+=position.xy*length(instanceMatrix[0].xyz);
     gl_Position=projectionMatrix*center;
   }`,
    fragmentShader: `varying vec2 p;uniform vec3 hue;void main(){
     float d=dot(p,p);gl_FragColor=vec4(hue,.53*exp(-4.5*d)+.47*exp(-55.*d));
     #include <colorspace_fragment>
   }`,
  })
  const o = new T.InstancedMesh(new T.PlaneGeometry(size, size), material, n)
  o.frustumCulled = false
  stage.group.add(o)
  stage.dispose = () => {
    o.dispose()
    material.dispose()
  }
  const m = new T.Matrix4()
  return (i, x, y, z, r) => {
    o.setMatrixAt(i, m.makeScale(r, r, r).setPosition(x, y, z))
    if (i === n - 1) o.instanceMatrix.needsUpdate = true
  }
}
function fireflies(stage) {
  const [x, , z] = stage.event.position
  const rand = random(stage.event.seed)
  const seeds = Array.from({ length: 76 }, () => [
    rand() * 4 - 2,
    rand() * 0.56,
    rand() * 1.06 - 0.53,
    rand() * TAU,
  ])
  const glow = flares(stage, seeds.length, 0xdbff69, 0.155)
  // The abdomen sits at the centre of the existing glow. All the beetles
  // share a single tiny mesh and its instance buffer, even at dusk.
  const insect = creature((b) => {
    round(b, 0, 0, 0, 0.005, 0.0034, 0.0035, '#e2f18a', 7)
    round(b, 0.005, 0, 0, 0.0055, 0.0037, 0.004, '#473027', 7)
    round(b, 0.009, 0.0003, 0, 0.0033, 0.0034, 0.0038, '#b25b39', 6)
    round(b, 0.011, 0.0004, 0, 0.0032, 0.0029, 0.0031, '#3a3026', 6)
    for (const s of [-1, 1]) {
      const p = (x, y, z) => [x * 0.001, y * 0.001, z * s * 0.001]
      const wing = (u, v) => p(8 - 13 * u - 1.7 * v, 2 + 5 * u + 0.5 * Math.sin(3 * u), 2 + 9 * u + 2.7 * v)
      stroke(b, wing, '#d6cba2', 8)
      stroke(b, (u, v) => wing(u, 0.056 * v), '#9b7648', 5)
      stroke(b, (u, v) => p(8 - 13 * u, 3 + 3.3 * u, 1 + 4 * u + 1.7 * v), '#6e4430')
      stroke(b, (u, v) => p(8 - 11 * u, 3.4 + 3.1 * u, 1.5 + 4 * u + 0.16 * v), '#e4b972')
      b.ball(...p(12, 1, 2.4), 0.0011, 0.0013, 0.0011, '#191c19')
      b.ball(...p(12.3, 1.6, 3.1), 0.00034, 0.00034, 0.00034, '#fff2c7')
      b.beam(p(12, 1, 1), p(16, 3, 3), 0.00031, '#3e3127', 0.00012, 4)
      for (let j = 0; j < 3; j++)
        b.beam(p(5 + j * 2, -1, 2), p(2 + j * 4, -3.2, 4), 0.00031, '#58382a', 0.00014, 4)
    }
  }).children[0]
  const swarm = new T.InstancedMesh(insect.geometry, insect.material, seeds.length)
  swarm.frustumCulled = false
  stage.group.add(swarm)
  const endGlow = stage.dispose
  stage.dispose = () => {
    swarm.dispose()
    endGlow()
  }
  const pose = new T.Matrix4(),
    size = new T.Vector3()
  stage.focus.position.set(x, 0.38, z)
  stage.zoom = 7.1
  stage.tilt = 0.97
  return (t, k) =>
    seeds.forEach(([u, h, v, a], i) => {
      const dx = x + u + 0.125 * Math.cos(t * 1.3 + a)
      const y = 0.22 + h + 0.14 * Math.cos(t * 2.2 + a),
        dz = zAt(dx, 2.1 + v) + 0.13 * Math.sin(t + a)
      pose
        .makeRotationY(t * 1.3 + a)
        .scale(size.setScalar(k))
        .setPosition(dx, y, dz)
      swarm.setMatrixAt(i, pose)
      if (i === seeds.length - 1) swarm.instanceMatrix.needsUpdate = true
      glow(i, dx, y, dz, k * (0.18 + 0.96 * (0.5 + 0.5 * Math.sin(a + t * (2 + 0.027 * i))) ** 2))
    })
}
function flowersOfLight(stage) {
  const [x, , z] = stage.event.position,
    y = mountainous() ? 5.2 : 3.75
  const colors = ['#ffc06c', '#ff876c', '#a5e8ff', '#fff69a', '#efbaff']
  const rand = random(stage.event.seed)
  const n = 68
  const bursts = colors.map((c, j) => {
    const rays = Array.from({ length: n }, (_, i) => {
      const a = i * 2.4,
        h = (i * 2) / n - 1,
        r = Math.sqrt(1 - h * h),
        s = 0.62 + 0.53 * rand()
      return [s * Math.cos(a) * r, h * s, s * Math.sin(a) * r]
    })
    const g = new T.BufferGeometry(),
      v = new T.BufferAttribute(new Float32Array(n * 6), 3)
    g.setAttribute('position', v)
    const material = new T.LineBasicMaterial({
      color: c,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    })
    const o = new T.LineSegments(g, material)
    o.frustumCulled = false
    stage.group.add(o)
    return { o, v, rays, j }
  })
  const glow = flares(stage, n * 5, 0xffd58a, 0.158)
  const dispose = stage.dispose
  stage.dispose = () => {
    dispose()
    bursts.forEach(({ o }) => o.material.dispose())
  }
  stage.focus.position.set(x, y, z)
  stage.zoom = 3.55
  stage.tilt = 0.58
  return (t, k) => {
    for (const { o, v, rays, j } of bursts) {
      const u = (t * 0.23 + j * 0.4) % 1,
        cycle = Math.floor(t * 0.23 + j * 0.4)
      const cx = x + 1.81 * Math.sin(j * 17 + cycle),
        cy = y + 0.59 * Math.cos(j * 7 + cycle),
        cz = z + 1.2 * Math.cos(j * 2.4)
      const size = 0.011 + 1.1 * (1 - (1 - u) ** 4),
        fall = 1.13 * u * u
      o.material.opacity = k * (1 - smooth((u - 0.14) / 0.61))
      rays.forEach(([a, b, c], i) => {
        const px = cx + a * size,
          py = cy + b * size - fall,
          pz = cz + c * size
        v.setXYZ(i * 2, px, py, pz)
        v.setXYZ(i * 2 + 1, px - 0.135 * a, py - 0.135 * b + 0.212 * u, pz - 0.135 * c)
        glow(j * n + i, px, py, pz, k * (1 - smooth(u)) * (1.3 + 0.35 * Math.cos(i + t * 12)))
      })
      v.needsUpdate = true
    }
  }
}
function kite(color) {
  const body = model((b) => {
    for (const s of [-1, 1]) {
      const p = (x, y, z = 0) => [x, y, s * z]
      b.quad(p(-0.056, 0), p(0.11, 0.04), p(0.079, 0.065, 0.166), p(-0.026, 0.021, 0.122), color)
      b.tri(p(0.079, 0.065, 0.166), p(0.047, 0.056, 0.287), p(-0.026, 0.021, 0.122), ink)
      b.tri(p(0.044, 0.057, 0.209), p(0.048, 0.057, 0.128), p(-0.002, 0.033, 0.141), gold)
      b.tri(p(0.016, 0.026, 0), p(-0.193, -0.058, 0.128), p(-0.09, -0.014, 0), ink)
      b.tri(p(-0.034, 0.018, 0.021), p(-0.147, -0.03, 0.086), p(-0.086, 0, 0.015), color)
      b.path([p(0.115, 0.043, 0), p(0.079, 0.067, 0.166), p(0.047, 0.058, 0.287)], gold)
      // The roundel and scalloped feathers sit on the paper, above the bamboo spars.
      const dot = (i, r, k = 0) =>
        p(0.026 + r * Math.cos(i), 0.05 + 0.19 * r * Math.cos(i) + k, 0.089 + r * Math.sin(i))
      for (let i = 0; i < 10; i++) {
        const a = (i * TAU) / 10,
          d = ((i + 1) * TAU) / 10
        b.quad(dot(a, 0.014), dot(d, 0.014), dot(d, 0.035), dot(a, 0.035), i % 2 ? gold : pale)
        b.tri(dot(0, 0), dot(a, 0.015), dot(d, 0.015), ink)
        b.line(dot(a, 0.035), dot(d, 0.035), ink)
      }
      for (let j = 0; j < 4; j++) {
        const z = 0.166 + 0.02 * j
        b.tri(p(0.066, 0.065, z), p(0.04, 0.061, z + 0.033), p(0.015, 0.048, z - 0.019), j % 2 ? gold : color)
      }
      b.path([p(-0.015, 0.025, 0.014), p(-0.061, 0.004, 0.048), p(-0.16, -0.03, 0.101)], pale)
    }
    b.beam([-0.103, -0.011, 0], [0.119, 0.044, 0], 0.038, ink, 0.04)
    b.ball(0.103, 0.043, 0, 0.049, 0.036, 0.048, ink)
    b.ball(0.11, 0.069, 0, 0.017, 0.01, 0.017, gold)
  })
  return body
}
function smallFlier(kind, i) {
  const dove = kind === 'doves'
  const body = creature((b) => {
    if (dove) {
      // A continuous line from tail coverts through the breast and poll.
      const outline = [
        [-87, 6, 0.1, 0.1],
        [-64, 5, 14, 17],
        [-37, 2, 26, 29],
        [0, -1, 35, 36],
        [29, 2, 38, 37],
        [46, 8, 35, 32],
        [57, 18, 34, 27],
        [71, 29, 27, 24],
        [86, 30, 20, 20],
        [96, 26, 10, 13],
        [98, 25, 0.2, 0.2],
      ]
      loft(
        b,
        20,
        18,
        (u, t) => {
          const [x, y, h, w] = profileAt(outline, u * 10)
          return [x * 0.001, (y + h * Math.cos(t)) * 0.001, w * Math.sin(t) * 0.001]
        },
        (u, t, [x, y]) => {
          const pearl = mix('#e4ded6', '#fffaf0', 0.53 + 0.44 * Math.cos(t))
          return mix(pearl, '#87a4a1', 0.36 * Math.exp(-(((x - 0.059) * 94 + (y - 0.013) * 31) ** 2)))
        },
      )
      b.beam([0.09, 0.027, 0], [0.119, 0.022, 0], 0.008, '#b27444', 0.0018, 8)
      round(b, 0.097, 0.03, 0, 0.008, 0.005, 0.008, '#f8ddc0', 8)
      for (const s of [-1, 1]) {
        round(b, 0.078, 0.033, 0.0218 * s, 0.0068, 0.0066, 0.0029, '#bc793c', 8)
        round(b, 0.079, 0.033, 0.023 * s, 0.0048, 0.0048, 0.0028, ink, 8)
        b.ball(0.081, 0.035, 0.025 * s, 0.0012, 0.0012, 0.0012, pale)
        for (let j = 0; j < 4; j++) {
          const z = j * 0.011 * s
          plume(
            b,
            [-0.047, 0.005, z * 0.39],
            [-0.151 + 0.002 * j * j, 0.012 + 0.001 * j, z + s * 0.005],
            0.012,
            j % 2 ? '#d9ded7' : '#f8f0dc',
            s,
          )
          stroke(
            b,
            (u, v) => [
              0.062 - 0.03 * u,
              0.012 - j * 0.004 + 0.012 * u + v * 0.0016,
              s * (0.026 + 0.011 * Math.sin(u * 1.53)),
            ],
            j % 2 ? '#a3b9b4' : '#d3c8a7',
            5,
          )
        }
      }
    } else {
      loft(
        b,
        16,
        8,
        (u, t) => {
          const r =
            (0.002 + 0.0033 * Math.sin(Math.PI * u) + 0.0018 * smooth((u - 0.6) * 4)) *
            (0.92 + 0.08 * Math.cos(43 * u))
          return [-0.034 + 0.059 * u, 0.002 * Math.sin(u * 4) + r * Math.cos(t), r * Math.sin(t)]
        },
        (u, t) => mix(ink, '#bd8b52', 0.14 + 0.16 * Math.cos(43 * u) + 0.15 * Math.cos(t)),
      )
      round(b, 0.025, 0, 0, 0.008, 0.007, 0.007, '#382d26', 8)
      for (const s of [-1, 1]) {
        b.path(
          [
            [0.024, 0.003, 0.002 * s],
            [0.038, 0.015, 0.006 * s],
            [0.052, 0.017, 0.014 * s],
          ],
          ink,
        )
        b.ball(0.052, 0.017, 0.014 * s, 0.0023, 0.0023, 0.0023, ink)
        b.ball(0.029, 0.003, 0.005 * s, 0.002, 0.002, 0.002, pale)
      }
    }
  })
  const wings = [-1, 1].map((s) => {
    const wing = creature((b) => {
      const p = (x, z, h = 0) => [x, h, z * s]
      if (dove) {
        for (let k = 0; k < 10; k++) {
          const u = k / 9,
            tip = 0.099 + 0.096 * Math.sin(0.39 + u * 2.03)
          const x = -0.125 + 0.174 * u
          plume(
            b,
            p(-0.039 + 0.075 * u, 0.004),
            p(x, tip, 0.002 + 0.012 * u),
            0.019 - 0.004 * u,
            k % 3 ? '#eef0e9' : '#d4dcd8',
            s,
          )
          plume(
            b,
            p(-0.035 + 0.069 * u, 0.007, 0.007),
            p(x * 0.72, tip * 0.66, 0.013),
            0.018,
            k % 2 ? '#fcf6e4' : '#dbe0d9',
            s,
          )
          plume(
            b,
            p(-0.036 + 0.078 * u, 0.009, 0.012),
            p(x * 0.53, tip * 0.42, 0.018),
            0.016,
            k % 2 ? '#dfe8e4' : '#faf2df',
            s,
          )
        }
      } else {
        const hue = ['#e4892e', '#f3da91', '#69b5ae', '#dc7972'][i % 4]
        for (const hind of [true, false]) {
          // Fan from the wing root to a scalloped free edge. Hindwings
          // have small tails and paired eyespots on both faces.
          const petal = (u, r, lift = 0) => {
            const a = hind ? -1.33 + u * 1.61 : -0.39 + 1.54 * u
            const radius =
              (hind ? 0.077 : 0.11) *
              (0.57 + 0.43 * Math.sin(Math.PI * u) ** 0.66 + 0.026 * Math.cos(12 * Math.PI * u))
            const curl = hind ? 0.021 * Math.exp(-680 * (u - 0.19) ** 2) : 0
            const l = r * (radius + curl)
            return p(
              (hind ? -0.008 : 0.008) + l * Math.sin(a),
              0.003 + l * Math.cos(a),
              lift + (hind ? -0.003 : 0.002) + r * 0.008 * Math.cos(a * 2),
            )
          }
          for (let j = 0; j < 30; j++) {
            const u = j / 30,
              d = (j + 1) / 30
            for (let k = 0; k < 5; k++) {
              const r = k * 0.2,
                f = r + 0.2
              const c =
                k === 4 || !j || j === 29
                  ? ink
                  : mix(hue, k === 0 ? ink : pale, k === 0 ? 0.49 : 0.15 * k + 0.09 * Math.sin(u * 12))
              b.quad(petal(u, r), petal(u, f), petal(d, f), petal(d, r), c)
            }
            if (j % 5 === 0)
              b.path([petal(u, 0.05), petal(u, 0.48), petal(Math.max(0, u - 0.03), 0.82)], '#674937')
            if (j % 5 === 2) b.ball(...petal(u, 0.889), 0.0025, 0.0015, 0.0026, pale)
          }
          const t = hind ? 0.32 : 0.69
          for (const face of [-1, 1]) {
            b.ball(...petal(t, 0.66, 0.001 * face), 0.008, 0.0016, 0.008, ink)
            b.ball(...petal(t, 0.66, 0.002 * face), 0.0053, 0.0014, 0.0053, hind ? '#c05c32' : hue)
            b.ball(...petal(t, 0.69, 0.003 * face), 0.0026, 0.001, 0.0026, pale)
          }
        }
      }
    })
    body.add(wing)
    return wing
  })
  body.userData.flap = (t) => {
    const beat = t * (dove ? 19 : 30) + i + 0.44 * Math.sin(3 * t + i)
    const strength = 0.17 + 0.83 * smooth(0.54 + 0.74 * Math.cos(t * (dove ? 1.94 : 3.17) + i))
    const sweep = (dove ? 0.047 : 0.54) + strength * (dove ? 0.79 : 0.72) * Math.sin(beat)
    for (let j = 0; j < 2; j++) {
      const sign = j ? 1 : -1
      wings[j].rotation.x = sign * sweep
      wings[j].rotation.y = sign * strength * (dove ? 0.127 : 0.082) * Math.cos(beat)
    }
    body.rotation.z = (dove ? 0.025 : 0.115) + strength * (dove ? 0.043 : 0.09) * Math.sin(beat + 0.56)
  }
  return body
}

function flight(stage) {
  const { event, group, focus } = stage
  const [x, y, z] = event.position
  const paper = event.id === 'kite',
    doves = event.id === 'doves'
  const count = paper ? 3 : doves ? 7 : 11
  const objects = Array.from({ length: count }, (_, i) => {
    const o = paper ? kite(tint[i]) : smallFlier(event.id, i)
    if (!paper) o.rotation.order = 'YXZ'
    if (paper) {
      const line = model((b) => {
        for (let j = 0; j < 15; j++) b.line([0, 0, 0], [0, 0, 0], '#927a54')
      })
      line.children[0].frustumCulled = false
      group.add(line)
      o.userData.string = line.children[0].geometry.attributes.position
    }
    group.add(o)
    return o
  })
  const h =
    y +
    (paper
      ? mountainous()
        ? 4.4
        : 3.1
      : doves
        ? mountainous()
          ? 4.98
          : ({
              dayan: 3.39,
              baoen: 3.57,
              xiaoyan: 3.07,
              beihai: 3.1,
              gulou: 2.43,
              liuhe: 3.32,
              tie: event.site.plaza ? 3.82 : 2.87,
            }[event.site.landmark] ?? (event.site.t === 'tower' ? 2.55 : 1.98))
        : ['lotus', 'peony', 'narcissus'].includes(event.site.t)
          ? 0.5
          : 1.07)
  stage.zoom = paper ? 9 : doves ? 5.2 : 14
  stage.tilt = paper ? 0.85 : doves ? 0.94 : 1.03
  focus.position.set(x, h - (doves ? 0.69 : 0), z)
  return (t, k) => {
    for (const [i, o] of objects.entries()) {
      const a = i * 2.399 + t * (paper ? 0.45 : doves ? 0.81 : 0.92)
      const radius = doves ? 0.91 + i * 0.098 : paper ? 0.42 + i * 0.23 : 0.16 + i * 0.029
      o.position.set(
        x + Math.cos(a) * radius,
        h + (paper ? 0.4 : 0.15) * Math.sin(2 * a + i),
        z + Math.sin(a) * radius,
      )
      o.rotation.y = paper ? -0.51 + 0.32 * Math.cos(a) : Math.atan2(-Math.cos(a), -Math.sin(a))
      o.rotation.x = 0.27 * Math.sin(a)
      o.scale.setScalar(k * (doves ? 0.52 + (i % 3) * 0.035 : paper ? 1.12 : 0.74))
      if (paper) {
        const v = o.userData.string
        for (let j = 0; j < 30; j++) {
          const u = Math.floor((j + 1) / 2) / 15
          v.setXYZ(
            j,
            o.position.x + (x + (i - 1) * 0.34 - o.position.x) * u,
            0.04 + (o.position.y - 0.04) * (1 - u) ** 1.28,
            o.position.z + (z - o.position.z) * u,
          )
        }
        v.needsUpdate = true
      } else o.userData.flap(t)
    }
  }
}
function leaves(stage) {
  const [x, , z] = stage.event.position
  stage.focus.position.set(x, 0.59, z)
  stage.zoom = 8.5
  stage.tilt = 0.94
  const objects = Array.from({ length: 62 }, (_, i) => {
    const o = model((b) => {
      const col = ['#e57e25', '#cc3922', '#ffc731', '#ebae23'][i % 4]
      for (const s of [-1, 1])
        b.quad(
          [0, 0, -0.051],
          [0.031 * s, 0.009, -0.001],
          [0.042 * s, 0.014, 0.026],
          [0, 0, 0.06],
          col,
          s > 0 ? 0.81 : 1.05,
        )
      b.line([0, 0.002, -0.07], [0, 0.002, 0.04], '#a54924')
    }, true)
    stage.group.add(o)
    return o
  })
  return (t, k) =>
    objects.forEach((o, i) => {
      const u = (i * 0.173 + t * 0.26) % 1,
        r = 0.18 + u * 0.76,
        a = i * 3.82 + t * 3
      o.position.set(
        x + r * Math.sin(a) + 0.45 * Math.sin(t),
        0.058 + 1.17 * Math.sin(u * Math.PI),
        z + 0.52 * r * Math.cos(a),
      )
      o.rotation.set(a, i + a, a * 0.7)
      o.scale.setScalar(k * (0.69 + 0.32 * Math.sin(i)))
    })
}

const factory = {
  lion: procession,
  patrol: procession,
  snow: procession,
  umbrella: rainWalk,
  leaves,
  kite: flight,
  doves: flight,
  butterfly: flight,
  carp: riverSong,
  lotus: riverSong,
  firefly: fireflies,
  bloom: flowersOfLight,
  bridal,
  fishlight: (stage) => fishlight(stage, flares),
  cuju,
  tea,
  dragon,
  ducks,
  deer: wildlife,
  hares: wildlife,
}
export class Spectacles {
  constructor(scene) {
    this.scene = scene
    this.focus = new T.Group()
    this.hazards = []
    this.bystanders = new Bystanders()
  }
  prepare(event, people, time) {
    // A resident can be replaced when night falls or a plot is removed.
    if (this.event !== event || (event?.id === 'umbrella' && this.residents !== people)) {
      this.bystanders.clear()
      this.lead = this.interest = this.reply = null
      this.dispose?.()
      if (this.group) forget(this.group)
      this.event = event
      this.residents = people
      this.shadows = this.dispose = this.afterWalk = this.step = null
      this.group = null
      if (event) {
        this.group = new T.Group()
        this.scene.add(this.group)
        this.zoom = 9
        this.yaw = 0.42
        this.tilt = 0.78
        this.focus.position.set(...event.position)
        this.step = factory[event.id](this, people)
      }
    }
    this.hazards.length = 0
    if (!event) return
    this.t = time - event.start
    this.k = Math.min(smooth(this.t / 0.56), smooth((event.end - time) / 0.69))
    this.group.visible = this.k > 0
    this.step(this.t, this.k)
  }
  observe(crowd, time, dt, hazards) {
    if (this.event) this.lead = this.bystanders.update(this, crowd, time, dt, hazards)
  }
  finish() {
    this.afterWalk?.(this.t, this.k)
    this.reply?.(this.lead, this.t)
  }
}
