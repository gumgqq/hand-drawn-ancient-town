import { dayIndex } from './phenology.js'

// A repeating garden year, shared with phenology. Each interval is a window
// for festivities in the simulation, independent of the player's wall clock.
export const festivals = [
  ['spring', '春节', 36, 8, '福笺迎春', '檐下挂起红灯，金字福笺旁垂着一串爆竹。', 'lion'],
  ['lantern', '元宵', 50, 6, '灯市猜谜', '鲤鱼灯游过莲灯，灯下藏着一张谜签。', 'fishlight'],
  ['shangsi', '上巳', 84, 6, '曲水流觞', '桃枝映着水面，文人临流摆下酒案。', 'tea'],
  ['qingming', '清明', 93, 6, '折柳踏青', '柳梢拂过街头，燕子纸鸢迎风而起。', 'kite'],
  ['dragon', '端午', 157, 7, '艾香竞渡', '檐边悬艾，彩绳缠粽，河畔摆开龙舟鼓。', 'dragon'],
  ['qixi', '七夕', 219, 7, '穿针乞巧', '双鹊相会，案上备好绣针和五色丝线。', 'lotus'],
  ['moon', '中秋', 259, 7, '玉兔望月', '玉兔灯前摆上月饼，与家人一道赏月。', 'lotus'],
  ['chongyang', '重阳', 286, 6, '菊酒登高', '黄菊簇拥酒旗，登高归来正好小酌。', 'leaves'],
  ['winter', '冬至', 354, 6, '围炉暖冬', '炭火渐红，蒸笼里热腾腾的饺子出锅了。', 'snow'],
  ['eve', '除夕', 32, 4, '围坐守岁', '团圆宴已开席，灯结映着升空的焰火。', 'bloom'],
].map(([id, name, start, days, title, story, tale]) => ({ id, name, start, days, title, story, tale }))

export function festivalSetting(key) {
  return key === 'off' || festivals.some((f) => f.id === key) ? key : 'auto'
}
export function festivalAt(day, setting = 'auto') {
  const d = dayIndex(day)
  return (
    festivals.find((f) => (setting === 'auto' ? d >= f.start && d < f.start + f.days : f.id === setting)) ??
    null
  )
}
export const modePeriods = [[0, 1, 2, 3, 4], [5], [6, 7]]
export function periodAt(mode, progress) {
  const sequence = modePeriods[mode]
  return sequence[Math.max(0, Math.min(sequence.length - 1, Math.floor(progress * sequence.length)))]
}
export const dayScenes = ['晨起', '早市', '开铺', '午食', '归市', '掌灯', '夜游', '更深']
