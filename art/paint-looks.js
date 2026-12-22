// Bundle this entry for a browser with esbuild. Running paintLooks() returns
// an offline, transparent PNG of the actual in-game meshes, in icon-cell order.
import * as T from 'three'
import { Ink, forget } from '../src/ink.js'
import { building } from '../src/craft.js'
import { catalogue } from '../src/world.js'
import { lookCell } from '../src/icons.js'
import { SNOW } from '../src/land.js'

export function painter(w, h) {
  const scene = new T.Scene()
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 30)
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true })
  const sun = new T.DirectionalLight(0xffefd4, 1.96)
  sun.position.set(-7, 13, 8)
  scene.add(sun, new T.HemisphereLight(0xfffdf7, 0xffe8d2, 2.12))
  renderer.setSize(2 * w, 2 * h)
  const draw = (type, look, region = 'capital', yaw = 0.48, tilt = 0.453) => {
    const b = new Ink(114)
    if (typeof type === 'function') type(b)
    else building(b, type, {}, false, region, null, look)
    const group = b.build(false, true, 3)
    const bounds = new T.Box3().setFromObject(group)
    if (bounds.isEmpty()) throw Error(type + ' ' + look)
    scene.add(group)
    const center = bounds.getCenter(new T.Vector3())
    camera.position.set(Math.sin(yaw), Math.tan(tilt), Math.cos(yaw)).multiplyScalar(10).add(center)
    camera.lookAt(center)
    camera.updateMatrixWorld()
    const p = group.children[0].geometry.getAttribute('position')
    const extent = new T.Box3(),
      v = new T.Vector3()
    for (let j = 0; j < p.count; j++)
      extent.expandByPoint(v.fromBufferAttribute(p, j).applyMatrix4(camera.matrixWorldInverse))
    const height = Math.max(((extent.max.x - extent.min.x) * h) / w, extent.max.y - extent.min.y) * 1.072
    const width = (height * w) / h,
      c = extent.getCenter(v)
    Object.assign(camera, {
      left: c.x - width / 2,
      right: c.x + width / 2,
      bottom: c.y - height / 2,
      top: c.y + height / 2,
    })
    camera.updateProjectionMatrix()
    renderer.render(scene, camera)
    forget(group)
    return renderer.domElement
  }
  return { draw, dispose: () => renderer.dispose() }
}

export function paintLooks() {
  const w = 168,
    h = 132,
    cols = 15,
    cells = catalogue.length * 3 + 1
  const sheet = document.createElement('canvas')
  sheet.width = cols * w
  sheet.height = h * Math.ceil(cells / cols)
  const context = sheet.getContext('2d')
  context.imageSmoothingQuality = 'high'
  const render = painter(w, h),
    used = new Set()
  const stamp = (type, look, kind = 0) => {
    const id = lookCell(type, look, kind)
    if (used.has(id) || id < 0 || id >= cells) throw Error(type + ' ' + look)
    used.add(id)
    const model = render.draw(type, look, kind === SNOW ? 'snow' : 'capital')
    context.drawImage(model, (id % cols) * w, Math.floor(id / cols) * h, w, h)
  }
  try {
    for (const t of catalogue) for (let v = 0; v < 3; v++) stamp(t, v)
    stamp('cedar', 2, SNOW)
    return sheet.toDataURL('image/png')
  } finally {
    render.dispose()
  }
}
