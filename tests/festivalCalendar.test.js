import test from 'node:test'
import assert from 'node:assert/strict'
import { festivals, festivalAt, festivalSetting, periodAt } from '../src/festivalCalendar.js'
import { SkyCycle } from '../src/flow.js'
import { dateLabel, dayIndex, quarters } from '../src/phenology.js'
import { Events } from '../src/events.js'
import { town } from '../src/world.js'
import { tales, Tales } from '../src/tales.js'
import { streetCapacity, maxWalkers } from '../src/workplaces.js'

test('小城花历一年十节，跨年不断档、各节不重叠，日期与花历滑块一致', () => {
  const occupied = new Set()
  for (const f of festivals) {
    assert.ok(tales.some((t) => t.id === f.tale))
    for (let i = f.start; i < f.start + f.days; i++) {
      assert.equal(festivalAt(i), f)
      assert.equal(festivalAt(i + 0.99), f)
      assert.ok(!occupied.has(i))
      occupied.add(i)
    }
  }
  assert.equal(new Set(festivals.map((f) => f.id)).size, 10)
  const dates = new Set()
  for (const [season, [start, length]] of Object.entries(quarters)) {
    const cycle = new SkyCycle({ climate: { season } }, () => 0.29)
    for (let offset = 0; offset < length; offset++) {
      const day = (start + offset) % 365
      cycle.seek(season, day)
      assert.equal(festivalAt(cycle.day(season)), festivalAt(day))
      dates.add(day)
    }
  }
  assert.equal(dates.size, 365)
  assert.equal(festivalAt(35).name, '除夕')
  assert.equal(festivalAt(36).name, '春节')
})

test('默认随花历，手动驻留和关闭互不改动时令，旧档和无效值安全回退', () => {
  for (const saved of [
    null,
    {},
    { festival: 'toString', dayPhase: Infinity },
    { festival: 'xxx', dayPhase: -1 },
  ]) {
    const clock = new SkyCycle(saved)
    assert.equal(clock.festival, 'auto')
    assert.equal(clock.dayPhase, 0)
  }
  assert.equal(festivalSetting('off'), 'off')
  assert.equal(festivalAt(36, 'off'), null)
  for (const f of festivals) {
    const clock = new SkyCycle({ climate: { season: 'spring' }, flowerDay: 80, festival: f.id })
    assert.equal(festivalAt(clock.day('spring'), clock.festival), f)
    assert.ok(Math.abs(clock.day('spring') - 80) < 1e-7)
  }
})

test('卯至亥随三段天色完整轮转，八时段可分别固定、读档及续时', () => {
  const sky = { season: 'summer', weather: 'sunny' }
  const clock = new SkyCycle({ auto: { season: false, weather: false } }, () => 0)
  let mode = 0
  const seen = new Set()
  for (let i = 0; i < 99; i++) {
    seen.add(clock.period(mode))
    mode = clock.step(1, sky, mode)?.mode ?? mode
  }
  assert.equal(mode, 0)
  assert.deepEqual([...seen], [0, 1, 2, 3, 4, 5, 6, 7])
  for (const i of seen) {
    const mode = clock.pinPeriod(i)
    assert.equal(clock.auto.mode, false)
    assert.equal(clock.step(1000, sky, mode), undefined)
    const saved = new SkyCycle({ auto: clock.auto, mode, dayPhase: clock.dayPhase })
    assert.equal(saved.period(mode), i)
    saved.enable('mode', true, mode)
    assert.equal(saved.period(mode), i)
    assert.equal(saved.step(saved.left.mode, sky, mode).mode, (mode + 1) % 3)
  }
  assert.equal(periodAt(0, 1), 4)
  assert.equal(periodAt(2, -0.1), 6)
})

test('繁荣只在道路承载范围内增加出门人数', () => {
  assert.ok(streetCapacity(72, [], 6) > streetCapacity(72, [], 1))
  assert.equal(streetCapacity(0, [], 6), 0)
  assert.ok(streetCapacity(10000, [], 6) <= maxWalkers)
  assert.equal(streetCapacity(10000, [], 6), streetCapacity(10000, [], 1))
})

test('繁荣让奇遇略早到来，前一场结束后才开放下一场', () => {
  function performance(level) {
    const t = new Tales(() => 0.5)
    t.prosperityLevel = level
    t.set({}, 0, { season: 'summer', weather: 'sunny' }, 0)
    const a = t.start('kite', 0)
    assert.equal(t.update(a.end - 0.01, false), undefined)
    return t.due - a.end
  }
  assert.equal(performance(6), performance(1) * 0.75)
})

test('花历滑块、节庆日期与重新载入的花历在全年逐日一致', () => {
  for (const [season, [start, length]] of Object.entries(quarters)) {
    for (let i = 0; i < length; i++) {
      const day = (start + i) % 365
      const initial = new SkyCycle({ climate: { season }, flowerDay: day }, () => 0.4)
      const saved = new SkyCycle({ climate: { season }, flowerDay: initial.day(season) }, () => 0.1)
      for (const clock of [initial, saved]) {
        const d = clock.day(season)
        assert.equal(dayIndex(d), day)
        assert.equal(dateLabel(d), dateLabel(day))
        assert.equal(festivalAt(d), festivalAt(day))
      }
    }
  }
  assert.equal(dateLabel(83.99999999999999), '3月26日')
  assert.equal(dateLabel(364.99999999999994), '1月1日')
  assert.equal(dayIndex(83.99), 83)
})

test('整城重建时保存独立时令和剩余秒数，重复开启自动不跳时', () => {
  const climate = { season: 'spring', weather: 'sunny' }
  const active = new SkyCycle({ climate, flowerDay: 86, festival: 'off' }, () => 0.35)
  active.pinPeriod(4)
  active.enable('season', false, 0)
  const timers = { ...active.left }
  const old = active.copy()
  active.seek('spring', 69)
  active.festival = 'moon'
  active.enable('season', true, 0)
  for (const hour of [4, 7]) {
    const mode = active.pinPeriod(hour)
    active.enable('mode', true, mode)
    active.step(0.25, climate, mode)
    const left = { ...active.left }
    for (const key of Object.keys(active.auto)) active.enable(key, true, mode)
    assert.deepEqual(active.left, left)
    assert.equal(active.period(mode), hour)
  }
  assert.deepEqual(old.left, timers)
  assert.equal(old.festival, 'off')
  assert.equal(old.period(0), 4)
  assert.equal(dayIndex(old.day('spring')), 86)
  assert.deepEqual(old.auto, { season: false, mode: false, weather: true })
})

test('清明纸鸢等锦鲤结束后仅补演一次，节期结束或切换则取消旧预约', () => {
  const sky = { season: 'spring', weather: 'sunny' }
  for (const next of [93, 99, 50]) {
    const events = new Events(() => 0.35)
    events.set({}, 0, sky)
    const carp = events.tales.start('carp', 0)
    events.setFestival(festivalAt(93))
    events.update(carp.end - 0.1)
    assert.equal(events.tales.active, carp)
    events.setFestival(festivalAt(next))
    events.update(carp.end)
    if (next !== 93) {
      assert.equal(events.tales.active, null)
      continue
    }
    const kite = events.tales.active
    assert.equal(kite.id, 'kite')
    assert.equal(kite.start, carp.end)
    events.update(kite.end)
    events.setFestival(festivalAt(94))
    events.update(kite.end + 1)
    assert.equal(events.tales.active, null)
  }
})

test('巡城队伍离街才迎春，晴天满足条件后优先开演', () => {
  const events = new Events(() => 0.35)
  const m = town()
  events.set(m, 0, { season: 'winter', weather: 'rain' })
  const spring = festivalAt(36)
  events.setFestival(spring)
  assert.equal(events.tales.active, null)
  events.begin()
  assert.equal(events.travel, 0)
  events.set(m, 0, { season: 'winter', weather: 'sunny' })
  events.setFestival(spring)
  assert.equal(events.tales.active, null)
  events.update((events.path.at(-1).d * 2 + 3) / 0.52)
  assert.equal(events.travel, null)
  assert.equal(events.tales.active.id, 'lion')
})
