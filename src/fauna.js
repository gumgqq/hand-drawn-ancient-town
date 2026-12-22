import { nightShader } from './night.js'
import * as T from 'three'
import { Ink, TAU } from './ink.js'
import { granulation } from './pigment.js'

// One shared wash. Work in each moving part's own coordinates so the grain
// stays on the fur when an animal turns, or a wing folds.
const wash = new T.MeshLambertMaterial({
  side: T.DoubleSide,
  vertexColors: true,
  polygonOffset: true,
  polygonOffsetFactor: 1,
  polygonOffsetUnits: 1,
})
wash.onBeforeCompile = (shader) => {
  shader.uniforms.paper = { value: granulation() }
  shader.vertexShader =
    'varying vec3 coat;\n' +
    shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n coat = position;')
  shader.fragmentShader =
    'varying vec3 coat; uniform sampler2D paper;\n' +
    shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
      vec2 uvCoat = vec2(coat.x+.46*coat.z, coat.y+.68*coat.z-.14*coat.x);
      vec4 grain = texture2D(paper, uvCoat * 4.5);
      vec4 stain = texture2D(paper, uvCoat * 2.1 + .17);
      // Fine tufts follow the flank or folded wing. Mipmaps remove
      // individual hairs at town scale while retaining the underpainting.
      vec2 nap=vec2(coat.x+.22*coat.z,coat.y-.19*coat.x+.27*coat.z);
      vec4 hairs=texture2D(paper,nap*vec2(3.7,9.1)+.017*stain.ra);
      float taper=smoothstep(.29,.71,grain.r);
      float stroke=(smoothstep(.52,.78,hairs.g)-smoothstep(.24,.48,1.-hairs.g))*.14;
      float tide = .34*(grain.r-.5) + .22*(grain.g-.5) + .14*(grain.b-.5) + .19*(stain.a-.5)
        + (stroke+.065)*taper;
      float viewAngle = abs(dot(normal, isOrthographic ? vec3(0.,0.,1.) : normalize(vViewPosition)));
      float rim = 1.-smoothstep(.034,.257,viewAngle + .21*tide);
      float pool = 1.-smoothstep(.06,.78,viewAngle);
      vec3 pigment = outgoingLight * (1. + tide) + vec3(.013,.009,.007) * grain.a;
      pigment *= mix(vec3(1.),vec3(.79,.74,.72),pool);
      outgoingLight = mix(pigment, pigment*vec3(.23,.18,.15) + vec3(.023,.014,.011), rim*.88);
      #include <opaque_fragment>`,
    )
  nightShader(shader, true)
}

export class AnimalInk extends Ink {
  // Curved patches keep their own normals. Flat vanes, hooves and fine
  // brush marks keep the face normals of the underlying triangle batch.
  patches = []
  build() {
    const group = super.build(false, false)
    const mesh = group.children.find((o) => o.isMesh)
    if (mesh) {
      mesh.material = wash
      const normal = mesh.geometry.attributes.normal.array
      for (const [offset, data] of this.patches) normal.set(data, offset)
    }
    return group
  }
}
export function creature(draw) {
  const b = new AnimalInk()
  draw(b)
  return b.build()
}

export const mix = (a, b, k) => new T.Color(a).lerp(new T.Color(b), T.MathUtils.clamp(k, 0, 1))

// Ring surface with continuous vertex washes. Wrap the last meridian to
// the first and use both neighbours there, including along the spine.
export function loft(b, rows, sides, point, shade, poles = false) {
  const normals = [],
    start = b.v.length
  const rings = Array.from({ length: rows + 1 }, (_, i) =>
    Array.from({ length: sides }, (_, j) => {
      const u = i / rows,
        t = (TAU * j) / sides,
        p = point(u, t)
      return { p: b.point(...p), c: new T.Color(shade(u, t, p)) }
    }),
  )
  const along = new T.Vector3(),
    around = new T.Vector3(),
    tmp = new T.Vector3(),
    normal = new T.Vector3()
  for (let i = 0; i <= rows; i++)
    for (let j = 0; j < sides; j++) {
      const ring = rings[i]
      if (poles && (i === 0 || i === rows)) {
        ring[j].n = [0, i === 0 ? -1 : 1, 0]
        continue
      }
      along.fromArray(rings[Math.min(i + 1, rows)][j].p).sub(tmp.fromArray(rings[Math.max(i - 1, 0)][j].p))
      around.fromArray(ring[(j + 1) % sides].p).sub(tmp.fromArray(ring[(j + sides - 1) % sides].p))
      normal.crossVectors(along, around).normalize()
      ring[j].n = normal.toArray()
    }
  const push = ({ p, c, n }) => {
    b.v.push(...p)
    b.c.push(c.r, c.g, c.b)
    normals.push(...n)
  }
  for (let i = 0; i < rows; i++)
    for (let j = 0; j < sides; j++) {
      const a = rings[i],
        d = rings[i + 1],
        k = (j + 1) % sides
      if (!poles || i > 0) {
        push(a[j])
        push(d[j])
        push(a[k])
      }
      if (!poles || i < rows - 1) {
        push(d[j])
        push(d[k])
        push(a[k])
      }
    }
  b.patches.push([start, normals])
}

export function oval(b, x, y, z, w, h, d, color, n = 12) {
  const bands = Math.max(4, 2 * Math.round(n / 4))
  loft(
    b,
    bands,
    n,
    (u, t) => {
      const a = Math.PI * (u - 0.5),
        r = Math.cos(a)
      return [x + w * r * Math.cos(t), y + h * Math.sin(a), z + d * r * Math.sin(t)]
    },
    (u) => new T.Color(color).multiplyScalar(0.78 + 0.25 * u),
    true,
  )
}

// A tapered brush. The two edges can follow any curved surface.
export function stroke(b, point, color, steps = 6) {
  const edge = (i, s) => point(i / steps, i === steps ? 0 : s * Math.sin((Math.PI * i) / steps) ** 0.67)
  let left = edge(0, 0),
    right = left
  for (let i = 1; i <= steps; i++) {
    const a = edge(i, -1),
      d = edge(i, 1)
    if (i > 1) b.tri(left, right, a, color)
    if (i < steps) b.tri(right, d, a, color)
    left = a
    right = d
  }
}

// Smoothly interpolate measured cross sections, including at both ends.
export function profileAt(profile, j) {
  const i = Math.max(0, Math.min(profile.length - 2, Math.floor(j))),
    t = j - i
  const a = profile[Math.max(0, i - 1)],
    b = profile[i],
    c = profile[i + 1],
    d = profile[Math.min(i + 2, profile.length - 1)]
  return b.map(
    (v, k) =>
      v +
      0.5 * t * (c[k] - a[k] + t * (2 * a[k] - 5 * v + 4 * c[k] - d[k] + t * (3 * (v - c[k]) + d[k] - a[k]))),
  )
}

// Draw each vane perpendicular to its shaft, including tail feathers that
// point directly backwards. The quill is raised a little above the vanes.
export function plume(b, base, tip, width, color, sign, barred = false) {
  const [x, y, z] = base,
    dx = tip[0] - x,
    dy = tip[1] - y,
    dz = tip[2] - z
  const length = Math.hypot(dx, dz)
  const dark = mix(color, '#302b29', 0.39),
    light = mix(color, '#f6deb3', 0.23)
  const feather = (u, v) => {
    const bulge = Math.sin(Math.PI * u)
    const spread = width * (bulge ** 0.53 * (1 + 0.35 * u) + 0.063)
    const cross = sign * ((v < 0 ? 1 : 0.79) * v * spread + 0.35 * width * bulge)
    return [
      x + u * dx + (dz * cross) / length,
      y + u * dy + bulge * width * (0.49 - 0.23 * Math.abs(v)),
      z + u * dz - (dx * cross) / length,
    ]
  }
  for (let i = 0; i < 7; i++) {
    const u = i / 7,
      d = (i + 1) / 7
    for (const side of [-1, 1]) {
      const c = barred && (i === 3 || i === 5) ? dark : side < 0 ? color : light
      b.quad(feather(u, 0), feather(u, side), feather(d, side), feather(d, 0), c, 1 - 0.019 * i)
    }
  }
  stroke(
    b,
    (u, v) => {
      const p = feather(0.06 + u * 0.86, 0.065 * v)
      p[1] += width * 0.025
      return p
    },
    dark,
    6,
  )
}
