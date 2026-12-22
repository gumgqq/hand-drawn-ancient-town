import assert from 'node:assert/strict'
import test from 'node:test'
import { readSlot } from '../src/archive.js'
import { capitalSpec, featured, slot } from '../src/capitals.js'
import { configure, crossings, isPool, peak } from '../src/land.js'
import { reachableLanes, roadEdges } from '../src/roads.js'
import { edit, footprint, id, occupant, town } from '../src/world.js'

test.afterEach(() => configure({ kind: 0, seed: 0 }))

const site = (m, key) => Object.values(m).find((p) => p.landmark === key)

test('五城每座城门沿门洞方向通往两侧街道，外城和金明池的出入口接通主街', () => {
  for (const city of featured) {
    configure(capitalSpec(city))
    const m = town()
    const open = new Set(reachableLanes(m).map(({ x, r }) => id(x, r)))
    for (const gate of Object.values(m).filter((p) => p.t === 'gate')) {
      const { x, r } = gate
      const edges = roadEdges(m, gate)
      for (const s of [-1, 1]) {
        const key = id(x, r + s)
        assert.notEqual(edges[s < 0 ? 2 : 0], null, city + ' ' + key)
        if (Math.abs(r + s) !== 2) assert.equal(m[key]?.t, 'lane', city + ' ' + key)
        if (Math.abs(r) === 16 || (city === 'kaifeng' && x < 0)) assert.ok(open.has(key), city + ' ' + key)
      }
    }
    if (city === 'kaifeng') assert.equal(m['-14,-4'].t, 'gate')
    if (city === 'shuntian') {
      for (const x of [-2, 2]) assert.equal(m[id(x, -16)].t, 'gate')
      assert.ok(open.has('0,-14'))
    }
  }
})

test('大雁塔和祈年殿两面台阶均接通街巷', () => {
  for (const [city, key] of [
    ['changan', 'dayan'],
    ['shuntian', 'qinian'],
  ]) {
    configure(capitalSpec(city))
    const m = town()
    const p = site(m, key)
    const open = new Set(reachableLanes(m).map(({ x, r }) => id(x, r)))
    for (const s of [-2, 2]) assert.ok(open.has(id(p.x, p.r + s)), key)
  }
})

test('荐福寺与小雁塔隔街相望，塔在朱雀大街东侧，塔前小路通向横街', () => {
  configure(capitalSpec('changan'))
  const m = town()
  const tower = site(m, 'xiaoyan')
  const axis = crossings[0].x
  assert.ok(site(m, 'xishi').x < axis && axis < tower.x && tower.x < site(m, 'dayan').x)
  assert.equal(m[id(tower.x - 1, tower.r)].t, 'lane')
  assert.equal(tower.r, -1)
  assert.equal(m[id(tower.x, -3)].t, 'temple')
  const lanes = reachableLanes(m)
  for (const row of [0, 1]) assert.ok(lanes.some(({ x, r }) => x === tower.x && r === row))
})

test('樊楼居宫城东墙之外，楼前两端接南北街巷，相国寺沿汴河北岸面向州桥东街', () => {
  configure(capitalSpec('kaifeng'))
  const m = town()
  const inn = site(m, 'fanlou')
  const front = site(m, 'xuande')
  const palace = Object.values(m).find((p) => p.t === 'palace')
  const temple = site(m, 'xiangguo')
  assert.ok(palace.r < inn.r && inn.r < front.r && front.r < temple.r)
  const wall = Object.values(m).find((p) => p.t === 'wall' && p.x > palace.x && p.r === inn.r)
  assert.ok(footprint(inn).every(([x]) => x > wall.x))
  const open = new Set(reachableLanes(m).map(({ x, r }) => id(x, r)))
  for (let x = inn.x - 2; x <= inn.x + 2; x++) assert.ok(open.has(id(x, inn.r + 1)))
  for (const [x, r] of footprint(temple)) {
    assert.ok(x > crossings[0].x)
    assert.equal(r, -3)
    assert.ok(!occupant(m, x, -2))
  }
})

test('移除后读档再查原址，旧城和新城各自沿用原坐标，侧翼地块均可复建', () => {
  for (const [city, key, x, r] of [
    ['changan', 'xiaoyan', -4, 5],
    ['kaifeng', 'fanlou', 4, -4],
    ['kaifeng', 'xiangguo', 7, -5],
  ]) {
    const current = capitalSpec(city)
    const old = { ...current }
    delete old.survey
    for (const spec of [old, current]) {
      configure(spec)
      const m = town()
      const p = site(m, key)
      assert.equal(p.x === x && p.r === r, spec === old)
      const next = edit(m, p, 'erase').next
      const value = JSON.stringify({ land: spec, plots: Object.values(next) })
      const saved = readSlot({ getItem: () => value }, slot(spec))
      configure(saved.land)
      const restored = site(town(), key)
      assert.deepEqual(restored, p)
      for (const [u, v] of footprint(restored)) {
        assert.ok(!isPool(u, v) && !peak(u, v))
        assert.equal(occupant(next, u, v), undefined)
      }
    }
  }
})
