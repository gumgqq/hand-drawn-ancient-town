import test from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Raycaster, Vector3 } from 'three'
import { capitalSpec } from '../src/capitals.js'
import { forget, TAU } from '../src/ink.js'
import { lakeGardens, moonStones, vistas } from '../src/lakeGardens.js'
import { configure, isPool } from '../src/land.js'
import { zAt } from '../src/world.js'

test.afterEach(() => configure({ kind: 0, seed: 0 }))

function garden(city) {
  configure(capitalSpec(city))
  return lakeGardens()
}

function hit(g, p, d, far = 2) {
  return new Raycaster(new Vector3(...p), new Vector3(...d), 0, far).intersectObject(g.children[0])[0]
}

test('新旧临安的三座石塔都低于岛上柳冠，近观留出水面，岸边和航道不被占用', () => {
  const current = capitalSpec('linan')
  const [cx, cz, tilt, yaw, width, height, lift] = vistas.santan
  const cut = Math.min(...moonStones.map(([, z]) => z)) - 0.16
  for (const spec of [current, { ...current, size: 2, geography: undefined, estuary: undefined }]) {
    configure(spec)
    const g = lakeGardens()
    assert.ok(g.children[0].geometry.attributes.position.count / 3 <= 60000)
    const island = new Box3(),
      towers = moonStones.map(() => new Box3())
    const v = new Vector3()
    for (const { geometry } of g.children) {
      const { position } = geometry.attributes
      for (let i = 0; i < position.count; i++) {
        const { x, y, z } = v.fromBufferAttribute(position, i)
        assert.ok(Math.abs(z) > 1.2 && Math.abs(z) < Math.abs(zAt(x, Math.sign(z) * 0.5)))
        if (z < 0) continue
        if (z < cut) island.expandByPoint(v)
        else {
          const index = moonStones.findIndex(([u, w]) => Math.hypot(x - u, z - w) < 0.2)
          assert.ok(index >= 0)
          towers[index].expandByPoint(v)
        }
        const across = (x - cx) * Math.cos(yaw) - (z - cz) * Math.sin(yaw)
        const depth = (x - cx) * Math.sin(yaw) + (z - cz) * Math.cos(yaw)
        const up = y * Math.cos(tilt) - depth * Math.sin(tilt) - lift
        assert.ok(Math.abs(across) < width / (2 * 0.84) && Math.abs(up) < height / (2 * 0.86))
      }
    }
    const span = island.max.x - island.min.x
    assert.ok(span > 2.65 && span < 3.1)
    for (const tower of towers) {
      const exposed = tower.max.y + 0.163
      assert.ok(exposed > 0.25 && exposed < 0.34 && exposed < (island.max.y + 0.163) * 0.55)
      assert.ok(tower.min.z - island.max.z > 0.15)
    }
    forget(g)
  }
})

test('孤山亭、金明池五殿与后湖黄册库的瓦檐均留出横向间隔', () => {
  // Project tiled triangles onto the east-west axis. The two rows of
  // corner pavilions share an interval. Exclude the separate bridge gate.
  for (const [city, count, gap] of [
    ['linan', 1, 0],
    ['kaifeng', 3, 0.05],
    ['nanjing', 4, 0.12],
  ]) {
    const g = garden(city)
    const { position, finish } = g.children[0].geometry.attributes
    const edges = []
    for (let i = 0; i < position.count; i += 3) {
      if (finish.getX(i) !== 3) continue
      const z = position.getZ(i)
      if ((city === 'linan' && z > 0) || (city === 'kaifeng' && z > -7)) continue
      const xs = [position.getX(i), position.getX(i + 1), position.getX(i + 2)]
      edges.push([Math.min(...xs), Math.max(...xs)])
    }
    const spans = []
    for (const [left, right] of edges.sort((a, b) => a[0] - b[0])) {
      const last = spans.at(-1)
      if (!last || left > last[1] + 0.001) spans.push([left, right])
      else last[1] = Math.max(last[1], right)
    }
    assert.equal(spans.length, count, city)
    if (city === 'linan') assert.ok(spans[0][1] - spans[0][0] < 0.95)
    for (let i = 1; i < count; i++) assert.ok(spans[i][0] - spans[i - 1][1] > gap, city)
    forget(g)
  }
})

test('三潭十五处灯孔都有进深，灯纸与石壁分面', () => {
  const g = garden('linan')
  for (const [x, z] of moonStones) {
    const [, wick] = g.userData.lamps.find(([u, , v]) => x === u && z === v)
    const cast = (angle) => {
      const u = Math.sin(angle),
        v = Math.cos(angle)
      const h = hit(g, [x + u * 0.3, wick, z + v * 0.3], [-u, 0, -v])
      return [h.distance, h.object.geometry.attributes.finish.getX(h.face.a)]
    }
    for (let i = 0; i < 5; i++) {
      const angle = x + (i * TAU) / 5
      const [paper, lit] = cast(angle)
      const [stone, dark] = cast(angle + TAU / 10)
      assert.equal(lit, 2)
      assert.equal(dark, 0)
      assert.ok(paper > stone + 0.017)
    }
  }
  forget(g)
})

test('孤山亭前的踏面从中央到两侧都露出草坡，逐级落到水面', () => {
  const g = garden('linan')
  const [cx, cz] = vistas.gushan
  const c = Math.cos(0.14),
    s = Math.sin(0.14)
  // The centre of each step was clear even when the bank protruded
  // through the upper edge of a tread. Sample just ahead of the riser.
  const levels = [0.234, 0.208, 0.19, 0.19, 0.19, 0.151, 0.112, 0.073, 0.034]
  for (const [i, level] of levels.entries()) {
    for (const offset of [-0.145, -0.073, 0, 0.073, 0.145]) {
      const x = -0.18 + offset
      for (const dz of [i ? -0.029 : -0.014, 0, 0.023]) {
        const z = 0.302 + 0.064 * i + dz
        const origin = [cx + x * c + z * s, 0.15, cz + z * c - x * s]
        const height = hit(g, origin, [0, -1, 0]).point.y + 0.163
        assert.ok(Math.abs(height - level) < 0.0001, `第${i + 1}级 (${x}, ${z}) 高度 ${height}`)
      }
    }
  }
  forget(g)
})

test('仙桥的门顶在桥头两柱上，桥心留空，银锭桥下有拱洞', () => {
  const pool = garden('kaifeng')
  const roof = hit(pool, [-15.18, 1.6, -8.9 + 2.19], [0, -1, 0])
  assert.ok(roof.point.y > 0.82 && roof.point.y < 1)
  assert.equal(roof.object.geometry.attributes.finish.getX(roof.face.a), 3)
  assert.equal(hit(pool, [-15.18, 0.41, -6.61], [0, 0, -1], 1.22), undefined)
  forget(pool)
  const g = garden('shuntian')
  assert.equal(hit(g, [-6.4, 0.08, -15], [1, 0, 0], 0.8), undefined)
  for (const s of [-1, 1]) assert.ok(hit(g, [-6, 0.6, -15 + s * 0.487], [0, -1, 0]))
  forget(g)
})

test('湖上建筑、荷塘和墨线都留在水面内，五城湖山各自只需一组面和线', () => {
  for (const city of ['changan', 'nanjing', 'kaifeng', 'shuntian', 'linan']) {
    const g = garden(city)
    assert.equal(g.children.length, 2)
    assert.ok(g.children[0].geometry.attributes.position.count / 3 <= 60000)
    if (city !== 'linan')
      for (const { geometry } of g.children) {
        const p = geometry.attributes.position
        for (let i = 0; i < p.count; i++) {
          const x = p.getX(i),
            z = p.getZ(i)
          if (city === 'shuntian' && x > -4) {
            assert.ok(Math.abs(x) <= 2.5 && Math.abs(z + 11) <= 0.5)
          } else assert.ok(isPool(Math.round(x), Math.round(z)))
        }
      }
    forget(g)
  }
})
