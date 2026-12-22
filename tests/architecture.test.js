import test from 'node:test'
import assert from 'node:assert/strict'
import { building, blockHouse, roof } from '../src/craft.js'
import { Ink, forget, relight } from '../src/ink.js'
import { Carpentry, advanceBuilding } from '../src/construction.js'
import { millHouse, mountSails } from '../src/windmill.js'
import { joinedWall, wallLinks } from '../src/rampart.js'
import { configure, grade, SNOW, CLIFF } from '../src/land.js'
import { id, zAt } from '../src/world.js'
import { plan } from '../src/blocks.js'

test.afterEach(() => configure({ kind: 0, seed: 0 }))

test('四类十二款单格模型和轮廓都留在地块内，分步营造结束后恢复静态材质', () => {
  for (const t of ['beacon', 'fish', 'windmill', 'wall'])
    for (const look of [0, 1, 2]) {
      const b = new Carpentry(58)
      building(b, t, {}, { night: false }, 'capital', null, look)
      for (const data of [b.v, b.l]) {
        assert.ok(
          data.every((n, i) => Number.isFinite(n) && (i % 3 === 1 || Math.abs(n) <= 0.501)),
          t + look,
        )
      }
      assert.ok(b.spans.some((s) => s.kind === 'base'))
      const o = b.build(false, true, 3)
      b.attach(o, 1)
      assert.equal(advanceBuilding(o, 1.1), false)
      assert.equal(advanceBuilding(o, 10), true)
      assert.ok(o.children.every((c) => !c.geometry.attributes.raising))
      forget(o)
    }
})

test('石塔与临水四层楼都点亮顶层灯室，切换日夜不重建网格', () => {
  for (const t of ['beacon', 'pier', 'home'])
    for (const look of [0, 1, 2]) {
      const b = new Ink(18),
        lighting = { night: false }
      if (t === 'beacon') building(b, t, {}, lighting, 'capital', null, look)
      else {
        const p = { t, look, x: 4, r: t === 'pier' ? 1 : 3, level: 4 }
        blockHouse(
          b,
          plan({ [id(p.x, p.r)]: p })
            .values()
            .next().value,
          p,
          lighting,
        )
      }
      const o = b.build(false, true, 3),
        g = o.children[0].geometry
      const day = g.attributes.color.array.slice()
      assert.ok(
        o.userData.lamps.some(([x, y, z, p]) => Math.abs(x) < 0.01 && y > 1 && Math.abs(z) < 0.02 && p > 0.85),
      )
      relight(o, true)
      assert.equal(g, o.children[0].geometry)
      assert.ok(g.attributes.color.array.some((n, i) => day[i] !== n))
      relight(o, false)
      assert.deepEqual(g.attributes.color.array, day)
      forget(o)
    }
})

test('风磨坊只转动帆轮，暂停时相位不变，搭建期间帆面随轴展开', () => {
  for (const v of [0, 1, 2]) {
    const b = new Carpentry(41)
    millHouse(b, v, { night: false })
    const o = b.build(false, true, 3)
    const sails = mountSails(o, v, 0.64)
    b.attach(o, 2)
    o.userData.turnSails(0, 2)
    assert.ok(!sails.parent.visible)
    assert.ok(advanceBuilding(o, 10))
    o.userData.turnSails(3, 10)
    assert.ok(sails.parent.visible)
    const phase = sails.parent.rotation.y
    o.userData.turnSails(3, 12)
    assert.equal(sails.parent.rotation.y, phase)
    o.userData.turnSails(4, 13)
    assert.notEqual(sails.parent.rotation.y, phase)
    assert.equal(o.rotation.y, 0)
    assert.equal(sails.castShadow, false)
    forget(o)
  }
})

test('城墙衔接弯岸和山坡时，两格的墙顶、屋脊和墨线在交界处吻合', () => {
  for (const kind of [0, CLIFF, SNOW]) {
    configure({ kind, seed: 41, hydro: 'river' })
    for (const [dx, dr] of [
      [1, 0],
      [0, 1],
    ])
      for (const look of [0, 1, 2]) {
        const a = { x: 3, r: -6, t: 'wall' },
          d = { x: 3 + dx, r: -6 + dr, t: 'wall' }
        const m = { [id(a.x, a.r)]: a, [id(d.x, d.r)]: d }
        const z = (zAt(a.x, a.r) + zAt(d.x, d.r)) / 2
        const top = (grade(a.x, a.r) + grade(d.x, d.r)) / 2 + 0.51
        const seam = ({ x, r }) => {
          const b = new Ink()
          b.look = look
          joinedWall(b, x, r, wallLinks(m, x, r), roof)
          const points = new Set()
          for (const data of [b.v, b.l])
            for (let i = 0; i < data.length; i += 3) {
              const X = x + data[i],
                Y = grade(x, r) + data[i + 1],
                Z = zAt(x, r) + data[i + 2]
              if (Math.abs(dx ? X - 3.5 : Z - z) < 1e-5 && Y > top)
                points.add([X, Y, Z].map((n) => Math.round(n * 1e5)).join(','))
            }
          assert.ok(points.size >= 8)
          return points
        }
        assert.deepEqual(seam(a), seam(d))
      }
  }
})

test('城门、角楼与四向城墙相接，拆走一格后接头同步更新', () => {
  const m = {
    '0,-4': { t: 'wall' },
    '1,-4': { t: 'gate' },
    '-1,-4': { t: 'sentry' },
    '0,-3': { t: 'wall' },
    '0,-5': { t: 'wall' },
  }
  for (const v of [0, 1, 2]) {
    const links = wallLinks(m, 0, -4)
    assert.equal(links.length, 4)
    const b = new Ink()
    b.look = v
    joinedWall(b, 0, -4, links, roof)
    assert.ok(b.v.every(Number.isFinite) && b.l.every(Number.isFinite))
  }
  delete m['0,-5']
  assert.equal(wallLinks(m, 0, -4).length, 3)
})
