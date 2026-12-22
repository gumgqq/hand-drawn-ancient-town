import test from 'node:test'
import assert from 'node:assert/strict'
import { buildSeconds, roots, marks, strokeCue, strokeKind } from '../src/brushwork.js'
import { soundtrack, tracks } from '../src/music.js'
import { festivals } from '../src/festivalCalendar.js'
import { skySeconds } from '../src/brushwork.js'
import { SkyBlend } from '../src/flow.js'
import { soundLevel, soundStroke } from '../src/strokeSound.js'

test('同一笔的落款与声音共用时长，音高落在当前乐曲的五声之内', () => {
  assert.deepEqual(Object.keys(roots).sort(), Object.keys(tracks).sort())
  for (const [name, mark] of Object.entries(marks)) {
    for (const key of Object.keys(tracks)) {
      const cue = strokeCue(name, key)
      const pitch = Math.round(69 + 12 * Math.log2(cue.frequency / 440))
      assert.ok([0, 2, 4, 7, 9].includes((pitch - roots[key] + 12) % 12))
      assert.equal(cue.color, mark.color)
      assert.equal(cue.seconds, buildSeconds(mark.length))
      assert.ok(cue.seconds < 0.65 && cue.gain > 0 && cue.gain < 0.05)
      assert.deepEqual(strokeCue(name, key), cue)
    }
  }
  assert.equal(strokeKind('trees'), 'plant')
  assert.equal(strokeKind('willow', true), 'plant')
  assert.equal(strokeKind('home'), 'timber')
  assert.equal(strokeKind('lane'), 'stone')
  assert.equal(strokeKind('fishing'), 'water')
  assert.equal(strokeKind('erase'), 'remove')
})

test('手动入夜时音量和泛音随天光逐渐减弱，雨雪和节庆共用随景选曲', () => {
  const blend = new SkyBlend()
  blend.set({ season: 'spring', weather: 'sunny' }, 0, 0)
  blend.set({ season: 'winter', weather: 'snow' }, 2, 0, skySeconds())
  const steps = [0, 0.5, 1].map((v) => strokeCue('timber', 'moon', blend.sample(v * skySeconds())))
  for (const f of ['gain', 'overtones']) {
    assert.ok(steps[0][f] > steps[1][f] && steps[1][f] > steps[2][f] && steps[2][f] > 0)
  }
  for (const f of festivals) {
    const info = { kind: 3, river: true, season: 'summer', mode: 0, festival: f.id }
    assert.ok(tracks[soundtrack(info)[0]])
    for (const weather of ['snow', 'rain']) assert.equal(soundtrack({ ...info, weather })[0], weather)
  }
  assert.equal(soundtrack({ kind: 1, festival: 'moon' })[0], 'moon')
  assert.equal(soundtrack({ kind: 0, festival: 'lantern' })[0], 'lights')
})

test('静音不创建声音，快笔限频，切后台立即收束余音', (t) => {
  const waves = []
  let clock
  class Audio {
    constructor() {
      clock = this
      this.state = 'running'
      this.currentTime = 1
    }
    createGain() {
      return { connect() {}, disconnect() {}, gain: {
        setTargetAtTime() {}, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {},
      } }
    }
    createOscillator() {
      const wave = { frequency: {}, connect(a) { return a }, start() {}, stop(at) { this.end = at } }
      waves.push(wave)
      return wave
    }
  }
  globalThis.window = { AudioContext: Audio }
  globalThis.AudioContext = Audio
  t.after(() => {
    delete globalThis.window
    delete globalThis.AudioContext
  })
  const cue = strokeCue('timber', 'city')
  soundStroke(cue)
  assert.equal(clock, undefined)
  soundLevel(0.5)
  soundStroke(cue)
  soundStroke(cue)
  assert.equal(waves.length, 3)
  clock.currentTime += 0.1
  soundStroke(cue)
  assert.equal(waves.length, 6)
  soundLevel(0)
  assert.ok(waves.every((w) => w.end <= clock.currentTime + 0.04))
  soundStroke(cue)
  assert.equal(waves.length, 6)
})
