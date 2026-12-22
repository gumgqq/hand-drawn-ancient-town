// Render the six animal cells in the encounter atlas, using the game's
// own actors. Pass the existing sheet as an HTMLImageElement.
import * as T from 'three'
import { Spectacles } from '../src/spectacles.js'
import { tales } from '../src/tales.js'

export function paintWildlife(sheet) {
  const size = 196
  const canvas = document.createElement('canvas')
  canvas.width = size * 4
  canvas.height = size * 5
  const ctx = canvas.getContext('2d')
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(sheet, 0, 0)
  const scene = new T.Scene()
  const renderer = new T.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true })
  renderer.setSize(3 * size, 3 * size)
  const light = new T.DirectionalLight(0xffefdc, 2.2)
  light.position.set(5, 8, 4)
  const eye = new T.OrthographicCamera(-1, 1, 1, -1, 0.01, 6)
  scene.add(light, new T.HemisphereLight(0xfffdf7, 0xffe8d2, 1.9))
  const stage = new Spectacles(new T.Scene())
  for (const [id, t, yaw, tilt] of [
    ['butterfly', 2.92, 0.3, 1.36],
    ['carp', 3.1, 0.48, 0.23],
    ['doves', 1.42, 0.82, 0.36],
    ['ducks', 2.65, 0.68, 0.28],
    ['deer', 1.36, 0.54, 0.17],
    ['hares', 2.1, 0.61, 0.18],
  ]) {
    const i = tales.findIndex((o) => o.id === id)
    stage.prepare({ id, position: [0, 0, 0], site: { t: 'tower' }, start: 0, end: 20 }, [], t)
    const o = stage.group.children[0]
    o.position.set(0, 0, 0)
    o.rotation.set(0, 0, id === 'carp' ? 0.22 : 0)
    eye.position.set(Math.sin(yaw), Math.tan(tilt), Math.cos(yaw))
    eye.lookAt(0, 0, 0)
    const holder = new T.Group()
    holder.quaternion.copy(eye.quaternion).invert()
    holder.add(o)
    const box = new T.Box3().setFromObject(holder, true)
    const extent = box.getSize(new T.Vector3())
    const center = box.getCenter(new T.Vector3()).applyQuaternion(eye.quaternion)
    scene.add(o)
    const r = 0.55 * Math.max(extent.x, extent.y)
    eye.position.normalize().multiplyScalar(2).add(center)
    eye.top = eye.right = r
    eye.bottom = eye.left = -r
    eye.updateProjectionMatrix()
    renderer.render(scene, eye)
    const x = (i % 4) * size,
      y = Math.floor(i / 4) * size
    ctx.clearRect(x, y, size, size)
    ctx.drawImage(renderer.domElement, x, y, size, size)
    stage.group.add(o)
    stage.prepare(null, [], 20)
  }
  renderer.dispose()
  return canvas.toDataURL('image/png')
}
