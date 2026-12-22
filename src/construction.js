import * as T from 'three'
import { Ink } from './ink.js'
import { height } from './blocks.js'
import { id } from './world.js'

import { buildSeconds } from './brushwork.js'
export { buildSeconds }

// Start (seconds), duration and motion. Positive motion seats a rigid piece
// from above, zero raises it from its footing, negative unfurls a hanging piece.
const stages = {
  base: [0, 0.19, 0],
  post: [0.14, 0.28, 0],
  beam: [0.36, 0.21, 0.13],
  wall: [0.48, 0.28, 0],
  window: [0.7, 0.18, 0.055],
  roof: [0.78, 0.23, 0.125],
  lantern: [1.1, 0.25, -1],
  finish: [1.03, 0.21, 0.052],
}
export function extension(previous, plots) {
  return plots.some((p) => {
    const before = previous[id(p.x, p.r)]
    return (
      !before ||
      before.t !== p.t ||
      height(p) > height(before) ||
      (p.plaza && !before.plaza) ||
      (p.wings && !before.wings)
    )
  })
}

// Record triangle and ink ranges before bending the building along the river.
// Ordinary rendering, ghosts and thumbnails do not allocate this metadata.
export class Carpentry extends Ink {
  constructor(seed, old = {}, anchor) {
    super(seed)
    this.spans = []
    this.people = []
    this.old = old
    this.anchor = anchor
    this.length = 0
  }
  // Record the whole person, including carried objects and ink outlines,
  // even inside a finishing pass. Never schedule a limb as a post or beam.
  occupants(draw) {
    const v = this.v.length / 3,
      l = this.l.length / 3
    const busy = this.busy
    this.busy = true
    draw()
    this.busy = busy
    this.people.push({ v, l, endV: this.v.length / 3, endL: this.l.length / 3 })
  }
  part(kind, draw) {
    if (this.busy) return draw()
    const v = this.v.length,
      l = this.l.length
    this.busy = true
    draw()
    this.busy = false
    let bottom = Infinity,
      top = -Infinity,
      x = 0,
      z = 0
    const coords = this.v.length === v ? this.l : this.v
    const first = coords === this.v ? v : l
    if (first === coords.length) return
    for (let i = first; i < coords.length; i += 3) {
      bottom = Math.min(bottom, coords[i + 1])
      top = Math.max(top, coords[i + 1])
      x += coords[i]
      z += coords[i + 2]
    }
    x *= 3 / (coords.length - first)
    z *= 3 / (coords.length - first)
    const p = this.anchor
    const before = p && this.old[id(p.x + Math.round(x), p.r + Math.round(z))]
    const levels = before && before.t === p.t ? height(before) : 0
    const preserved = levels > 0 && top <= levels * 0.401 + 0.092 + (p.t === 'pier' ? 0.133 : 0)
    const bracket = kind === 'beam' || kind === 'roof'
    const tier = Math.max(0, Math.floor((bottom - (bracket ? 0.29 : 0.026)) / 0.401))
    const [at, duration, motion] = stages[kind]
    const delay = (0.5 + 0.5 * Math.sin(4 * x + 2 * z)) * 0.073
    const start = preserved ? -2 : at + delay + 0.54 * Math.min(5, Math.max(0, tier - levels))
    this.length = Math.max(this.length, start + duration + (kind === 'roof' ? 0.24 : 0))
    this.spans.push({
      kind,
      v,
      l,
      endV: this.v.length,
      endL: this.l.length,
      top,
      start,
      duration,
      motion,
      pivot: motion < 0 ? top : bottom,
    })
  }
  box(x, y, z, w, h, d, ...args) {
    const low = this.origin[1] + y * this.scale
    const kind =
      low < 0.055 && h < 0.16
        ? 'base'
        : h > 0.14 && Math.max(w, d) < 0.118
          ? 'post'
          : h > 0.14 && Math.min(w, d) > 0.105
            ? 'wall'
            : h < 0.09 && Math.max(w, d) > 0.28
              ? 'beam'
              : 'window'
    this.part(kind, () => super.box(x, y, z, w, h, d, ...args))
  }
  beam(a, b, ...args) {
    this.part(Math.abs(a[1] - b[1]) > 0.17 ? 'post' : 'beam', () => super.beam(a, b, ...args))
  }
  // Any independent outlines, flags and small ornaments go in together
  // at the end. Each span includes the edges and faces of the same part.
  // Only hold span metadata while the rest of the city is being built.
  // The large coordinate drafts can be collected as each mesh is finished.
  schedule() {
    const { spans, length, people } = this
    return (o, at) => Carpentry.animate(o, at, spans, length, people)
  }
  attach(o, at) {
    Carpentry.animate(o, at, this.spans, this.length, this.people)
  }
  static animate(o, at, spans, length, people) {
    const duration = Math.max(1.42, length)
    for (const child of o.children) {
      if (!child.geometry) continue
      const geo = child.geometry,
        n = geo.attributes.position.count
      const attrib = new Float32Array(n * 4)
      const fill = (a, e, t, sec, pivot, motion) => {
        const start = at + buildSeconds(t),
          length = buildSeconds(sec)
        for (let j = (a / 3) * 4; j < (e / 3) * 4; j += 4) {
          attrib[j] = start
          attrib[j + 1] = length
          attrib[j + 2] = pivot
          attrib[j + 3] = motion
        }
      }
      fill(0, 3 * n, duration - 0.2, 0.16, 0, 0.022)
      for (const span of spans) {
        const { v, l, endV, endL, start, duration, pivot, motion } = span
        const from = child.isMesh ? v : l,
          to = child.isMesh ? endV : endL
        fill(from, to, start, duration, pivot, motion)
        if (span.kind === 'roof' && start >= 0) {
          // Assemble courses from the eaves to the ridge. Each triangle or
          // line moves as a rigid unit, including the raised barrel tiles.
          const count = child.isMesh ? 3 : 2,
            pos = geo.attributes.position
          for (let i = from / 3; i < to / 3; i += count) {
            let y = 0
            for (let j = i; j < i + count; j++) y += pos.getY(j)
            const phase = (0.23 * (y / count - pivot)) / Math.max(0.01, span.top - pivot)
            for (let j = i; j < i + count; j++) attrib[4 * j] += buildSeconds(phase)
          }
        }
      }
      // Ink builds non-indexed triangle and line lists. While work is
      // underway, only submit the ranges between people for drawing.
      if (people.length) {
        const indices = []
        let next = 0
        for (const person of people) {
          const first = child.isMesh ? person.v : person.l
          for (; next < first; next++) indices.push(next)
          next = child.isMesh ? person.endV : person.endL
        }
        for (; next < n; next++) indices.push(next)
        geo.setIndex(indices)
      }
      geo.setAttribute('raising', new T.BufferAttribute(attrib, 4))
      child.material = moving(child.material)
      child.castShadow = false
    }
    o.userData.construction = { at, end: at + buildSeconds(duration) }
  }
}

// A shared vertex transform keeps the real model, selection geometry and
// the hand-drawn edges in sync without creating a draw call for each timber.
const clock = { value: 0 },
  animated = new Map(),
  original = new Map()
function moving(material) {
  if (animated.has(material)) return animated.get(material)
  const m = material.clone()
  m.onBeforeCompile = (shader) => {
    material.onBeforeCompile(shader)
    shader.uniforms.buildClock = clock
    shader.vertexShader =
      'attribute vec4 raising; uniform float buildClock;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
    #include <begin_vertex>
    float phase = clamp((buildClock - raising.x) / raising.y, 0., 1.);
    float ease = smoothstep(0., 1., phase);
    if (phase <= 0.) transformed=vec3(0.);
    else if (phase < 1.) {
      if (raising.w <= 0.) {
        transformed.y=mix(raising.z,position.y,ease);
        if(raising.w < 0.) transformed.x+=sin(phase*6.283)*.026*(1.-phase);
      } else {
        float seat = pow(1.-phase,2.) - .11*sin(phase*3.14159);
        transformed.y+=raising.w*seat;
      }
    }`,
      )
  }
  animated.set(material, m)
  original.set(m, material)
  return m
}
export function advanceBuilding(o, now) {
  clock.value = now
  const build = o.userData.construction
  if (!build) return false
  if (now < build.end) return false
  for (const child of o.children) {
    if (!original.has(child.material)) continue
    // Release the temporary GPU buffer before returning to the static geometry.
    child.geometry.dispose()
    child.geometry.setIndex(null)
    child.geometry.deleteAttribute('raising')
    child.material = original.get(child.material)
    child.castShadow = child.isMesh === true
  }
  delete o.userData.construction
  return true
}
