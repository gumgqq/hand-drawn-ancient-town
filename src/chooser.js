import { mapSize, liveMap } from './mapIdentity.js'
import { archiveNote } from './archive.js'
import { capitals, capitalSpec, slot, featured, enlargement } from './capitals.js'
import { newSeed, styles, rollStyle } from './neighbourhoods.js'
import {
  biomes,
  chooseWater,
  hasRiver,
  waterside,
  land,
  dimensions,
  cityName,
  regionName,
  configure,
  CAPITAL,
  CLIFF,
  PORT,
  SNOW,
  AUTUMN,
  MARSH,
} from './land.js'
import { el, stamp } from './ui.js'
import { town, capacity } from './world.js'
const side = dimensions(mapSize).count
export const gridSize = side + ' × ' + side
export const nameField = `<label class="cityNameField">城名<input id="cityName" maxlength="32" autocomplete="off" aria-label="城名" type="text" spellcheck="false"></label>`
export function onLand(spec, fn) {
  const old = land
  try {
    configure(spec)
    return fn()
  } finally {
    configure(old)
  }
}
function heading(history) {
  return `<div class="riverTitle"><h2>营造河山</h2>
    <div class="cityModes" role="group" aria-label="营造方式">
      <button id="freeCity" aria-label="自由营造" aria-pressed="${!history}">自由营造</button>
      <button id="songCities" aria-label="历史名城" aria-pressed="${history}">历史名城</button>
    </div></div>`
}
const actions = `<div id="sceneActions"><span id="parcelCount" aria-live="polite"></span><button id="resume"></button><button id="create"></button></div>`

export function chooseScene(c, read, apply, visit, historical = !!land.city, pages = new Map()) {
  const toggle = (mode) => {
    c.closest('dialog').scrollTop = 0
    pages.set(historical, [...c.children])
    if (pages.has(mode)) c.replaceChildren(...pages.get(mode))
    else chooseScene(c, read, apply, visit, mode, pages)
    el(mode ? 'songCities' : 'freeCity').focus({ preventScroll: true })
  }
  if (historical) return chooseCapital(c, read, apply, visit, () => toggle(false))
  const current = mapSize
  let terrain = { ...land, size: current },
    kept = true,
    style = rollStyle(land.kind, land.style),
    citySeed = newSeed(land.citySeed)
  c.innerHTML =
    heading(false) +
    `<div class="landGrid">
    <section class="landscapeList">
      <div class="sectionBar"><h3>山水地貌</h3>
        <button id="keepLand" aria-pressed="true">沿用当前地图</button>
        <button class="randomLand">${stamp('dice')}随机地图</button>
      </div>
      <div class="sceneCards" role="group" aria-label="选择地貌"></div>
      <div class="waterLine">
        <div id="hydro" role="group" aria-label="水系"><button data-water="inland">陆地</button><button data-water="river">河流</button></div>
        <small id="waterTip"></small>
      </div>
    </section>
    <section class="settlement">
      <div class="sectionBar"><h3>街坊布局</h3><button id="randomTown">${stamp('dice')}随机小城</button></div>
      <div id="styleChoices" role="group" aria-label="小城样式"></div>
      <div id="planTip" aria-live="polite"></div>
      <label class="blank"><input type="checkbox" id="blank">从空地起建</label>
    </section>
  </div>
  <div id="landSetup">${nameField}<small id="currentName"></small></div>` +
    actions
  el('songCities').onclick = () => toggle(true)
  el('keepLand').hidden = !!land.city
  el('currentName').textContent = '当前城池 · ' + cityName(land)
  const input = el('cityName')
  input.value = land.city ? '' : land.name || ''
  let touched = false
  input.oninput = () => {
    touched = true
  }
  const cards = c.querySelector('.sceneCards')
  function refresh() {
    const { kind: n } = terrain
    input.placeholder = regionName(terrain)
    const wet = hasRiver(terrain)
    if (!wet && style === 'wharf') style = 'market'
    const dry = c.querySelector('[data-water=inland]')
    dry.disabled = waterside(n)
    el('waterTip').textContent = dry.disabled
      ? '此地保留水系与桥梁'
      : wet
        ? '河流穿城，随地势架桥'
        : '无河流，可建地块更多'
    dry.title = dry.disabled ? '水乡、海港和湿地保留水系' : '生成无河陆地'
    for (const button of el('hydro').children)
      button.setAttribute('aria-pressed', String((button.dataset.water === 'river') === wet))
    const empty = el('blank').checked
    const spec = { ...terrain, citySeed, style: empty ? null : style }
    const count = onLand(spec, capacity)
    for (const card of cards.children) card.setAttribute('aria-pressed', String(card.dataset.kind == n))
    for (const btn of el('styleChoices').children)
      btn.setAttribute('aria-pressed', String(!empty && btn.dataset.style === style))
    el('keepLand').setAttribute('aria-pressed', String(kept))
    for (const btn of el('styleChoices').children)
      btn.disabled = empty || (btn.dataset.style === 'wharf' && !wet)
    el('planTip').textContent = empty
      ? '保留地形与主街，可稍后按 G 随机生成小城。'
      : styles[style][1] + '。再点可重排。'
    el('parcelCount').textContent =
      (kept ? '当前地图' : biomes[n][0]) +
      (wet ? ' · 有河' : ' · 陆地') +
      ' · ' +
      gridSize +
      ' · 可建 ' +
      count +
      ' 格'
    el('create').textContent = empty ? '创建空地' : '一键成城'
    const saved = read(n)
    el('resume').hidden = !saved || n === slot(land)
    if (saved) {
      el('resume').textContent = '继续旧城'
      el('resume').title = cityName(saved.land)
      el('resume').onclick = () => apply(saved.land, saved.plots, false, saved)
    }
    el('create').onclick = () => {
      const start = () => {
        const lots = empty ? [] : onLand(spec, () => Object.values(town(citySeed, style)))
        apply(liveMap(spec, input.value), lots, !empty)
      }
      if (!saved || (kept && !saved.plots.length)) return start()
      const note = document.createElement('div')
      note.className = 'replaceNote'
      note.innerHTML =
        '<h2>重新营造' +
        biomes[n][0] +
        '？</h2><p>' +
        (kept ? '山水与地形保持原样，现有建筑、道路和花木将被替换。' : '新地图和布局会替换这片地貌的存档。') +
        archiveNote(saved) +
        '其他地貌和风物志保留。</p><div><button>返回</button><button>重新营造</button></div>'
      const children = [...c.children]
      c.replaceChildren(note)
      note.querySelector('button').onclick = () => {
        c.replaceChildren(...children)
      }
      note.querySelector('button:last-child').onclick = start
    }
  }
  function choose(n) {
    kept = false
    if (!touched) input.value = ''
    const seed = newSeed(terrain.seed)
    terrain = { kind: n, seed, hydro: chooseWater(n, seed), size: terrain.size, wild: true }
    refresh()
  }
  for (const btn of el('hydro').children)
    btn.onclick = () => {
      const hydro = btn.dataset.water
      if (hasRiver(terrain) === (hydro === 'river')) return
      terrain = { ...terrain, seed: terrain.seed || newSeed(0), hydro, wild: true }
      delete terrain.terrain
      delete terrain.ridgeBase
      kept = false
      refresh()
    }
  el('keepLand').onclick = () => {
    terrain = { ...land, size: current }
    if (!touched) input.value = land.name || ''
    kept = true
    refresh()
  }
  c.querySelector('.randomLand').onclick = () =>
    choose((terrain.kind + 1 + Math.floor(Math.random() * (biomes.length - 1))) % biomes.length)
  const restyle = (next) => {
    style = next
    citySeed = newSeed(citySeed)
    el('blank').checked = false
    refresh()
  }
  for (const [key, [name, description]] of Object.entries(styles)) {
    const btn = document.createElement('button')
    btn.dataset.style = key
    btn.textContent = name
    btn.title = description + ' · 再点重排'
    btn.onclick = () => restyle(key)
    el('styleChoices').append(btn)
  }
  el('randomTown').onclick = () => restyle(rollStyle(terrain.kind, style, Math.random, hasRiver(terrain)))
  for (const i of [AUTUMN, SNOW, MARSH, CAPITAL, CLIFF, PORT, 0, 1, 2, 3]) {
    const card = document.createElement('button')
    card.dataset.kind = i
    card.title = biomes[i][1]
    card.innerHTML =
      '<img alt="" src="./assets/scene-' +
      i +
      '.jpg"><span>' +
      biomes[i][0] +
      '</span><small>' +
      [
        '虹桥商街',
        '松岭佛塔',
        '沙洲水榭',
        '梯田竹篱',
        '宫墙御街',
        '云栈山寺',
        '船坞鱼市',
        '古柏梅林',
        '层岩红叶',
        '芦苇水网',
      ][i] +
      '</small>'
    card.onclick = () => choose(i)
    cards.append(card)
  }
  el('blank').onchange = refresh
  if (land.city) {
    kept = false
    choose(land.kind)
  } else refresh()
}

function chooseCapital(c, read, apply, visit, back) {
  let selected = featured.includes(land.city) ? land.city : 'linan'
  const drafts = new Map()
  c.innerHTML =
    heading(true) +
    `<div id="capitals" role="group" aria-label="选择名城"></div>
    <section id="cityRecord" aria-live="polite"></section>
    <div id="landSetup">${nameField}<small>${gridSize} 格 · 各城独立存档</small></div>` +
    actions
  el('freeCity').onclick = back
  for (const city of featured) {
    const info = capitals[city]
    const button = document.createElement('button')
    button.dataset.city = city
    button.innerHTML = `<small>${info.title}</small><img alt="" src="./assets/song-${city}.png"><strong>${info.name}</strong><small>${info.theme}</small>`
    button.onclick = () => {
      if (selected !== city) {
        drafts.set(selected, el('cityName').value)
        selected = city
        refresh()
      }
    }
    el('capitals').append(button)
  }
  function refresh() {
    const info = capitals[selected],
      current = selected === land.city
    const saved = read(slot({ city: selected }))
    const input = el('cityName')
    input.placeholder = info.name
    input.value = drafts.get(selected) ?? saved?.land.name ?? ''
    const spec = capitalSpec(selected)
    const touring = current
    for (const b of el('capitals').children)
      b.setAttribute('aria-pressed', String(b.dataset.city === selected))
    const record = el('cityRecord')
    record.innerHTML = `<p><b>${info.place}</b>${info.lead}</p><div></div><small></small>`
    const tip = record.querySelector('small')
    tip.textContent = touring
      ? '点选名胜移步近观，已拆的古迹可原址复建。'
      : '点选名胜读小记，入城后可移步近观。'
    if (touring && selected === 'linan' && land.geography) {
      const tide = document.createElement('button')
      tide.id = 'watchTide'
      tide.textContent = '钱塘观潮'
      tide.onclick = () => visit('qiantang')
      tip.append(tide)
    }
    for (const [key, [name, t, note]] of Object.entries(info.sites)) {
      const b = document.createElement('button')
      const built = touring && saved.plots.find((p) => p.landmark === key)
      const restore = touring && !['bridge', 'causeway', 'scenery'].includes(t) && !built
      b.dataset.site = key
      b.title = note
      b.textContent = (restore ? '复建 · ' : '') + name
      b.onclick = () => {
        if (touring) return visit(key, restore ? 'restore' : 'visit')
        tip.textContent = note
        for (const other of b.parentElement.children) other.setAttribute('aria-pressed', String(other === b))
      }
      record.querySelector('div').append(b)
      const plan = enlargement(key)
      if (built && plan && !built[plan]) {
        const grow = document.createElement('button')
        grow.dataset.expand = key
        grow.textContent = '扩建' + name
        grow.onclick = () => visit(key, 'expand')
        tip.append(grow)
      }
    }
    el('parcelCount').textContent = saved ? '已存 · ' + cityName(saved.land) : info.name + ' · ' + info.theme
    el('resume').hidden = !saved
    el('resume').textContent = current ? '返回城中' : '继续游城'
    el('resume').onclick = current
      ? () => c.closest('dialog').close()
      : () => apply(saved.land, saved.plots, false, saved)
    el('create').textContent = saved ? '重新营造' : '营造' + info.name
    el('create').onclick = () => {
      const start = () =>
        apply(
          liveMap(spec, input.value),
          onLand(spec, () => Object.values(town())),
          true,
        )
      if (!saved) return start()
      const note = document.createElement('div')
      note.className = 'replaceNote'
      note.innerHTML = `<h2>重新营造${info.name}？</h2><p>将按${gridSize} 格重建，替换本城的自定义布局。${archiveNote(saved)}其他府城和自由地图保留。</p><div><button>返回</button><button>重新营造</button></div>`
      const children = [...c.children]
      c.replaceChildren(note)
      note.querySelector('button').onclick = () => c.replaceChildren(...children)
      note.querySelector('button:last-child').onclick = start
    }
  }
  refresh()
}
