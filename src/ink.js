import { bindBlooms } from './phenology.js'
import { brush } from './pigment.js'
import { dusk } from './night.js'
import * as T from 'three'
import { random } from './world.js'
export const TAU = Math.PI * 2
// Reuse converted pigments for repeated shingles, planks and leaves.
const palette = new Map()
function pigment(c) {
  if (c?.isColor) return c
  let value = palette.get(c)
  if (!value) {
    value = new T.Color(c)
    if (palette.size >= 1024) palette.clear()
    palette.set(c, value)
  }
  return value
}

// The first two corners form one edge, the last two the opposite edge.
// Grade pigment along both axes without adding vertices or a second layer.
export function washPanel(b, p, q, u, v, hue, near, far, left = 1, right = 1) {
  const vertex = (point, k) => {
    b.vertex(b.v, point)
    b.tint(b.c, hue, 1, k)
  }
  vertex(p, near * left)
  vertex(q, near * right)
  vertex(v, far * left)
  vertex(q, near * right)
  vertex(u, far * right)
  vertex(v, far * left)
}

// Boolean lighting is fixed (e.g. a permanently lit palace). A scene
// passes its lighting state to register the few colours that change at night.
export function tone(lighting, day, night) {
  if (!lighting || typeof lighting !== 'object') return lighting ? night : day
  return { day, night, current: lighting.night ? night : day }
}
function halfColours(values) {
  const attr = new T.Float16BufferAttribute((values.length / 3) * 4, 4)
  for (let i = 0, j = 0; i < values.length; i += 3, j += 4) {
    attr.array[j] = T.DataUtils.toHalfFloat(values[i])
    attr.array[j + 1] = T.DataUtils.toHalfFloat(values[i + 1])
    attr.array[j + 2] = T.DataUtils.toHalfFloat(values[i + 2])
    attr.array[j + 3] = 0x3c00
  }
  return attr
}
const lamplight = new T.Color()
export function relight(group, night) {
  const swatches = group.userData.swatches
  if (!swatches || swatches.night === night) return
  swatches.night = night
  for (const { attribute, spans } of swatches.buffers) {
    for (const { from, to, day, dark } of spans) {
      const c = lamplight.lerpColors(pigment(day), pigment(dark), Number(night))
      for (let i = from; i < to; i++) attribute.setXYZ(i, c.r, c.g, c.b)
    }
    attribute.needsUpdate = true
  }
}
const ico = new T.IcosahedronGeometry(1, 0).getAttribute('position')
const fine = new T.IcosahedronGeometry(1, 1).getAttribute('position')
const paint = new T.MeshLambertMaterial({
  side: T.DoubleSide,
  vertexColors: true,
  flatShading: false,
  polygonOffset: true,
  polygonOffsetFactor: 1,
  polygonOffsetUnits: 1,
})
paint.onBeforeCompile = brush
const pen = new T.LineBasicMaterial({
  vertexColors: true,
  transparent: true,
  opacity: 0.72,
  depthWrite: false,
})
// Edge ink has no material lighting. Let even the pale mineral strokes
// darken with the sky, leaving the lantern and window pigments alone.
pen.onBeforeCompile = (shader) => {
  shader.uniforms.dusk = dusk
  shader.fragmentShader =
    'uniform vec3 dusk;\n' +
    shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `outgoingLight *= mix(vec3(1.), vec3(.24,.29,.39), dusk.y);
       diffuseColor.a *= 1. - .18 * dusk.y;
       #include <opaque_fragment>`,
    )
}
const silk = new T.MeshBasicMaterial({ side: T.DoubleSide, vertexColors: true })
const lines = '#50392b'
// A stamp is one colored triangle batch and one batch of hand-inked edges.
// Keep the silhouettes and the construction lines separate to avoid
// outlining all the internal triangles in tiles, leaves and plaster.
export class Ink {
  constructor(seed = 7) {
    this.rand = random(seed)
    this.v = []
    this.c = []
    this.l = []
    this.i = []
    this.curves = []
    this.finishes = []
    this.wicks = []
    this.watts = []
    this.origin = [0, 0, 0]
    this.angle = 0
    this.cos = 1
    this.sin = 0
    this.colourSpans = []
    this.lineSpans = []
    this.scale = 1
  }
  // Explicit groups let the construction pass move a whole fitting together.
  part(kind, draw) {
    return draw()
  }
  // In finished models people share the building's mesh and ink batches.
  occupants(draw) {
    if (!this.preview) return draw()
  }
  // Mark contiguous ranges without splitting the mesh into extra draws.
  // Finish 1 is translucent silk, 2 window paper, 3 fired tile, 4 water, 5 evergreen, 6 tidal water.
  finish(kind, draw) {
    const start = this.v.length / 3
    draw()
    this.finishes.push([start, this.v.length / 3, kind])
  }
  lamp(x, y, z, power) {
    this.wicks.push(...this.point(x, y, z))
    this.watts.push(power)
  }
  // Record round shapes, retaining some faceting on stone and foliage.
  round(start, x, y, z, w, h, d, amount = 0.87) {
    if (Math.min(w, h, d) <= 0) return
    this.curves.push([
      start,
      this.v.length,
      ...this.point(x, y, z),
      w,
      h,
      d,
      Math.cos(this.angle),
      Math.sin(this.angle),
      amount,
    ])
  }
  shapeNormals(g) {
    const p = g.attributes.position.array,
      n = g.attributes.normal.array
    for (const [start, end, x, y, z, w, h, d, c, s, k] of this.curves) {
      const xx = (c * c) / (w * w) + (s * s) / (d * d),
        zz = (s * s) / (w * w) + (c * c) / (d * d),
        xz = c * s * (1 / (d * d) - 1 / (w * w))
      for (let i = start; i < end; i += 3) {
        const dx = p[i] - x,
          dz = p[i + 2] - z
        const a = xx * dx + xz * dz,
          b = (p[i + 1] - y) / (h * h),
          f = zz * dz + xz * dx
        const length = Math.sqrt(a * a + b * b + f * f)
        if (!length) continue
        const t = (n[i] * a + n[i + 1] * b + n[i + 2] * f < 0 ? -k : k) / length
        const u = n[i] * (1 - k) + a * t,
          v = n[i + 1] * (1 - k) + b * t,
          l = n[i + 2] * (1 - k) + f * t
        const inv = 1 / (Math.sqrt(u * u + v * v + l * l) || 1)
        n[i] = u * inv
        n[i + 1] = v * inv
        n[i + 2] = l * inv
      }
    }
  }
  point(x, y, z) {
    const s = this.sin,
      c = this.cos,
      o = this.origin,
      k = this.scale
    return [o[0] + k * (c * x + s * z), o[1] + k * y, o[2] + k * (c * z - s * x)]
  }
  at(x, y, z, a, scale, fn) {
    const old = this.origin,
      t = this.angle,
      k = this.scale
    this.origin = this.point(x, y, z)
    const sin = this.sin,
      cos = this.cos
    this.angle += a
    if (a) {
      this.sin = Math.sin(this.angle)
      this.cos = Math.cos(this.angle)
    }
    this.scale *= scale
    fn(this)
    this.origin = old
    this.angle = t
    this.sin = sin
    this.cos = cos
    this.scale = k
  }
  // Reuse a fixed-colour drawing in the current coordinate frame.
  imprint(source) {
    const start = this.v.length
    const append = (dst, values, tints, colors) => {
      const p = [0, 0, 0]
      for (let i = 0; i < values.length; i += 3) {
        p[0] = values[i]
        p[1] = values[i + 1]
        p[2] = values[i + 2]
        this.vertex(dst, p)
        tints.push(colors[i], colors[i + 1], colors[i + 2])
      }
    }
    append(this.v, source.v, this.c, source.c)
    append(this.l, source.l, this.i, source.i)
    for (const [a, b, x, y, z, w, h, d, c, s, k] of source.curves) {
      this.curves.push([
        start + a,
        start + b,
        ...this.point(x, y, z),
        w,
        h,
        d,
        this.cos * c - this.sin * s,
        this.sin * c + this.cos * s,
        k,
      ])
    }
  }
  tint(out, c, n, k = 1) {
    if (c?.current) {
      const spans = out === this.c ? this.colourSpans : this.lineSpans
      const from = out.length / 3,
        last = spans[spans.length - 1]
      if (last && last.to === from && last.day === c.day && last.dark === c.night) last.to += n
      else spans.push({ from, to: from + n, day: c.day, dark: c.night })
      this.dark = c.current === c.night
      c = c.current
    }
    const value = pigment(c)
    const r = value.r * k,
      g = value.g * k,
      b = value.b * k
    while (n--) out.push(r, g, b)
  }
  // Emit straight into the batch. No temporary vectors per vertex.
  vertex(out, p) {
    const x = p[0],
      z = p[2],
      k = this.scale,
      o = this.origin
    out.push(
      o[0] + k * (this.cos * x + this.sin * z),
      o[1] + k * p[1],
      o[2] + k * (this.cos * z - this.sin * x),
    )
  }
  tri(a, b, c, h, k = 1) {
    this.vertex(this.v, a)
    this.vertex(this.v, b)
    this.vertex(this.v, c)
    this.tint(this.c, h, 3, k)
  }
  quad(a, b, c, d, h, k = 1) {
    this.tri(a, b, d, h, k)
    this.tri(b, c, d, h, k)
  }
  line(a, b, h = lines) {
    this.vertex(this.l, a)
    this.vertex(this.l, b)
    this.tint(this.i, h, 2)
  }
  path(ps, c = lines) {
    for (let i = 1; i < ps.length; i++) this.line(ps[i - 1], ps[i], c)
  }
  box(x, y, z, w, h, d, c, outline = true, sections = 1) {
    // Long plinths must follow the intermediate columns of a curving
    // bank. Share the cuts between faces and ink, leaving no inner edges.
    if (sections > 1) {
      const edge = outline === true ? lines : outline
      let prev
      for (let i = 0; i <= sections; i++) {
        const u = x + w * (i / sections - 0.5)
        const ring = [
          [u, y, z - d / 2],
          [u, y + h, z - d / 2],
          [u, y + h, z + d / 2],
          [u, y, z + d / 2],
        ]
        if (i === 0) this.quad(...ring.slice().reverse(), c)
        if (i === sections) this.quad(...ring, c)
        for (let j = 0; j < 4; j++) {
          const k = (j + 1) % 4
          if (prev) {
            this.quad(prev[j], prev[k], ring[k], ring[j], c)
            if (edge) this.line(prev[j], ring[j], edge)
          }
          if (edge && (i === 0 || i === sections)) this.line(ring[j], ring[k], edge)
        }
        prev = ring
      }
      return
    }
    let p = [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ].map(([u, v]) => [x + (w * u) / 2, y, z + (d * v) / 2]),
      q = p.map(([x, y, z]) => [x, y + h, z])
    this.quad(...q.slice().reverse(), c)
    this.quad(...p, c)
    for (let i = 0; i < 4; i++) {
      let j = (i + 1) % 4
      this.quad(p[i], q[i], q[j], p[j], c)
      if (outline) {
        let s = outline === true ? lines : outline
        this.line(p[i], q[i], s)
        this.line(q[i], q[j], s)
        this.line(p[i], p[j], s)
      }
    }
  }
  // Tapered logs, posts and railings along an arbitrary 3D segment
  beam(a, b, r, c, end = r, sides = 5) {
    if (sides === 5 && Math.max(r, end) * this.scale > 0.015) sides = 8
    const A = new T.Vector3(...a),
      B = new T.Vector3(...b),
      v = B.clone().sub(A).normalize()
    const u = v
        .clone()
        .cross(Math.abs(v.y) > 0.95 ? new T.Vector3(1, 0, 0) : new T.Vector3(0, 1, 0))
        .normalize(),
      w = v.clone().cross(u)
    let p, q
    for (let j = 0; j <= sides; j++) {
      let t = (TAU * j) / sides,
        n = u.clone().multiplyScalar(Math.cos(t)).addScaledVector(w, Math.sin(t))
      let f = A.clone().addScaledVector(n, r).toArray(),
        g = B.clone().addScaledVector(n, end).toArray()
      if (j) {
        this.quad(p, f, g, q, c)
        this.tri(b, q, g, c)
        this.tri(a, f, p, c)
      }
      p = f
      q = g
    }
  }
  ball(x, y, z, w, h, d, c, rough = 0.05) {
    const start = this.v.length
    // Subdivide only shapes large enough to show the silhouette. One
    // pigment sample per original face keeps later seeded details stable.
    const detail = Math.max(w, h, d) * this.scale > 0.064
    const mesh = detail ? fine : ico
    const p = (i) => {
      const u = mesh.getX(i),
        v = mesh.getY(i),
        q = mesh.getZ(i)
      const k = detail ? 1 + rough * (0.24 * Math.sin(6 * u + 5 * q + x) + 0.18 * Math.cos(v * 9 - u + z)) : 1
      return [x + w * u * k, y + h * v * k, z + d * q * k]
    }
    let tint = 1
    for (let i = 0; i < mesh.count; i += 3) {
      if (!detail || i % 12 === 0) tint = 1 + rough * (this.rand() - 0.5)
      this.tri(p(i), p(i + 1), p(i + 2), c, tint)
    }
    this.round(start, x, y, z, w, h, d, rough > 0.13 ? 0.48 : 0.83)
  }
  build(unlit = false, casts = true, surface = 0) {
    const group = new T.Group()
    const compact = surface !== 0 && !unlit
    const buffers = []
    function geometry(v, c, spans) {
      const g = new T.BufferGeometry()
      g.setAttribute('position', new T.Float32BufferAttribute(v, 3))
      const attribute = compact ? halfColours(c) : new T.Float32BufferAttribute(c, 3)
      g.setAttribute('color', attribute)
      if (spans.length) buffers.push({ attribute, spans })
      return g
    }
    if (this.v.length) {
      let g = geometry(this.v, this.c, this.colourSpans)
      if (!unlit) {
        g.computeVertexNormals()
        this.shapeNormals(g)
        if (compact) {
          const raw = g.attributes.normal.array
          const packed = new T.Int8BufferAttribute((raw.length / 3) * 4, 4, true)
          for (let i = 0, j = 0; i < raw.length; i += 3, j += 4) {
            packed.array[j] = Math.round(raw[i] * 127)
            packed.array[j + 1] = Math.round(raw[i + 1] * 127)
            packed.array[j + 2] = Math.round(raw[i + 2] * 127)
          }
          g.setAttribute('normal', packed)
        }
        const finishes = new Uint8Array(this.v.length / 3)
        for (const [start, end, kind] of this.finishes) finishes.fill(kind, start, end)
        g.setAttribute('finish', new T.Uint8BufferAttribute(finishes, 1))
        g.setAttribute(
          'surface',
          new T.Uint8BufferAttribute(new Uint8Array(this.v.length / 3).fill(surface), 1),
        )
      }
      const m = new T.Mesh(g, unlit ? silk : paint)
      m.castShadow = casts
      m.receiveShadow = true
      group.add(m)
    }
    if (this.l.length) group.add(new T.LineSegments(geometry(this.l, this.i, this.lineSpans), pen))
    if (this.blooms && (compact || this.site)) bindBlooms(group, this.blooms)
    if (buffers.length) group.userData.swatches = { night: this.dark, buffers }
    if (this.wicks.length)
      group.userData.lamps = this.watts.map((power, i) => [...this.wicks.slice(i * 3, i * 3 + 3), power])
    return group
  }
}
export function forget(obj) {
  obj.traverse((o) => o.geometry?.dispose())
  obj.removeFromParent()
}
