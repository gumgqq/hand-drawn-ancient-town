import { festivalSetting, modePeriods, periodAt } from './festivalCalendar.js'
import { seasonPosition, yearDay } from './phenology.js'
import { seasons } from './climate.js'

const year = Object.keys(seasons)
const spans = {
  season: [100, 155],
  weather: [25, 52],
  mode: [
    [45, 68],
    [19, 32],
    [35, 56],
  ],
}

const fields = Object.keys(spans)

// Schedule each part of the sky independently, using elapsed play time.
export class SkyCycle {
  constructor(saved, rng = Math.random) {
    this.random = rng
    this.festival = festivalSetting(saved?.festival)
    this.auto = {}
    this.left = {}
    for (const key of fields) this.enable(key, saved?.auto?.[key] !== false, saved?.mode ?? 0)
    const phase = saved?.dayPhase
    if (Number.isFinite(phase) && phase >= 0 && phase < 1) this.left.mode = (1 - phase) * this.modeLength
    if (Object.hasOwn(seasons, saved?.climate?.season)) this.seek(saved.climate.season, saved.flowerDay)
  }
  // A whole town gets its own timers, including the remaining seconds.
  // Reconstructing from a save would draw new durations for every track.
  copy() {
    return Object.assign(Object.create(SkyCycle.prototype), this, {
      auto: { ...this.auto },
      left: { ...this.left },
    })
  }
  get dayPhase() {
    return 1 - this.left.mode / this.modeLength
  }
  period(mode) {
    return periodAt(mode, this.dayPhase)
  }
  pinPeriod(index) {
    const mode = modePeriods.findIndex((list) => list.includes(index))
    if (mode < 0) return
    this.enable('mode', false, mode)
    const list = modePeriods[mode]
    this.left.mode = (1 - (list.indexOf(index) + 0.5) / list.length) * this.modeLength
    return mode
  }
  get progress() {
    return 1 - this.left.season / this.seasonLength
  }
  day(season) {
    return yearDay(season, this.progress)
  }
  seek(season, day) {
    this.left.season = this.seasonLength * (1 - seasonPosition(season, day))
  }
  reset(key, mode) {
    const [min, max] = key === 'mode' ? (spans.mode[mode] ?? spans.mode[0]) : spans[key]
    this.left[key] = min + this.random() * (max - min)
    if (key === 'mode') this.modeLength = this.left[key]
    if (key === 'season') this.seasonLength = this.left[key]
  }
  enable(key, on, mode) {
    if (on && this.auto[key]) return
    const keepPhase = key === 'mode' && on && this.auto.mode === false
    this.auto[key] = on
    if (keepPhase) return
    if (key !== 'season' || !this.seasonLength) this.reset(key, mode)
    if (key === 'mode' && !on) this.left.mode = [0.3, 0.5, 0.75][mode] * this.modeLength
  }
  step(dt, { season, weather }, mode) {
    let change
    for (const key of fields) {
      if (!this.auto[key]) continue
      this.left[key] -= dt
      if (this.left[key] > 0) continue
      change ??= {}
      if (key === 'season') {
        season = year[(year.indexOf(season) + 1) % year.length]
        change.season = season
      }
      if (key === 'weather') {
        // Winter can alternate flurries and showers. Clear spells separate other showers.
        if (season === 'winter') {
          const roll = this.random()
          change.weather =
            weather === 'sunny'
              ? roll < 0.85
                ? 'snow'
                : 'rain'
              : roll < 0.72
                ? 'sunny'
                : weather === 'snow'
                  ? 'rain'
                  : 'snow'
        } else change.weather = weather === 'sunny' ? 'rain' : 'sunny'
      }
      if (key === 'mode') {
        mode = (mode + 1) % 3
        change.mode = mode
      }
      this.reset(key, mode)
    }
    return change
  }
  // Manual snow stays until the player releases the weather control.
  reconcile(season, weather) {
    return this.auto.weather && season !== 'winter' && weather === 'snow' ? 'sunny' : weather
  }
}

// Three independent smoothsteps keep an interrupted blend continuous and allow
// a short manual adjustment without accelerating a different, ongoing transition.
const tracks = { season: year, weather: ['sunny', 'rain', 'snow'], mode: ['day', 'dusk', 'night'] }
export class SkyBlend {
  value = {}
  tracks = []
  set({ season, weather }, mode, now, seconds = 0) {
    this.sample(now)
    for (const [key, target] of [
      ['season', season],
      ['weather', weather],
      ['mode', tracks.mode[mode]],
    ]) {
      const names = tracks[key]
      if (seconds && this[key] === target) continue
      this.tracks = this.tracks.filter((f) => f.names !== names)
      if (seconds && this[key] != null) {
        this.tracks.push({ names, target, from: { ...this.value }, start: now, seconds })
      } else for (const name of names) this.value[name] = Number(name === target)
      this[key] = target
    }
    return this.value
  }
  sample(now) {
    for (let i = this.tracks.length - 1; i >= 0; i--) {
      const { names, target, from, start, seconds } = this.tracks[i]
      const t = Math.max(0, Math.min(1, (now - start) / seconds)),
        a = t * t * (3 - 2 * t)
      for (const n of names) this.value[n] = from[n] * (1 - a) + (n === target ? a : 0)
      if (t === 1) this.tracks.splice(i, 1)
    }
    return this.value
  }
  get active() {
    return this.tracks.length > 0
  }
}
