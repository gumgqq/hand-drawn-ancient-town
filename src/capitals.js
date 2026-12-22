import { mapSize } from './mapIdentity.js'
// Names and relative positions follow the historical sources in 名城考据.md.
// The grid is a playable compression. A slot identifies a city independently
// of the terrain palette it shares with other cities.
export const capitals = {
  linan: {
    name: '南宋临安',
    title: '南宋·杭州',
    place: '临安府',
    theme: '西湖柳堤',
    kind: 2,
    seed: 1163,
    hydro: 'river',
    music: 'moon',
    lead: '城西是西湖，苏堤穿湖而过。城南钱塘江折向东去，潮从江口来。',
    sites: {
      leifeng: ['雷峰塔', 'tower', '据《西湖清趣图》取八面五层，砖心外绕木廊。'],
      sudi: ['苏堤', 'causeway', '长堤穿过西湖，柳荫和石拱相间。此处缩绘为一段堤桥。'],
      liuhe: ['六和塔', 'tower', '西湖以南，月轮山上俯瞰钱塘江。塔身八面，层层外廊环绕砖心。'],
      lingyin: ['灵隐寺', 'temple', '西湖以西的山寺。沿石阶穿过山门，松竹掩映着佛殿与经幢。'],
      deshou: ['德寿宫', 'hall', '南内以北的宫苑。以水池、叠石与曲廊取其园林一隅。'],
      xihu: ['西湖', 'scenery', '城西湖面开阔。沿苏堤远望，北有孤山，南岸雷峰塔与湖中三塔相映。'],
      santan: [
        '三潭印月',
        'scenery',
        '南宋西湖十景之一。依今景缩绘，三塔在苏堤以东、小瀛洲南偏西。入夜可看五孔灯影。',
      ],
      gushan: ['孤山', 'scenery', '西湖北侧的湖中小山。以梅林、松石和临水亭榭，写南宋孤山园苑。'],
    },
  },
  kaifeng: {
    name: '北宋汴京',
    title: '北宋·开封',
    place: '开封府',
    theme: '御街汴水',
    kind: 4,
    seed: 1049,
    hydro: 'river',
    music: 'city',
    lead: '汴河斜贯平畴，舟车聚于州桥两岸。西郊有金明池，东北可望铁塔。',
    sites: {
      tie: ['祐国寺塔', 'tower', '俗称铁塔。八角十三层，塔身覆铁褐色琉璃砖。'],
      xuande: ['宣德楼', 'gate', '据《东京梦华录》取五门、朱漆金钉，正中留御道。'],
      fanlou: ['樊楼', 'hall', '又称丰乐楼。高楼之间飞桥相连，入夜帘幕与灯火交映。'],
      xiangguo: ['大相国寺', 'temple', '汴京寺院也有定期开市的传统。山门两旁的书摊、货架与伞盖相映。'],
      zhou: ['州桥', 'bridge', '御街与汴河交会处的石桥，岸壁纹样取意出土的海马与祥云。'],
      jinming: ['金明池', 'scenery', '汴京西郊的水苑。每逢春日开池，游人临水观舟，远眺池心殿宇。'],
      wudian: ['水心五殿', 'scenery', '据《东京梦华录》取意，池中以石砌台，五座殿宇由仙桥引向岸边。'],
      yujie: ['御街', 'scenery', '自宣德楼南望，御街穿过州桥，沿街坊市与汴河船埠相接。'],
    },
  },
  changan: {
    name: '盛唐长安',
    title: '唐·西安',
    place: '长安 · 京兆府',
    theme: '棋盘里坊',
    kind: 4,
    seed: 742,
    hydro: 'inland',
    music: 'morning',
    lead: '北依龙首原，大明宫踞高台。朱雀大街分东西，东南里坊尽处是曲江池。',
    sites: {
      dayan: ['大雁塔', 'tower', '大慈恩寺内的方形砖塔。取七层轮廓，层层收分，四面开券门。'],
      hanyuan: ['含元殿', 'palace', '大明宫高台上的正殿。以两侧翔鸾、栖凤二阁和廊庑烘托中殿。'],
      xiaoyan: ['小雁塔', 'tower', '荐福寺的密檐砖塔。塔身收分柔和，十五层密檐向上聚拢。'],
      xishi: ['长安西市', 'hall', '西市百货汇聚。彩棚下陈列胡瓶、绢帛，市楼俯瞰行商。'],
      danfeng: ['丹凤门', 'gate', '大明宫南面的正门。以夯土高台、朱柱和舒展的灰瓦大屋顶表现。'],
      qujiang: ['曲江池', 'scenery', '长安东南的游宴胜地，曲水绕过池岸，远处可望慈恩寺塔。'],
      ziyun: ['紫云楼', 'hall', '曲江池南岸的楼阁。取朱柱、重檐和临水回栏，登楼北望曲江。'],
      zhuque: ['朱雀大街', 'scenery', '南北纵贯的长街将里坊分列东西，沿中轴远望北面的宫阙。'],
    },
  },
  nanjing: {
    name: '大明金陵',
    title: '明·南京',
    place: '应天府',
    theme: '秦淮烟水',
    kind: 0,
    seed: 1428,
    hydro: 'river',
    music: 'rain',
    lead: '北望玄武湖，东倚钟山。城墙随山势转折，秦淮沿岸聚市。出聚宝门可见大报恩寺琉璃塔。',
    sites: {
      baoen: ['大报恩寺琉璃塔', 'tower', '出聚宝门，过外秦淮至长干里。塔身八面九层，入夜龛窗点亮。'],
      jubao: ['聚宝门', 'gate', '今中华门。以四道城门串联三重瓮城，侧设登城坡道。'],
      jiming: ['鸡鸣寺', 'temple', '鸡笼山麓的古刹。以重台、山门和掩映在松间的佛殿描绘明初寺院。'],
      chaotian: ['朝天宫', 'hall', '明代宫观，百官在此习礼。青瓦朱门前留有宽阔的庭院。'],
      fengtian: ['奉天殿', 'palace', '明初南京宫城中的正殿。以丹陛、黄瓦和朱柱表现前朝礼制空间。'],
      xuanwu: ['玄武湖', 'scenery', '明代又称后湖。湖在鸡笼山北，洲上设库，东面可望钟山。'],
      huangce: ['后湖黄册库', 'scenery', '湖中洲岛上分列库房，收藏各地户籍和田赋黄册。这里缩绘其中一组。'],
      qinhuai: ['秦淮河', 'scenery', '秦淮曲折穿城，沿岸码头与店铺相间，入夜可看舟灯映水。'],
    },
  },
  shuntian: {
    name: '大清京师',
    title: '清·北京',
    place: '顺天府',
    theme: '金阙天坛',
    kind: 4,
    seed: 1752,
    hydro: 'inland',
    music: 'palace',
    lead: '中轴贯穿重重宫门，景山居北。西侧太液池畔白塔映水，天坛在东南。',
    sites: {
      qinian: ['祈年殿', 'hall', '天坛祈谷坛的主体，三重蓝色圆檐，朱柱托起鎏金宝顶。'],
      taihe: ['太和殿', 'palace', '紫禁城前朝的中心。三层白石台基上起重檐庑殿，前设御路。'],
      beihai: ['北海白塔', 'tower', '琼华岛上的白塔。覆钵形塔身托起十三天，顶覆宝盖。'],
      gulou: ['鼓楼', 'drum', '中轴北端报时之所。高台之上重檐三叠，檐下悬置更鼓。'],
      wumen: ['午门', 'gate', '紫禁城南门，门楼两侧向南伸出双阙，四隅各置一座角亭。'],
      jingshan: ['景山五亭', 'scenery', '紫禁城北，五亭依山势横列，正中的万春亭与宫城中轴相对。'],
      shichahai: ['什刹海', 'scenery', '鼓楼以西，屋舍和胡同环水而居。水面在银锭桥下收窄。'],
      yinding: ['银锭桥', 'scenery', '前海与后海相接处的一座小石桥。桥身南北横跨水口，桥畔可望鼓楼。'],
    },
  },
  // Readable from older albums, never offered as new cities.
  yingtian: {
    name: '应天府',
    title: '北宋南京',
    place: '河南商丘',
    theme: '睢阳书声',
    kind: 4,
    seed: 1014,
    hydro: 'inland',
    music: 'morning',
    lead: '大中祥符七年建为南京。小宫城中设归德殿，书院一带以讲堂、斋舍和藏书阁成坊。',
    sites: {
      yingtian: ['应天府书院', 'academy', '庆历三年升为南京国子监。讲席前置书案，廊下陈卷帙。'],
      guide: ['归德殿', 'palace', '《宋史》所记南京宫殿。以舒展的单檐和两翼回廊作推想。'],
    },
  },
  daming: {
    name: '大名府',
    title: '北宋北京',
    place: '河北大名',
    theme: '重城北镇',
    kind: 4,
    seed: 1076,
    hydro: 'inland',
    music: 'palace',
    lead: '城壕环绕，外城、内城与宫城层层相套。自景风门向北，经顺豫门至班瑞殿，城内分布驿舍和粮仓。',
    sites: {
      shunyu: ['顺豫门', 'gate', '宫城南面的中门。西为展义门，东为省风门。'],
      banrui: ['班瑞殿', 'palace', '顺豫门内向北的殿堂，东西分设丽泽、凝祥二门。'],
      jingfeng: ['景风门', 'gate', '熙宁九年由南河门更名。以厚台、雉堞与戍楼表现北方城防。'],
    },
  },
  henan: {
    name: '河南府',
    title: '北宋西京',
    place: '河南洛阳',
    theme: '洛水名园',
    kind: 0,
    seed: 1073,
    hydro: 'river',
    music: 'river',
    lead: '沿隋唐旧都格局，宫城在洛水之北。过天津桥沿轴线南行至定鼎门，坊间点缀园池与牡丹。',
    sites: {
      wufeng: ['五凤楼', 'gate', '西京宫城南面正中的门楼，以中楼和两翼子楼表现层次。'],
      dule: ['独乐园', 'pavilion', '司马光的洛阳园居。取读书堂、弄水种竹轩，留一方清池。'],
      tianjin: ['天津桥', 'bridge', '洛水上连接南北街衢的桥梁。以低缓桥面、石墩和木栏示意。'],
    },
  },
}
export const featured = ['linan', 'changan', 'nanjing', 'kaifeng', 'shuntian']
export const sites = Object.assign({}, ...Object.values(capitals).map((c) => c.sites))
// Old towns keep their original plots. Only these six monuments can
// carry either the compact or the enlarged plan in a save.
const courts = new Set(['qinian', 'dayan', 'baoen', 'beihai'])
export function enlargement(key) {
  if (['hanyuan', 'fengtian', 'taihe', 'tie'].includes(key)) return 'plaza'
  if (key === 'deshou' || key === 'xuande') return 'wings'
}
export function validSitePlan(p) {
  const option = enlargement(p.landmark)
  if (p.wings !== undefined && (option !== 'wings' || p.wings !== true)) return false
  if (p.plaza !== undefined && typeof p.plaza !== 'boolean') return false
  return option === 'plaza' || !!p.plaza === courts.has(p.landmark)
}
export const slot = (spec) => (spec?.city ? 'song-' + spec.city : spec?.kind)
export function capitalSpec(city, size = mapSize) {
  const { kind, seed, hydro } = capitals[city]
  const spec = { city, kind, seed, hydro, size }
  if (size >= 2 && featured.includes(city)) spec.geography = 1
  // An unmarked town keeps its original foundations, even after a
  // landmark is removed. Never infer the survey from the current size.
  if (size === mapSize && spec.geography) spec.survey = 1
  // The wider tidal reach and east-bank Leifeng site belong to new towns.
  // Unversioned records must still validate and restore at their old sites.
  if (city === 'linan' && size === mapSize) spec.estuary = 1
  return spec
}
export function validCapital(spec) {
  if (
    spec.survey !== undefined &&
    (spec.survey !== 1 ||
      spec.geography !== 1 ||
      spec.size !== mapSize ||
      !featured.includes(spec.city) ||
      (spec.city === 'linan' && !spec.estuary))
  )
    return false
  if (
    spec.estuary !== undefined &&
    (spec.city !== 'linan' || spec.estuary !== 1 || spec.geography !== 1 || spec.size !== mapSize)
  )
    return false
  if (spec.city === undefined) return true
  if (typeof spec.city !== 'string' || !Object.hasOwn(capitals, spec.city)) return false
  const city = capitals[spec.city]
  return spec.kind === city.kind && spec.hydro === city.hydro && spec.seed === city.seed
}
