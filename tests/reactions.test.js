import test from 'node:test'
import assert from 'node:assert/strict'
import { Scene } from 'three'
import { capitalSpec } from '../src/capitals.js'
import { configure } from '../src/land.js'
import { town } from '../src/world.js'
import { walker, walkPose } from '../src/figures.js'
import { gesturePose } from '../src/gestures.js'
import { Spectacles } from '../src/spectacles.js'
import { Bystanders } from '../src/reactions.js'
import { streetViewBlocked, tales } from '../src/tales.js'

configure(capitalSpec('kaifeng'))

function resident(x = 5, job = 'neighbour') {
  const p = walker(0, job)
  p.avenue = 1
  p.motion = { x, y: 0.023, z: 2, angle: 0, goal: { bank: 1 }, rate: 1 }
  return p
}
function show(id, x = 6) {
  return { id, start: 0, end: 20, position: [x, 0.024, 2.265], street: true, seed: 0, travelScale: 0 }
}
function pose(p, t) {
  p.body.rotation.y = p.motion.angle
  walkPose(p, 0.6, t)
  gesturePose(p)
}

test('茶客向茶博士拱手，茶博士点头还礼，收场后恢复原来的步态与绘制范围', () => {
  const p = resident(),
    stage = new Spectacles(new Scene()),
    event = show('tea')
  const crowd = [p]
  p.motion.rate = 0.87
  for (let i = 1; i <= 40; i++) {
    const t = i / 30
    stage.prepare(event, crowd, t)
    stage.observe(crowd, t, 1 / 30, stage.hazards)
    pose(p, t)
    stage.finish()
  }
  assert.equal(stage.lead, p)
  assert.equal(p.reaction.gesture, 'salute')
  assert.ok(p.motion.rate < 0.01)
  assert.ok(p.glance.joint.visible && p.glance.joint.rotation.y < 0)
  assert.ok(p.arms.every(([arm, side]) => arm.rotation.z > 1 && side * arm.rotation.y > 0.3))
  assert.ok(stage.group.children[1].rotation.z < -0.05)
  for (const [i, [body, first]] of p.glance.original.entries()) {
    const head = p.glance.joint.children[i].geometry
    assert.equal(body.attributes.position, head.attributes.position)
    assert.equal(body.drawRange.count, first)
    assert.equal(head.drawRange.start, first)
    assert.equal(head.drawRange.count + first, body.attributes.position.count)
  }
  stage.prepare(null, crowd, 2)
  pose(p, 2)
  assert.equal(p.motion.rate, 0.87)
  assert.equal(p.reaction, null)
  assert.equal(p.glance.joint.visible, false)
  assert.ok(p.glance.original.every(([g]) => g.drawRange.count === Infinity))
  assert.ok(p.arms.every(([arm]) => arm.rotation.y === 0))
  assert.ok(p.legs.every((foot) => foot.rotation.y === 0))
})

test('街坊拍掌时醒狮转头回应，换到蹴鞠后视线随球升降', () => {
  const p = resident(),
    crowd = [p],
    stage = new Spectacles(new Scene())
  const lion = show('lion', 5.36)
  const cuju = show('cuju', 5.72)
  const frame = (event, t) => {
    stage.prepare(event, crowd, t)
    stage.observe(crowd, t, 1 / 30, stage.hazards)
    pose(p, t)
    const yaw = stage.group.children[0].userData.face?.rotation.y
    stage.finish()
    return yaw
  }
  let yaw
  for (let i = 1; i <= 36; i++) yaw = frame(lion, i / 30)
  assert.equal(p.reaction.gesture, 'clap')
  assert.ok(Math.abs(stage.group.children[0].userData.face.rotation.y - yaw) > 0.12)
  cuju.start = 1.2
  const pitch = []
  for (let i = 1; i <= 80; i++) {
    frame(cuju, 1.2 + i / 30)
    if (i > 30) pitch.push(p.reaction.pitch)
  }
  assert.ok(Math.min(...pitch) < -0.04 && Math.max(...pitch) > 0.09)
  stage.prepare(null, [], 5)
})

test('二十种奇遇都可引起近处街坊的注意，远处、身后和过桥的行人保持原路', () => {
  for (const { id, street } of tales) {
    const bystanders = new Bystanders()
    const event = { ...show(id), street }
    const stage = { event, k: 1, focus: { position: { x: 6, y: 0.55, z: 2.25 } } }
    const p = resident(5, 'youngster'),
      porter = resident(4.75, 'porter')
    const crowd = [p, porter, resident(10.8), resident(6.75), resident(), resident(), resident(), resident()]
    crowd[2].motion.angle = Math.PI
    crowd[4].motion.goal.pass = {}
    crowd[5].pet = true
    crowd[6].dyke = 0
    crowd[7].motion.yielding = true
    for (let i = 1; i <= 36; i++) {
      stage.t = i / 30
      bystanders.update(stage, crowd, stage.t, 1 / 30, [])
    }
    assert.deepEqual([...bystanders.active], [p, porter], id)
    assert.equal(porter.reaction.gesture, 'look')
    if (['bloom', 'kite', 'doves', 'carp'].includes(id)) assert.equal(p.reaction.gesture, 'point')
    if (id === 'fishlight') assert.equal(p.reaction.gesture, 'wave')
    assert.equal(p.motion.rate, 1)
    bystanders.clear()
    assert.equal(p.reaction, null)
  }
})

test('只在宽松街面短暂停步，有来人就继续走，退场或跳时不会重复停留', () => {
  const bystanders = new Bystanders(),
    event = show('lion')
  const stage = { event, k: 1, focus: { position: { x: 6, y: 0.25, z: 2.25 } } }
  const p = resident(),
    crowd = [p]
  function tick(t, dt = 1 / 30) {
    stage.t = t
    bystanders.update(stage, crowd, t, dt, [])
  }
  for (let i = 1; i <= 30; i++) tick(i / 30)
  assert.ok(p.motion.rate < 0.01)
  crowd.push(resident(4.5))
  tick(1.03)
  assert.equal(p.motion.rate, 1)
  crowd.pop()
  tick(1.06)
  assert.equal(p.motion.rate, 1)
  for (let i = 33; i <= 170; i++) tick(i / 30)
  assert.equal(p.reaction, null)
  assert.equal(bystanders.active.size, 0)
  tick(19.6, 14)
  assert.equal(p.motion.rate, 1)
  assert.equal(bystanders.active.size, 0)
})

test('码头屋檐遮挡时沿街取景，兼顾整段巡游路线，空木埠保留原来的视角', () => {
  const m = town()
  assert.equal(streetViewBlocked(show('cuju', 12), m), true)
  assert.equal(streetViewBlocked(show('tea', -2), m), false)
  assert.equal(streetViewBlocked(show('cuju', 6), m), false)
  assert.equal(streetViewBlocked({ ...show('fishlight', 6), travelScale: 1 }, m), true)
  assert.equal(streetViewBlocked({ ...show('kite', 12), street: false }, m), false)
})

test('鱼灯队伍用空手回应挥手的街坊，举灯的手和相隔较远的队员不受影响', () => {
  const p = resident(6),
    stage = new Spectacles(new Scene()),
    party = show('fishlight'),
    crowd = [p]
  for (let i = 1; i <= 45; i++) {
    const t = i / 30
    stage.prepare(party, crowd, t)
    stage.observe(crowd, t, 1 / 30, stage.hazards)
    stage.finish()
  }
  assert.equal(p.reaction.gesture, 'wave')
  const sleeves = (i) => stage.group.children[2 * i + 1].children.filter((o) => o.position.y === 0.157)
  assert.ok(sleeves(1)[0].rotation.z > 1.8)
  for (let i = 0; i < 3; i++) assert.equal(sleeves(i)[1].rotation.z, 1.25)
  assert.ok(Math.abs(sleeves(0)[0].rotation.z) < 0.5)
  p.motion.x = 10
  stage.prepare(party, crowd, 1.55)
  stage.observe(crowd, 1.55, 0.05, stage.hazards)
  stage.finish()
  assert.equal(sleeves(1)[0].rotation.y, 0)
  stage.prepare(null, [], 2)
})

test('雨巷相遇时认准身边的撑伞人，不跨街朝镜头主角招手', () => {
  const bystanders = new Bystanders()
  const stage = {
    event: { ...show('umbrella'), street: false },
    k: 1,
    focus: { position: { x: -9, y: 0.23, z: 2 } },
  }
  const p = resident(5),
    neighbour = resident(5.57),
    distant = resident(-9),
    behind = resident(4.56)
  const crowd = [p, neighbour, distant, behind]
  for (const other of crowd.slice(1)) other.rainCover = true
  for (let i = 1; i <= 38; i++) {
    stage.t = i / 30
    bystanders.update(stage, crowd, stage.t, 1 / 30, [])
  }
  assert.equal(bystanders.active.size, 1)
  assert.equal(p.reaction.neighbour, neighbour)
  assert.equal(p.reaction.gesture, 'wave')
  neighbour.motion.z = 2.4
  bystanders.update(stage, crowd, 1.3, 1 / 30, [])
  assert.ok(p.reaction.turn < 0)
  bystanders.clear()
  assert.equal(p.reaction, null)
})
