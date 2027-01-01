// 來源說明（程式碼與資料分開記）：
// - 地圖元件（widgetChinaMap、widgetBarMap、widgetLineMap、widgetAirBubbleMap、widgetGlobalMap）的程式碼來自 AJ-Report，
//   按 Apache-2.0 移植改寫
// - 地圖資料（本目錄 36 份，由業務匯入，不隨 ECharts 釋出；ECharts 執行時 6.1.0 只提供 registerMap，不帶任何地圖資料）：
//   - 全國 china.json、34 個省級 province/*.json：國家地理資訊公共服務平臺（天地圖）公開行政區劃資料，下載日期 2026-11-25；
//     保留官方邊界幾何（含「境界線」MultiLineString），臺灣省（710000）按中國的省級行政區收錄，屬性統一為
//     name / fullName / adcode / cp（部分含 gb）
//   - 例外：澳門 province/aomen.json 用阿里雲 DataV GeoAtlas 820000_full.json（天地圖只有特別行政區整塊輪廓），保留 8 個堂區/分割槽
//   - 廣東 province/guangdong.json 末尾的東莞市（441900）、中山市（442000）：天地圖市級資料不收錄不設區的地級市，
//     由同一來源派生——全國圖「廣東」省級輪廓減去 19 個地級市的並集，按市政府駐地（geoCoord.ts）歸屬，
//     沒有引入其他資料（兩份資料的公共邊界頂點一致，求差無碎片）；生成指令碼與報告見交付記錄 mapgen/
//   - 世界 world.json：Natural Earth 5.1.1 中國視角（China POV）版本，246 個要素，臺灣島在 China 內、不單列；
//     由 10m 原始檔縮減到圖表精度
//   不要另選資料或重新生成；來源、許可與審圖結論記在遷移計劃 LIC.03
//
// 地圖資料按需載入：每個地圖 JSON 是獨立 chunk，首次用到時才下載。
// - 全部以 'ajreport:' 字首註冊，與宿主 CRM、商城頁面註冊的 'china'（@/assets 下的舊全國圖）互不覆蓋；
//   mapName 配置項取值為 'china'、'world' 和全國圖 china.json 裡的省級區域名（如 '安徽'、'臺灣省'）
// - ECharts 只對註冊名恰好為 'china' 的地圖做南海諸島 inset、釣魚島、標籤偏移三項修正（ECharts 4 時代的合成資料）；
//   AJ 全國圖註冊名是 'ajreport:china'，這些修正都不生效，南海諸島、斷續線按天地圖原邊界繪製，避免與合成 inset 混用
// - 南海諸島小圖（鷹眼，見 loadChinaSouthSeaMaps）：不引入新資料，把同一份天地圖 china.json 按要素拆成兩張圖分別註冊——
//   主圖 'ajreport:china#main' 去掉南海斷續線（adcode 990000）和整體位於北緯 18.1° 以南的島礁多邊形，
//   小圖 'ajreport:china#south-sea' 只含這兩部分；幾何座標原樣，不簡化、不改邊界
import echarts from '@/plugins/echarts'

/** registerMap 接受的地圖資料（GeoJSON 或 SVG） */
type MapData = Parameters<typeof echarts.registerMap>[1]

// mapName 配置項取值（china、world、全國圖的省級區域名） -> 本目錄下的檔名（不含 .json）
const MAP_FILES: Record<string, string> = {
  china: 'china',
  world: 'world',
  安徽: 'province/anhui',
  澳門: 'province/aomen',
  北京: 'province/beijing',
  重慶: 'province/chongqing',
  福建: 'province/fujian',
  甘肅: 'province/gansu',
  廣東: 'province/guangdong',
  廣西: 'province/guangxi',
  貴州: 'province/guizhou',
  海南: 'province/hainan',
  河北: 'province/hebei',
  黑龍江: 'province/heilongjiang',
  河南: 'province/henan',
  湖北: 'province/hubei',
  湖南: 'province/hunan',
  江蘇: 'province/jiangsu',
  江西: 'province/jiangxi',
  吉林: 'province/jilin',
  遼寧: 'province/liaoning',
  內蒙古: 'province/neimenggu',
  寧夏: 'province/ningxia',
  青海: 'province/qinghai',
  山東: 'province/shandong',
  上海: 'province/shanghai',
  山西: 'province/shanxi',
  陝西: 'province/shanxi1',
  四川: 'province/sichuan',
  臺灣省: 'province/taiwan',
  天津: 'province/tianjin',
  香港: 'province/xianggang',
  新疆: 'province/xinjiang',
  西藏: 'province/xizang',
  雲南: 'province/yunnan',
  浙江: 'province/zhejiang'
}

// 懶載入：鍵形如 './province/anhui.json'
const mapModules = import.meta.glob<MapData>(
  ['./china.json', './world.json', './province/*.json'],
  { import: 'default' }
)

// 併發去重：同一地圖正在載入時複用同一個 Promise
const pending: Record<string, Promise<string>> = {}

/** 地圖在 ECharts 中的註冊名 */
export function mapName(name: string): string {
  return 'ajreport:' + name
}

/**
 * 天地圖資料裡的境界線（如南海斷續線等，MultiLineString）的區域名，全國圖和部分省級圖都有。
 * 按官方原樣繪製，但不是行政區：不顯示標籤、不響應滑鼠，用 {@link boundaryRegion} 配置
 */
export const BOUNDARY_NAME = '境界線'

/** 境界線的區域配置：geo 元件放進 regions，map 系列追加到 data 末尾（map 系列的區域樣式取 data 項） */
export function boundaryRegion() {
  return { name: BOUNDARY_NAME, silent: true, label: { show: false }, tooltip: { show: false } }
}

/**
 * 確保地圖已註冊，返回註冊名。
 * @param name mapName 配置項取值，如 'world'、'china'、'安徽'
 */
export async function loadMap(name: string): Promise<string> {
  const registered = mapName(name)
  if (echarts.getMap(registered)) {
    return registered
  }
  const file = Object.prototype.hasOwnProperty.call(MAP_FILES, name) ? MAP_FILES[name] : undefined
  const loader = file && mapModules['./' + file + '.json']
  if (!loader) {
    throw new Error('未知的地圖：' + name)
  }
  if (!pending[name]) {
    pending[name] = loader()
      .then((geoJson) => {
        // 只註冊一次
        if (!echarts.getMap(registered)) {
          echarts.registerMap(registered, geoJson)
        }
        return registered
      })
      .finally(() => {
        delete pending[name]
      })
  }
  return pending[name]
}

// ========== 南海諸島小圖（鷹眼） ==========

const SOUTH_SEA_LINE_ADCODE = '990000' // 南海斷續線在天地圖全國圖裡的 adcode
const SOUTH_SEA_MAX_LAT = 18.1 // 整體在此緯線以南的島礁歸入小圖；海南島本島最南約 18.16°，留在主圖
export const SOUTH_SEA_BOUNDING_COORDS: [number, number][] = [
  [106.5, 25],
  [123.5, 2.5]
] // 小圖的顯示範圍（經緯度）：含全部斷續線和南海諸島

/** 一組座標（任意巢狀）的最大緯度 */
const maxLatOf = (coords: any): number =>
  typeof coords[0] === 'number'
    ? coords[1]
    : coords.reduce((max: number, item: any) => Math.max(max, maxLatOf(item)), -90)

/** 南海諸島小圖的兩個註冊名 */
export interface ChinaSouthSeaMaps {
  main: string
  southSea: string
}

let southSeaPending: Promise<ChinaSouthSeaMaps> | undefined

/**
 * 確保主圖與南海諸島小圖都已註冊，返回兩個註冊名。
 * 由全國圖 china.json 執行時拆分（見檔案頭），區域名不變，主圖的 map 系列照常按省名對應資料
 */
export function loadChinaSouthSeaMaps(): Promise<ChinaSouthSeaMaps> {
  const names = { main: mapName('china#main'), southSea: mapName('china#south-sea') }
  if (echarts.getMap(names.main) && echarts.getMap(names.southSea)) {
    return Promise.resolve(names)
  }
  if (!southSeaPending) {
    southSeaPending = mapModules['./china.json']()
      .then((geoJson: any) => {
        const mainFeatures: any[] = []
        const southSeaFeatures: any[] = []
        for (const feature of geoJson.features) {
          const geometry = feature.geometry
          if (String(feature.properties?.adcode) === SOUTH_SEA_LINE_ADCODE) {
            southSeaFeatures.push(feature)
          } else if (geometry?.type === 'MultiPolygon') {
            const north = geometry.coordinates.filter((p) => maxLatOf(p) >= SOUTH_SEA_MAX_LAT)
            const south = geometry.coordinates.filter((p) => maxLatOf(p) < SOUTH_SEA_MAX_LAT)
            if (north.length) {
              mainFeatures.push({ ...feature, geometry: { ...geometry, coordinates: north } })
            }
            if (south.length) {
              southSeaFeatures.push({ ...feature, geometry: { ...geometry, coordinates: south } })
            }
          } else if (maxLatOf(geometry?.coordinates ?? [90]) < SOUTH_SEA_MAX_LAT) {
            southSeaFeatures.push(feature)
          } else {
            mainFeatures.push(feature)
          }
        }
        if (!echarts.getMap(names.main)) {
          echarts.registerMap(names.main, { ...geoJson, features: mainFeatures })
        }
        if (!echarts.getMap(names.southSea)) {
          echarts.registerMap(names.southSea, { ...geoJson, features: southSeaFeatures })
        }
        return names
      })
      .finally(() => {
        southSeaPending = undefined
      })
  }
  return southSeaPending
}
