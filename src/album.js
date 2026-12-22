import { cityName, regionName, bounds, crossings, hasRiver, grade, land, peak, plots, pools } from './land.js'
import { id, stats, zAt, plant } from './world.js'
import { styleName } from './neighbourhoods.js'
import { icon, lookCell } from './icons.js'
import { onLand } from './chooser.js'
import { form } from './looks.js'
import { climateFor, seasons, skies, hours } from './climate.js'
import { archiveNote, historyLimit } from './archive.js'
import { slot } from './capitals.js'
import { exportTown, fileLimit, readTownFile } from './townFile.js'

// Re-draw a small illustrated plan from saved plots. No screen capture,
// second WebGL context, or additional images in the player's save.
function vignette(canvas, data, images) {
  const c = canvas.getContext('2d')
  const r = bounds.r,
    step = canvas.width / (2 * r + 5),
    wet = hasRiver()
  const { season } = climateFor(land.kind, data.climate)
  const colors = {
    spring: ['#dbd6a6', '#adc488'],
    summer: ['#c2ce91', '#83a681'],
    autumn: ['#ebca86', '#bf9f61'],
    winter: ['#f3edda', '#bbccca'],
  }[season]
  c.translate(canvas.width / 2, canvas.height * 0.55)
  c.scale(step, step)
  const y = (x, z) => zAt(x, z) * 0.455
  const path = (points, color, width) => {
    c.beginPath()
    for (const p of points) c.lineTo(...p)
    c.strokeStyle = color
    c.lineWidth = width
    c.stroke()
  }
  const bank = (z) =>
    Array.from({ length: 4 * r + 13 }, (_, i) => {
      const x = i * 0.5 - r - 3
      return [x, y(x, z)]
    })
  const shade = c.createLinearGradient(0, -r * 0.52, 0, r * 0.55)
  shade.addColorStop(0, colors[1])
  shade.addColorStop(0.57, colors[0])
  shade.addColorStop(1, colors[1])
  c.fillStyle = shade
  c.fillRect(-r - 3, -r - 3, 2 * r + 6, 2 * r + 6)
  if (wet) {
    c.beginPath()
    for (const p of [...bank(-1.57), ...bank(1.57).reverse()]) c.lineTo(...p)
    c.fillStyle = '#619299'
    c.fill()
    for (const z of [-1.28, -0.6, 0.55, 1.26]) path(bank(z), '#b8d7c8', 0.034)
  }
  for (const s of [-1, 1]) {
    path(bank(s * 2), '#887d5c', 0.48)
    path(bank(s * 2), '#dec69b', 0.4)
  }
  for (const { x, slant } of crossings) {
    const pts = Array.from({ length: 21 }, (_, i) => {
      const u = i / 10 - 1,
        a = x + u * slant
      return [a, y(a, 2 * u) - 0.27 * Math.cos((Math.PI * u) / 2)]
    })
    path(pts, wet ? '#743a28' : '#937d53', 0.87)
    path(pts, '#deb582', 0.63)
    if (wet) path(pts, '#ffeda6', 0.072)
  }
  for (const { x, r } of pools) {
    c.fillStyle = '#609696'
    c.fillRect(x - 0.51, y(x, r) - 0.253, 1.02, 0.51)
  }
  const items = data.plots.slice()
  for (const { x, r } of plots) {
    if (peak(x, r)) items.push({ x, r, t: 'peak' })
    else if (grade(x, r) > 0) {
      c.fillStyle = '#849567'
      c.fillRect(x - 0.5, y(x, r) - grade(x, r) * 0.21 - 0.23, 1, 0.46)
    }
  }
  items.sort((a, b) => a.r - b.r || a.x - b.x)
  for (const p of items) {
    const { x, r, t } = p
    const mountain = t === 'peak'
    const z = y(x, r) - grade(x, r) * 0.21
    if (t === 'lane') {
      c.fillStyle = '#a58965'
      c.fillRect(x - 0.55, z - 0.29, 1.1, 0.58)
      continue
    }
    const type = mountain ? 'rock' : t
    const look = mountain ? 0 : form(p)
    const k = type + ':' + lookCell(type, look)
    if (!images.has(k)) images.set(k, icon(type, look))
    const w = t === 'palace' ? 3.6 : mountain ? 2.1 : plant(t) ? 1.18 : 1.65
    const h = w * 0.74 + (p.level || 1) * 0.13
    c.drawImage(images.get(k), x - w * 0.5, z - h + 0.28, w, h)
  }
}

function dateLabel(timestamp) {
  const d = new Date(timestamp)
  if (!timestamp || !Number.isFinite(+d)) return '早期存档'
  const pad = (n) => String(n).padStart(2, '0')
  return (
    d.getFullYear() +
    '年' +
    (d.getMonth() + 1) +
    '月' +
    d.getDate() +
    '日 ' +
    pad(d.getHours()) +
    ':' +
    pad(d.getMinutes())
  )
}
function makeScene() {
  const scene = document.createElement('canvas')
  scene.width = 640
  scene.height = 300
  scene.setAttribute('aria-hidden', 'true')
  return scene
}
function townMeta(spec) {
  return [
    cityName(spec) !== regionName(spec) ? regionName(spec) : '',
    hasRiver(spec) ? '有河' : '陆地',
    styleName(spec),
  ]
    .filter(Boolean)
    .join(' · ')
}
export function album(c, entries, enter, back, { canSave, stale, backup, importTown, liveCards, removeTowns }) {
  const images = new Map()
  const intro = document.createElement('p')
  intro.className = 'albumIntro'
  intro.textContent = canSave
    ? '这里收录各地的最新进度和最近被替换的 ' + historyLimit + ' 座小城。点选画幅查看。'
    : '本局暂时无法保存，仍可查看能读取的旧城。'
  if (stale) intro.textContent = '其他页面已有新进度。本页的后续改动另存为副本。请先载入最新进度。'
  const tools = document.createElement('div')
  tools.className = 'albumFiles'
  tools.innerHTML =
    '<button id="townExport">导出本城</button><button id="townImport">导入城图</button>' +
    '<button id="townBackup">导入前备份</button><button id="townReload">载入最新进度</button>' +
    '<button id="townManage">批量选择</button><input hidden type="file" accept=".json,application/json">'
  const [send, receive, recover, reload, manage] = tools.querySelectorAll('button')
  const file = tools.querySelector('input')
  const status = document.createElement('p')
  status.className = 'albumStatus'
  status.setAttribute('role', 'status')
  reload.hidden = !stale
  reload.onclick = () => location.reload()
  send.onclick = async () => {
    send.disabled = true
    try {
      status.textContent = (await exportTown(entries[0])) ? '已提交导出，请妥善保管小城文件。' : ''
    } catch {
      status.textContent = '未能导出小城，请检查文件位置和可用空间。'
    } finally {
      send.disabled = false
    }
  }
  recover.hidden = !backup || !canSave || stale
  recover.onclick = () => preview(backup, '恢复备份')
  receive.hidden = !canSave || stale
  receive.onclick = () => file.click()
  file.onchange = async () => {
    const selected = file.files[0]
    if (!selected) return
    file.value = ''
    if (selected.size > fileLimit) {
      status.textContent = '小城文件须小于 1 MB。'
      return
    }
    receive.disabled = true
    try {
      const data = readTownFile(await selected.text())
      if (grid.isConnected && dialog.open && !tools.hidden) preview(data, '确认导入')
    } catch (error) {
      status.textContent = error.message || '文件读取失败，原城已保留。'
    } finally {
      receive.disabled = false
    }
  }
  const grid = document.createElement('div')
  grid.className = 'townGrid'
  const cards = new Map()
  const selection = new Set()
  const batch = document.createElement('div')
  batch.className = 'albumBatch'
  batch.hidden = true
  batch.innerHTML =
    '<button id="townAll">全选</button><span role="status"></span>' +
    '<button id="townCancel">取消</button><button id="townDelete">删除</button>'
  const [all, cancel, remove] = batch.querySelectorAll('button')
  const count = batch.querySelector('span')
  const review = document.createElement('div')
  review.className = 'townDetail albumConfirm'
  review.hidden = true
  review.innerHTML =
    '<h3></h3><ul></ul><p></p><p role="alert"></p>' +
    '<div><button id="townReturn">返回选择</button><button id="townConfirm">确认删除</button></div>'
  const [revise, confirm] = review.querySelectorAll('button')
  const [warning, error] = review.querySelectorAll('p')
  const list = review.querySelector('ul')
  let scroll = 0
  // Render just the visible spread, plus a little ahead of the scroll.
  // Keeping fixed canvas dimensions avoids shifting the scroll position.
  const dialog = c.parentElement
  const draw = new Map()
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) if (entry.isIntersecting) draw.get(entry.target)?.()
    },
    { root: dialog, rootMargin: '100px 0px' },
  )
  function dispose(event) {
    // A fast switch from the city chooser can deliver the old dialog's
    // queued close event after the new album has already opened.
    if (event?.type === 'close' && dialog.open && grid.isConnected) return
    observer.disconnect()
    draw.clear()
    grid.replaceChildren()
    dialog.removeEventListener('cancel', escape)
    dialog.removeEventListener('close', dispose)
  }
  dialog.addEventListener('close', dispose)
  dialog.addEventListener('cancel', escape)
  const settings = document.createElement('button')
  settings.className = 'albumBack'
  settings.textContent = '返回设置'
  settings.onclick = () => {
    dispose()
    back()
  }
  c.append(settings, intro, tools, batch, status, grid, review)
  manage.hidden = !canSave || stale
  manage.disabled = entries.length < 2
  manage.onclick = () => choosing(true)
  cancel.onclick = () => choosing(false)
  all.onclick = () => {
    if (selection.size === cards.size) selection.clear()
    else for (const data of cards.keys()) selection.add(data)
    refresh()
  }
  for (const [i, data] of entries.entries()) {
    const spec = data.land
    const card = document.createElement('button')
    card.className = 'townCard'
    const scene = makeScene()
    draw.set(card, () => {
      onLand(spec, () => vignette(scene, data, images))
      observer.unobserve(card)
      draw.delete(card)
    })
    const date = dateLabel(data.savedAt)
    card.innerHTML = '<b></b><span></span><small></small>'
    card.querySelector('b').textContent = cityName(spec)
    card.querySelector('span').textContent = townMeta(spec)
    const kind = data.branch ? '副本 · ' : liveCards.has(data) ? '最新 · ' : ''
    card.querySelector('small').textContent = kind + date
    card.prepend(scene)
    if (i === 0) card.setAttribute('aria-current', 'true')
    else cards.set(data, card)
    card.onclick = () => {
      if (!batch.hidden) {
        if (!selection.delete(data)) selection.add(data)
        refresh()
        return
      }
      draw.get(card)?.()
      preview(data, null, i, card, scene)
    }
    grid.append(card)
    observer.observe(card)
  }

  function refresh() {
    for (const [data, card] of cards) {
      if (batch.hidden) card.removeAttribute('aria-pressed')
      else card.setAttribute('aria-pressed', String(selection.has(data)))
    }
    all.textContent = selection.size === cards.size ? '取消全选' : '全选'
    count.textContent = '已选 ' + selection.size + ' 条'
    remove.disabled = !selection.size
  }
  function choosing(active) {
    selection.clear()
    status.textContent = ''
    grid.hidden = false
    grid.firstElementChild.disabled = active
    intro.hidden = tools.hidden = active
    review.hidden = true
    batch.hidden = !active
    manage.disabled = !cards.size
    refresh()
    dialog.scrollTop = 0
    const target = active ? all : manage.disabled ? settings : manage
    target.focus({ preventScroll: true })
  }
  function escape(event) {
    if (review.hidden && batch.hidden) return
    event.preventDefault()
    if (!review.hidden) revise.click()
    else choosing(false)
  }
  remove.onclick = () => {
    scroll = dialog.scrollTop
    review.querySelector('h3').textContent = '删除选中的 ' + selection.size + ' 条营造记录？'
    list.replaceChildren()
    let live = 0
    for (const data of selection) {
      const item = document.createElement('li')
      const label = document.createElement('span')
      const date = document.createElement('small')
      label.textContent = cityName(data.land)
      if (liveCards.has(data)) live++
      date.textContent = cards.get(data).querySelector('small').textContent
      item.append(label, date)
      list.append(item)
    }
    warning.textContent =
      (live ? '含 ' + live + ' 条其他小城的最新进度。' : '') +
      '删除后无法恢复。当前小城和导入前备份会保留。'
    error.textContent = ''
    batch.hidden = grid.hidden = true
    review.hidden = false
    dialog.scrollTop = list.scrollTop = 0
    revise.focus({ preventScroll: true })
  }
  revise.onclick = () => {
    review.hidden = true
    batch.hidden = grid.hidden = false
    dialog.scrollTop = scroll
    remove.focus({ preventScroll: true })
  }
  confirm.onclick = () => {
    if (review.hidden || !selection.size) return
    let removed
    try {
      removed = removeTowns([...selection])
    } catch (err) {
      error.textContent = err.message
      return
    }
    for (const data of selection) {
      const card = cards.get(data)
      observer.unobserve(card)
      draw.delete(card)
      card.remove()
      cards.delete(data)
    }
    choosing(false)
    status.textContent = '已删除 ' + removed + ' 条营造记录。'
  }

  function preview(data, action, index, card, scene) {
    const spec = data.land
    const current = index === 0
    if (!scene) {
      scene = makeScene()
      onLand(spec, () => vignette(scene, data, images))
    }
    const { people, count } = onLand(spec, () =>
      stats(Object.fromEntries(data.plots.map((p) => [id(p.x, p.r), p]))),
    )
    const detail = document.createElement('div')
    detail.className = 'townDetail'
    const { season, weather } = climateFor(spec.kind, data.climate)
    detail.innerHTML =
      '<h3></h3><p></p><p></p><div><button>返回旧册</button><button class="enterTown"></button></div>'
    detail.prepend(scene)
    detail.querySelector('h3').textContent = cityName(spec) + ' · ' + townMeta(spec)
    const [population, time] = detail.querySelectorAll('p')
    population.textContent =
      people +
      ' 位居民　' +
      count +
      ' 座屋舍　' +
      seasons[season] +
      ' · ' +
      skies[weather] +
      ' · ' +
      hours[data.mode ?? 0]
    let hint = '当前小城仍保留在营造历史。'
    if (action) hint = '将载入「' + regionName(spec) + '」，原进度会先备份。'
    else if (current) hint = '当前小城'
    else if (stale) hint = '请先载入最新进度。'
    else if (slot(entries[0].land) === slot(spec)) hint = archiveNote(entries[0])
    time.textContent = dateLabel(data.savedAt) + '　' + hint
    const [cancel, open] = detail.querySelectorAll('button')
    open.textContent = action || '继续营造'
    open.disabled = !!stale && !current
    const y = dialog.scrollTop
    grid.hidden = intro.hidden = tools.hidden = status.hidden = true
    status.textContent = ''
    c.append(detail)
    dialog.scrollTop = 0
    cancel.onclick = () => {
      card?.prepend(scene)
      detail.remove()
      grid.hidden = intro.hidden = tools.hidden = status.hidden = false
      const previous = card ?? (action === '恢复备份' ? recover : receive)
      previous.focus({ preventScroll: true })
      dialog.scrollTop = y
    }
    open.onclick = () => {
      if (!action) return enter(current ? null : data)
      const error = importTown(data)
      if (error) time.textContent = error
    }
    cancel.focus({ preventScroll: true })
  }
}
