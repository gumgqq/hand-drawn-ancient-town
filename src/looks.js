import { streetside } from './shops.js'
import { roads } from './roads.js'
import { hash, land, SNOW } from './land.js'
export const species = {
  maple: ['丹枫', 0],
  ginkgo: ['银杏', 0],
  plum: ['梅树', 0],
  // Retain the old cedar key so saved plots and variants still resolve.
  cedar: ['古柏', 0],
  osmanthus: ['桂树', 0],
  crabapple: ['海棠', 0],
  wisteria: ['紫藤', 0],
  banana: ['芭蕉', 0],
  reeds: ['芦苇', 0],
  peony: ['牡丹', 0],
  camellia: ['山茶', 0],
  chrysanthemum: ['菊花', 0],
  narcissus: ['水仙', 0],
  loquat: ['枇杷', 0],
}
export const workshops = {
  inn: ['客栈', 9],
  herbs: ['药铺', 5],
  dye: ['染坊', 6],
  florist: ['花铺', 3],
  post: ['驿站', 6],
  stars: ['观星台', 5],
  fishing: ['钓亭', 2],
  windmill: ['风磨坊', 4],
  shrine: ['祠堂', 6],
  gallery: ['水廊', 3],
}
export const isBotanical = (t) =>
  Object.hasOwn(species, t) || ['willow', 'peach', 'pine', 'bamboo', 'elm'].includes(t)
export const isLook = (v, t) => Number.isInteger(v) && v >= 0 && v < (t === 'lane' ? roads.length : 3)
// The natural form is a function of the lot, not the current date or camera.
export function form(p) {
  if (isLook(p.look, p.t)) return p.look
  if (p.t === 'wall' || p.t === 'lane') return 0
  return Math.floor(hash(p.x + 17, p.r * 7 + p.t.length * 13) * 3)
}
export function forms(t) {
  if (Object.hasOwn(streetside, t)) return streetside[t][2]
  if (isBotanical(t))
    return (
      {
        plum: ['红梅', '白梅', '粉梅'],
        banana: ['初叶', '双株', '花穗'],
        cedar: ['盘柏', '双柏', land.kind === SNOW ? '覆雪' : '高柏'],
        camellia: ['朱砂', '素白', '粉霞'],
        chrysanthemum: ['金英', '白露', '绛紫'],
        narcissus: ['疏影', '双丛', '石畔'],
        loquat: ['新叶', '累实', '斜枝'],
        crabapple: ['垂丝', '双株', '斜枝'],
        wisteria: ['垂花', '花架', '拱门'],
        reeds: ['青苇', '白穗', '秋苇'],
        peony: ['绯红', '玉白', '姚黄'],
        bamboo: ['疏竹', '密篁', '斜枝'],
      }[t] || ['独株', '双株', '斜枝']
    )
  return (
    {
      garden: ['临波榭', '听雨榭', '飞檐榭'],
      pavilion: ['重檐方亭', '望山亭', '风铃亭'],
      herbs: ['百子柜', '晒药棚', '悬壶堂'],
      florist: ['竹荫花架', '青瓷花舍', '花篮小楼'],
      inn: ['竹帘客舍', '灯笼客栈', '回廊客楼'],
      post: ['递铺', '驿马院', '望路楼'],
      dock: ['竹篷栈', '平码行', '吊货楼'],
      shrine: ['素瓦祠', '朱门祠', '重檐祠'],
      gallery: ['临水廊', '曲折廊', '六角亭廊'],
      tea: ['青帘茶坊', '竹席茶寮', '朱檐茶舍'],
      silk: ['绢帛铺', '彩绸铺', '锦缎行'],
      stage: ['朱帘台', '碧瓦台', '飞檐台'],
      dye: ['茜红', '靛青', '藕荷'],
      granary: ['双囤', '板仓', '圆仓'],
      mill: ['偏轮', '大轮', '宽斗'],
      stars: ['三环', '四环', '五环'],
      beacon: ['八角石塔', '碧瓦灯楼', '朱栏海塔'],
      windmill: ['素帆', '黛帆', '赭帆'],
      wall: ['夯土垣', '朱廊垣', '瓦覆垣'],
      lotus: ['红莲', '白莲', '荷叶'],
      rice: ['金穗', '新秧', '晒架'],
      hedge: ['茶垄', '曲畦', '花畦'],
      rock: ['湖石', '叠石', '苔峰'],
      tower: ['五层', '七层', '三层'],
      fruit: ['朱伞', '青棚', '花伞'],
      shipyard: ['船架', '篷房', '桅帆'],
      kiln: ['双烟囱', '单烟囱', '三烟囱'],
      fishing: ['青瓦亭', '竹帘亭', '重檐亭'],
      fish: ['麻布篷', '竹席棚', '青瓦铺'],
      pier: ['木埠', '栏桥', '灯埠'],
      lane: roads,
    }[t] || ['素雅', '高脊', '飞檐']
  )
}
