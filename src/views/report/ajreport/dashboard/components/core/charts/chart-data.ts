/**
 * 大屏元件的圖表資料整形：把資料集介面返回的行資料，按 chartProperties（欄位 → 用途）整理成各元件要的結構。
 * 都是不依賴元件例項的純函式；匯出入口 analysisChartsData（元件經 data/widgetData.ts 的 queryEchartsData 取數時呼叫），
 * 以及堆疊圖按「缺值顯示為空」取系列資料的 getStackSeriesData。
 * 按 chartType 分派的字串是已存資料，不能改。
 */
import type {
  AjDashboardGetDataReqVO,
  AjDashboardDataRespVO
} from '@/api/report/ajreport/dashboard'

import { uniq } from 'lodash-es'

import { looseEqual } from '@/views/report/ajreport/utils'

/** 欄位名 -> 用途（xAxis、yAxis、name、value 等，見 designer/utils/chart-properties.ts） */
type ChartProperties = Record<string, string>
/** 資料集返回的一行 */
type ChartRow = Record<string, any>

/**
 * 每行按欄位用途改名的圖表型別（見 roleRowsFn）：桑基圖、矩形樹圖，以及統計圖族（整形規則見 statChartData.ts）。
 * 取數結果原樣交給元件按同名的靜態資料規則整形
 */
const ROLE_ROW_CHART_TYPES = new Set([
  'widget-sankey',
  'widget-treemap',
  'widget-sunburst',
  'widget-tree',
  'widget-waterfall',
  'widget-graph',
  'widget-boxplot',
  'widget-candlestick',
  'widget-calendar-heatmap',
  'widget-theme-river',
  'widget-polar-bar'
])

/** 按 chartType 解析不同圖表的資料；未列出的型別（如表格，資料不轉）原樣返回 */
export function analysisChartsData(
  params: Pick<AjDashboardGetDataReqVO, 'chartType' | 'chartProperties'>,
  data: AjDashboardDataRespVO
) {
  // widget-barchart 柱線圖、widget-linechart 折線圖、 widget-barlinechart 柱線圖
  // widget-piechart 餅圖、widget-funnel 漏斗圖
  // widget-text 文字框
  // widge-table 表格(資料不要轉)
  // widget-stackchart 堆疊圖
  // widget-heatmap 熱力圖
  // widget-mapline 中國地圖-路線圖
  // widget-radar 雷達圖
  // widget-select 下拉框
  // widget-stackMoreShowChart 堆疊多顯圖
  // widget-sankey 桑基圖、widget-treemap 矩形樹圖、widget-sunburst 旭日圖、widget-tree 樹圖及統計圖族（每行按欄位用途改名，聚合在元件裡做，見 ROLE_ROW_CHART_TYPES）
  // widget-parallel 平行座標（名稱改名為 name，座標軸欄位保留原欄位名，座標軸順序、軸名見行陣列上的 axisFields）
  const chartType = params.chartType
  // 取數結果是行陣列（後端不分頁）；下面分派到的圖表型別按配置轉換，其餘型別（如表格）原樣返回
  const chartProperties = params.chartProperties as ChartProperties
  const rows: ChartRow[] = data
  if (
    chartType == 'widget-barchart' ||
    chartType == 'widget-linechart' ||
    chartType == 'widget-barlinechart' ||
    chartType == 'widget-scatter'
  ) {
    return barOrLineChartFn(chartProperties, rows)
  } else if (
    chartType == 'widget-piechart' ||
    chartType == 'widget-funnel' ||
    chartType == 'widget-scale'
  ) {
    return piechartFn(chartProperties, rows)
  } else if (chartType == 'widget-text') {
    return textChartFn(chartProperties, rows)
  } else if (chartType == 'widget-calendar') {
    return calendarChartFn(chartProperties, rows)
  } else if (chartType == 'widget-stackchart') {
    return stackChartFn(chartProperties, rows)
  } else if (chartType == 'widget-coord') {
    return coordChartFn(chartProperties, rows)
  } else if (chartType == 'widget-linemap') {
    return linemapChartFn(chartProperties, rows)
  } else if (chartType == 'widget-radar') {
    return radarChartFn(chartProperties, rows)
  } else if (chartType == 'widget-select') {
    return selectChartFn(chartProperties, rows)
  } else if (chartType == 'widget-mapv2chart') {
    return mapLLChartFn(chartProperties, rows)
  } else if (chartType == 'widget-stackMoreShowChart') {
    return stackMoreShowFn(chartProperties, rows)
  } else if (chartType == 'widget-videoMonitor') {
    return videoMonitorChartFn(chartProperties, rows)
  } else if (ROLE_ROW_CHART_TYPES.has(chartType as string)) {
    return roleRowsFn(chartProperties, rows)
  } else if (chartType == 'widget-parallel') {
    return parallelRowsFn(chartProperties, rows)
  } else {
    return data
  }
}

/** 柱狀圖、折線圖、柱線圖 */
function barOrLineChartFn(chartProperties: ChartProperties, data: ChartRow[]) {
  const analysisData: Record<string, unknown> = {}
  const xAxisList: unknown[] = []
  const series: ChartRow[] = []
  for (const key in chartProperties) {
    const obj: ChartRow = {}
    const seriesData: unknown[] = []
    const value = chartProperties[key]
    obj['type'] = value
    obj['name'] = key
    for (let i = 0; i < data.length; i++) {
      if (value.startsWith('xAxis')) {
        // 代表為x軸
        xAxisList[i] = data[i][key]
      } else {
        // 其他的均為series展示資料
        seriesData[i] = data[i][key]
      }
    }
    obj['data'] = seriesData
    if (!obj['type'].startsWith('xAxis')) {
      series.push(obj)
    }
  }
  analysisData['xAxis'] = xAxisList
  analysisData['series'] = series
  return analysisData
}

/** 堆疊圖 */
function stackChartFn(chartProperties: ChartProperties, data: ChartRow[]) {
  const analysisData: Record<string, unknown> = {}
  const series: ChartRow[] = []
  //全部欄位字典值
  const types = Object.values(chartProperties)
  //x軸欄位、y軸欄位名：x 軸按字首識別，普通 xAxis 與時間軸 xAxis-minute/hour/day/month/year 都算（同下方 series 的排除條件）
  const xAxisField =
    Object.keys(chartProperties)[types.findIndex((type) => type.startsWith('xAxis'))]
  const yAxisField = Object.keys(chartProperties)[types.indexOf('yAxis')]
  //x軸數值去重，y軸去重
  const xAxisList = uniq(data.map((item) => item[xAxisField]))
  const yAxisList = uniq(data.map((item) => item[yAxisField]))
  const dataGroup = groupRowsBy(data, yAxisField)
  for (const key in chartProperties) {
    if (chartProperties[key] !== 'yAxis' && !chartProperties[key].startsWith('xAxis')) {
      Object.keys(dataGroup).forEach((item) => {
        const data = new Array(xAxisList.length).fill(0)
        // 該分組在這些 x 軸值上沒有資料行：照舊補 0，下標記在 missing 裡，堆疊圖可按配置顯示為空（見 getStackSeriesData）
        const missing = new Set(xAxisList.keys())
        dataGroup[item].forEach((res) => {
          const index = xAxisList.indexOf(res[xAxisField])
          data[index] = res[key]
          missing.delete(index)
        })
        series.push({
          name: yAxisList[item],
          type: chartProperties[key],
          data: data,
          missing: [...missing]
        })
      })
    }
  }
  analysisData['xAxis'] = xAxisList
  analysisData['series'] = series
  return analysisData
}

/**
 * 堆疊圖（widget-stackchart）一個系列的資料：缺值顯示為空時，資料裡沒有的分組 × x 軸組合（stackChartFn 補的 0）改為空；
 * 有資料行的值原樣，包括顯式的 0。沒開啟時（老大屏）同原來補 0
 *
 * @param item analysisChartsData 返回的 series 中的一項
 * @param missingAsEmpty 元件配置的「缺值顯示為空」
 */
export function getStackSeriesData(item: ChartRow, missingAsEmpty: boolean) {
  const missing: number[] = item.missing || []
  if (!missingAsEmpty || missing.length === 0) {
    return item.data
  }
  const data = item.data.slice()
  for (const index of missing) {
    data[index] = null
  }
  return data
}

/** 餅圖、漏斗圖 */
function piechartFn(chartProperties: ChartProperties, data: ChartRow[]) {
  const analysisData: ChartRow[] = []
  for (let i = 0; i < data.length; i++) {
    const obj: ChartRow = {}
    for (const key in chartProperties) {
      const value = chartProperties[key]
      if (value === 'name') {
        obj['name'] = data[i][key]
      } else {
        obj['value'] = data[i][key]
      }
    }
    analysisData.push(obj)
  }
  return analysisData
}

/** 文字資料解析 */
function textChartFn(chartProperties: ChartProperties, data: ChartRow[]) {
  const analysisData: ChartRow[] = []
  for (let i = 0; i < data.length; i++) {
    const obj: ChartRow = {}
    for (const key in chartProperties) {
      const value = chartProperties[key]
      if (value === 'name') {
      } else {
        obj['value'] = data[i][key]
      }
    }
    analysisData.push(obj)
  }
  return analysisData
}

/** 日曆資料解析 */
function calendarChartFn(chartProperties: ChartProperties, data: ChartRow[]) {
  const analysisData: ChartRow[] = []
  for (let i = 0; i < data.length; i++) {
    const obj: ChartRow = {}
    for (const key in chartProperties) {
      const value = chartProperties[key]
      if (value === 'date') {
        obj['date'] = data[i][key]
      } else {
        obj['data'] = data[i][key]
      }
    }
    analysisData.push(obj)
  }
  return analysisData
}

/** 影片監控資料解析 */
function videoMonitorChartFn(chartProperties: ChartProperties, data: ChartRow[]) {
  const analysisData: ChartRow[] = []
  for (let i = 0; i < data.length; i++) {
    const obj: ChartRow = {}
    for (const key in chartProperties) {
      const value = chartProperties[key]
      if (value === 'name') {
        obj['name'] = data[i][key]
      } else {
        obj['src'] = data[i][key]
      }
    }
    analysisData.push(obj)
  }
  return analysisData
}

/**
 * 桑基圖（source、target、value）、矩形樹圖（path、value）：每行只保留對映了用途的欄位，鍵改成用途名，
 * 與靜態資料同形；合併重複邊、按路徑聚合等在元件裡做（見 flowChartData.ts）
 */
function roleRowsFn(chartProperties: ChartProperties, data: ChartRow[]) {
  return data.map((row) => {
    const obj: ChartRow = {}
    for (const key in chartProperties) {
      obj[chartProperties[key]] = row[key]
    }
    return obj
  })
}

/**
 * 平行座標：用途為 name 的欄位改名為 name，用途為 axis 的欄位各是一根座標軸，行裡保留原欄位名，其餘欄位不帶出。
 * 行陣列上另帶 axisFields（座標軸的行內鍵、軸名，按欄位用途裡的順序）：座標軸的先後、軸名以它為準，
 * 不靠行的鍵——2024 這類整數樣式的鍵會被排到最前；名為 name 的座標軸欄位在行裡換一個不重名的鍵，軸名仍是 name。
 * 欄位對映的顯示名只改 axisFields 裡的軸名（見 data/fieldMapping.ts 的 renameChartData）
 */
function parallelRowsFn(chartProperties: ChartProperties, data: ChartRow[]) {
  const keys = Object.keys(chartProperties)
  const nameField = keys.find((key) => chartProperties[key] === 'name')
  const axisNames = keys.filter((key) => chartProperties[key] === 'axis')
  let nameAxisKey = 'name_'
  while (axisNames.includes(nameAxisKey)) nameAxisKey += '_'
  const axisFields = axisNames.map((name) => ({ key: name === 'name' ? nameAxisKey : name, name }))
  const rows: ChartRow[] & { axisFields?: typeof axisFields } = data.map((row) => {
    const obj: ChartRow = {}
    if (nameField !== undefined) {
      obj['name'] = row[nameField]
    }
    axisFields.forEach((axis) => {
      obj[axis.key] = row[axis.name]
    })
    return obj
  })
  rows.axisFields = axisFields
  return rows
}

/** 座標系資料解析 */
function coordChartFn(chartProperties: ChartProperties, data: ChartRow[]) {
  const analysisData: Record<string, unknown> = {}
  const series: unknown[][] = []
  //全部欄位字典值
  const types = Object.values(chartProperties)
  //x軸欄位、y軸欄位、數值欄位名
  const xAxisField = Object.keys(chartProperties)[types.indexOf('xAxis')]
  const yAxisField = Object.keys(chartProperties)[types.indexOf('yAxis')]
  const dataField = Object.keys(chartProperties)[types.indexOf('series')]
  //x軸數值去重，y軸去重
  const xAxisList = uniq(data.map((item) => item[xAxisField]))
  const yAxisList = uniq(data.map((item) => item[yAxisField]))
  analysisData['xAxis'] = xAxisList
  analysisData['yAxis'] = yAxisList
  for (const i in data) {
    series[i] = [data[i][xAxisField], data[i][yAxisField], data[i][dataField]]
  }
  analysisData['series'] = series
  return analysisData
}

/** 中國地圖。路線圖資料解析，適合source、target、value */
function linemapChartFn(chartProperties: ChartProperties, data: ChartRow[]) {
  const analysisData: ChartRow[] = []
  for (let i = 0; i < data.length; i++) {
    const obj: ChartRow = {}
    for (const key in chartProperties) {
      const value = chartProperties[key]
      if (value === 'source') {
        obj['source'] = data[i][key]
      } else if (value === 'target') {
        obj['target'] = data[i][key]
      } else if (
        value === 'sourceLongitude' ||
        value === 'sourceLatitude' ||
        value === 'targetLongitude' ||
        value === 'targetLatitude'
      ) {
        // 起點、終點的經緯度原樣帶出，與靜態資料同名；是否有效由路線圖判斷（見 widgetLineMap 的 getCoord）
        obj[value] = data[i][key]
      } else {
        obj['value'] = data[i][key]
      }
    }
    analysisData.push(obj)
  }
  return analysisData
}

/** 雷達圖 */
function radarChartFn(chartProperties: ChartProperties, data: ChartRow[]) {
  const analysisData: Record<string, unknown> = {}
  // 欄位名
  const radarField: string[] = []
  let nameField
  for (const key in chartProperties) {
    if (chartProperties[key] == 'radar') {
      radarField.push(key)
    }
    if (chartProperties[key] == 'name') {
      nameField = key
    }
  }
  // 拿到數值
  analysisData['name'] = nameField
  analysisData['keys'] = radarField
  analysisData['value'] = data
  return analysisData
}

/** 下拉框 */
function selectChartFn(chartProperties: ChartProperties, data: ChartRow[]) {
  let valueField
  let labelField
  for (const key in chartProperties) {
    if (chartProperties[key] == 'value') {
      valueField = key
    }
    if (chartProperties[key] == 'label') {
      labelField = key
    }
  }
  if (valueField == null && labelField != null) {
    valueField = labelField
  }
  if (labelField == null && valueField != null) {
    labelField = valueField
  }
  const analysisData: ChartRow[] = []
  for (let i = 0; i < data.length; i++) {
    const obj: ChartRow = {}
    obj['value'] = data[i][valueField]
    obj['label'] = data[i][labelField]
    analysisData.push(obj)
  }
  return analysisData
}

/** 地圖帶經緯度資料解析 */
function mapLLChartFn(chartProperties: ChartProperties, data: ChartRow[]) {
  const analysisData: ChartRow[] = []
  for (let i = 0; i < data.length; i++) {
    const obj: ChartRow = {}
    for (const key in chartProperties) {
      const value = chartProperties[key]
      if (value === 'name') {
        obj['name'] = data[i][key]
      } else if (value === 'longitude') {
        obj['longitude'] = Number(data[i][key])
      } else if (value === 'latitude') {
        obj['latitude'] = Number(data[i][key])
      } else {
        obj['value'] = data[i][key]
      }
    }
    analysisData.push(obj)
  }
  return analysisData
}

/** 堆疊圖多顯示 */
function stackMoreShowFn(chartProperties: ChartProperties, data: ChartRow[]) {
  const analysisData: Record<string, unknown> = {}
  //全部欄位字典值
  const types = Object.values(chartProperties)
  //x軸欄位、y軸欄位名、數值
  const xAxisField = Object.keys(chartProperties)[types.indexOf('xAxis')]
  const yAxisField = Object.keys(chartProperties)[types.indexOf('yAxis')]
  const bar = Object.keys(chartProperties)[types.indexOf('bar')]
  // 顯示值1、顯示值2
  const display1 = Object.keys(chartProperties)[types.indexOf('display1')]
  const display2 = Object.keys(chartProperties)[types.indexOf('display2')]
  const displayName = [display1, display2, bar]
  const legendName: unknown[] = []
  const axisList = Array.from(new Set(data.map((item) => item[xAxisField])))
  const names = Array.from(new Set(data.map((item) => item[yAxisField])))
  const dataValue: ChartRow[] = []
  for (let i = 0; i < names.length; i++) {
    const list: ChartRow[] = []
    const name = names[i]
    for (let j = 0; j < axisList.length; j++) {
      const date = axisList[j]
      // 按 == 匹配：同一列可能混有數字與數字字串、null 與預設值
      const find = data.find(
        (item) => looseEqual(item[xAxisField], date) && looseEqual(item[yAxisField], name)
      )
      if (find) {
        list.push({ data: find[bar], display1: find[display1], display2: find[display2] })
      } else {
        list.push({})
      }
    }
    legendName.push(name)
    dataValue.push({ prod: name, list: list })
  }
  analysisData['displayName'] = displayName
  analysisData['legendName'] = legendName
  analysisData['xAxis'] = axisList
  analysisData['series'] = dataValue
  return analysisData
}

/**
 * 按欄位值分組，返回分組後的行陣列列表。
 * 分組順序、相等判斷與 lodash uniq 相同（按首次出現的順序、SameValueZero），保證與 stackChartFn 的 yAxisList 一一對應；
 * 不能用普通物件作分組表：10、2 這類整數鍵會按數值升序列舉，打亂首次出現的順序，圖例與資料列錯配
 */
function groupRowsBy(array: ChartRow[], name: string) {
  const groups = new Map<unknown, ChartRow[]>()
  array.forEach(function (o) {
    const group = o[name]
    if (!groups.has(group)) {
      groups.set(group, [])
    }
    groups.get(group)!.push(o)
  })
  return Array.from(groups.values())
}
