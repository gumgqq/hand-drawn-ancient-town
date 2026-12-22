import test from 'node:test'
import assert from 'node:assert/strict'
import { deleteTowns, readCurrent, readSlot, saveKey, savedTowns, remember, historyLimit } from '../src/archive.js'
import { capitalSpec } from '../src/capitals.js'
import { biomes, configure, land } from '../src/land.js'
import { town } from '../src/world.js'

function shelf() {
  const storage = new Map()
  return {
    getItem: (key) => storage.get(key) ?? null,
    setItem: (key, data) => storage.set(key, data),
    removeItem: (key) => storage.delete(key),
  }
}
function save(seed, kind = 0) {
  return {
    land: { kind, seed },
    plots: [{ x: 0, r: 3, t: 'home', level: 2, shade: 'jade', look: 1 }],
    mode: 2,
    climate: { weather: 'snow', season: 'winter' },
    flowerDay: 12,
    auto: { season: false, mode: false, weather: true },
    savedAt: seed,
  }
}
test('营造历史读取旧版分地貌存档，当前城置顶，损坏的单个存档不影响旧册', () => {
  const storage = shelf(),
    current = save(1)
  const old = save(3, 3)
  delete old.savedAt
  storage.setItem(saveKey + '.3', JSON.stringify(old))
  storage.setItem(saveKey + '.4', '{')
  storage.setItem(saveKey + '.5', JSON.stringify(save(4, 1)))
  storage.setItem(saveKey + '.6', JSON.stringify(save(8, 6)))
  storage.setItem(saveKey + '.7', JSON.stringify({ ...save(9, 7), plots: [{ t: 'bogus', x: 0, r: 3 }] }))
  assert.deepEqual(savedTowns(storage, current), [current, save(8, 6), old])
  assert.deepEqual(savedTowns(null, current), [current])
})
test('同地貌重建、清空和重游会保留原布局与花历，不因天气变化重复收录', () => {
  const storage = shelf(),
    city = save(5),
    other = save(6)
  const empty = { ...city, plots: [] }
  remember(storage, city, { ...city, savedAt: 19, mode: 1 })
  assert.deepEqual(savedTowns(storage, other), [other])
  remember(storage, city, empty)
  remember(storage, empty, other)
  remember(storage, city, other)
  assert.deepEqual(savedTowns(storage, other), [other, city])
  remember(storage, other, city)
  assert.deepEqual(savedTowns(storage, city), [city, other])
  const different = { ...city, plots: [{ ...city.plots[0], level: 4 }] }
  remember(storage, city, different)
  assert.deepEqual(savedTowns(storage, different), [different, other, city])
})
test('旧册有上限，每种地貌的最新进度独立保留', () => {
  const storage = shelf()
  storage.setItem(saveKey + '.1', JSON.stringify(save(0, 1)))
  for (let i = 1; i <= historyLimit + 2; i++) remember(storage, save(i), save(i + 1))
  const entries = savedTowns(storage, save(100))
  assert.equal(entries.length, historyLimit + 2)
  assert.equal(entries[1].land.seed, historyLimit + 2)
  assert.equal(entries.at(-2).land.seed, 3)
  assert.equal(entries.at(-1).land.kind, 1)
})
test('三种城域和十种地貌的实际地块都能读回', () => {
  const previous = land,
    storage = shelf()
  try {
    for (let kind = 0; kind < biomes.length; kind++)
      for (let size = 0; size < 3; size++) {
        configure({ kind, seed: kind * 79 + 7, citySeed: 371, size, hydro: kind % 2 ? 'inland' : 'river' })
        const entry = { land, plots: Object.values(town()) }
        storage.setItem(saveKey + '.' + kind, JSON.stringify(entry))
        assert.deepEqual(readSlot(storage, kind), JSON.parse(JSON.stringify(entry)))
      }
  } finally {
    configure(previous)
  }
})

test('主档损坏时先备份原文，优先恢复同地貌的完整存档，其次按保存时间恢复', () => {
  const storage = shelf()
  const old = save(10, 2),
    recent = save(50, 5)
  storage.setItem(saveKey + '.2', JSON.stringify(old))
  storage.setItem(saveKey + '.5', JSON.stringify(recent))
  storage.setItem(saveKey + '.7', '{')
  const raw = JSON.stringify({ ...old, plots: [{ ...old.plots[0], level: 9999 }] })
  storage.setItem(saveKey, raw)
  const backups = []
  const backup = storage.setItem
  storage.setItem = (key, value) => {
    if (key.startsWith(saveKey + '.damaged.')) backups.push(value)
    backup(key, value)
  }
  const restored = readCurrent(storage)
  assert.deepEqual(restored.data, old)
  assert.ok(restored.writable && restored.recovered)
  assert.equal(storage.getItem(saveKey), raw)
  assert.deepEqual(backups, [raw])
  storage.setItem(saveKey, '{')
  assert.deepEqual(readCurrent(storage).data, recent)
  const intact = save(4)
  storage.setItem(saveKey, JSON.stringify(intact))
  assert.deepEqual(readCurrent(storage).data, intact)
})
test('旧版主档无需地貌字段，只有旧册可读时仍能恢复，备份写入失败则停写', () => {
  const storage = shelf()
  const original = save(12)
  const legacy = { plots: original.plots }
  storage.setItem(saveKey, JSON.stringify(legacy))
  assert.deepEqual(readCurrent(storage).data, { ...legacy, land: { kind: 0, seed: 0 } })
  storage.setItem(saveKey, '{bad')
  storage.setItem(saveKey + '.history', JSON.stringify([original, save(25, 4)]))
  storage.setItem = () => {
    throw Error('quota')
  }
  const recovery = readCurrent(storage)
  assert.equal(recovery.writable, false)
  assert.deepEqual(recovery.data, save(25, 4))
  assert.equal(storage.getItem(saveKey), '{bad')
  assert.equal(savedTowns(storage, recovery.data).length, 2)
})
test('拒绝重复坐标和非法层数，空地是有效进度', () => {
  const storage = shelf(),
    source = save(38)
  storage.setItem(saveKey + '.0', JSON.stringify(source))
  for (const plots of [[source.plots[0], source.plots[0]], [{ ...source.plots[0], level: 0.5 }], [null]]) {
    storage.setItem(saveKey, JSON.stringify({ ...source, plots }))
    assert.deepEqual(readCurrent(storage).data, source)
  }
  storage.setItem(saveKey, JSON.stringify({ ...source, plots: [] }))
  assert.deepEqual(readCurrent(storage).data.plots, [])
})

const history = saveKey + '.history'
test('批量删除旧册、其他地貌与名城进度，保留当前城和所有备份', () => {
  const storage = shelf()
  const current = save(1), older = save(2), other = save(3, 3), untouched = save(4, 4)
  const capital = { ...save(5), land: capitalSpec('kaifeng'), plots: [] }
  const protectedSlots = [saveKey, saveKey + '.0', saveKey + '.beforeImport', saveKey + '.damaged.1',
    saveKey + '.3.beforeFishingPiers', saveKey + '.song-kaifeng.beforeFishingPiers']
  for (const key of protectedSlots) storage.setItem(key, JSON.stringify(current))
  storage.setItem(saveKey + '.3', JSON.stringify(other))
  storage.setItem(saveKey + '.4', JSON.stringify(untouched))
  storage.setItem(saveKey + '.song-kaifeng', JSON.stringify(capital))
  const malformed = { land: { kind: 0 }, plots: [{}] }
  storage.setItem(history, JSON.stringify([older, malformed]))
  const list = savedTowns(storage, current)
  assert.deepEqual(list, [current, capital, untouched, other, older])
  assert.equal(deleteTowns(storage, current, []), 0)
  assert.equal(deleteTowns(storage, current, [list[0]]), 0)
  assert.equal(deleteTowns(storage, current, [list[4], list[1], list[3], list[4]]), 3)
  assert.deepEqual(savedTowns(storage, current), [current, untouched])
  assert.deepEqual(JSON.parse(storage.getItem(history)), [malformed])
  for (const key of protectedSlots) assert.equal(storage.getItem(key), JSON.stringify(current))
  assert.equal(readSlot(storage, 3), null)
  assert.equal(readSlot(storage, 'song-kaifeng'), null)
})

test('同一画幅的旧进度一起删除，独立副本和同名不同布局仍能分别保留', () => {
  const storage = shelf()
  const current = save(1), old = save(2, 3), other = save(3, 3)
  old.land.name = other.land.name = '山城'
  const newest = { ...old, mode: 0, savedAt: 4 }
  storage.setItem(saveKey + '.3', JSON.stringify(old))
  remember(storage, newest, current)
  remember(storage, other, current)
  remember(storage, newest, null, 'alice')
  remember(storage, newest, null, 'bob')
  const live = new Set()
  const first = savedTowns(storage, current, null, live)
  assert.equal(first.length, 5)
  assert.deepEqual([...live], [newest])
  assert.equal(deleteTowns(storage, current, first.filter((t) => t.branch === 'alice')), 1)
  const second = savedTowns(storage, current)
  assert.ok(!second.some((t) => t.branch === 'alice'))
  assert.deepEqual(readSlot(storage, 3), old)
  assert.equal(deleteTowns(storage, current, second.filter((t) => !t.branch && t.savedAt === 4)), 1)
  assert.deepEqual(savedTowns(storage, current), [current, { ...newest, branch: 'bob' }, other])
  assert.equal(readSlot(storage, 3), null)
})

test('旧册打开后其他页面更新所选分档、副本或切换当前城，整批停止删除', () => {
  for (const target of ['slot', 'copy', 'current']) {
    const storage = shelf()
    const current = save(1), other = save(2, 3), newer = { ...other, savedAt: 6 }
    storage.setItem(saveKey, JSON.stringify(current))
    storage.setItem(saveKey + '.3', JSON.stringify(other))
    remember(storage, save(3), current)
    remember(storage, save(4), null, 'alice')
    const selected = savedTowns(storage, current).slice(1)
    if (target === 'slot') storage.setItem(saveKey + '.3', JSON.stringify(newer))
    if (target === 'copy') remember(storage, save(5), null, 'alice')
    if (target === 'current') storage.setItem(saveKey, JSON.stringify(other))
    const before = savedTowns(storage, current)
    assert.throws(() => deleteTowns(storage, current, selected), /营造历史已更新/)
    assert.deepEqual(savedTowns(storage, current), before)
  }
})

test('旧册顺序变化时按画幅删除，写入失败后恢复此前移除的每个分档', () => {
  const storage = shelf(), current = save(1)
  for (const kind of [2, 3]) storage.setItem(saveKey + '.' + kind, JSON.stringify(save(kind, kind)))
  remember(storage, save(4), current)
  const before = savedTowns(storage, current)
  const write = storage.setItem
  storage.setItem = (key, bytes) => {
    if (key === history) throw Error('quota')
    write(key, bytes)
  }
  assert.throws(() => deleteTowns(storage, current, before.slice(1)), /未能删除/)
  assert.deepEqual(savedTowns(storage, current), before)
  storage.setItem = write
  remember(storage, save(5), current)
  assert.equal(deleteTowns(storage, current, before.slice(1)), 3)
  assert.deepEqual(savedTowns(storage, current), [current, save(5)])
})
