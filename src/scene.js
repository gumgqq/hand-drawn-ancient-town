import { footings, layFootings } from './foundations.js'
import { lakeGardens } from './lakeGardens.js'
import { islandLanding } from './jadeIsland.js'
import { openEstuary } from './qiantang.js'
import { roadSteps } from './paving.js'
import { streetViewBlocked } from './tales.js'
import { gesturePose } from './gestures.js'
import { advanceFlowers, quarters } from './phenology.js'
import { SkyBlend } from './flow.js'
import { millFrame, mountWaterWheel } from './watermill.js'
import { joinedWall, wallLinks } from './rampart.js'
import { millHouse, mountSails } from './windmill.js'
import { fitBuilding, fitRotor } from './lotFit.js'
import { fishingBank, needsPool } from './habitat.js'
import { Fleet } from './fleet.js'
import { lightField, illuminate, setNight, makeLights, placeHalos } from './night.js'
import { coats, companion, companionCount } from './companions.js'
import { Voyages } from './voyages.js'
import { Spectacles } from './spectacles.js'
import { royalParty, parade, partyShadows, royalFootprints } from './procession.js'
import { sky } from './sky.js'
import { climateFor } from './climate.js'
import { landWash, silhouettes } from './landwash.js'
import { painting, setWash } from './pigment.js'
import { flock } from './birds.js'
import { walkCrowd, obstacles } from './traffic.js'
import { workplaces, streetTraffic, streetCapacity, maxWalkers } from './workplaces.js'
import { DailyLife } from './dailyLife.js'
import { surveyWards } from './wards.js'
import { WardArt } from './wardArt.js'
import { FestivalArt } from './festivalArt.js'
import { residents } from './residents.js'
import { Carpentry, extension, advanceBuilding, buildSeconds } from './construction.js'
import { marks } from './brushwork.js'
import { walker, walkPose } from './figures.js'
import { form } from './looks.js'
import * as T from 'three'
import { Ink, forget, TAU, relight } from './ink.js'
import { plan, canBuild, centerZ, modular } from './blocks.js'
import { gridPath, hitLot, markerHeight, pickGrid, plotMark, PlotMarkers } from './selection.js'
import { building, blockHouse, watchPosts, roof } from './craft.js'
import { land, crossings, hasRiver, vernacular, bounds, mountainous, CAPITAL, raised } from './land.js'
import { streetRoutes } from './events.js'
import { dock, refreshBank } from './terrain.js'
import { TerrainPatches, terrainChanges, changedBuildings } from './terrainPatches.js'
import { wildlifeFootprints } from './wildlife.js'
import { oxCart, cartFootprints } from './oxCart.js'
import {
  fishingSite,
  terrainLot,
  occupant,
  clamp,
  id,
  buildingGrade,
  zAt,
  river,
  qualities,
  stats,
  plant,
} from './world.js'

const swatch = (...colors) => colors.map((c) => new T.Color(c))
const midday = swatch(0xffeed0, 0xb4ccde, 0xe0f1ff)
const skylight = swatch(0xeaf4ff, 0xc2daee, 0xe1ecfe)
const sunColors = swatch(0xffba79, 0x8eaaf9)
const skyColors = swatch(0xffe2ca, 0x7c94ce)
const earthColors = swatch(0xe4c5ab, 0xfeb586, 0x555479)
function mixLight(out, day, a, dusk, b, night, c) {
  out.setRGB(
    day.r * a + dusk.r * b + night.r * c,
    day.g * a + dusk.g * b + night.g * c,
    day.b * a + dusk.b * b + night.b * c,
  )
}

// Share the placement and random orientation between a ghost and its final model.
// Only roofs joined to existing lots need the complete cluster at build time.
export function drawPlot(b, p, q, variant, links, cluster, lighting) {
  const { x, r, t } = p,
    d = Math.sign(r) || -1
  b.site = p
  b.look = variant
  // Gate passages and palace steps must stay on the street axis.
  const turn = land.city || t === 'palace' || t === 'gate' || t === 'sentry' ? 0 : (b.rand() - 0.5) * 0.074
  const angle = q.streetAngle ?? (r > 0 ? Math.PI : 0) + turn
  if (cluster?.active) {
    blockHouse(b, cluster, p, lighting)
  } else if (['lane', 'rice', 'lotus', 'hedge'].includes(t)) {
    building(b, t, q, lighting, vernacular(p), null, variant)
  } else if (!b.preview && (t === 'windmill' || t === 'mill')) {
    const frame = t === 'mill' ? millFrame : millHouse
    b.snow = vernacular(p) === 'snow'
    b.at(0, 0.009, 0, angle, 0.979, () => frame(b, variant, lighting))
  } else if (t === 'wall') {
    b.snow = vernacular(p) === 'snow'
    joinedWall(b, x, r, links, roof)
  } else {
    if (q.roads) roadSteps(b, q.roads)
    const style = vernacular(p)
    const stilts = style === 'pier' && ['home', 'silk', 'tea', 'wine', 'garden'].includes(t)
    if (stilts) {
      b.box(0, 0.146, 0, 0.892, 0.052, 0.756, '#915b3c', true, 4)
      for (let u of [-0.355, 0, 0.355])
        for (let v of [-0.313, 0.313]) b.box(u, 0, v, 0.059, 0.174, 0.059, '#8b5532')
      // The towpath reaches into the inner rim of row three. End the
      // stair on the verge, keeping all four treads on this side.
      for (let i = 0; i < 4; i++)
        b.box(0, 0.046 * i, -d * (0.414 - 0.021 * i), 0.32, 0.056, 0.037, '#b08652', true, 2)
    }
    b.at(
      0,
      q.angling ? 0 : stilts ? 0.191 : 0.009,
      // Allow room for both of the guards' feet on the front edge.
      d * (t === 'gate' ? 0.023 : t === 'sentry' ? 0.039 : 0),
      q.angling?.yaw ?? angle,
      q.angling?.scale ?? (q.angling ? 1 : 0.979),
      () => {
        building(b, t, q, lighting, style, p.shade, variant)
        watchPosts(b, t)
      },
    )
  }

  if (!cluster?.active) fitBuilding(b, p)
  return angle
}

// A shared batch of soft contact shadows stays under moving feet without
// rebuilding the whole town's baked shadow map on every animation frame.
function footShadows() {
  const plane = new T.PlaneGeometry(0.207, 0.15).rotateX(-Math.PI / 2)
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader:
      'varying vec2 v; void main(){ v=2.*uv-1.;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.); }',
    fragmentShader:
      'varying vec2 v; void main(){float d=dot(v,v);gl_FragColor=vec4(.057,.035,.029,.395*max(0.,1.-d)*exp(-1.57*d));}',
  })
  const shadows = new T.InstancedMesh(
    plane,
    mat,
    maxWalkers + 5 * coats.length + royalFootprints + cartFootprints + wildlifeFootprints,
  )
  shadows.frustumCulled = false
  shadows.instanceMatrix.setUsage(T.DynamicDrawUsage)
  return shadows
}
export class Model {
  constructor(canvas, boardSpace) {
    this.canvas = canvas
    this.boardSpace = boardSpace
    this.scene = new T.Scene()
    this.renderer = new T.WebGLRenderer({
      canvas,
      alpha: true,
      // The painting pass already multisamples the scene. Only its single
      // full-screen rectangle goes to the default framebuffer.
      antialias: false,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance',
    })
    const R = this.renderer
    this.paintScene = painting(R)
    R.shadowMap.enabled = true
    R.shadowMap.type = T.PCFShadowMap
    R.shadowMap.autoUpdate = false
    this.camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 180)
    this.flight = new T.PerspectiveCamera(42, 1, 0.06, 140)
    this.ghostSurface = new T.MeshBasicMaterial({
      side: T.FrontSide,
      vertexColors: true,
      transparent: true,
      opacity: 0.38,
      depthWrite: false,
    })
    this.ghostLines = new T.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.23,
      depthWrite: false,
    })
    // A diffuse shadow under the wooden base gives the paper a little depth.
    const shadow = new T.Mesh(
      new T.PlaneGeometry(25, 20),
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        vertexShader:
          'varying vec2 p; void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
        fragmentShader:
          'varying vec2 p; void main(){float d=length(max(abs(p)-vec2(11.04,8.61),vec2(0.0))); gl_FragColor=vec4(.32,.19,.1,.24*exp(-4.3*d*d));}',
      }),
    )
    shadow.rotation.x = -Math.PI * 0.5
    shadow.position.set(0.12, -0.539, 0.04)
    this.shadow = shadow
    this.scene.add(shadow)
    this.sun = new T.DirectionalLight(0xfff4dd, 2.04)
    this.sun.position.set(-8, 15, 7)
    this.sun.castShadow = true
    Object.assign(this.sun.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 0.1, far: 45 })
    this.sun.shadow.mapSize.set(2048, 2048)
    this.sun.shadow.bias = -0.00058
    this.sun.shadow.normalBias = 0.008
    this.ambient = new T.HemisphereLight(0xfffdfa, 0xf0d6bd, 2)
    this.scene.add(this.ambient, this.sun)
    this.meshes = new Map()
    this.people = []
    this.dailyLife = new DailyLife()
    this.wardArt = new WardArt(this.scene)
    this.festivalArt = new FestivalArt(this.scene)
    this.pets = []
    this.footprints = footShadows()
    this.scene.add(this.footprints)
    this.footMatrix = new T.Matrix4()
    this.skyBlend = new SkyBlend()
    this.lightPalettes = [
      [this.sun, midday, sunColors],
      [this.ambient, skylight, skyColors],
    ]
    this.weather = sky(this.scene)
    this.flyBirds = flock(this.scene)
    this.spectacle = new Spectacles(this.scene)
    // Clip only the fleet as it enters and leaves at the edge of the diorama.
    R.localClippingEnabled = true
    this.fleet = new Fleet(this.scene)
    this.hits = []
    this.cart = oxCart()
    this.scene.add(this.cart.wagon)

    this.procession = royalParty()
    this.scene.add(this.procession)
    this.kites = skyLanterns()
    this.scene.add(this.kites)
    this.lightMap = lightField()
    this.washMap = landWash()
    this.festival = makeLights()
    this.scene.add(this.festival)
    this.selection = new PlotMarkers()
    this.highlight = new PlotMarkers()
    this.scene.add(this.selection, this.highlight)
    this.ray = new T.Raycaster()
    this.pointer = new T.Vector2()
    this.target = new T.Vector3()
    this.reset()
  }
  reset() {
    this.target.set(0, mountainous() ? 1.18 : 0.18, 0)
    this.portrait = null
    this.zoom = 1
    this.resize()
  }
  resize() {
    let w = innerWidth,
      h = innerHeight
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2, Math.max(1, Math.sqrt(4700000 / (w * h)))))
    this.renderer.setSize(w, h, false)
    const portrait = w / h < 0.8
    const yaw = portrait ? 1.47 : land.kind === CAPITAL ? 0.36 : mountainous() ? 0.45 : 0.584
    const tilt = portrait ? 0.95 : 0.682
    if (this.portrait !== portrait) {
      this.portrait = portrait
      this.yaw = yaw
      this.tilt = tilt
    }
    // Fit the projected square between the almanac and the tool tray.
    // Never centre the camera again while panning or following a resident.
    const { top, bottom } = this.boardSpace?.() ?? { top: 0, bottom: 0 }
    const padding = Math.min(12, h * 0.018)
    const safe = Math.max(h * 0.38, h - top - bottom - 2 * padding)
    const span = bounds.width * (Math.sin(yaw) + Math.cos(yaw))
    const relief = mountainous() ? 2.8 : 0.65
    this.height = h * Math.max((span * Math.sin(tilt) + relief) / safe, span / (w - 2 * padding))
    if (!this.watching && this.zoom === 1 && !this.target.x && !this.target.z)
      this.target.y = (mountainous() ? 1.18 : 0.18) + ((top - bottom) * this.height) / (2 * h * Math.cos(tilt))
    this.flight.aspect = w / h
    this.flight.updateProjectionMatrix()
    this.update()
  }
  update() {
    this.dirty = true
    // Lift the tracking camera at bridge approaches: a pet is shorter
    // than the parapet. Keep the user's tilt intact for the rest of the walk.
    let rise = 0
    if (this.watching?.person.pet && hasRiver()) {
      for (const bridge of crossings) {
        const dx = Math.abs(this.target.x - bridge.x)
        rise = Math.max(rise, (1 - T.MathUtils.smoothstep(dx, 0.86, 2.05)) * Math.max(0, 1.19 - this.tilt))
      }
    }
    const a = this.yaw,
      e = this.tilt + rise,
      v = this.height / this.zoom,
      u = (v * innerWidth) / innerHeight,
      c = this.camera
    // An orthographic camera normally looks through the entire city. In
    // close tracking views start just beyond the subject, so a roof several
    // streets away cannot hide the animal. Keep the lower edge on the road.
    const person = this.watching?.person,
      cart = person?.type === 'cart'
    const distance = Math.max(50, bounds.width * 1.52)
    const reach = Math.max(cart ? 0.74 : person?.pet ? 0.185 : 0.28, (0.55 * v) / Math.tan(e))
    c.near = person && (cart || !person.type) ? Math.max(0.1, distance - reach) : 0.1
    Object.assign(c, { left: -u / 2, right: u / 2, top: v / 2, bottom: -v / 2 })
    c.position
      .set(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e))
      .multiplyScalar(distance)
      .add(this.target)
    c.lookAt(this.target)
    c.updateProjectionMatrix()
    c.updateMatrixWorld()
  }
  drag(dx, dy, pan) {
    if (pan) {
      const a = this.yaw,
        k = this.height / this.zoom / innerHeight
      let x = dx * k,
        y = (dy * k) / Math.sin(this.tilt)
      this.target.x = clamp(this.target.x - x * Math.cos(a) - y * Math.sin(a), bounds.min - 1, bounds.max + 1)
      this.target.z = clamp(this.target.z + x * Math.sin(a) - y * Math.cos(a), bounds.min - 1, bounds.max + 1)
    } else {
      this.yaw -= dx * 0.0063
      this.tilt = clamp(this.tilt + dy * 0.005, 0.145, 1.39)
    }
    this.update()
  }
  magnify(f, x = innerWidth * 0.5, y = innerHeight * 0.5) {
    const old = this.zoom
    const p = this.watching?.person
    const closest = p?.pet ? 0.235 : p?.type === 'cart' ? 0.62 : p && !p.type ? 0.37 : 0
    this.zoom = clamp(old * f, 0.68, closest ? this.height / closest : 15 * bounds.scale)
    const a = this.zoom / old - 1
    this.drag((innerWidth * 0.5 - x) * a, (innerHeight * 0.5 - y) * a, true)
  }
  pick(x, y, groundOnly = false, sculpt = false) {
    this.pointer.set((2 * x) / innerWidth - 1, 1 - (2 * y) / innerHeight)
    const ray = this.ray
    ray.setFromCamera(this.pointer, this.camera)
    // Test the visible surface before accepting a plot hidden behind a hill.
    // A stroke on a roof should reach that protected building, never the
    // unoccupied ground behind it.
    const ground = (sculpt || raised()) && ray.intersectObjects(this.groundMeshes, false)[0]
    const hit = (!groundOnly || sculpt) && ray.intersectObjects(this.hits, false)[0]
    if (hit && (!ground || hit.distance <= ground.distance)) {
      const data = hit.object.userData
      // Low paving and decking can lie under a different grid square
      // at shallow angles. A roof, lantern or person is still clickable.
      const floor = data.plot.t === 'lane' || data.plot.t === 'pier'
      if (!floor || hit.point.y > markerHeight(data.plot)) return hitLot(data, hit.point, sculpt)
    }
    const cell = pickGrid(ray.ray, ground?.point, this.town, sculpt)
    if (!cell || groundOnly || sculpt) return cell
    return occupant(this.town, cell.x, cell.r) ?? cell
  }
  hover(p, result, tool) {
    const k = p ? id(p.x, p.r) + tool : ''
    if (this.hoverKey === k && p) return
    this.dirty = true
    this.hoverKey = k
    if (this.ghost) {
      forget(this.ghost)
      this.ghost = null
    }
    this.selection.visible = false
    this.settling = null
    if (!p) {
      this.highlight.visible = false
      return
    }
    // Existing monuments keep their full reserved footprint even when a
    // tool cannot edit them, or when the pointer is over a side wing.
    const old = occupant(this.town, p.x, p.r)
    const key = id(p.x, p.r)
    const plot = result?.next?.[key]
    const kind = plotMark(tool, result)
    this.highlight.show([old ?? plot ?? p], marks[kind].color)
    if (!result?.t || !plot) return
    const { x, r } = plot,
      h = buildingGrade(plot),
      z = centerZ(x, r),
      b = new Ink(2329 * (x + 13) + r * 401)
    b.preview = true
    const cluster = modular(plot.t) ? plan(result.next).get(key) : null
    if (cluster?.cells.length > 1)
      this.preview(cluster.cells.filter((cell) => cell.x !== x || cell.r !== r), false, kind)
    if (old) return
    const links = plot.t === 'wall' ? wallLinks(result.next, x, r) : []
    const preview = cluster?.cells.length > 1 ? plan({ [key]: plot }).get(key) : cluster
    drawPlot(b, plot, qualities(result.next, plot), form(plot), links, preview, this.night)
    layFootings(b, plot, footings(plot, preview, h))
    this.ghost = b.build(true, false)
    this.ghost.position.set(x, h, z)
    for (const part of this.ghost.children) part.material = part.isMesh ? this.ghostSurface : this.ghostLines
    this.scene.add(this.ghost)
  }
  // Put a requested resident on an existing public walk without adding
  // another person to the street or moving the rest of the crowd.
  invite(job) {
    const i = this.people.findIndex((p) => p.assignment.startsWith('avenue/'))
    const slot = i < 0 ? this.people.length - 1 : i
    const old = this.people[slot]
    const person = walker(slot, job)
    if (i >= 0) {
      person.avenue = old.avenue
      person.assignment = old.assignment
      person.motion = old.motion
    } else {
      person.avenue = 0
      person.assignment = 'avenue/0'
    }
    forget(old.body)
    this.scene.add(person.body)
    this.people[slot] = this.crowd[slot] = person
    this.dailyLife.set(this.town, this.people, this.streets)
    this.spectacle.residents = null
    this.needsWalk = true
    return person
  }
  follow(person) {
    if (!person) {
      if (!this.watching) return
      const { zoom, target, yaw, tilt } = this.watching
      this.watching = null
      this.zoom = zoom
      this.target.copy(target)
      this.yaw = yaw
      this.tilt = tilt
      this.update()
      return
    }
    this.watching = { person, zoom: this.zoom, target: this.target.clone(), yaw: this.yaw, tilt: this.tilt }
    const { x, z } = person.body.position
    const cart = person.type === 'cart'
    // Keep headroom and the full vehicle in view even in portrait windows.
    const frame = (h, w) => this.height / Math.max(h, (w * innerHeight) / innerWidth)
    this.zoom = cart
      ? frame(1.01, 1.51)
      : person.pet
        ? frame(0.39, 0.35)
        : person.type
          ? 12.6 * bounds.scale
          : frame(0.76, 0.58)
    this.yaw = z > river(x) ? Math.PI + 0.3 : 0.36
    if (cart || !person.type) {
      // Look towards the face from the open side of the road. Pick the
      // angle once on entry, leaving subsequent camera turns to the player.
      const heading = person.motion?.angle ?? person.body.rotation.y
      const angle = cart ? 0.61 : person.pet ? 0.72 : 1.04
      const side = Math.cos(this.yaw - heading) >= 0 ? angle : Math.PI - angle
      this.yaw = heading + side
    }
    this.tilt = cart ? 0.43 : person.type ? 0.76 : person.pet ? 0.395 : 0.425
    this.hover(null)
  }
  watchTale(event) {
    const show = this.spectacle
    show.prepare(event, this.people, event.start)
    this.follow({ body: show.focus, type: 'tale', event })
    const along = streetViewBlocked(event, this.town)
    const zoom = along ? Math.min(show.zoom, 15) : show.zoom
    this.zoom = zoom * bounds.scale * (this.portrait ? 0.78 : 1)
    this.tilt = along ? 0.84 : show.tilt
    this.yaw = show.yaw
    if (along) {
      const x = event.position[0]
      const slope = Math.atan2(zAt(x + 0.75, 2) - zAt(x - 0.75, 2), 1.5)
      this.yaw = Math.sign(show.yaw) * 1.81 - slope
    }
  }
  takeOff() {
    this.lastFlightFrame = performance.now()
    this.elapsed = 0
  }
  flyover() {
    const c = this.flight,
      now = performance.now()
    this.elapsed += Math.min(0.1, (now - this.lastFlightFrame) / 1000)
    this.lastFlightFrame = now
    const t = this.elapsed
    const f = clamp(t / 2.6, 0, 1),
      blend = f * f * (3 - 2 * f)
    const a = this.yaw + t * 0.063,
      e = T.MathUtils.lerp(this.tilt, 0.55 + 0.133 * Math.cos(t * 0.165), blend)
    const x = T.MathUtils.lerp(this.target.x, bounds.x * 0.536 * Math.sin(t * 0.155), blend)
    const y = T.MathUtils.lerp(this.target.y, mountainous() ? 1.33 : 0.49, blend)
    const z = T.MathUtils.lerp(this.target.z, -bounds.r * 0.55 * Math.sin(t * 0.22), blend)
    const v = T.MathUtils.lerp(
      this.height / this.zoom,
      (5.48 + 0.83 * Math.cos(t * 0.23)) / Math.min(1, c.aspect * 1.4),
      blend,
    )
    const dist = T.MathUtils.lerp(60, v * 1.53, blend)
    c.fov = (2 * Math.atan((v * 0.5) / dist) * 180) / Math.PI
    c.position.set(
      x + dist * Math.sin(a) * Math.cos(e),
      y + dist * Math.sin(e),
      z + dist * Math.cos(a) * Math.cos(e),
    )
    c.lookAt(x, y, z)
    c.updateProjectionMatrix()
    this.festival.material.uniforms.size.value = this.canvas.height / v
    return c
  }
  preview(list, sculpt = false, kind = sculpt ? 'earth' : 'timber') {
    this.dirty = true
    this.settling = null
    this.selection.material.opacity = 0.83
    this.selection.show(list, marks[kind].color, sculpt)
  }
  // Release the same corner marks as the stroke settles. No effect on
  // camera, lighting or simulation time, and no new mesh for each click.
  settle(list, cue, sculpt) {
    if (!list.length || list.length > 24 || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    this.selection.show(list, cue.color, sculpt)
    this.settling = { start: performance.now() * 0.001, seconds: cue.seconds }
    this.dirty = true
  }
  // One shared grid for both tools. While placing a fishing pavilion,
  // index only the outlines of vacant shoreline lots. Refresh on edits.
  showGrid(visible, fishingMap = null, sculpt = false) {
    this.grid.visible = visible
    const layer = sculpt ? 'terrain' : fishingMap
    if (!visible || (this.gridMap === layer && this.gridTown === this.town)) return
    const g = this.grid.geometry
    if (this.gridTown !== this.town) {
      // A palace raises both wings to a common floor. Return each cell to
      // its original level on demolition, without rebuilding the terrain.
      const pos = g.attributes.position
      for (const [a, b, x, r] of this.normalEdges) {
        const y = markerHeight(occupant(this.town, x, r) ?? { x, r })
        if (Math.abs(pos.getY(a) - y) > 1e-6) for (let i = a; i < b; i++) pos.setY(i, y)
      }
      pos.clearUpdateRanges()
      pos.needsUpdate = true
      this.gridTown = this.town
    }
    this.gridMap = layer
    let count = 0
    if (fishingMap) {
      for (const { x, r, start, end } of this.shoreLots) {
        if (occupant(fishingMap, x, r) || !fishingSite(fishingMap, x, r)) continue
        for (let i = start; i < end; i++) g.index.array[count++] = i
      }
    } else
      for (const [a, b] of sculpt ? this.terrainEdges : this.normalEdges)
        for (let i = a; i < b; i++) g.index.array[count++] = i
    g.index.needsUpdate = true
    g.setDrawRange(0, count)
    this.grid.material.color.set(fishingMap ? marks.water.color : sculpt ? marks.earth.color : marks.timber.color)
    this.grid.material.opacity = fishingMap ? 0.74 : sculpt ? 0.23 : 0.27
  }
  // Terrain tools cannot move a cell in plan or change the public street.
  // Reuse its outline and only change its height and availability.
  updateGrid(cells) {
    const pos = this.grid.geometry.attributes.position
    for (const p of cells) {
      const edge = this.gridCells.get(id(p.x, p.r))
      if (!edge) continue
      const [a, b] = edge
      const y = markerHeight(p, true)
      for (let i = a; i < b; i++) pos.setY(i, y)
      pos.addUpdateRange(a * 3, (b - a) * 3)
    }
    pos.needsUpdate = true
    this.grid.geometry.boundingSphere = null
    this.gridMap = undefined
    this.indexGrid()
  }
  indexGrid() {
    this.shoreLots = []
    this.normalEdges = []
    for (const edge of this.gridCells.values()) {
      const [start, end, x, r] = edge
      if (!canBuild(x, r)) continue
      this.normalEdges.push(edge)
      if (fishingBank(x, r)) this.shoreLots.push({ x, r, start, end })
    }
  }
  setTown(
    m,
    mode,
    changed = null,
    climate = this.spec === land ? this.climate : climateFor(land.kind),
    layout = plan(m),
    overview = stats(m, layout),
    seconds,
  ) {
    const city = changed === 'city'
    const animate = changed && !matchMedia('(prefers-reduced-motion: reduce)').matches
    const previous = city ? {} : (this.town ?? {})
    const pending = []
    const landing = islandLanding(m)
    const redraw = this.spec !== land || this.landing !== landing
    const edits = this.town === m && this.landing === landing && terrainChanges(this.spec)
    if (edits) {
      this.landscape.update(m, this.washMap, landing && m['-8,-10'], edits)
      this.groundMeshes = this.landscape.meshes
      // Landscape pavilions depend on the lakes. Shuntian also has five
      // hilltop pavilions that disappear if their summit is levelled.
      if ((edits.water && land.city !== 'linan') || land.city === 'shuntian') {
        if (this.lakeside) forget(this.lakeside)
        this.lakeside = lakeGardens(landing)
        if (this.lakeside) this.ground.add(this.lakeside)
      }
      this.spec = land
      this.updateGrid(edits.cells)
    } else if (redraw) {
      if (this.ground) forget(this.ground)
      const radius = 16 * bounds.scale
      Object.assign(this.sun.shadow.camera, {
        left: -radius,
        right: radius,
        top: radius,
        bottom: -radius,
        far: radius * 4,
      })
      this.sun.shadow.camera.updateProjectionMatrix()
      this.shadow.scale.set(bounds.width / 22.38, bounds.depth / 17.5, 1)
      const reshaped = this.spec === land || (this.town === m && !!this.spec)
      if (!reshaped) {
        this.reset()
        this.voyages = new Voyages(land)
      } else this.voyages.estuary = openEstuary(land)
      this.fleet.prepare(this.voyages)
      this.landing = landing
      this.landscape = new TerrainPatches(m, this.washMap, landing && m['-8,-10'])
      this.ground = this.landscape.ground
      this.groundMeshes = this.landscape.meshes
      this.lakeside = lakeGardens(landing)
      if (this.lakeside) this.ground.add(this.lakeside)
      this.scene.add(this.ground)
      this.spec = land
      if (!reshaped) {
        for (let o of this.meshes.values()) forget(o)
        this.meshes.clear()
      }
      const was = this.grid?.visible
      if (this.grid) {
        this.grid.material.dispose()
        forget(this.grid)
      }
      const edges = new Ink()
      this.gridMap = undefined
      this.gridTown = undefined
      this.gridCells = new Map()
      this.terrainEdges = []
      for (let x = bounds.min; x <= bounds.max; x++)
        for (let r = bounds.min; r <= bounds.max; r++) {
          const sculpt = terrainLot(x, r)
          if (!sculpt && !canBuild(x, r)) continue
          const start = edges.l.length / 3
          edges.path(gridPath({ x, r }))
          const end = edges.l.length / 3
          const edge = [start, end, x, r]
          this.gridCells.set(id(x, r), edge)
          if (sculpt) this.terrainEdges.push(edge)
        }
      this.indexGrid()
      const g = new T.BufferGeometry()
      g.setAttribute('position', new T.Float32BufferAttribute(edges.l, 3))
      g.setIndex(Array.from({ length: edges.l.length / 3 }, (_, i) => i))
      this.grid = new T.LineSegments(
        g,
        new T.LineBasicMaterial({ transparent: true, depthTest: false, depthWrite: false }),
      )
      this.grid.renderOrder = 14
      this.grid.visible = !!was
      this.scene.add(this.grid)
    }
    if (this.town !== m || redraw) {
      if (!redraw) this.landscape.refreshCrops(m)
      refreshBank(this.ground, m)
      silhouettes(this.washMap, m)
      this.streets = streetRoutes(m)
      this.report = surveyWards(m)
      this.wardArt.set(m, this.report)
    }
    this.town = m
    this.night = mode === 2
    this.setClimate(climate, mode, seconds)
    const glow = this.skyBlend.value
    if (this.lakeside) relight(this.lakeside, Math.round(glow.night * 32) / 32)
    this.lightsOn = mode > 0 || glow.night + glow.dusk > 0
    this.hits = []
    for (let [k, o] of this.meshes)
      if (!m[k]) {
        forget(o)
        this.meshes.delete(k)
      }
    const lights = []
    const lighting = { night: this.night }
    this.layout = layout
    for (const [k, o] of this.meshes)
      if (layout.get(k)?.key && layout.get(k).key !== k) {
        forget(o)
        this.meshes.delete(k)
      }
    const affected = !city && (!redraw || edits) && changedBuildings(previous, m, layout, edits)
    for (const [key, p] of Object.entries(m)) {
      const cluster = layout.get(key)
      if (cluster && cluster.key !== key) continue
      let o = this.meshes.get(key)
      if (!o || !affected || affected.has(key)) {
        const { x, r, t } = p,
          q = qualities(m, p)
        const links = t === 'wall' ? wallLinks(m, x, r) : []
        const h = cluster?.base ?? buildingGrade(p)
        const pads = footings(p, cluster, h)
        const variant = form(p)
        const stamp =
          (p.landmark || '') +
          (p.plaza ? '/9' : p.wings ? '/3' : '') +
          (needsPool(t, x, r) ? '/pool' : '') +
          t +
          variant +
          JSON.stringify(q) +
          JSON.stringify(links) +
          (cluster?.stamp || '') +
          '|' +
          h +
          (pads.length ? JSON.stringify(pads) : '')
        if (!o || o.userData.stamp !== stamp) {
          const z = zAt(x, r)
          // A neighbour can change the fittings of a shop while it is still
          // going up. Retain its original clock, including the residents' reveal.
          const continuing = previous[key]?.t === t ? o?.userData.construction : null
          if (o) forget(o)
          const grew = continuing || (animate && extension(previous, cluster?.cells ?? [p]))
          const seed = 2329 * (x + 13) + r * 401
          const b =
            grew && !plant(t) && t !== 'lane'
              ? new Carpentry(seed, continuing ? {} : previous, p)
              : new Ink(seed)
          const angle = drawPlot(b, p, q, variant, links, cluster, lighting)
          layFootings(b, p, pads)
          if (cluster?.landings)
            for (const cell of cluster.landings)
              b.at(-x, -cluster.base, -z, 0, 1, () => dock(b, cell.x, cell.r))
          o = b.build(false, true, plant(t) ? 2 : t === 'lane' ? 4 : 3)
          if (t === 'windmill' || t === 'mill') {
            const mount = t === 'mill' ? mountWaterWheel : mountSails
            o.userData.rotorHit = mount(o, variant, angle, 0.979, 0.009)
            fitRotor(o.userData.rotorHit, p)
          }
          this.meshes.set(key, o)
          this.scene.add(o)
          o.position.set(x, h, centerZ(x, r))
          o.userData.stamp = stamp
          if (grew)
            pending.push({ o, since: continuing?.at, frame: b instanceof Carpentry ? b.schedule() : null })
        }
      }
      relight(o, Math.round(glow.night * 32) / 32)
      if (this.lightsOn && o.userData.lamps) {
        const base = o.position
        for (const [u, y, v, power] of o.userData.lamps)
          lights.push([base.x + u, base.y + y, base.z + v, power])
      }
      const item = o.children[0]
      item.userData = { plot: p, lots: cluster?.cells }
      this.hits.push(item)
      if (o.userData.rotorHit) {
        o.userData.rotorHit.userData = item.userData
        this.hits.push(o.userData.rotorHit)
      }
    }
    if (this.lightsOn) {
      lights.push(...(this.ground.userData.lamps ?? []))
      lights.push(...(this.lakeside?.userData.lamps ?? []))
      lights.push(...(this.wardArt.lamps ?? []))
    }
    this.fixedLights = lights
    this.setFestival(this.festivalId ?? null)
    this.cart.wagon.visible = hasRiver() && overview.events.has('quay')
    // More shopfronts draw people outdoors, within the existing street and bridge limits.
    const n = streetCapacity(overview.people, this.streets, this.report.level)
    // The portrait collection still represents all residents, including
    // those staying indoors when the street network has limited capacity.
    const roster = residents(m, Math.min(maxWalkers, Math.ceil(overview.people * 0.41)), this.night)
    this.roster = new Set(roster)
    const roles = roster.slice(0, n)
    while (this.people.length > n) forget(this.people.pop().body)
    for (const [i, job] of roles.entries()) {
      if (this.people[i]?.job === job) continue
      if (this.people[i]) forget(this.people[i].body)
      const human = walker(i, job)
      this.scene.add(human.body)
      this.people[i] = human
    }
    streetTraffic(this.people, this.streets, workplaces(m, this.streets, roles))
    this.dailyLife.set(m, this.people, this.streets)
    this.needsWalk = true
    const count = companionCount(roster.length)
    while (this.pets.length > count) forget(this.pets.pop().body)
    while (this.pets.length < count) {
      const pet = companion(this.pets.length)
      this.scene.add(pet.body)
      this.pets.push(pet)
    }
    // Keep population, shop assignments and encounters strictly human.
    this.crowd = this.people.concat(this.pets)
    this.population = n
    this.spectacle.residents = null
    const start = performance.now() * 0.001
    // City waves and drag placement share the pace of each timber frame.
    let index = 0
    for (const { o, frame, since } of pending) {
      const { x, z } = o.position
      const at = start + buildSeconds(city ? 0.037 * Math.hypot(x, z) : Math.min(0.48, 0.045 * index++))
      if (frame) frame(o, since ?? at)
      else {
        o.userData.planted = at
        o.scale.y = 0.001
      }
    }
    if (city && animate) this.lightUp = start + buildSeconds(1.14)
    else this.lightUp = 0
    this.renderer.shadowMap.needsUpdate = true
    this.scene.updateMatrixWorld()
  }
  setFestival(id) {
    this.festivalId = id
    this.festivalArt.set(this.town, id, this.wardArt.focus)
    const lamps = this.festivalArt.group?.userData.lamps
    const lights = lamps ? this.fixedLights.concat(lamps) : this.fixedLights
    if (this.lightsOn || this.mode > 0) illuminate(this.lightMap, lights, bounds.width)
    placeHalos(this.festival, lights)
    this.renderer.shadowMap.needsUpdate = true
    this.dirty = true
  }
  setFlowerDay(day, seconds = 0) {
    this.flowerDay = day
    this.bloomTransition = seconds > 0 ? { start: performance.now() / 1000, seconds } : null
    this.dirty = true
  }
  setClimate(climate, mode = this.mode, seconds) {
    this.dirty = true
    const same =
      this.climate?.season === climate.season &&
      this.climate?.weather === climate.weather &&
      this.mode === mode
    if (this.climate?.season !== climate.season) this.setFlowerDay(quarters[climate.season][2], seconds)
    this.climate = climate
    this.mode = mode
    if (!same || seconds != null) this.skyBlend.set(climate, mode, performance.now() * 0.001, seconds)
  }
  lightSky({ day, dusk, night, sunny, rain, snow }) {
    // A touch of warm dawn between the last lanterns and full daylight.
    const dawn = day * night * 1.65
    const a = day - dawn * 0.5,
      b = dusk + dawn,
      c = night - dawn * 0.5
    for (const [light, colors, palette] of this.lightPalettes) {
      mixLight(light.color, colors[0], sunny, colors[1], rain, colors[2], snow)
      mixLight(light.color, light.color, a, palette[0], b, palette[1], c)
    }
    this.sun.intensity = (day * 2.49 + dusk * 2.39 + night * 0.93) * (sunny + rain * 0.41 + snow * 0.66)
    this.ambient.intensity = (day * 1.48 + dusk * 1.36 + night * 0.84) * (sunny + rain * 1.36 + snow * 1.16)
    mixLight(this.ambient.groundColor, earthColors[0], a, earthColors[1], b, earthColors[2], c)
    const height = Math.round((day * 13.5 + dusk * 7 + night * 11) * 4) / 4
    if (this.sun.position.y !== height * bounds.scale) {
      this.sun.position.set(-10, height, 5).multiplyScalar(bounds.scale)
      this.renderer.shadowMap.needsUpdate = true
    }
  }
  render(time, events) {
    if (events) {
      parade(this.procession, events, time)
      floatingLights(this.kites, events, time)
    }
    this.festival.material.uniforms.size.value = (this.canvas.height * this.zoom) / this.height
    this.cart.travel(time)
    const now = performance.now() * 0.001
    const sky = this.skyBlend.sample(now)
    this.lightSky(sky)
    const level = Math.round(sky.night * 32) / 32
    this.wardArt.update(time, sky.night)
    this.festivalArt.update(time, sky.night)
    const change = level !== this.lastLevel
    this.lastLevel = level
    this.lightsOn = sky.dusk + sky.night > 0
    this.animating = this.skyBlend.active || (this.lightsOn && now < this.lightUp)
    if (this.settling) {
      const t = clamp((now - this.settling.start) / this.settling.seconds, 0, 1)
      this.selection.material.opacity = 0.64 * (1 - t) ** 2
      if (t < 1) this.animating = true
      else {
        this.selection.visible = false
        this.settling = null
      }
    }
    this.festival.material.uniforms.intensity.value = sky.night * 0.94 + sky.dusk * 0.35
    this.festival.visible = this.lightsOn && now >= this.lightUp
    this.festival.material.uniforms.clock.value = time
    setNight(this.lightMap, bounds.width, this.festival.visible ? sky.night + sky.dusk * 0.32 : 0, time)
    const fade = this.bloomTransition
    const t = fade ? clamp((now - fade.start) / fade.seconds, 0, 1) : 1
    const blend = t * t * (3 - 2 * t)
    if (t < 1) this.animating = true
    else this.bloomTransition = null
    const day = this.flowerDay
    advanceFlowers(this.ground, day, this.bloomTransition, blend)
    if (this.lakeside) {
      if (change) relight(this.lakeside, level)
      advanceFlowers(this.lakeside, day, this.bloomTransition, blend)
    }
    for (const part of this.landscape.parts) advanceFlowers(part.crops, day, this.bloomTransition, blend)
    advanceFlowers(this.ghost, day, this.bloomTransition, blend)
    let petals = 0
    for (let o of this.meshes.values()) {
      if (o.userData.garden) petals = Math.max(petals, advanceFlowers(o, day, this.bloomTransition, blend))
      if (change) relight(o, level)
      if (o.userData.construction) {
        if (advanceBuilding(o, now)) this.renderer.shadowMap.needsUpdate = true
        else this.animating = true
      }
      o.userData.turnSails?.(time, now)
      o.userData.turnWheel?.(time, now)
      if (o.userData.planted) {
        let t = clamp((now - o.userData.planted) / buildSeconds(0.48), 0.002, 1)
        o.scale.y = 1 - (1 - t) ** 2 * Math.cos(5 * t)
        if (t < 1) this.animating = true
        else {
          o.userData.planted = 0
          this.renderer.shadowMap.needsUpdate = true
        }
      }
    }
    const runs = this.voyages.update(time, this.night, this.climate.weather, events?.tales?.active)
    this.fleet.sail(runs, time)
    this.spectacle.prepare(events?.tales?.active, this.people, time)
    const dt = time - (this.lastWalk ?? time)
    if (dt || this.needsWalk) {
      this.lastWalk = time
      this.needsWalk = false
      const avoid = obstacles(this.cart.wagon, this.procession)
      avoid.push(...this.spectacle.hazards)
      this.dailyLife.update(time, this.mode, this.period)
      walkCrowd(this.crowd, time, dt, avoid)
      this.spectacle.observe(this.crowd, time, dt, avoid)
    }
    let contacts = this.crowd.length
    for (let i = 0; i < this.crowd.length; i++) {
      const person = this.crowd[i]
      const { x, y, z, angle, step, slope } = person.motion
      const { body } = person
      body.position.set(x, person.pet ? y : y + 0.002 * Math.cos(step * 2), z)
      const scale = body.scale.x * (person.pet ? 0.65 : 1)
      const matrix = this.footMatrix.makeScale(scale, 1, scale)
      matrix.elements[1] = -0.43 * scale * slope
      matrix.elements[9] = 0.9 * scale * slope
      matrix.setPosition(x, y + 0.006, z)
      this.footprints.setMatrixAt(i, matrix)
      body.rotation.y = angle
      if (person.pet) {
        person.pose(step, time, person.motion.moving ?? 1)
        // Each pad leaves its own small wash. The mark recedes as it lifts.
        body.updateMatrix()
        for (const { leg, paw, lift } of person.legs) {
          const radius = 0.15 - 0.116 * lift
          matrix
            .makeScale(radius, 1, radius)
            .setPosition(leg.position.x + paw.position.x + 0.003, 0.001, leg.position.z)
            .premultiply(body.matrix)
          this.footprints.setMatrixAt(contacts++, matrix)
        }
      } else {
        walkPose(person, step, time + i * 0.37)
        gesturePose(person)
      }
    }
    this.spectacle.finish()
    if (this.spectacle.shadows) contacts = this.spectacle.shadows(this.footprints, contacts, this.footMatrix)
    const offset = partyShadows(this.procession, this.footprints, contacts, this.footMatrix)
    this.footprints.count = this.cart.shadows(this.footprints, offset)
    this.footprints.instanceMatrix.needsUpdate = true
    this.flyBirds(time, this.night, this.climate)
    if (this.watching) {
      const { body, type, pet } = this.watching.person
      this.target.copy(body.position)
      if (type === 'cart') {
        this.target.x += 0.24 * Math.cos(body.rotation.y)
        this.target.z -= 0.24 * Math.sin(body.rotation.y)
        this.target.y += 0.2
      } else this.target.y += type ? 0 : pet ? 0.062 : 0.147
      this.update()
    }

    setWash(sky, this.washMap, this.height / this.zoom)
    // Refresh cast shadows occasionally as crowns open, including the end of a manual blend.
    if ((fade && t === 1) || Math.abs(day - this.shadowDay) >= 3 || this.shadowDay == null) {
      this.renderer.shadowMap.needsUpdate = true
      this.shadowDay = day
    }
    this.weather(time, sky, this.zoom, this.renderer.getPixelRatio(), false, petals)
    this.dirty = false
    this.paintScene(this.scene, this.flying ? this.flyover() : this.camera, sky.night)
  }
}

function skyLanterns() {
  const group = new T.Group(),
    b = new Ink()
  const point = (i, r, h) => [r * Math.cos((i * TAU) / 8), h, r * Math.sin((i * TAU) / 8)]
  for (let i = 0; i < 8; i++) {
    b.quad(
      point(i, 0.068, 0),
      point(i + 1, 0.068, 0),
      point(i + 1, 0.12, 0.161),
      point(i, 0.12, 0.161),
      i % 2 ? '#ffb33f' : '#ffce64',
    )
    b.quad(
      point(i, 0.12, 0.161),
      point(i + 1, 0.12, 0.161),
      point(i + 1, 0.114, 0.281),
      point(i, 0.114, 0.281),
      i % 2 ? '#fb6637' : '#ff8843',
    )
    b.tri(point(i, 0.114, 0.281), point(i + 1, 0.114, 0.281), [0, 0.303, 0], '#ff7941')
    b.line(point(i, 0.072, 0), point(i + 1, 0.072, 0), '#c15820')
  }
  b.ball(0, 0.017, 0, 0.063, 0.066, 0.063, '#fff8b2')
  const light = b.build(true, false)
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 96
  const c = canvas.getContext('2d'),
    fill = c.createRadialGradient(48, 48, 1, 48, 48, 48)
  fill.addColorStop(0, '#ffad46cf')
  fill.addColorStop(0.32, '#ff932e54')
  fill.addColorStop(1, '#fe4e1200')
  c.fillStyle = fill
  c.fillRect(0, 0, 96, 96)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  const glow = new T.Sprite(
    new T.SpriteMaterial({ map, transparent: true, depthWrite: false, blending: T.AdditiveBlending }),
  )
  glow.position.y = 0.085
  glow.scale.setScalar(1.368)
  light.add(glow)
  for (let i = 0; i < 27; i++) group.add(light.clone())
  return group
}
function floatingLights(group, events, t) {
  group.visible = events.lights.length > 0
  if (!group.visible) return
  group.children.forEach((o, i) => {
    let a = events.lights[i]
    o.visible = !!a
    if (a) {
      o.scale.setScalar(a.scale)
      o.position.set(a.x, a.y, a.z)
      o.rotation.z = 0.11 * Math.sin(t + a.x)
      o.rotation.y = t * 0.145
    }
  })
}
