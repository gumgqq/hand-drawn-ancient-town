import test from 'node:test'
import assert from 'node:assert/strict'
import { statSync } from 'node:fs'
import { tracks, soundtrack, Music } from '../src/music.js'
import { biomes } from '../src/land.js'

const sunny = { kind: 0, weather: 'sunny', season: 'spring', mode: 0, river: true }
test('十种地貌和雨雪、昼夜选曲覆盖本地曲库', () => {
  const used = new Set()
  for (const kind of biomes.keys())
    for (const mode of [0, 1, 2])
      for (const weather of ['sunny', 'rain', 'snow']) {
        const keys = soundtrack({ ...sunny, kind, mode, weather })
        used.add(keys[0])
        assert.equal(new Set(keys).size, keys.length)
        assert.ok(keys.length >= 3)
        if (weather !== 'sunny') assert.equal(keys[0], weather)
      }
  assert.deepEqual(used, new Set(Object.keys(tracks)))
  for (const key of used) {
    const path = new URL('../assets/music/' + key + '.mp3', import.meta.url)
    assert.ok(statSync(path).size > 2000000, key)
  }
  assert.equal(soundtrack({ ...sunny, kind: 4 })[0], 'palace')
  assert.equal(soundtrack({ ...sunny, mode: 2 })[0], 'lights')
  assert.equal(soundtrack({ ...sunny, kind: 3, season: 'autumn' })[0], 'rice')
})

function setup(t) {
  const previous = globalThis.Audio
  const created = []
  globalThis.Audio = class {
    constructor(src) {
      this.src = src
      created.push(this)
    }
    play() {
      this.paused = false
      return Promise.resolve()
    }
    pause() {
      this.paused = true
    }
    removeAttribute() {
      this.src = ''
    }
    load() {}
  }
  const music = new Music(
    () => {},
    () => assert.fail('unexpected playback failure'),
  )
  t.after(() => {
    music.clear()
    if (previous) globalThis.Audio = previous
    else delete globalThis.Audio
  })
  return { music, created }
}

test('音乐在首次操作后加载，自动流转不打断，手动切换及时释放旧音源', (t) => {
  const { music, created } = setup(t)
  music.scene(sunny)
  assert.equal(created.length, 0)
  music.toggle()
  assert.equal(music.key, 'city')
  music.scene({ ...sunny, weather: 'rain' })
  assert.equal(created.length, 1)
  created[0].onended()
  assert.equal(music.key, 'rain')
  music.scene({ ...sunny, weather: 'snow' }, true)
  assert.equal(music.key, 'snow')
  assert.equal(created.filter((a) => a.src).length, 2)
  music.setVolume(0.27)
  music.visibility(true)
  assert.ok(created.every((a) => a.paused))
  music.visibility(false)
  assert.equal(created[2].volume, 0.27)
  assert.equal(created[2].paused, false)
  music.repeat = true
  music.scene(sunny, true)
  created[2].onended()
  assert.equal(music.key, 'snow')
  assert.equal(created.length, 3)
  music.toggle()
  music.visibility(true)
  music.visibility(false)
  assert.ok(created.every((a) => a.paused))
})

test('缺失一首乐曲时跳过，连续点选和暂停不会残留播放器', (t) => {
  const { music, created } = setup(t)
  music.next()
  assert.notEqual(music.key, 'city')
  const issue = music.key
  created[0].onerror()
  assert.notEqual(music.key, issue)
  for (let i = 0; i < 15; i++) {
    const before = music.key
    music.next()
    assert.notEqual(before, music.key)
    assert.notEqual(issue, music.key)
    assert.ok(created.filter((a) => a.src).length <= 2)
  }
  music.toggle()
  assert.equal(created.filter((a) => a.src).length, 1)
  assert.ok(created.every((a) => a.paused))
})

test('每一种随景曲单轮播两轮，每轮都能听到全部候选乐曲', (t) => {
  const { music } = setup(t)
  for (const kind of biomes.keys()) {
    for (const river of [true, false]) {
      music.scene({ ...sunny, kind, river }, true)
      music.play(music.cues[0])
      for (let round = 0; round < 2; round++) {
        const heard = []
        for (let i = 0; i < music.cues.length; i++) {
          heard.push(music.key)
          if (i % 2) music.next()
          else music.current.audio.onended()
        }
        assert.deepEqual(new Set(heard), new Set(music.cues))
      }
    }
  }
})
test('自动变天先播完当前乐曲，接着响应最新天气，失败的曲目不阻塞列表', (t) => {
  const { music } = setup(t)
  music.scene(sunny)
  music.play('rain')
  music.play('city')
  music.scene({ ...sunny, weather: 'snow' })
  music.scene({ ...sunny, weather: 'rain' })
  assert.equal(music.key, 'city')
  music.current.audio.onended()
  assert.equal(music.key, 'rain')
  music.current.audio.onerror()
  assert.notEqual(music.key, 'rain')
})
