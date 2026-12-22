import * as T from 'three'
import { mix, profileAt, loft } from './fauna.js'
import { TAU } from './ink.js'

// Measurements in thousandths of one tile, Y up and +X towards the nose.
// A long-backed calico and a smaller spaniel have different support polygons.
export const builds = [
  { front: 27, rear: -33, height: 60, width: 1.025, length: 69, tempo: 2.12 },
  { front: 29, rear: -33, height: 69, width: 1.125, length: 75, tempo: 2.52 },
  { front: 28, rear: -34, height: 62, width: 0.98, length: 71, tempo: 2.18 },
  { front: 30, rear: -34, height: 73, width: 1.08, length: 78, tempo: 2.55 },
  { front: 27, rear: -33, height: 59, width: 0.95, length: 70, tempo: 2.16 },
  { front: 27, rear: -33, height: 62, width: 1.105, length: 72, tempo: 2.37 },
]

const sides = 20,
  rows = 21
const angles = Array.from({ length: sides }, (_, j) => [
  Math.cos((j * TAU) / sides),
  Math.sin((j * TAU) / sides),
])
const padHeight = 3.34
// Lift the back of the wrist into the tendon. The moving limb uses this
// very same section and tangent, including rotation during toe-off.
function wrist(width, c, s) {
  return [width * 2.82 * c, 1.42 - 0.73 * c, width * 2.9 * s]
}
function pawShape(b, pigment, width, side, join) {
  const rows = [
    [-padHeight, 1.23, 3.51, 3.01],
    [-3.02, 1.26, 4.61, 3.88],
    [-2.01, 1.17, 4.98, 4.15],
    [-1.28, 1.09, 4.73, 4.04],
    [-0.45, 0.68, 3.97, 3.54],
    [0.19, 0.22, 3.31, 3.14],
    [0.71, 0.06, 2.94, 2.96],
    [1.42, 0, 2.82, 2.9],
  ]
  // Four soft toes and shallow splits under the fur. Warm reflected
  // shadow rolls back towards the pad rather than crossing the ankle.
  const crease = (t) => Math.max(0, Math.cos(t)) ** 2 * Math.cos(10 * t)
  const at = (u, t) => {
    const c = Math.cos(t),
      s = Math.sin(t)
    if (u === 1) return wrist(width, c, s)
    const [y, x, r, d] = profileAt(rows, u * 7)
    const arc = Math.sin(Math.PI * u)
    return [width * (x + (r - 0.47 * crease(t) * arc) * c), y - 0.73 * c * u ** 2, width * d * s]
  }
  const steps = 9
  // Store the tangent frame from the last row. Copying this ring into
  // the moving wrist keeps both pigment and silhouette continuous.
  const section = (u, j) => new T.Vector3(...at(u, (j * TAU) / sides))
  for (let j = 0; j < sides; j++) {
    const p = section(1, j)
    const normal = p
      .clone()
      .sub(section(1 - 1 / steps, j))
      .cross(section(1, j + 1).sub(section(1, j - 1)))
      .normalize()
    join.push([...p.toArray(), ...normal.toArray()])
  }
  loft(b, steps, sides, at, (u, t) => {
    const toe = Math.max(0, crease(t)) * Math.sin(Math.PI * u) ** 2
    const fur = pigment.shade(0, Math.cos(t), Math.sin(t) * side)
    return mix(fur, '#744936', Math.max(0, 0.47 - u) + 0.31 * toe)
  })
  for (let j = 0; j < sides; j++)
    b.tri([1.2, -padHeight, 0], at(0, ((j + 1) * TAU) / sides), at(0, (j * TAU) / sides), '#725143')
}

// Sections follow the paw, wrist/hock, elbow/stifle, shoulder/hip and
// scapula respectively. Radius along the limb and half-width vary separately.
const fore = [
  [0, 2.82, 2.9, 0],
  [0.33, 2.82, 2.78, -0.22],
  [0.72, 3.03, 2.9, -0.36],
  [1, 3.67, 3.25, -0.11],
  [1.15, 3.56, 3.29, 0.25],
  [1.44, 3.89, 3.47, 0.32],
  [1.71, 4.75, 3.92, 0.59],
  [1.96, 5.67, 4.62, 0.36],
  [2.13, 6.46, 5.1, 0.12],
  [2.38, 8.22, 5.99, 0.04],
  [2.74, 9.13, 6.53, -0.08],
  [3, 9.56, 6.91, -0.57],
  [3.36, 8.19, 6.21, -0.83],
  [3.73, 5.7, 4.44, -1.37],
  [4, 0.03, 0.03, -1.1],
]
const hind = [
  [0, 2.82, 2.9, 0],
  [0.32, 2.67, 2.68, -0.37],
  [0.62, 2.8, 2.79, -0.34],
  [0.8, 3.02, 2.89, -0.21],
  [1, 3.63, 3.17, 0.08],
  [1.19, 4.41, 3.65, -0.1],
  [1.51, 5.69, 4.41, -0.75],
  [1.79, 7.05, 5.4, -1.89],
  [2, 9.22, 6.31, -2.23],
  [2.24, 11.16, 7.03, -2.07],
  [2.61, 12.59, 7.56, -1.47],
  [2.94, 12.74, 7.02, -1.39],
  [3.27, 10.13, 6.56, -0.64],
  [3.69, 7.06, 5.27, -0.39],
  [4, 0.03, 0.04, -0.14],
]
const sections = [fore, hind].map((profile) =>
  Array.from({ length: rows }, (_, i) => {
    const [t, r, d, offset] = profileAt(profile, (i * (profile.length - 1)) / (rows - 1))
    const start = Math.min(3, Math.floor(t))
    return { start, f: t - start, r, d, offset, t }
  }),
)
const indices = []
for (let row = 1; row < rows; row++) {
  for (let j = 0; j < sides; j++) {
    const a = (row - 1) * sides + j,
      b = (row - 1) * sides + ((j + 1) % sides)
    indices.push(a, a + sides, b, a + sides, b + sides, b)
  }
}
function legMaterial(index, rear, coat) {
  const cream = index === 3 ? '#d68c4e' : index === 2 ? '#e3cfb0' : '#fff2de'
  const tuft = ['#f9e9cd', '#e7b676', '#b79e7c', '#b97943', cream, '#e4d1b4'][index]
  const root = rear && index === 4 ? '#45413e' : rear && index === 5 ? coat.mark : coat.fur
  const base = index === 3 ? '#bf834b' : index === 4 ? cream : coat.fur
  return {
    shade(t, c, s) {
      const tabby = index === 0 || index === 2
      const band = Math.pow(0.5 + 0.5 * Math.cos(t * 13.3 - 1.1 + c * 1.56 + Math.sin(5 * t + s) * 0.47), 3)
      const trim = tabby ? mix(base, coat.mark, (index === 2 ? 0.51 : 0.28) * band) : base
      const ankle = index === 0 ? (rear ? 0.87 : 1.32) : index === 2 ? 0.29 : 0.42
      const color = mix(
        mix(tuft, trim, (t - ankle) * 1.14 + 0.52 + s * 0.15 + c * 0.08),
        root,
        (t - 1.8) * 1.21 + 0.21 * c,
      )
      if (!rear) {
        const bib = Math.min(1, Math.max(0, (t - 2.05) * 1.07))
        color.lerp(new T.Color(cream), Math.max(0, c - 0.42) * bib * 1.6)
      }
      const muscle = Math.max(0, Math.min(1, 1 - Math.abs(t - 2.13) * 1.17))
      if (index === 1) color.lerp(new T.Color('#f5cc8f'), 0.49 * muscle)
      if (index === 2) color.lerp(new T.Color('#ceb290'), 0.22 * muscle)
      // Along the inner seam, the other leg and belly bounce less light.
      return new T.Color(color).multiplyScalar(
        0.86 + 0.118 * s + 0.054 * c + 0.038 * t - 0.09 * Math.max(0, 1 - Math.abs(t - 1) * 4),
      )
    },
  }
}

export function makeLeg(part, coat, index, s, d) {
  const rear = d < 0,
    form = builds[index]
  const outline = sections[rear ? 1 : 0]
  const pigment = legMaterial(index, rear, coat)
  const join = []
  const paw = part((b) => pawShape(b, pigment, form.width, s, join))
  const geometry = new T.BufferGeometry()
  const attr = () => new T.BufferAttribute(new Float32Array(rows * sides * 3), 3).setUsage(T.DynamicDrawUsage)
  const pos = attr()
  geometry.setAttribute('position', pos)
  geometry.setAttribute('normal', attr())
  const colors = []
  for (const { t } of outline)
    for (const [u, v] of angles) colors.push(...pigment.shade(t, u, v * s).toArray())
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geometry.setIndex(indices)
  geometry.boundingSphere = new T.Sphere(new T.Vector3(0, 0.032, 0), 0.057)
  const leg = new T.Group()
  leg.add(new T.Mesh(geometry, paw.children[0].material), paw)
  leg.position.set(0.001 * (rear ? form.rear : form.front), 0, 0.001 * s * form.width * (rear ? 9.44 : 8.74))
  return {
    leg,
    paw,
    join,
    geometry,
    pos,
    outline,
    s,
    d,
    form,
    rear,
    dog: !!coat.dog,
    x: new Float32Array(5),
    y: new Float32Array(5),
    lift: 0,
  }
}

// Solve the two long bones in the animal's sagittal plane. The forearm
// folds backwards at the elbow, the hind leg forwards at the stifle.
// Keep a small bend at maximum reach, avoiding snaps at full extension.
function joint(x, y, lower, upper, sign) {
  const dx = x[3] - x[1],
    dy = y[3] - y[1],
    length = Math.hypot(dx, dy)
  const along = 0.5 * (length + (lower * lower - upper * upper) / length)
  const bend = sign * Math.sqrt(Math.max(3.9, lower * lower - along * along))
  x[2] = x[1] + (dx * along + dy * bend) / length
  y[2] = y[1] + (dy * along - dx * bend) / length
}
// Interpolate through each joint, keeping the tangent continuous across
// both sides of the carpus and hock. This removes the old angular shins.
function contour(axis, i, t, derivative = false) {
  const a = axis[i],
    b = axis[i + 1],
    delta = b - a
  const m = i ? (b - axis[i - 1]) * 0.5 : delta
  const n = i === 3 ? delta : (axis[i + 2] - a) * 0.5
  const c = 3 * delta - 2 * m - n,
    d = m + n - 2 * delta
  return derivative ? m + t * (2 * c + 3 * d * t) : a + t * (m + t * (c + d * t))
}
function bendSkin({ x, y, outline, s, pos, geometry, form, rear, paw, join }) {
  let slot = 0
  const ct = Math.cos(paw.rotation.z),
    st = Math.sin(paw.rotation.z)
  for (const { start, f, r, d, offset, t } of outline) {
    const dx = contour(x, start, f, true),
      dy = contour(y, start, f, true)
    const cx = contour(x, start, f) + offset,
      cy = contour(y, start, f)
    const inward = (Math.max(0, t - 1.75) ** 1.37 * 1.55 + 0.81 * Math.max(0, t - 2.1)) * s
    // Carry the rotating back of the paw into the tendon. Fade the exact
    // displacement over the whole segment, with a flat tangent at both
    // ends. A short linear taper can fold the first row during toe-off.
    const u = Math.min(1, t)
    const cuff = 1 - u * u * (3 - 2 * u)
    const lowerLeg = 1 + 0.073 * Math.max(0, 1 - Math.abs(t - 0.9))
    const fullness = rear ? Math.exp(-((t - 2.5) ** 2) * 3) : Math.exp(-((t - 2.9) ** 2) * 3.5)
    // Tilt successive rings by the tangent of the spline so the inside
    // of a sharply flexed hock cannot crease over the preceding ring.
    const roll = Math.min(1, t, Math.max(0, 2.5 - t)) * 0.26
    const slope = (roll * dx) / Math.sqrt(dx * dx + dy * dy)
    for (let j = 0; j < sides; j++) {
      if (!t) {
        const [px, py, pz] = join[j]
        pos.setXYZ(slot++, (x[0] + px * ct - py * st) * 0.001, (y[0] + py * ct + px * st) * 0.001, pz * 0.001)
        continue
      }
      const muscle = r * angles[j][0] * form.width * (rear ? 0.955 : 0.985) * lowerLeg
      const flank = angles[j][1] * s
      const [px, py] = join[j]
      const shiftX = cuff * (px * (ct - 1) - py * st)
      const shiftY = cuff * (py * ct + px * st)
      pos.setXYZ(
        slot++,
        (cx + muscle + shiftX) * 0.001,
        (cy - muscle * slope + shiftY) * 0.001,
        (d * angles[j][1] * form.width * (1 + 0.038 * fullness * flank) * lowerLeg - inward) * 0.001,
      )
    }
  }
  pos.needsUpdate = true
  // The grid has no UV seam. Use its four neighbours directly instead
  // of accumulating triangle normals over every leg on every frame.
  const pts = pos.array,
    normals = geometry.attributes.normal
  for (let j = 0; j < sides; j++) {
    const q = join[j]
    normals.setXYZ(j, q[3] * ct - q[4] * st, q[4] * ct + q[3] * st, q[5])
  }
  for (let k = 1; k < rows; k++) {
    const low = -sides * 3,
      high = k < rows - 1 ? sides * 3 : 0
    for (let j = 0; j < sides; j++) {
      const i = (k * sides + j) * 3,
        a = i + low,
        b = i + high
      const c = i + (j === 0 ? sides - 1 : -1) * 3,
        d = i + (j === sides - 1 ? 1 - sides : 1) * 3
      const vx = pts[b] - pts[a],
        vy = pts[b + 1] - pts[a + 1],
        vz = pts[b + 2] - pts[a + 2]
      const ux = pts[d] - pts[c],
        uy = pts[d + 1] - pts[c + 1],
        uz = pts[d + 2] - pts[c + 2]
      let nx = vy * uz - vz * uy,
        ny = vz * ux - vx * uz,
        nz = vx * uy - vy * ux
      // Blend the upper haunch into the adjacent rib cage at the
      // attachment. Retain the rolling deltoid along the leading edge.
      const side = angles[j][1] * s
      if (side > 0.19 && outline[k].t > 1.86) {
        const softness = Math.min(0.82, (outline[k].t - 1.86) * 1.56) * side
        const boost = softness * (Math.abs(nx) + Math.abs(ny) + Math.abs(nz))
        const slope = Math.max(-0.91, Math.min(0.74, 3.52 * ((pts[i + 1] * 1000) / form.height - 0.72)))
        nx *= 1 - softness
        ny = ny * (1 - softness) + slope * boost
        nz = nz * (1 - softness) + 0.72 * boost * s
      }
      const length = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1
      normals.setXYZ(k * sides + j, nx / length, ny / length, nz / length)
    }
  }
  normals.needsUpdate = true
}
export function stride(limb, step, moving) {
  const { s, paw, rear, dog, form, x, y } = limb
  const phase = step / TAU + (s < 0 ? 0.5 : 0) + (rear ? (dog ? 0.428 : 0.263) : 0)
  const u = phase - Math.floor(phase),
    support = dog ? 0.546 : 0.595
  const swing = Math.max(0, (u - support) / (1 - support))
  const flex = Math.sin(Math.PI * swing) ** 2 * moving
  const load = Math.sin(Math.PI * Math.min(1, u / support)) ** 2 * moving
  const atRest = s * (rear ? -4.9 : 5.61)
  // The return curve is tangent to the ground stroke at both ends.
  const travel = form.length * (support * 0.5 - u + swing * swing * (3 - 2 * swing))
  const advance = moving * travel + (1 - moving) * atRest
  const h = form.height / 66
  limb.lift = flex
  x[0] = advance
  y[0] = padHeight + flex * (rear ? 7.55 : 8.22)
  x[1] = rear ? -4.53 + 0.745 * advance - 3.27 * flex : -1.41 + 0.823 * advance + 4.51 * flex
  y[1] = (rear ? 17.37 : 11.9) * h + flex * (rear ? 5.45 : 7.01)
  x[3] = rear ? 2.83 + 0.167 * advance : 1.12 + 0.212 * advance + 1.48 * flex
  y[3] = (rear ? 52.97 : 49.2) * h - 0.97 * load + flex * 1.62 - 0.0046 * advance * advance
  x[4] = rear ? 1.64 : -3.46 + 0.17 * advance
  y[4] = form.height - (rear ? 4.8 : 3.78)
  if (rear) joint(x, y, 20.04 * h, 20.25 * h, 1)
  else joint(x, y, 21.18 * h, 18.34 * h, -1)
  paw.position.set(x[0] * 0.001, y[0] * 0.001, 0)
  paw.rotation.z = flex * (swing * 0.5 - 0.36)
  bendSkin(limb)
}
