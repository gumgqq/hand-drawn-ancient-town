import { capitals } from './capitals.js'
import { skySeconds } from './brushwork.js'
// Only the current recording and the outgoing tail are decoded. Direct media
// URLs work both from file:// and from the macOS app's bundled resource folder.
export const tracks = {
  city: ['大宋风华', '汴河街市'],
  palace: ['汴京朝阙', '京城御街'],
  bridge: ['虹桥千帆', '漕船入港'],
  lights: ['上元星河', '灯市夜游'],
  morning: ['溪桥晓烟', '春日村落'],
  rice: ['稻香归晚', '秋收暮色'],
  peaks: ['万岭流金', '青山溪谷'],
  river: ['长河抱日', '落日长河'],
  rain: ['小桥听雨', '烟雨水乡'],
  moon: ['一橹摇月', '月下行舟'],
  snow: ['雪落松庭', '冬雪松庭'],
}

const festivalMusic = {
  spring: 'city', lantern: 'lights', shangsi: 'morning', qingming: 'morning', dragon: 'bridge',
  qixi: 'moon', moon: 'moon', chongyang: 'peaks', winter: 'snow', eve: 'lights',
}
export function soundtrack({ kind, mode, season, weather, river, city, festival }) {
  const urban = kind === 0 || kind === 4
  const local = [
    'city',
    'peaks',
    'bridge',
    'morning',
    'palace',
    'peaks',
    'bridge',
    'snow',
    'peaks',
    'morning',
  ][kind]
  const cues = []
  if (weather === 'snow') cues.push('snow', 'moon', 'morning')
  if (weather === 'rain') cues.push('rain', 'moon', 'morning')
  if (festivalMusic[festival]) cues.push(festival === 'dragon' && !river ? 'city' : festivalMusic[festival])
  if (mode === 2) cues.push(urban ? 'lights' : 'moon', season === 'winter' ? 'snow' : 'rain')
  if (mode === 1) cues.push(kind === 3 || !river ? 'rice' : 'river', 'rice')
  if (kind === 3 && season === 'autumn') cues.push('rice')
  cues.push(capitals[city]?.music ?? local)
  if (urban) cues.push('city', 'palace', 'lights')
  if (river) cues.push('bridge', 'river')
  if (season === 'winter') cues.push('snow')
  cues.push('morning', 'rice', 'peaks')
  return [...new Set(cues)]
}

export class Music {
  constructor(update, failed, volume = 0.48) {
    this.update = update
    this.failed = failed
    this.volume = volume
    this.enabled = false
    this.hidden = false
    this.repeat = false
    this.recent = []
    this.cues = soundtrack({ kind: 0, river: true })
    this.broken = new Set()
  }
  scene(info, manual = false) {
    const before = this.cues[0]
    this.cues = soundtrack(info)
    // Automatic skies can change several times during one recording.
    // Finish the phrase and the entire piece before responding to them.
    if (this.repeat || before === this.cues[0]) return
    this.pending = this.cues[0]
    if (manual && this.enabled) this.play(this.cues[0])
    else if (!this.enabled && (manual || !this.current)) {
      this.clear()
      this.update()
    }
  }
  get key() {
    return this.current?.key ?? this.cues[0]
  }
  pick(skip) {
    const choices = this.cues.filter((k) => !this.broken.has(k) && k !== skip)
    if (this.pending !== this.current?.key && choices.includes(this.pending)) return this.pending
    // Start with the scene's unheard recordings, then the one heard longest
    // ago. A fixed-size window can starve both small and large playlists.
    return choices.find((k) => !this.recent.includes(k)) ?? this.recent.find((k) => choices.includes(k))
  }
  setVolume(volume) {
    this.volume = volume
    this.mix()
    this.update()
  }
  mix() {
    if (this.current) this.current.audio.volume = this.volume * Math.sin((this.fade * Math.PI) / 2)
    if (this.tail) this.tail.audio.volume = this.tailGain * this.volume * Math.cos((this.fade * Math.PI) / 2)
  }
  release(player) {
    if (!player) return
    const a = player.audio
    a.onended = a.onerror = a.onplaying = null
    a.pause()
    a.removeAttribute('src')
    a.load()
  }
  stopFade() {
    clearInterval(this.timer)
    this.timer = null
    this.release(this.tail)
    this.tail = null
    this.fade = 1
  }
  clear() {
    this.stopFade()
    this.release(this.current)
    this.current = null
  }
  pause() {
    this.stopFade()
    this.current?.audio.pause()
  }
  toggle() {
    if (this.enabled) {
      this.enabled = false
      this.pause()
      this.update()
    } else {
      this.play(this.key)
    }
  }
  visibility(hidden) {
    if (this.hidden === hidden) return
    this.hidden = hidden
    if (hidden) {
      this.pause()
      this.update()
    } else if (this.enabled) this.play(this.key)
  }
  next() {
    if (this.repeat) {
      const list = Object.keys(tracks)
      this.play(list[(list.indexOf(this.key) + 1) % list.length])
    } else this.play(this.pick(this.key) ?? this.key)
  }
  play(key) {
    if (!this.enabled) this.broken.clear()
    this.enabled = true
    this.pending = null
    if (this.current?.key !== key) {
      this.tailGain = Math.sin(((this.fade ?? 1) * Math.PI) / 2)
      this.stopFade()
      this.tail = this.current
      this.current = { key, audio: new Audio('./assets/music/' + key + '.mp3') }
      this.fade = 0
      this.recent = [...this.recent.filter((k) => k !== key), key]
    }
    this.update()
    if (this.hidden) return
    const player = this.current
    const a = player.audio
    a.onended = () => {
      if (this.enabled && !this.hidden) this.play(this.repeat ? key : this.pick())
    }
    const fail = (error) => {
      if (this.current !== player || !this.enabled || this.hidden || error?.name === 'AbortError') return
      this.broken.add(key)
      this.clear()
      const next = this.pick()
      if (next && error?.name !== 'NotAllowedError') this.play(next)
      else {
        this.enabled = false
        this.update()
        this.failed()
      }
    }
    a.onerror = fail
    a.onplaying = () => {
      if (this.fade === 1 || this.timer) return
      const start = performance.now()
      this.timer = setInterval(() => {
        const phase = Math.min(1, (performance.now() - start) / (1000 * skySeconds()))
        this.fade = phase * phase * (3 - 2 * phase)
        this.mix()
        if (this.fade === 1) this.stopFade()
      }, 40)
    }
    this.mix()
    if (a.ended) a.currentTime = 0
    a.play().catch(fail)
  }
}
