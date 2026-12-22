import test from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Raycaster, Vector3 } from 'three'
import { Ink, forget } from '../src/ink.js'
import { boatman } from '../src/boatman.js'
import { waterLevel } from '../src/tidalReach.js'
import { freighterHelm, freighterLength, freighterWidth, riverFreighter } from '../src/riverFreighter.js'

const variants = [0, 1, 2]
function ship(variant) {
  const b = new Ink()
  riverFreighter(b, variant)
  return b.build(false, false)
}

function height(mesh, x, z, y) {
  return new Raycaster(new Vector3(x, y, z), new Vector3(0, -1, 0)).intersectObject(mesh)[0].point.y
}

test('钱塘江三款大货船的双帆、舷板和缆绳均在船宽之内，船底吃水', () => {
  for (const variant of variants) {
    const group = ship(variant)
    const { min, max } = new Box3().setFromObject(group)
    assert.ok(max.x - min.x > 2.95 && max.x - min.x < 3.1)
    assert.ok(Math.abs(max.x - min.x - freighterLength) < 0.0001)
    assert.ok(max.z <= freighterWidth / 2 && min.z >= -freighterWidth / 2 && freighterWidth <= 0.73)
    assert.ok(min.y < -0.045 && max.y < 2.1)
    const p = group.children[0].geometry.attributes.position
    assert.ok(p.count / 3 < 7000)
    assert.ok(p.array.every(Number.isFinite))
    // Measure fabric in side elevation so a bare mast cannot pass as a sail.
    const area = [0, 0]
    for (let j = 0; j < p.count; j += 3) {
      if (Math.min(p.getY(j), p.getY(j + 1), p.getY(j + 2)) < 0.8) continue
      const dx = (i) => p.getX(j + i) - p.getX(j)
      const dy = (i) => p.getY(j + i) - p.getY(j)
      area[+(p.getX(j) > 0.4)] += Math.abs(dx(1) * dy(2) - dx(2) * dy(1)) / 2
    }
    assert.ok(area[0] > 0.5 && area[1] > 0.18 && area[0] > area[1])
    forget(group)
  }
})

test('三款船各自有不同的舱顶弧度、货物轮廓和桅高', () => {
  const roofs = new Set(),
    loads = new Set(),
    rigs = new Set()
  for (const variant of variants) {
    const group = ship(variant)
    const mesh = group.children[0]
    roofs.add(height(mesh, -0.52, 0, 0.74).toFixed(2))
    loads.add([0, 0.117].map((z) => height(mesh, 0.353, z, 0.54).toFixed(2)).join())
    rigs.add(new Box3().setFromObject(group).max.y.toFixed(2))
    forget(group)
  }
  for (const samples of [roofs, loads, rigs]) assert.equal(samples.size, 3)
})

test('船工双脚落在艉甲板，起伏时长橹出入水面且全程避开船舷', () => {
  for (const variant of variants) {
    const group = ship(variant)
    const mesh = group.children[0]
    const rower = boatman(group, true, freighterHelm)
    for (const { foot } of rower.limbs) {
      const { x, y, z } = rower.root.position
      assert.ok(Math.abs(height(mesh, x + foot.x, z + foot.z, 1) - y) < 0.0001)
    }
    const states = new Set()
    for (let j = 0; j < 48; j++) {
      const t = j / 12
      group.position.y = waterLevel + 0.008 + 0.009 * Math.sin(t * 2)
      group.rotation.z = 0.012 * Math.sin(t)
      rower.stroke(t, variant)
      group.updateMatrixWorld()
      const start = rower.root.localToWorld(rower.grip.clone())
      const tip = rower.root.localToWorld(rower.tip.clone())
      const shaft = new Raycaster(start, tip.clone().sub(start).normalize(), 0, start.distanceTo(tip))
      assert.equal(shaft.intersectObject(mesh).length, 0)
      states.add(tip.y < waterLevel)
    }
    assert.equal(states.size, 2)
    forget(group)
  }
})
