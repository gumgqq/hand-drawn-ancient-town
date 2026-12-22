import { el, stamp } from './ui.js'
import { soundLevel } from './strokeSound.js'
import { Music, tracks } from './music.js'

const volumeKey = 'bianhe.music.volume'
function initialLevel() {
  try {
    const value = localStorage.getItem(volumeKey)
    if (value !== null && +value >= 0 && +value <= 1) return +value
  } catch {}
  return 0.48
}

export function townMusic(notice) {
  const music = new Music(refresh, () => notice('乐曲暂时无法播放，请再点一次乐声'), initialLevel())
  function refresh() {
    const { key, enabled, repeat, volume } = music
    const button = el('sound')
    button.classList.toggle('on', enabled)
    button.setAttribute('aria-pressed', enabled)
    button.innerHTML = stamp(enabled ? 'sound' : 'mute')
    button.setAttribute('aria-label', enabled ? '关闭乐声 · ' + tracks[key][0] : '开启乐声')
    soundLevel(enabled && !music.hidden ? volume : 0)
    if (!el('scoreList')) return
    el('playingTitle').textContent = tracks[key][0]
    el('musicToggle').textContent = enabled ? '暂停' : music.current ? '继续' : '播放'
    el('playMode').textContent = repeat ? '单曲循环' : '随景轮播'
    el('playMode').setAttribute('aria-pressed', repeat)
    el('playMode').title = repeat ? '切回随景轮播' : '循环当前曲目'
    el('songVolume').value = Math.round(volume * 100)
    el('volumeLabel').textContent = Math.round(volume * 100) + '%'
    for (const item of el('scoreList').children) item.setAttribute('aria-pressed', item.dataset.key === key)
  }

  function panel(c, back) {
    const area = document.createElement('section')
    area.innerHTML =
      '<button class="scoreBack">返回设置</button>' +
      '<div class="scoreControls">' +
      stamp('sound') +
      '<strong id="playingTitle" aria-live="polite"></strong>' +
      '<button id="musicToggle"></button><button id="nextSong">下一曲</button>' +
      '<label for="songVolume">音量</label><input type="range" id="songVolume" min="0" max="100">' +
      '<output for="songVolume" id="volumeLabel"></output></div>' +
      '<div id="scoreList"></div>' +
      '<div class="scoreFoot"><button id="playMode"></button><small>点曲名试听，点左侧切换循环方式</small></div>'
    c.append(area)
    area.querySelector('.scoreBack').onclick = back
    el('musicToggle').onclick = () => music.toggle()
    el('nextSong').onclick = () => music.next()
    el('playMode').onclick = () => {
      music.repeat = !music.repeat
      refresh()
    }
    el('songVolume').oninput = (event) => {
      music.setVolume(event.target.valueAsNumber / 100)
      try {
        localStorage.setItem(volumeKey, music.volume)
      } catch {}
    }
    for (const [key, [title, scene]] of Object.entries(tracks)) {
      const item = document.createElement('button')
      item.dataset.key = key
      item.innerHTML = '<span>' + title + '</span><small>' + scene + '</small>'
      item.onclick = () => music.play(key)
      el('scoreList').append(item)
    }
    refresh()
  }
  return { music, panel }
}
