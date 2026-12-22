import test from 'node:test'
import assert from 'node:assert/strict'
import { Scene } from 'three'
import { capitalSpec, capitals } from '../src/capitals.js'
import { configure } from '../src/land.js'
import { surveyWards } from '../src/wards.js'
import { WardArt } from '../src/wardArt.js'
import { edit, id, town } from '../src/world.js'

const river = { kind: 0, size: 3, seed: 0 }
test.beforeEach(() => configure(river))
test.afterEach(() => configure({ kind: 0, seed: 0 }))

const combinations = {
  night: 'wine bun stage',
  books: 'academy library bookshop',
  port: 'pier dock shipyard',
  tea: 'tea bamboo garden',
  temple: 'temple tower pine',
  grain: 'rice granary mill',
  silk: 'silk dye silkworm',
  court: 'palace courtHall lane',
  flowers: 'florist peony court',
  fish: 'fish pier wine',
}

const lookup = (m, key) => surveyWards(m).wards.find((w) => w.id === key)
function place(m, x, r, t, look = null) {
  const result = edit(m, { x, r }, t, look)
  assert.ok(result.next, result.error)
  return result.next
}
function repair(m, w) {
  assert.ok(w.suggestion, w.name + ': ' + w.hint)
  const { x, r } = w.suggestion
  const next = place(m, x, r, w.missing, w.look)
  assert.ok(lookup(next, w.id).formed, w.name + '，' + w.hint + '，' + w.missing + '，' + [x, r])
}
function sample(key, offset = 4) {
  let m = {}
  for (const [i, t] of combinations[key].split(' ').entries()) {
    const x = offset + i * (key === 'court' ? 2 : 1)
    m = place(m, x, t === 'pier' ? 1 : 3, t === 'pier' ? 'auto' : t, t === 'lane' ? 6 : null)
  }
  return m
}

test('十种街坊均能由建造工具营成，任拆一项后给出的单步建议可实际重建', () => {
  for (const key of Object.keys(combinations)) {
    const m = sample(key),
      report = surveyWards(m)
    const w = report.wards.find((v) => v.id === key)
    assert.equal(w.formed, true, key)
    assert.equal(w.count, 1)
    assert.equal(w.missing, null)
    assert.equal(w.suggestion, null)
    assert.equal(w.sites.length, 3)
    assert.ok(w.frontage.length)
    assert.equal(report.active, 1)
    assert.equal(
      report.scores.reduce((n, p) => n + p.bonus, 0),
      12,
    )
    for (const p of w.sites) {
      let next = place(m, p.x, p.r, 'erase')
      // Wine houses open with two storeys. One demolition removes only the upper storey.
      if (next[id(p.x, p.r)]) next = place(next, p.x, p.r, 'erase')
      const unbuilt = lookup(next, key)
      assert.equal(unbuilt.formed, false, p.t)
      assert.equal(
        surveyWards(next).scores.reduce((n, s) => n + s.bonus, 0),
        0,
      )
      repair(next, unbuilt)
    }
  }
})

test('临近但隔河、相距超过五格或巷道断开时不成坊，补路后恢复', () => {
  let m = place({}, 4, 1, 'auto')
  m = place(m, 4, -3, 'fish')
  m = place(m, 5, -3, 'wine')
  assert.equal(lookup(m, 'fish').formed, false)
  m = place({}, 4, 3, 'wine')
  m = place(m, 5, 3, 'bun')
  m = place(m, 10, 3, 'stage')
  assert.equal(lookup(m, 'night').formed, false)
  m = place({}, 3, 6, 'inn')
  m = place(m, 4, 6, 'noodles')
  m = place(m, 5, 6, 'stage')
  m = place(m, 4, 5, 'lane')
  m = place(m, 4, 4, 'lane')
  assert.equal(lookup(m, 'night').formed, false)
  assert.deepEqual(lookup(m, 'night').suggestion, { x: 4, r: 3, t: 'lane' })
  repair(m, lookup(m, 'night'))
  const connected = place(m, 4, 3, 'lane')
  assert.ok(lookup(connected, 'night').formed)
  const restored = place(connected, 4, 4, 'erase')
  assert.equal(lookup(restored, 'night').formed, false)
  assert.ok(surveyWards(restored).scores[4].value < surveyWards(connected).scores[4].value)
  const gap = place(connected, 4, 5, 'erase')
  repair(gap, lookup(gap, 'night'))
})

test('御街按道路样式识别，同类街坊须各自配齐三项且只加成一次', () => {
  let m = sample('court')
  m = place(m, 8, 3, 'lane', 0)
  assert.equal(lookup(m, 'court').formed, false)
  repair(m, lookup(m, 'court'))
  const original = sample('night')
  m = place(original, 7, 3, 'inn')
  m = place(m, 8, 3, 'fruit')
  assert.equal(lookup(m, 'night').count, 1)
  m = place(m, 9, 3, 'stage')
  assert.equal(lookup(m, 'night').count, 2)
  assert.equal(surveyWards(m).scores[1].bonus, surveyWards(original).scores[1].bonus)
})

test('空城与原生成城的六项指标及称号有界，五大名城与十类地貌均能自然成坊', () => {
  const empty = surveyWards({})
  assert.equal(empty.score, 0)
  assert.equal(empty.level, 1)
  assert.equal(empty.rank, '荒野初居')
  const seen = new Set()
  for (const spec of [
    ...Object.keys(capitals).map((k) => capitalSpec(k)),
    ...Array.from({ length: 10 }, (_, kind) => ({ kind, seed: 126, size: 3 })),
  ]) {
    configure(spec)
    const m = town(),
      old = JSON.stringify(m),
      report = surveyWards(m)
    assert.ok(report.active >= 1, spec.city ?? String(spec.kind))
    assert.equal(report.scores.length, 6)
    assert.equal(report.wards.length, 10)
    for (const s of report.scores) assert.ok(Number.isInteger(s.value) && s.value >= 0 && s.value <= 100)
    assert.ok(report.level > 1 && report.level <= 6)
    assert.ok(report.level === 6 ? report.next === null : report.next > report.score)
    for (const w of report.wards) {
      if (w.formed) seen.add(w.id)
      if (w.suggestion) repair(m, w)
    }
    assert.equal(JSON.stringify(m), old)
  }
  assert.deepEqual(seen, new Set(Object.keys(combinations)))
})

test('内陆图不指引玩家在旱地建木埠，花木建议随地貌调整', () => {
  configure({ ...river, hydro: 'inland' })
  const m = place(place({}, 4, 3, 'dock'), 5, 3, 'shipyard')
  assert.equal(lookup(m, 'port').missing, null)
  assert.equal(lookup(m, 'fish').suggestion, null)
  configure({ kind: 7, size: 3, seed: 126, hydro: 'inland' })
  const snow = place(place({}, 4, 3, 'florist'), 5, 3, 'court')
  const w = lookup(snow, 'flowers')
  assert.equal(w.missing, 'plum')
  repair(snow, w)
})

test('十组布景有实景特写点，合批网格可复用，灯光和动态物件随街坊撤除', () => {
  const scene = new Scene(),
    art = new WardArt(scene)
  for (const key of Object.keys(combinations)) {
    const m = sample(key),
      report = surveyWards(m)
    art.set(m, report)
    assert.equal(scene.children.length, 1, key)
    const group = art.group
    assert.equal(art.focus.size, 1)
    assert.ok(art.focus.has(key), key)
    assert.ok(art.focus.get(key).point.every(Number.isFinite))
    assert.ok(Number.isFinite(art.focus.get(key).yaw))
    art.update(6.7, 0.7)
    group.traverse((obj) => {
      if (!obj.geometry) return
      for (const attr of Object.values(obj.geometry.attributes)) assert.ok(attr.array.every(Number.isFinite))
    })
    assert.equal(art.lamps.length, key === 'night' ? 5 : 0)
    assert.equal(art.moving.length, ['flowers', 'fish'].includes(key) ? 1 : 0)
    art.set(m, surveyWards(m))
    assert.equal(art.group, group)
    let disposed = false
    group.children[0].geometry.addEventListener('dispose', () => {
      disposed = true
    })
    art.set({}, surveyWards({}))
    assert.equal(disposed, true)
    assert.equal(scene.children.length, 0)
    assert.equal(art.focus.size, 0)
    assert.equal(art.lamps.length, 0)
    assert.equal(art.moving.length, 0)
  }
  art.dispose()
})

test('十类同城保留一处代表街景，共用一批彩绘与一批墨线，烟、蝶单独动', () => {
  const m = {}
  for (const [i, k] of Object.keys(combinations).entries()) {
    Object.assign(m, sample(k, [-20, -16, -12, -8, -4, 4, 8, 12, 17, 21][i]))
  }
  const report = surveyWards(m)
  assert.equal(report.active, 10)
  const scene = new Scene(),
    art = new WardArt(scene)
  art.set(m, report)
  assert.equal(art.focus.size, 10)
  assert.equal(art.group.children.length, 4)
  const smoke = art.moving.find((o) => o.isMesh)
  const butterfly = art.moving.find((o) => o.isGroup)
  const pos = smoke.geometry.attributes.position
  const old = pos.array.slice()
  art.update(5, 1)
  assert.notDeepEqual(pos.array, old)
  assert.equal(butterfly.visible, false)
  art.update(6, 0)
  assert.equal(butterfly.visible, true)
  art.dispose()
  assert.equal(scene.children.length, 0)
})
