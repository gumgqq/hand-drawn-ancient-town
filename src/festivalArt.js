import * as T from 'three'
import { Ink, forget } from './ink.js'
import { bird, flap } from './birds.js'
import { land, bounds, crossings, channels } from './land.js'
import { occupant, zAt } from './world.js'
import { festiveLight, garland, lanternPost } from './festivalStreet.js'
import { booth, bowl, fabrics, hanging, stream } from './festivalBooth.js'

// Pedestrians take the middle of row ±2.1 and yield as far as ±0.329.
// Keep the entire display in the narrow strip along its inside edge.
// A straight table fits only where the local bend is sufficiently gentle.
function sites(m, wardFocus) {
  const list = []
  const passages = new Map()
  const stalls = Array.from(wardFocus?.values() ?? [], ({ point }) => point)
  for (const s of [-1, 1]) {
    const avoid = [...channels(s), ...crossings.map((c) => c.x - s * c.slant)]
    if (land.city === 'linan') avoid.push(-13)
    passages.set(s, avoid)
    const depth = (x) => zAt(x, s * 1.607)
    for (let x = bounds.min + 1; x < bounds.max; x++) {
      if (avoid.some((k) => Math.abs(k - x) < 1.72)) continue
      const z = depth(x),
        slope = (depth(x + 0.53) - depth(x - 0.53)) / 1.06
      let curve = 0
      for (let j = -3; j <= 3; j++) {
        const u = j * 0.21
        curve = Math.max(curve, Math.abs(depth(x + u) - z - slope * u))
      }
      const near = occupant(m, x, s)
      const flank = occupant(m, x - 1, s) || occupant(m, x + 1, s)
      const blocked = stalls.some(([u, , v]) => Math.abs(u - x) < 1.14 && Math.abs(v - z) < 0.87)
      const score =
        Math.abs(x - crossings[0].x) * 0.12 +
        (s > 0 ? 0.44 : 0) +
        (near?.t === 'lane' ? 28 : near ? 12 : 0) +
        (flank ? 3 : 0) +
        (blocked ? 50 : 0) +
        curve * 110 +
        Math.abs(slope) * 0.48
      list.push({ x, s, z, yaw: -Math.atan(slope), score, near, curve, blocked })
    }
  }
  list.sort((a, b) => a.score - b.score)
  const selected = []
  for (const p of list) {
    if (selected.length && (p.near || p.blocked || p.curve > 0.063)) continue
    if (selected.some((q) => Math.abs(p.x - q.x) < (p.s === q.s ? 3.35 : 1.5))) continue
    selected.push(p)
    if (selected.length >= 1 + Math.floor(bounds.count / 6)) break
  }
  // Tie the ends of the garlands to the verge, following the bend at
  // each end. Never extend a wing across a pier, quay stall or bridge.
  const main = selected[0]
  if (main && !main.near && !main.blocked) {
    const { x, s } = main
    main.wings = []
    for (const d of [-1, 1]) {
      if (occupant(m, x + d, s)) continue
      let length = 1.32
      for (const crossing of passages.get(s)) {
        const run = d * (crossing - x)
        if (run > 0) length = Math.min(length, run - 1.13)
      }
      const u = x + d * length
      if (length < 0.82 || u < bounds.min || u > bounds.max) continue
      const v = zAt(u, s * 1.607)
      if (stalls.some(([a, , b]) => Math.abs(u - a) < 0.76 && Math.abs(b - v) < 0.87)) continue
      main.wings.push([d, u, v])
    }
  }
  return selected
}

// A small, local cloud of steam or drifting sparks. Only the clock changes
// during play. Use world-size falloff for both the overview and street view.
function motes(sparks) {
  const n = sparks ? 114 : 13
  const g = new T.BufferGeometry()
  const seed = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) {
    seed[i * 3] = i / n
    seed[i * 3 + 1] = (i * 0.61803) % 1
    seed[i * 3 + 2] = (i * 0.32112) % 1
  }
  g.setAttribute('position', new T.BufferAttribute(seed, 3))
  const material = new T.ShaderMaterial({
    uniforms: { clock: { value: 0 }, night: { value: 0 } },
    transparent: true,
    depthWrite: false,
    blending: sparks ? T.AdditiveBlending : T.NormalBlending,
    defines: sparks ? { SPARK: 1 } : {},
    vertexShader: `
      uniform float clock, night;
      varying vec4 ink;
      void main(){
        float a=6.283185*position.y;
        vec3 point;
        float size;
        #ifdef SPARK
          float group=floor(position.x*3.);
          float t=fract(clock*.202+group*.333);
          float age=min(1.,t*3.);
          float r=.65*(1.-exp(-2.9*age))*(.43+.57*position.z);
          point=vec3((group-1.)*.53,1.77-group*.19,0.);
          point+=vec3(cos(a)*r,sin(a)*r-.42*age*age,.44*r*cos(12.*a));
          vec3 tint=group<.5?vec3(1.,.37,.15):group<1.5?vec3(1.,.8,.31):vec3(.57,.89,.85);
          ink=vec4(tint,(.53+.47*night)*(1.-age)*(.7+.3*sin(clock*19.+a)));
          size=(10.+5.*position.z)*(1.-age);
        #else
          float age=fract(clock*.54+position.x);
          point=vec3(.043*cos(a)+.079*age*age,.422+.26*age,.048*sin(a));
          point.x+=.021*age*sin(clock*2.1+a);
          ink=vec4(1.,.96,.84,.2*sin(3.14159*age));
          size=19.+34.*age;
        #endif
        vec4 eye=modelViewMatrix*vec4(point,1.);
        gl_Position=projectionMatrix*eye;
        gl_PointSize=clamp(size*projectionMatrix[1][1]/gl_Position.w,1.,96.);
      }`,
    fragmentShader: `
      varying vec4 ink;
      void main(){
        vec2 uv=gl_PointCoord*2.-1.;
        float fade=max(0.,1.-dot(uv,uv));
        gl_FragColor=vec4(ink.rgb,ink.a*fade*fade);
      }`,
  })
  const points = new T.Points(g, material)
  points.frustumCulled = false
  return points
}

export class FestivalArt {
  constructor(scene) {
    this.scene = scene
    this.focus = null
  }
  set(m, id, wardFocus) {
    if (!Object.keys(fabrics).includes(id)) id = null
    if (!id && !this.group) return
    this.id = id
    const locations = id ? sites(m, wardFocus) : []
    // An all-road map may offer no empty frontage. Make a high arch with
    // the offerings on a beam, keeping its posts between the branch lanes.
    const rise = locations[0]?.near?.t === 'lane' ? 0.62 : 0
    const key =
      id +
      '|' +
      rise +
      '|' +
      locations.map((p) => [p.x, p.s, p.z, p.yaw, ...(p.wings ?? [])].join(',')).join(';')
    // Most edits do not affect the chosen verges. Retain the geometry,
    // including the animation phase and GPU buffers, across those edits.
    if (key === this.key) return
    this.key = key
    if (this.group) {
      forget(this.group)
      this.cloud?.material.dispose()
      this.group = this.cloud = this.birds = this.moving = this.focus = null
    }
    if (!locations.length) return
    const [main, ...others] = locations
    const b = new Ink()
    b.at(main.x, rise, main.z, main.yaw, 0.001, () => booth(b, id, rise * 1000))
    for (const [d, x, z] of main.wings ?? []) {
      const anchor = [535 * d * Math.cos(main.yaw), 800, -535 * d * Math.sin(main.yaw)]
      const tip = [(x - main.x) * 1000, 712, (z - main.z) * 1000]
      b.at(main.x, 0, main.z, 0, 0.001, () => {
        lanternPost(b, ...tip, fabrics[id])
        garland(b, id, anchor, tip, Math.abs(tip[0]) > 1050 ? 4 : 2, 72)
      })
    }
    for (const p of others) b.at(p.x, 0, p.z, p.yaw, 0.001, () => festiveLight(b, id, fabrics[id]))
    this.group = b.build()
    this.scene.add(this.group)
    this.focus = [main.x, 0.44 + rise, main.z]
    this.yaw = main.yaw + (main.s > 0 ? Math.PI : 0)
    const frame = new T.Group()
    frame.position.set(main.x, rise, main.z)
    frame.rotation.y = main.yaw
    this.group.add(frame)
    if (id === 'qixi') {
      this.birds = [bird('magpie'), bird('magpie')]
      for (const { body } of this.birds) frame.add(body)
      this.update(0, 0)
      return
    }
    if (id === 'winter' || id === 'eve') {
      this.cloud = motes(id === 'eve')
      frame.add(this.cloud)
      if (id === 'winter') return
    }
    const mobile = new Ink()
    mobile.at(0, 0, 0, 0, 0.001, () => {
      if (id === 'shangsi') bowl(mobile, 0, 0, '#ebd3ac')
      else hanging(mobile, id)
    })
    this.moving = mobile.build(false, false)
    this.moving.position.y = 0.822
    frame.add(this.moving)
    this.update(0, 0)
  }
  update(time, night) {
    if (!this.group) return
    if (this.cloud) {
      const u = this.cloud.material.uniforms
      u.clock.value = time
      u.night.value = night
    }
    if (this.birds) {
      for (let i = 0; i < 2; i++) {
        const p = this.birds[i],
          a = time * 1.72 + Math.PI * i
        p.body.position.set(
          0.766 * Math.cos(a),
          1.21 + 0.084 * Math.sin(a * 2) + 0.12 * i,
          0.36 * Math.sin(a),
        )
        p.body.rotation.y = -Math.atan2(0.36 * Math.cos(a), -0.766 * Math.sin(a))
        flap(p, time, i * 1.46)
      }
    }
    const object = this.moving
    if (!object) return
    if (this.id === 'shangsi') {
      const [x, , z] = stream(time * 0.97)
      object.position.set(x * 0.001, 0.212 + 0.0015 * Math.sin(time * 4), z * 0.001)
    } else {
      const k = this.id === 'qingming' ? 2.3 : 1
      object.rotation.x = k * 0.069 * Math.cos(time * 1.36)
      object.rotation.y = k * 0.145 * Math.sin(time * 1.41 + 0.33)
      object.rotation.z = k * (0.08 * Math.sin(time * 1.86) + 0.038 * Math.sin(time * 2.35 + 0.61))
    }
  }
}
