import { liveMap, originLand, cleanName } from '../src/mapIdentity.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { featured, capitals, capitalSpec, sites, slot } from '../src/capitals.js'
import { cityName, configure, hasRiver, land, crossings, shore, peak, bounds } from '../src/land.js'
import { footprint, town, edit, zAt, rowAt, id, occupant } from '../src/world.js'
import { bridgePoint, spanPosition, terrain } from '../src/terrain.js'
import { readCurrent, readSlot, savedTowns, saveKey } from '../src/archive.js'
import { royalPath } from '../src/events.js'
import { forget } from '../src/ink.js'
import { Carpentry } from '../src/construction.js'
import { building, watchPosts } from '../src/craft.js'
import { soundtrack } from '../src/music.js'

test('历史名城统一 50 × 50 格，均保留名城轴线、地标与出巡通路，湖岸能按坐标反查格子', () => {
  assert.deepEqual(
    featured.map((id) => capitals[id].name + '（' + capitals[id].title + '）'),
    [
      '南宋临安（南宋·杭州）',
      '盛唐长安（唐·西安）',
      '大明金陵（明·南京）',
      '北宋汴京（北宋·开封）',
      '大清京师（清·北京）',
    ],
  )
  for (const city of featured) {
    const record = capitals[city]
    configure(capitalSpec(city))
    assert.equal(Object.keys(record.sites).length, 8)
    assert.equal(bounds.min, -24)
    assert.equal(bounds.max, 25)
    const m = town(),
      list = Object.values(m)
    assert.deepEqual(town(234, 'garden'), m)
    assert.equal(cityName(), record.name)
    assert.equal(soundtrack(land)[0], record.music)
    assert.equal(hasRiver(), !['changan', 'shuntian'].includes(city))
    assert.equal(crossings[0].x, 0)
    const hall = list.find((p) => p.t === 'palace')
    assert.equal(Math.sign(hall.r), city === 'linan' ? 1 : -1)
    assert.ok(royalPath(m)?.length)
    for (const [key, [, t]] of Object.entries(record.sites)) {
      if (t === 'scenery') continue
      if (t === 'bridge' || t === 'causeway') {
        assert.equal(hasRiver(), true)
        continue
      }
      const pts = list.filter((p) => p.landmark === key)
      assert.equal(pts.length, 1, key)
      assert.equal(pts[0].t, t)
      assert.ok(edit(m, pts[0], 'restyle').error)
      for (const [x, r] of footprint(pts[0])) assert.equal(occupant(m, x, r), pts[0])
      const erased = edit(m, pts[0], 'erase').next
      assert.ok(!occupant(erased, pts[0].x, pts[0].r))
    }
    if (city === 'linan') {
      // The former west edge now lies inside the lake. The banks draw
      // together again at the outlet between the new western hills.
      assert.ok(shore(-16, -1) < -4 && shore(-13, 1) > 4)
      assert.ok(!shore(bounds.min, -1) && !shore(bounds.max, 1))
      assert.ok(peak(0, bounds.r))
      assert.ok(list.find((p) => p.landmark === 'deshou').r < hall.r)
    }
    if (city === 'kaifeng') assert.equal(m[id(14, -14)].landmark, 'tie')
    if (city === 'nanjing') assert.equal([8, 10, 12, 14].filter((r) => m[id(-1, r)].t === 'gate').length, 4)
    if (city === 'shuntian') assert.equal(m[id(9, 10)].landmark, 'qinian')
    for (const { x, r } of list) assert.ok(Math.abs(rowAt(x, zAt(x, r)) - r) < 0.001)
  }
})
test('丹凤门与午门横占三格，两翼不可叠建，点侧翼能整座拆除', () => {
  for (const [city, gate] of [
    ['changan', 'danfeng'],
    ['shuntian', 'wumen'],
  ]) {
    configure(capitalSpec(city))
    const m = town()
    const p = Object.values(m).find((o) => o.landmark === gate)
    assert.equal(footprint(p).length, 3)
    for (const dx of [-1, 1]) {
      const wing = { x: p.x + dx, r: p.r }
      assert.equal(occupant(m, wing.x, wing.r), p)
      assert.ok(edit(m, wing, 'home').error)
      const erased = edit(m, wing, 'erase').next
      for (const [x, r] of footprint(p)) assert.ok(!occupant(erased, x, r))
    }
    const broken = { land, plots: [...Object.values(m), { x: p.x + 1, r: p.r, t: 'home' }] }
    assert.equal(readSlot({ getItem: () => JSON.stringify(broken) }, slot(land)), null)
  }
})
test('名城地形可生成完整网格，州桥、天津桥与行人坐标共用桥面曲线', () => {
  for (const city of Object.keys(capitals)) {
    configure(capitalSpec(city))
    const group = terrain()
    for (const mesh of group.children)
      assert.ok(mesh.geometry.getAttribute('position').array.every(Number.isFinite))
    forget(group)
    if (!hasRiver()) continue
    for (let j = 0; j <= 32; j++) {
      const [x, y, z] = bridgePoint(j / 32)
      assert.ok(Math.abs(spanPosition(x, z) - j / 32) < 1e-6)
      assert.ok(Number.isFinite(y) && y > 0)
    }
  }
})
test('历代专属建筑都有独立几何、营建阶段，守卫与建筑分离', () => {
  const geometry = new Set()
  for (const [landmark, [, t]] of Object.entries(sites)) {
    if (['bridge', 'causeway', 'scenery'].includes(t)) continue
    const b = new Carpentry(91)
    b.site = { landmark }
    building(b, t, {}, { night: false })
    watchPosts(b, t)
    assert.ok(b.v.every(Number.isFinite) && b.l.every(Number.isFinite))
    assert.ok(b.spans.some((s) => s.kind === 'roof'))
    assert.ok(b.spans.some((s) => s.kind === 'base'))
    if (['palace', 'gate'].includes(t)) assert.equal(b.people.length, 2)
    geometry.add(b.v.length + ',' + b.l.length)
  }
  assert.equal(geometry.size, 31)
})
test('五府与自由京城分档，坏档恢复不串城，拒绝异城古迹和伪造的城市编号', () => {
  const files = new Map()
  const storage = { getItem: (k) => files.get(k) ?? null, setItem: (k, v) => files.set(k, v) }
  const specs = [{ kind: 4, seed: 5, size: 0 }, ...Object.keys(capitals).map((city) => capitalSpec(city))]
  let current
  for (const spec of specs) {
    configure(spec)
    current = { land: spec, plots: Object.values(town()), savedAt: files.size }
    storage.setItem(saveKey + '.' + slot(spec), JSON.stringify(current))
    assert.deepEqual(readSlot(storage, slot(spec)), current)
  }
  assert.equal(savedTowns(storage, current).length, specs.length)
  const spec = capitalSpec('daming')
  storage.setItem(
    saveKey,
    JSON.stringify({ land: spec, plots: [{ x: 0, r: -4, t: 'gate', landmark: 'xuande' }] }),
  )
  const recovered = readCurrent(storage)
  assert.ok(recovered.recovered)
  assert.deepEqual(recovered.data.land, spec)
  for (const city of ['__proto__', 'huzhou', 'constructor']) {
    const damaged = { land: { ...spec, city }, plots: [] }
    storage.setItem(saveKey + '.song-' + city, JSON.stringify(damaged))
    assert.equal(readSlot(storage, 'song-' + city), null)
  }
})

test('城名可安全保存，沿用旧地图时统一城域且不改旧档原文', () => {
  const old = { kind: 0, seed: 0, size: 0 }
  const spec = liveMap(old, '  花溪  ')
  assert.deepEqual(spec, { ...originLand(), name: '花溪' })
  assert.equal(cityName(spec), '花溪')
  assert.equal(cityName(liveMap(spec, '  ')), '汴河街市')
  assert.equal(cleanName(9), '')
  assert.equal(cleanName('新\n\u202e城'), '新城')
  assert.equal(old.size, 0)
  assert.notEqual(slot(capitalSpec('nanjing')), slot(capitalSpec('yingtian')))
  assert.equal(slot(spec), slot(old))
  configure(old)
  const prior = town()
  configure(spec)
  for (const p of Object.values(prior)) assert.equal(occupant(prior, p.x, p.r), p)
  const draft = town()
  for (const p of Object.values(draft))
    for (const [x, r] of footprint(p)) assert.equal(occupant(draft, x, r), p)
})

test('新古迹与旧城分开处理，横向和方形地基覆盖的每一格均可选取，不允许住户重叠', () => {
  const additions = {
    liuhe: 1,
    lingyin: 3,
    xiaoyan: 1,
    xishi: 3,
    jiming: 3,
    chaotian: 3,
    fanlou: 3,
    xiangguo: 3,
    gulou: 3,
    beihai: 9,
  }
  const seen = new Set()
  for (const city of featured) {
    configure(capitalSpec(city))
    const m = town()
    const plots = Object.values(m)
    const read = (plots) => readSlot({ getItem: () => JSON.stringify({ land, plots }) }, slot(land))
    const before = plots.filter((p) => !Object.hasOwn(additions, p.landmark))
    assert.deepEqual(read(before)?.plots, before)
    for (const site of plots) {
      if (!Object.hasOwn(additions, site.landmark)) continue
      seen.add(site.landmark)
      const foundation = footprint(site)
      assert.equal(foundation.length, additions[site.landmark])
      for (const [x, r] of foundation) {
        const erased = edit(m, { x, r }, 'erase').next
        for (const [i, j] of foundation) assert.equal(occupant(erased, i, j), undefined)
        const house = { x, r, t: 'home' }
        assert.equal(read([...plots, house]), null)
        assert.ok(read([...before, house]))
      }
    }
  }
  assert.equal(seen.size, 10)
})
