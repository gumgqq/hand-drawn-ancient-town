import { SNOW, AUTUMN } from './land.js'
export const seasons = { spring: '春', summer: '夏', autumn: '秋', winter: '冬' }
export const skies = { sunny: '晴', rain: '雨', snow: '雪' }
export const hours = ['白昼', '晚霞', '灯夜']
export function climateFor(kind, saved) {
  const season =
    Object.hasOwn(seasons, saved?.season) && typeof saved.season === 'string'
      ? saved.season
      : kind === SNOW
        ? 'winter'
        : kind === AUTUMN
          ? 'autumn'
          : 'spring'
  const weather =
    Object.hasOwn(skies, saved?.weather) && typeof saved.weather === 'string'
      ? saved.weather
      : kind === SNOW
        ? 'snow'
        : 'sunny'
  return { season, weather }
}
