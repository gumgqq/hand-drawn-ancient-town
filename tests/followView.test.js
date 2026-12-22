import assert from 'node:assert/strict'
import test from 'node:test'
import { Group, OrthographicCamera, Vector3 } from 'three'
import { Model } from '../src/scene.js'

test('近观人物、猫犬和牛车从侧前方开始，横竖屏都容纳主体，退出随行恢复镜头', () => {
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 180)
  const view = Object.assign(Object.create(Model.prototype), {
    camera,
    target: new Vector3(4, 0.2, 6),
    height: 55,
    zoom: 2,
    tilt: 0.85,
    yaw: -0.7,
    hover() {},
  })
  const start = view.target.clone()
  for (const [w, h] of [
    [1152, 720],
    [428, 825],
  ]) {
    globalThis.innerWidth = w
    globalThis.innerHeight = h
    for (const [spec, span] of [
      [{}, 0.55],
      [{ pet: true }, 0.33],
      [{ type: 'cart' }, 1.4],
    ]) {
      for (const direction of [0, Math.PI / 2, Math.PI, 4.77]) {
        const body = new Group()
        body.rotation.y = direction
        body.position.z = direction > 2 ? 2 : -2
        view.follow({ ...spec, body })
        view.target.copy(body.position)
        view.update()
        assert.ok(Math.sin(view.yaw - direction) > 0.55)
        assert.ok(camera.right - camera.left >= span)
        assert.ok(camera.near > 1)
        view.follow(null)
        assert.equal(camera.near, 0.1)
        assert.deepEqual(view.target, start)
        assert.deepEqual([view.zoom, view.tilt, view.yaw], [2, 0.85, -0.7])
      }
    }
  }
  delete globalThis.innerWidth
  delete globalThis.innerHeight
})
