import test from 'node:test'
import assert from 'node:assert/strict'
import { readCurrent, readSlot, saveKey, savedTowns, remember, archiveNote } from '../src/archive.js'
import { SaveSession, backupKey } from '../src/saveSession.js'
import { readTownFile, writeTownFile, fileLimit } from '../src/townFile.js'
import { featured, capitalSpec } from '../src/capitals.js'
import { configure, land } from '../src/land.js'
import { town } from '../src/world.js'

function storage() {
  const db = new Map()
  return {
    getItem: (key) => db.get(key) ?? null,
    setItem: (key, value) => db.set(key, value),
    removeItem: (key) => db.delete(key),
  }
}
function city(name = '初图') {
  return {
    land: { kind: 0, size: 3, seed: 74, hydro: 'river', name },
    plots: [],
    savedAt: 1,
    mode: 0,
    dayPhase: 0.35,
    flowerDay: 66,
    festival: 'auto',
    climate: { season: 'spring', weather: 'sunny' },
    auto: { mode: true, weather: true, season: true },
    events: [],
    encounters: [],
  }
}
test('双页切换、隐藏与刷新不会把未编辑的旧城写回主档或地貌档', () => {
  const db = storage(),
    a = new SaveSession(db)
  a.write(city())
  const b = new SaveSession(db)
  b.write(city())
  const edited = city('乙城')
  edited.plots.push({ x: 0, r: 3, t: 'home' })
  b.write(edited)
  assert.equal(a.changed(), true)
  for (const dayPhase of [0.4, 0.52]) assert.equal(a.write({ ...city(), dayPhase }), 'stale')
  assert.deepEqual(readCurrent(db).data, edited)
  assert.deepEqual(readSlot(db, 0), edited)
  assert.deepEqual(savedTowns(db, edited), [edited])
})
test('双页分别修改时为旧页保留一份可更新的副本，后续手动时辰变化也能找回', () => {
  const db = storage(),
    a = new SaveSession(db)
  a.write(city())
  const b = new SaveSession(db)
  b.write(city('新城'))
  const old = city('甲城')
  assert.equal(a.write(old), 'branch')
  old.auto.mode = false
  old.mode = 2
  assert.equal(a.write(old), 'branch')
  const rows = savedTowns(db, readCurrent(db).data)
  assert.equal(rows.length, 2)
  assert.equal(rows[0].land.name, '新城')
  assert.deepEqual(rows[1], { ...old, branch: a.branch })
  assert.deepEqual(savedTowns(db, old, a.branch), [old])
  const other = city('另一张图')
  other.land.kind = 1
  a.write(other)
  assert.equal(savedTowns(db, readCurrent(db).data).length, 3)
  assert.throws(() => a.backup(old))
})
test('仅自动流转不制造冲突，较新的风物志合并到本次真实编辑中', () => {
  const db = storage(),
    a = new SaveSession(db)
  a.write(city())
  const b = new SaveSession(db)
  b.write({ ...city(), dayPhase: 0.8, events: ['quay'], climate: { season: 'summer', weather: 'rain' } })
  assert.equal(a.changed(), false)
  assert.equal(a.write(city()), 'idle')
  assert.equal(readCurrent(db).data.dayPhase, 0.8)
  assert.equal(a.write(city('甲图')), 'saved')
  assert.deepEqual(readCurrent(db).data.events, ['quay'])
})
test('重建时收录题名空图，未题名原始空图明确提示不归档', () => {
  const db = storage(),
    blank = city('甲图'),
    next = city('乙图')
  const untouched = city('   ')
  remember(db, blank, next)
  remember(db, untouched, next)
  assert.deepEqual(savedTowns(db, next), [next, blank])
  assert.match(archiveNote(blank), /营造历史/)
  assert.match(archiveNote(untouched), /不会收入/)
})
test('导入前的单独备份不计入历史上限，存档写入失败也不会拆散两处进度', () => {
  const db = storage(),
    s = new SaveSession(db),
    old = city('甲城')
  s.write(old)
  s.backup(old)
  const next = city('乙城')
  for (let i = 0; i < 32; i++) remember(db, city(String(i)), next)
  assert.deepEqual(s.readBackup(), old)
  const setter = db.setItem
  db.setItem = (k, v) => {
    if ([saveKey, backupKey].includes(k)) throw Error('quota')
    setter(k, v)
  }
  assert.throws(() => s.write(next))
  assert.throws(() => s.backup(next))
  assert.deepEqual(readCurrent(db).data, old)
  assert.deepEqual(readSlot(db, 0), old)
  assert.deepEqual(s.readBackup(), old)
})
test('五座名城和带手绘地形的空城可完整导出和读回，预览后保留当前地形', () => {
  const original = land
  try {
    const cities = featured.map((id) => {
      const spec = capitalSpec(id)
      configure(spec)
      return { ...city(), land: spec, plots: Object.values(town()) }
    })
    const blank = city()
    blank.land.terrain = { '0,3': 2, '1,4': -1 }
    cities.push(blank)
    configure(original)
    for (const data of cities) {
      const encoded = writeTownFile(data)
      assert.deepEqual(readTownFile(encoded), JSON.parse(JSON.stringify(data)))
      assert.equal(land, original)
    }
  } finally {
    configure(original)
  }
})
test('拒绝伪造版本、超大文件、非法地块、穿河地形及不受支持的时间与发现记录', () => {
  const original = land,
    file = JSON.parse(writeTownFile(city()))
  assert.throws(() => readTownFile('{'))
  assert.throws(() => readTownFile(' '.repeat(fileLimit + 1)))
  assert.throws(() => readTownFile(JSON.stringify({ ...file, version: 2 })))
  for (const change of [
    { plots: [{ x: 0, r: 0, t: 'home' }] },
    { plots: [{ x: 0, r: 3, t: 'home', look: 99 }] },
    { plots: [{ x: 0, r: 3, t: 'home', shade: 'bad' }] },
    { plots: [{ x: 0, r: 3, t: 'unknown' }] },
    { plots: Array(2).fill({ x: 0, r: 3, t: 'home' }) },
    { land: { ...city().land, terrain: { '0,0': 1 } } },
    { land: { ...city().land, name: '太长'.repeat(25) } },
    { mode: 8 },
    { flowerDay: -1 },
    { encounters: ['unknown'] },
    { auto: [] },
    { events: ['wrong'] },
    { festival: 'unknown' },
    { constructor: null },
  ]) {
    assert.throws(() => readTownFile(JSON.stringify({ ...file, town: { ...city(), ...change } })))
    assert.equal(land, original)
  }
})
