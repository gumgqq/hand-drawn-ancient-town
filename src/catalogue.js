import { categories, sections } from './districts.js'
import { inSeason, habitatHint } from './habitat.js'
import { regionName } from './land.js'
import { icon } from './icons.js'
import { types } from './world.js'

// Build thumbnails once. Keep the shelves in reading order so keyboard
// navigation follows the visible rows after a biome change.
export function setupCatalogue(options, select) {
  const tabs = document.createElement('div')
  tabs.id = 'tabs'
  const caption = document.createElement('small')
  caption.className = 'habitat'
  options.append(tabs, caption)

  const shelves = []
  for (const [label, items] of Object.entries(categories)) {
    const tab = document.createElement('button')
    tab.textContent = label
    tabs.append(tab)

    for (const [name, entries] of Object.entries(sections[label] ?? { '': items })) {
      let container = options
      if (name) {
        container = document.createElement('div')
        container.className = 'plotGroup'
        container.setAttribute('role', 'group')
        container.setAttribute('aria-label', name)
        const title = document.createElement('span')
        title.textContent = name
        title.setAttribute('aria-hidden', 'true')
        container.append(title)
        options.append(container)
      }
      const buttons = entries.map((t) => {
        const b = document.createElement('button')
        b.dataset.type = t
        b.append(icon(t, 0), types[t][0])
        b.onclick = () => select(t)
        container.append(b)
        return b
      })
      shelves.push({ tab, container, buttons })
    }

    tab.onclick = () => {
      for (const b of tabs.children) b.setAttribute('aria-pressed', String(b === tab))
      let total = 0
      for (const shelf of shelves) {
        const { container, buttons } = shelf
        let visible = 0
        for (const b of buttons) {
          const t = b.dataset.type
          b.hidden = shelf.tab !== tab || !inSeason(t)
          if (!b.hidden) {
            b.title = habitatHint(t)
            visible++
          }
        }
        if (container !== options) {
          container.hidden = !visible
          container.style.setProperty('--items', Math.max(visible, 1))
        }
        total += visible
      }
      caption.hidden = !sections[label]
      const region = regionName()
      caption.textContent =
        region + ' · ' + (label === '花木' ? '适生花木 ' + total + ' 种' : '可选 ' + total + ' 项')
      options.scrollTop = 0
    }
  }
  tabs.firstElementChild.click()
}
