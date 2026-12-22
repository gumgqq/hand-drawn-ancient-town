// Bundle for a browser with esbuild. The two sheets follow the same orders
// as the residents and companions panels and use the live articulated meshes.
import * as T from 'three'
import { walker, walkPose } from '../src/figures.js'
import { jobs } from '../src/residents.js'
import { companion, coats } from '../src/companions.js'
import { forget } from '../src/ink.js'

export function paintResidents(pets = false) {
  const cols = pets ? 3 : 5,
    size = pets ? 368 : 200,
    rows = pets ? coats : jobs
  const canvas = document.createElement('canvas')
  canvas.width = size * cols
  canvas.height = size * Math.ceil(rows.length / cols)
  const ctx = canvas.getContext('2d')
  ctx.imageSmoothingQuality = 'high'
  const scene = new T.Scene()
  const sun = new T.DirectionalLight(0xffefdc, 2.12)
  sun.position.set(5, 8, 4)
  scene.add(sun, new T.HemisphereLight(0xfffdf7, 0xffe8d2, 1.95))
  const renderer = new T.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true })
  renderer.setSize(size * 3, size * 3)
  const eye = new T.OrthographicCamera(-1, 1, 1, -1, 0.01, 6)
  for (const [i, job] of rows.entries()) {
    const p = pets ? companion(i) : walker(i, job, true)
    if (pets) p.pose(p.job === 'cat' ? 2.55 : 1.96, 7.9 - i * 1.38, 1)
    else walkPose(p, 0.88, 0.71)
    const body = p.body
    scene.add(body)
    const yaw = pets ? 0.72 : job === 'child' ? 0.34 : 0.87
    const tilt = pets ? 0.244 : 0.188
    const target = new T.Vector3(0, 0.158, 0)
    let span = 0.379
    if (pets) {
      new T.Box3().setFromObject(body, true).getCenter(target)
      span = p.job === 'dog' ? 0.212 : 0.19
    } else if (job === 'porter') {
      target.x = -0.028
    } else if (job === 'carpenter') {
      span = 0.393
    } else if (job === 'lady') {
      target.y = 0.197
      span = 0.459
    } else if (job === 'juggler') {
      target.y = 0.174
      span = 0.423
    }
    eye.position.set(Math.sin(yaw), Math.tan(tilt), Math.cos(yaw)).add(target)
    eye.lookAt(target)
    eye.top = eye.right = span * 0.5
    eye.bottom = eye.left = -eye.top
    eye.updateProjectionMatrix()
    renderer.render(scene, eye)
    ctx.drawImage(renderer.domElement, (i % cols) * size, Math.floor(i / cols) * size, size, size)
    forget(body)
  }
  renderer.dispose()
  return canvas.toDataURL('image/png')
}
