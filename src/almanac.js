import { dateLabel, dayIndex, quarters } from './phenology.js'
import { species, visitors } from './birds.js'
import { hours } from './climate.js'
import { el, stamp } from './ui.js'

const hourArt = ['sun', 'dusk', 'moon']
const columns = [
  ['season', '季节', 'climateToggle', { spring: '春日', summer: '盛夏', autumn: '金秋', winter: '寒冬' }],
  ['weather', '天气', 'weatherToggle', { sunny: '晴空', rain: '细雨', snow: '落雪' }],
  ['mode', '时辰', 'sun', hours],
]
export function openAlmanac(open, focus = 'season') {
  const panel = el('climatePanel')
  panel.hidden = !open
  panel.dataset.focus = focus
  for (const [what, , id] of columns) {
    const active = open && focus === what
    el(id).setAttribute('aria-expanded', String(active))
    el('sky-' + what).classList.toggle('active', active)
  }
  if (open) panel.scrollTop = 0
}
export function showFlowerDate(season, day) {
  const range = el('flowerDate')
  const [first, length] = quarters[season]
  const d = dayIndex(day)
  const label = dateLabel(d)
  if (range.getAttribute('aria-valuetext') === label) return
  range.max = length - 1
  range.value = (d - first + 365) % 365
  range.setAttribute('aria-valuetext', label)
  range.style.setProperty('--progress', (100 * range.valueAsNumber) / (length - 1) + '%')
  el('flowerLabel').textContent = label
  el('firstDay').textContent = dateLabel(first)
  el('lastDay').textContent = dateLabel((first + length - 1) % 365)
}
export function almanac(choose, watch) {
  const panel = el('climatePanel')
  for (const [what, title, , items] of columns) {
    const column = document.createElement('div')
    column.className = 'skyColumn'
    column.id = 'sky-' + what
    column.setAttribute('role', 'group')
    column.setAttribute('aria-label', title)
    column.innerHTML = '<b>' + title + '</b>'
    const auto = document.createElement('button')
    auto.dataset.auto = what
    auto.innerHTML = stamp('cycle') + '自动'
    auto.onclick = () => choose(what, null)
    column.append(auto)
    for (const [key, name] of Object.entries(items)) {
      const button = document.createElement('button')
      button.dataset[what] = key
      button.innerHTML = stamp(what === 'mode' ? hourArt[key] : key) + name
      button.onclick = () => choose(what, key)
      column.append(button)
    }
    panel.append(column)
  }
  const dates = document.createElement('label')
  dates.id = 'flowerCalendar'
  dates.htmlFor = 'flowerDate'
  dates.innerHTML =
    '<span><b>花历</b><strong id="flowerLabel"></strong><small>拖动固定日期</small></span><span><small id="firstDay"></small><input type="range" step="1" min="0" id="flowerDate" aria-label="本季花历"><small id="lastDay"></small></span>'
  dates.querySelector('input').oninput = (e) => choose('flowerDay', e.target.valueAsNumber)
  panel.append(dates)
  const birdsRow = document.createElement('div')
  birdsRow.id = 'birdList'
  birdsRow.className = 'skyRow'
  birdsRow.innerHTML = '<b>观鸟</b>'
  panel.append(birdsRow)
  const reset = document.createElement('button')
  reset.id = 'flowAll'
  reset.onclick = () => choose('all', null)
  panel.insertBefore(reset, birdsRow)
  let lastBirds
  return (climate, mode, auto) => {
    const { season, weather } = climate
    Object.assign(document.body.dataset, { season, weather, time: mode })
    for (const [what, title, id, items] of columns) {
      const bar = el(id),
        column = el('sky-' + what)
      const key = what === 'mode' ? String(mode) : climate[what]
      const status = auto[what] ? '自动' : '固定'
      const label = title + ' · ' + items[key] + ' · ' + status
      if (bar.getAttribute('aria-label') === label) continue
      bar.setAttribute('aria-label', label)
      bar.title = label + (what === 'mode' ? '　按 T 切换时辰' : '　按 C 展开时令')
      bar.dataset.flow = String(auto[what])
      bar.innerHTML =
        stamp(what === 'mode' ? hourArt[mode] : key) +
        '<span><small>' +
        title +
        '<i>' +
        status +
        '</i></small><strong>' +
        items[key] +
        '</strong></span>'
      column.querySelector('[data-auto]').setAttribute('aria-pressed', String(auto[what]))
      for (const b of column.querySelectorAll('[data-' + what + ']')) {
        const current = b.dataset[what] === key
        b.setAttribute('aria-pressed', String(!auto[what] && current))
        b.setAttribute('aria-current', String(current))
      }
    }
    reset.disabled = auto.mode && auto.season && auto.weather
    reset.textContent = reset.disabled ? '四时流转 · 点选即可固定' : '全部恢复自动'
    const counts = visitors(climate)
    const birds = Object.keys(counts).filter((k) => counts[k] && (mode !== 2 || k === 'magpie'))
    if (lastBirds === birds.join()) return
    lastBirds = birds.join()
    const list = el('birdList')
    list.replaceChildren(list.firstElementChild)
    for (const type of birds) {
      const b = document.createElement('button'),
        index = Object.keys(species).indexOf(type)
      b.dataset.bird = type
      b.title = '随行 · ' + species[type].name
      b.innerHTML =
        '<span style="background-position:' + (index * 100) / 6 + '% 50%"></span>' + species[type].name
      b.onclick = () => watch(type)
      list.append(b)
    }
  }
}
