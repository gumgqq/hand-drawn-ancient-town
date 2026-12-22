import { brushes } from './earthworks.js'
import { el, stamp } from './ui.js'

// Tiny views of the same grass, ochre banks and blue-green peaks as the map.
function tile(type) {
  const high = type === 'raise'
  const hill = type === 'ridge' || type === 'restore'
  const water = type === 'lake'
  const top = water ? '#77b0ac' : '#aab574'
  const move = high ? -4 : type === 'lower' ? 4 : 0
  const arrow = high || type === 'lower'
  return (
    '<svg viewBox="0 0 60 52" aria-hidden="true" stroke="#65543a" stroke-width="1.1" stroke-linejoin="round">' +
    '<g transform="translate(0 ' +
    move +
    ')"><path fill="#bd925f" d="M4 31 29 43 56 30 56 36 29 49 4 37Z"/>' +
    '<path fill="#876247" d="M29 43 29 49 56 36 56 30Z"/>' +
    '<path fill="' +
    top +
    '" d="M4 31 29 43 56 30 31 19Z"/>' +
    (water
      ? '<path fill="#96ac73" d="M4 31 31 19 43 24Q27 23 25 28T14 32L9 34Z"/><path d="M20 33l9 2 7-1m-6 5 8-2m-9-7 12-1" stroke="#eff4df" fill="none"/>'
      : '<path fill="none" d="M13 30 30 23m-6 14 10 1 10-6" stroke="#e8d197"/>') +
    (hill
      ? '<path fill="#859c7e" d="M12 31 21 13 26 17 35 3 40 16 43 15 51 30 31 37Z"/><path fill="#44645b" d="M35 3 39 21 43 15 51 30 31 37 34 27 29 30Z"/><path fill="#617b73" d="M12 31 21 13 21 25 25 19 29 30 22 34Z"/><path fill="none" stroke="#d9d3a7" d="M30 15 34 8 30 25M17 25 21 17"/>'
      : '') +
    '</g>' +
    (arrow
      ? '<path fill="#bd5137" transform="' +
        (high ? 'translate(0 1)' : 'translate(0 32) scale(1 -1)') +
        '" d="M30 4 19 16 26 15 26 25 34 25 34 15 41 16Z"/>'
      : '') +
    (type === 'level'
      ? '<path stroke="#995438" stroke-width="2.8" d="M14 15h32M19 10l-5 5 5 5m22-10 5 5-5 5" fill="none"/>'
      : '') +
    (type === 'restore'
      ? '<path d="M16 6Q-1 18 15 28L11 19M15 28 5 26" fill="none" stroke="#b54127" stroke-width="3"/>'
      : '') +
    '</svg>'
  )
}
export function setupEarthPanel({ exit, undo, redo, change }) {
  const deck = el('earthPanel')
  const state = { brush: 'raise', width: 1 }
  el('sculpt').innerHTML = tile('ridge')
  for (const [key, label] of Object.entries(brushes)) {
    const button = document.createElement('button')
    button.dataset.brush = key
    button.innerHTML = tile(key) + label
    button.setAttribute('aria-pressed', String(key === state.brush))
    button.onclick = () => {
      state.brush = key
      deck
        .querySelectorAll('[data-brush]')
        .forEach((b) => b.setAttribute('aria-pressed', String(b === button)))
      change(key)
    }
    el('earthBrushes').append(button)
  }
  el('earthWidth').onclick = () => {
    state.width = state.width === 5 ? 1 : state.width + 2
    el('earthWidth').textContent = '笔宽 ' + state.width + ' 格'
  }
  for (const [key, action] of Object.entries({ undo, redo })) {
    const btn = el('earth-' + key)
    btn.innerHTML = stamp(key)
    btn.onclick = action
  }
  el('earthDone').onclick = exit
  return state
}
