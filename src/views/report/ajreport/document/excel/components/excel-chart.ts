/**
 * Excel 報表內嵌圖表的圖表設定與 ECharts 配置生成（上游跟進 AF.24）。純函式，不依賴表格引擎，也不碰 DOM。
 *
 * 圖表設定沿用原圖表外掛 chartmix 的結構（chartOptions）：庫裡的存量圖表、後端的展開（資料區域隨擴充套件改寫）、預覽取數、
 * 匯出 xlsx 的原生圖表都按它處理（見後端 AjExcelChartUtil），所以不另起一套格式。本檔案把 chartmix 裡與介面無關的三段邏輯
 * 照原演算法移植過來，存量圖表換引擎後畫出來的系列、分類、圖例與原來一致：
 * 1. 標題行列的識別與區域劃分（detectTitle、splitRange）
 * 2. 由單元格資料生成系列、分類、圖例（buildCache、applySeries），含轉置與系列順序
 * 3. 圖表設定轉成 ECharts 配置（toEChartsOption）
 *
 * 畫圖用宿主的 ECharts 6：圖表設定裡沒有指定的調色盤、網格邊距、文字與線的顏色等，都用 ECharts 6 的預設值；
 * 設定裡原外掛表示「未指定」的取值（顏色 null、auto）在 toEChartsOption 裡去掉，交給預設值。
 */

/** 圖表型別與樣式：chartAllType 為「echarts|型別|樣式」，共 12 種，同原外掛；後端匯出 xlsx 認其中的全部型別 */
export const AJ_EXCEL_CHART_TYPES = [
  {
    type: 'line',
    name: '折線圖',
    styles: [
      { style: 'default', name: '折線圖' },
      { style: 'smooth', name: '平滑折線圖' },
      { style: 'label', name: '帶資料標籤的折線圖' }
    ]
  },
  {
    type: 'area',
    name: '面積圖',
    styles: [
      { style: 'default', name: '面積圖' },
      { style: 'stack', name: '堆疊面積圖' }
    ]
  },
  {
    type: 'column',
    name: '柱狀圖',
    styles: [
      { style: 'default', name: '柱狀圖' },
      { style: 'stack', name: '堆疊柱狀圖' }
    ]
  },
  {
    type: 'bar',
    name: '條形圖',
    styles: [
      { style: 'default', name: '條形圖' },
      { style: 'stack', name: '堆疊條形圖' }
    ]
  },
  {
    type: 'pie',
    name: '餅圖',
    styles: [
      { style: 'default', name: '餅圖' },
      { style: 'split', name: '分離型餅圖' },
      { style: 'ring', name: '環形圖' }
    ]
  }
] as const

/** 標題行（列）的設定：exits（原外掛的拼寫）為是否有標題，range 為標題佔的行（列）範圍 */
export interface ChartTitleCheck {
  exits: boolean
  range: [number, number]
}

/** 區域劃分：標題、行標題、列標題、內容各自在 chartData 裡的行列範圍 */
export interface ChartSplit {
  title: { row: number[]; column: number[] } | null
  rowtitle: { row: number[]; column: number[] } | null
  coltitle: { row: number[]; column: number[] } | null
  content: { row: number[]; column: number[] }
  type: 'normal' | 'leftright' | 'topbottom' | 'contentonly'
  range: any
}

/** 由單元格資料得出的系列快取：series[分類下標][系列下標]，label 為系列名，xAxis 為分類名 */
export interface ChartCache {
  title?: { text: any }
  xAxis?: any[]
  label?: any[]
  series?: any[][]
  series_tpye?: Record<number, string>
}

const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value))

/** 是否數字（空串、null 不算） */
const isNumeric = (value: any) => value !== '' && value != null && !isNaN(value)

/** 單元格沒有內容：null、數字、值是數字、沒有值、空串都算「不是標題文字」，同原外掛的判斷 */
const isTitleText = (cell: any) =>
  !(
    cell === null ||
    isNumeric(cell) ||
    (typeof cell === 'object' && isNumeric(cell.v)) ||
    (typeof cell === 'object' && cell.v === undefined) ||
    cell === '' ||
    cell.v === ''
  )

const isDateCell = (cell: any) => !!(cell && cell.ct && cell.ct.fa === 'yyyy-MM-dd')

/**
 * 識別標題行、標題列：從右下角沿對角線向左上找到第一個文字單元格，它上方、左方的範圍就是標題。
 * 整塊都是標題（沒有內容）時按沒有標題處理
 *
 * @return [標題行, 標題列]
 */
export const detectTitle = (chartData: any[][]): [ChartTitleCheck, ChartTitleCheck] => {
  let r = chartData.length - 1
  let c = (chartData[0]?.length ?? 0) - 1
  let row: number | undefined
  let column: number | undefined
  while (r >= 0 && c >= 0) {
    const cell = chartData[r][c]
    if (isTitleText(cell)) {
      if (r === chartData.length - 1 && c === chartData[0].length - 1) {
        row = r
        column = c
      } else {
        row = r + 1
        column = c + 1
      }
      break
    }
    if (isDateCell(cell)) {
      row = r + 1
      column = c + 1
      break
    }
    row = r--
    column = c--
  }
  let rowCheck: ChartTitleCheck = { exits: false, range: [0, 0] }
  if (row !== undefined && column !== undefined && row > 0) {
    for (let i = row; i >= 0; i--) {
      if (isTitleText(chartData[i]?.[column])) {
        rowCheck = { exits: true, range: [0, i] }
        break
      }
    }
  }
  let colCheck: ChartTitleCheck = { exits: false, range: [0, 0] }
  if (row !== undefined && column !== undefined && column > 0) {
    for (let i = column; i >= 0; i--) {
      const cell = chartData[row]?.[i]
      if (isTitleText(cell) || isDateCell(cell)) {
        colCheck = { exits: true, range: [0, i] }
        break
      }
    }
  }
  if (rowCheck.range[1] + 1 === chartData.length) {
    rowCheck = { exits: false, range: [0, 0] }
  }
  if (colCheck.range[1] + 1 === (chartData[0]?.length ?? 0)) {
    colCheck = { exits: false, range: [0, 0] }
  }
  return [rowCheck, colCheck]
}

/** 按標題行、標題列把資料區域劃分成標題、行標題、列標題、內容 */
export const splitRange = (
  chartData: any[][],
  rangeArray: any[],
  rowCheck: ChartTitleCheck,
  colCheck: ChartTitleCheck
): ChartSplit => {
  const lastRow = chartData.length - 1
  const lastColumn = (chartData[0]?.length ?? 1) - 1
  const range = rangeArray?.[0]
  if (colCheck?.exits && rowCheck?.exits) {
    return {
      title: { row: rowCheck.range, column: colCheck.range },
      rowtitle: { row: rowCheck.range, column: [colCheck.range[1] + 1, lastColumn] },
      coltitle: { row: [rowCheck.range[1] + 1, lastRow], column: colCheck.range },
      content: {
        row: [rowCheck.range[1] + 1, lastRow],
        column: [colCheck.range[1] + 1, lastColumn]
      },
      type: 'normal',
      range
    }
  }
  if (colCheck?.exits) {
    return {
      title: null,
      rowtitle: null,
      coltitle: { row: [0, lastRow], column: colCheck.range },
      content: { row: [0, lastRow], column: [colCheck.range[1] + 1, lastColumn] },
      type: 'leftright',
      range
    }
  }
  if (rowCheck?.exits) {
    return {
      title: null,
      rowtitle: { row: rowCheck.range, column: [0, lastColumn] },
      coltitle: null,
      content: { row: [rowCheck.range[1] + 1, lastRow], column: [0, lastColumn] },
      type: 'topbottom',
      range
    }
  }
  return {
    title: null,
    rowtitle: null,
    coltitle: null,
    content: { row: [0, lastRow], column: [0, lastColumn] },
    type: 'contentonly',
    range
  }
}

/** 單元格的值：物件取 v，沒有時為空串 */
const cellValue = (chartData: any[][], row: number, column: number) => {
  const cell = chartData[row]?.[column]
  let value: any = null
  if (cell != null) {
    value = typeof cell === 'object' ? (cell.v != null ? cell.v : cell) : cell
  }
  if (value === undefined || value === null || typeof value === 'object') {
    value = ''
  }
  return value
}

/** 值的型別：date、num、string，同原外掛（含中文的不算數字） */
const valueType = (value: any) => {
  if (value instanceof Date) {
    return 'date'
  }
  return isNaN(parseFloat(value)) || /[一-龥]|[︰-ﾠ]/.test(String(value)) ? 'string' : 'num'
}

/** 多行（列）標題拼成一個文字：分類名用換行拼，系列名用空格拼 */
const joinTitle = (
  chartData: any[][],
  rows: number[],
  columns: number[],
  byRow: boolean,
  separator: string
) => {
  const result: string[] = []
  if (byRow) {
    for (let r = rows[0]; r <= rows[1]; r++) {
      const parts: any[] = []
      for (let c = columns[0]; c <= columns[1]; c++) parts.push(cellValue(chartData, r, c))
      result.push(parts.join(separator))
    }
  } else {
    for (let c = columns[0]; c <= columns[1]; c++) {
      const parts: any[] = []
      for (let r = rows[0]; r <= rows[1]; r++) parts.push(cellValue(chartData, r, c))
      result.push(parts.join(separator))
    }
  }
  return result
}

/**
 * 由單元格資料與區域劃分生成系列快取。
 * 不轉置：每一行是一個分類、每一列是一個系列（行標題是系列名，列標題是分類名）；轉置：每一列是一個分類、每一行是一個系列。
 * 沒有系列名時叫「系列1、系列2…」，沒有分類名時是 1、2、3…
 */
export const buildCache = (
  chartData: any[][],
  split: ChartSplit,
  transpose: boolean
): ChartCache => {
  const cache: ChartCache = {}
  const content = split.content
  const rowCount = content.row[1] - content.row[0] + 1
  const columnCount = content.column[1] - content.column[0] + 1
  // 1. 內容：series[分類][系列]
  const series: any[][] = []
  const types: Record<number, string> = {}
  if (transpose) {
    for (let c = content.column[0]; c <= content.column[1]; c++) {
      const line: any[] = []
      for (let r = content.row[0]; r <= content.row[1]; r++) {
        const value = cellValue(chartData, r, c)
        line.push(value)
        if (c === content.column[0]) {
          types[r - content.row[0]] = valueType(value)
        }
      }
      series.push(line)
    }
  } else {
    for (let r = content.row[0]; r <= content.row[1]; r++) {
      const line: any[] = []
      for (let c = content.column[0]; c <= content.column[1]; c++) {
        const value = cellValue(chartData, r, c)
        line.push(value)
        if (r === content.row[0]) {
          types[c - content.column[0]] = valueType(value)
        }
      }
      series.push(line)
    }
  }
  cache.series = series
  cache.series_tpye = types
  // 2. 標題：行標題、列標題哪個是系列名、哪個是分類名，隨轉置對調
  const rowTitles = split.rowtitle
    ? joinTitle(chartData, split.rowtitle.row, split.rowtitle.column, false, transpose ? '\n' : ' ')
    : null
  const columnTitles = split.coltitle
    ? joinTitle(chartData, split.coltitle.row, split.coltitle.column, true, transpose ? ' ' : '\n')
    : null
  const names = (count: number) => Array.from({ length: count }, (_, i) => '系列' + (i + 1))
  const numbers = (count: number) => Array.from({ length: count }, (_, i) => i + 1)
  if (transpose) {
    cache.xAxis = rowTitles ?? numbers(columnCount)
    cache.label = columnTitles ?? names(rowCount)
  } else {
    cache.label = rowTitles ?? names(columnCount)
    cache.xAxis = columnTitles ?? numbers(rowCount)
  }
  cache.title = {
    text:
      split.type === 'normal' && split.title
        ? cellValue(chartData, split.title.row[0], split.title.column[0])
        : '圖表標題'
  }
  return cache
}

/** 系列順序 {原系列下標: 顯示位置, length: 系列數}：是 count 個系列的排列時返回它，否則返回原順序 */
export const seriesOrder = (order: any, count: number): Record<string, number> => {
  const identity: Record<string, number> = { length: count }
  for (let i = 0; i < count; i++) identity[i] = i
  if (!order || order.length !== count) {
    return identity
  }
  const used = new Set<number>()
  for (let i = 0; i < count; i++) {
    const position = order[i]
    if (!Number.isInteger(position) || position < 0 || position >= count || used.has(position)) {
      return identity
    }
    used.add(position)
  }
  return order
}

/** 按系列順序重排：第 i 項放到第 order[i] 位 */
const reorder = (list: any[], order: Record<string, number>) => {
  if (list.length === 0 || list.length !== order.length) {
    return list
  }
  const result: any[] = []
  for (let i = 0; i < list.length; i++) result[order[i]] = list[i]
  return result
}

/** 行列互換，缺的補空串 */
const transposeMatrix = (matrix: any[][]) => {
  const result: any[][] = []
  for (let c = 0; c < (matrix[0]?.length ?? 0); c++) {
    const line: any[] = []
    for (let r = 0; r < matrix.length; r++) {
      line.push(matrix[r] != null && matrix[r][c] != null ? matrix[r][c] : '')
    }
    result.push(line)
  }
  return result
}

/** 新系列的預設樣式，同原外掛 */
const newSeriesItem = () => ({
  itemStyle: { color: null, borderColor: '#000', borderType: 'solid', borderWidth: 1 },
  lineStyle: { color: null, width: 1, type: 'solid' }
})

/**
 * 把系列快取寫進圖表設定的 defaultOption：分類軸的資料、各系列的資料與名稱。
 * 系列數不變時在原有系列上只換資料與名稱，作者給各系列設的樣式保留；系列數變了則按預設樣式重建
 */
export const applySeries = (
  defaultOption: Record<string, any>,
  cache: ChartCache,
  order: Record<string, number>,
  chartType: string,
  chartStyle: string
) => {
  const axis = defaultOption.axis
  // 1. 分類軸：條形圖的分類在縱軸，其他在橫軸
  if (cache.xAxis && axis) {
    if (chartType === 'bar') {
      axis.yAxisLeft.data = cache.xAxis
      axis.yAxisLeft.type = 'category'
      axis.xAxisDown.type = 'value'
      delete axis.xAxisDown.data
    } else {
      axis.xAxisDown.data = cache.xAxis
      axis.xAxisDown.type = 'category'
      axis.yAxisLeft.type = 'value'
      delete axis.yAxisLeft.data
    }
  }
  if (!cache.series) {
    return
  }
  // 2. 系列資料：按系列順序重排後轉成 [系列][分類]
  const seriesData = transposeMatrix(cache.series.map((line) => reorder(line, order)))
  const labels = reorder(cache.label ?? [], order)
  defaultOption.legend = defaultOption.legend ?? {}
  defaultOption.legend.data = labels
  defaultOption.seriesData = seriesData
  if (!Array.isArray(defaultOption.series)) {
    defaultOption.series = []
  }
  // 3. 餅圖：只畫排在第一位的系列，每個分類是一塊
  if (chartType === 'pie') {
    const first = seriesData[0] ?? []
    const data = first.map((value: any, i: number) => {
      const positive = Number(value) > 0
      return {
        value: positive ? value : '',
        name: positive ? cache.xAxis?.[i] : '',
        label: {},
        labelLine: { lineStyle: {} },
        itemStyle: {}
      }
    })
    const exists = defaultOption.series[0]?.type === 'pie' ? defaultOption.series[0] : null
    const pie: Record<string, any> = exists ?? {
      type: 'pie',
      radius: ['0%', '75%'],
      dataLabels: {},
      seLabel: {},
      seLine: {},
      roseType: false
    }
    pie.name = labels[0]
    pie.data = data.map((item: any, i: number) => ({ ...(exists?.data?.[i] ?? {}), ...item }))
    if (!exists && chartStyle === 'split') {
      pie.data.forEach((item: any) => {
        item.selected = 'true'
        item.selectedOffset = 5
      })
    }
    if (!exists && chartStyle === 'ring') {
      pie.radius = ['50%', '85%']
      pie.avoidLabelOverlap = false
      pie.label = { show: true, position: 'outside' }
      pie.emphasis = { label: { show: true, fontSize: 16, fontWeight: 'bold' } }
    }
    defaultOption.series = [pie]
    return
  }
  // 4. 折線、面積、柱狀、條形
  const reuse =
    defaultOption.series.length === seriesData.length &&
    defaultOption.series.every((item: any) => item?.type !== 'pie')
  const echartsType = chartType === 'line' || chartType === 'area' ? 'line' : 'bar'
  defaultOption.series = seriesData.map((data, i) => {
    if (reuse) {
      const item = defaultOption.series[i]
      item.data = data
      item.name = labels[i]
      item.type = echartsType
      return item
    }
    const item: Record<string, any> = {
      ...newSeriesItem(),
      data,
      type: echartsType,
      name: labels[i],
      markPoint: { data: [] },
      markLine: { data: [] },
      markArea: { data: [] }
    }
    if (chartType === 'line' && chartStyle === 'smooth') {
      item.smooth = true
    }
    if (chartType === 'line' && chartStyle === 'label') {
      item.label = { show: true, formatter: '{c}', fontSize: 10, distance: 1 }
    }
    if (chartType === 'area') {
      item.areaStyle = {}
    }
    if (chartType !== 'line' && chartStyle === 'stack') {
      item.stack = '示例'
    }
    return item
  })
}

/** 新圖表的 defaultOption 模板，同原外掛的初始值 */
export const createDefaultOption = (): Record<string, any> => {
  const label = () => ({
    fontSize: 12,
    color: '#333',
    fontFamily: 'sans-serif',
    fontGroup: [],
    cusFontSize: 12
  })
  const axis = (show: boolean, name: string) => ({
    show,
    title: {
      showTitle: false,
      text: '',
      nameGap: 15,
      rotate: 0,
      label: label(),
      fzPosition: 'end'
    },
    name,
    inverse: false,
    tickLine: { show: true, width: 1, color: 'auto' },
    tick: { show: true, position: 'outside', length: 5, width: 1, color: 'auto' },
    tickLabel: {
      show: true,
      label: label(),
      rotate: 0,
      prefix: '',
      suffix: '',
      optimize: 0,
      distance: 0,
      min: null,
      max: null,
      ratio: 1,
      digit: 'auto'
    },
    netLine: {
      show: false,
      width: 1,
      type: 'solid',
      color: 'auto',
      interval: { value: 'auto', cusNumber: 0 }
    },
    netArea: {
      show: false,
      interval: { value: 'auto', cusNumber: 0 },
      colorOne: 'auto',
      colorTwo: 'auto'
    }
  })
  return {
    title: {
      show: false,
      text: '預設標題',
      label: label(),
      position: { value: 'left-top', offsetX: 40, offsetY: 50 }
    },
    subtitle: { show: false, text: '', label: label(), distance: { value: 'auto', cusGap: 40 } },
    config: {
      color: 'transparent',
      fontFamily: 'Sans-serif',
      grid: { value: 'normal', top: 5, left: 10, right: 20, bottom: 10 }
    },
    legend: {
      show: true,
      selectMode: 'multiple',
      label: label(),
      position: { value: 'left-top', offsetX: 40, offsetY: 50, direction: 'horizontal' },
      width: { value: 'auto', cusSize: 25 },
      height: { value: 'auto', cusSize: 14 },
      distance: { value: 'auto', cusGap: 10 },
      itemGap: 10,
      data: []
    },
    tooltip: {
      show: true,
      label: label(),
      backgroundColor: 'rgba(50,50,50,0.7)',
      triggerOn: 'mousemove',
      triggerType: 'item',
      axisPointer: { type: 'line', style: { color: '#555', width: 'normal', type: 'solid' } },
      position: 'auto'
    },
    axis: {
      axisType: 'xAxisDown',
      xAxisUp: axis(false, '顯示X軸'),
      xAxisDown: { ...axis(true, '顯示X軸'), type: 'category', data: [] },
      yAxisLeft: { ...axis(true, '顯示Y軸'), type: 'value' },
      yAxisRight: axis(false, '顯示Y軸')
    },
    series: [],
    seriesData: []
  }
}

/**
 * 按圖表設定裡的單元格資料 chartData、標題行列、轉置與系列順序，重新生成系列快取與各系列（在副本上改，返回新的圖表設定）。
 * 檢視器拿到後端展開後的 chartData 時、設計器裡資料或設定變化時呼叫
 *
 * @param detect 是否重新識別標題行列：新建圖表、改了資料區域時為 true；其餘沿用設定裡的
 */
export const refreshChartOptions = (
  chartOptions: Record<string, any>,
  detect = false
): Record<string, any> => {
  const options = clone(chartOptions)
  const chartData: any[][] = Array.isArray(options.chartData) ? options.chartData : []
  if (chartData.length === 0 || !Array.isArray(chartData[0]) || chartData[0].length === 0) {
    return options
  }
  const [, chartType = 'line', chartStyle = 'default'] = String(options.chartAllType || '').split(
    '|'
  )
  if (detect || !options.rangeRowCheck || !options.rangeColCheck) {
    const [rowCheck, colCheck] = detectTitle(chartData)
    options.rangeRowCheck = rowCheck
    options.rangeColCheck = colCheck
  }
  const split = splitRange(
    chartData,
    options.rangeArray ?? [],
    options.rangeRowCheck,
    options.rangeColCheck
  )
  options.rangeSplitArray = split
  const cache = buildCache(chartData, split, !!options.rangeConfigCheck)
  options.chartDataCache = cache
  const order = seriesOrder(options.chartDataSeriesOrder, cache.series?.[0]?.length ?? 0)
  options.chartDataSeriesOrder = order
  options.defaultOption = options.defaultOption ?? createDefaultOption()
  applySeries(options.defaultOption, cache, order, chartType, chartStyle)
  return options
}

/**
 * 新建圖表設定
 *
 * @param chartData 資料區域各單元格 {v, m}
 * @param rangeArray 資料區域 [{row: [起, 止], column: [起, 止]}]
 * @param rangeTxt 資料區域的文字，如 A1:C4
 */
export const createChartOptions = (
  chartId: string,
  chartAllType: string,
  chartData: any[][],
  rangeArray: any[],
  rangeTxt: string
): Record<string, any> => {
  const [chartPro, chartType, chartStyle] = chartAllType.split('|')
  return refreshChartOptions(
    {
      chart_id: chartId,
      chartAllType,
      chartPro,
      chartType,
      chartStyle,
      chartData,
      rangeArray,
      rangeTxt,
      rangeConfigCheck: false,
      defaultOption: createDefaultOption()
    },
    true
  )
}

/** 換圖表型別或樣式：各系列按新型別的預設樣式重建 */
export const changeChartType = (
  chartOptions: Record<string, any>,
  chartAllType: string
): Record<string, any> => {
  const options = clone(chartOptions)
  const [chartPro, chartType, chartStyle] = chartAllType.split('|')
  Object.assign(options, { chartAllType, chartPro, chartType, chartStyle })
  if (options.defaultOption) {
    options.defaultOption.series = []
  }
  return refreshChartOptions(options)
}

/** 去掉值為 null、undefined 的鍵：ECharts 不認 null 顏色，鍵在而值為 undefined 時也不套用預設值 */
const compact = (value: Record<string, any>) => {
  const result: Record<string, any> = {}
  for (const [key, item] of Object.entries(value)) {
    if (item != null) {
      result[key] = item
    }
  }
  return result
}

/** 文字樣式：字號（自定義時取 cusFontSize）、顏色、粗體、斜體；沒有設定的項用 ECharts 的預設值 */
const textStyle = (label: Record<string, any> | undefined) => {
  const style: Record<string, any> = {}
  if (!label) {
    return style
  }
  const group: string[] = Array.isArray(label.fontGroup) ? label.fontGroup : []
  if (group.includes('bold')) {
    style.fontWeight = 'bold'
  }
  if (group.includes('italic')) {
    style.fontStyle = 'italic'
  }
  if (label.color) {
    style.color = label.color
  }
  const size = label.fontSize === 'custom' ? label.cusFontSize : label.fontSize
  if (Number(size) > 0) {
    style.fontSize = Number(size)
  }
  return style
}

/** 位置「left-top」拆成 left、top；custom 時取偏移量 */
const position = (value: Record<string, any> | undefined, percent: boolean) => {
  if (!value) {
    return {
      left: 'auto',
      top: 'auto'
    }
  }
  if (value.value === 'custom') {
    return percent
      ? { left: value.offsetX + '%', top: value.offsetY + '%' }
      : { left: value.offsetX, top: value.offsetY }
  }
  const [left = 'auto', top = 'auto'] = String(value.value || '').split('-')
  return { left, top }
}

const pick = (map: Record<string, any>, key: any, fallback: any) =>
  key in map ? map[key] : fallback

/** 設定裡的顏色：原外掛的 auto 或沒有時返回 undefined，交給 ECharts 的預設色 */
const settingColor = (color: any) => (!color || color === 'auto' ? undefined : color)

/**
 * ECharts 6 座標軸分隔區的預設兩色（lib/coord/axisDefault 的 splitArea，取 tokens.color.backgroundTint、
 * backgroundTransparent；tokens 不對外匯出，這裡照抄）。只設了一種顏色時，另一種用對應位置的預設色
 */
const SPLIT_AREA_DEFAULT_COLORS = ['rgba(234,237,245,0.5)', 'rgba(255,255,255,0)']

/** 一條座標軸的 ECharts 配置 */
const toAxis = (config: Record<string, any>, valueAxis: boolean) => {
  const tickLabel = config.tickLabel ?? {}
  const ratio = Number(tickLabel.ratio) || 1
  const areaColors = [
    settingColor(config.netArea?.colorOne),
    settingColor(config.netArea?.colorTwo)
  ]
  const axis: Record<string, any> = {
    type: config.type,
    show: !!config.show,
    name: config.title?.text ?? '',
    nameTextStyle: textStyle(config.title?.label),
    nameLocation: config.title?.fzPosition || 'end',
    inverse: !!config.inverse,
    // 原外掛把「標題旋轉」寫進了 nameGap，照舊
    nameGap: config.title?.rotate ?? 15,
    axisLine: {
      show: config.tickLine?.show !== false,
      lineStyle: compact({
        width: config.tickLine?.width,
        color: settingColor(config.tickLine?.color)
      })
    },
    axisTick: compact({
      show: config.tick?.show !== false,
      inside: config.tick?.position === 'inside',
      length: config.tick?.length,
      lineStyle: compact({ width: config.tick?.width, color: settingColor(config.tick?.color) })
    }),
    axisLabel: {
      show: tickLabel.show !== false,
      rotate: tickLabel.rotate ?? 0
    },
    splitLine: {
      show: !!config.netLine?.show,
      lineStyle: compact({
        width: config.netLine?.width,
        color: settingColor(config.netLine?.color),
        type: config.netLine?.type || undefined
      })
    },
    splitArea: {
      show: !!config.netArea?.show,
      // 兩種顏色都是 auto 時不寫，用 ECharts 主題的間隔色；設了任一種時保留設定的，另一種取 ECharts 6 的預設色
      ...(areaColors[0] || areaColors[1]
        ? {
            areaStyle: {
              color: areaColors.map((color, i) => color ?? SPLIT_AREA_DEFAULT_COLORS[i])
            }
          }
        : {})
    }
  }
  if (Array.isArray(config.data)) {
    axis.data = config.data
  }
  if (valueAxis) {
    if (tickLabel.min != null && tickLabel.min !== 'auto') {
      axis.min = tickLabel.min
    }
    if (tickLabel.max != null && tickLabel.max !== 'auto') {
      axis.max = tickLabel.max
    }
    axis.axisLabel.formatter = (value: number) => {
      const scaled = Math.round(Number(value) * ratio * 1e10) / 1e10
      const text =
        tickLabel.digit === 'auto' || tickLabel.digit == null
          ? String(scaled)
          : scaled.toFixed(Number(tickLabel.digit))
      return (tickLabel.prefix ?? '') + text + (tickLabel.suffix ?? '')
    }
  } else {
    axis.axisLabel.interval = tickLabel.optimize ?? 0
    axis.axisLabel.formatter = (value: any) =>
      (tickLabel.prefix ?? '') + value + (tickLabel.suffix ?? '')
  }
  return axis
}

/** 圖表設定轉成 ECharts 配置，邏輯同原外掛；series 直接取 defaultOption.series（由 refreshChartOptions 生成） */
export const toEChartsOption = (chartOptions: Record<string, any>): Record<string, any> => {
  const [, chartType = 'line'] = String(chartOptions.chartAllType || '').split('|')
  const config = chartOptions.defaultOption ?? createDefaultOption()
  const title = config.title ?? {}
  const subtitle = config.subtitle ?? {}
  const legend = config.legend ?? {}
  const tooltip = config.tooltip ?? {}
  // 1. 標題、提示、圖例
  const option: Record<string, any> = {
    title: {
      show: !!title.show,
      text: (title.label?.fontGroup ?? []).includes('vertical')
        ? String(title.text ?? '')
            .split('')
            .join('\n')
        : title.text,
      subtext: subtitle.text ?? '',
      textStyle: textStyle(title.label),
      subtextStyle: textStyle(subtitle.label),
      ...position(title.position, true),
      itemGap: pick(
        { auto: 10, far: 30, close: 5, normal: 20, custom: subtitle.distance?.cusGap },
        subtitle.distance?.value,
        10
      )
    },
    tooltip: compact({
      show: tooltip.show !== false,
      trigger: tooltip.triggerType || 'item',
      triggerOn: tooltip.triggerOn || 'mousemove|click',
      textStyle: textStyle(tooltip.label),
      backgroundColor: tooltip.backgroundColor || undefined,
      axisPointer: {
        type: tooltip.axisPointer?.type || 'line',
        lineStyle: compact({
          type: tooltip.axisPointer?.style?.type || undefined,
          width: Number(tooltip.axisPointer?.style?.width) || undefined,
          color: tooltip.axisPointer?.style?.color || undefined
        })
      },
      position: tooltip.position && tooltip.position !== 'auto' ? tooltip.position : undefined
    }),
    legend: {
      show: legend.show !== false,
      textStyle: textStyle(legend.label),
      ...position(legend.position, false),
      orient: legend.position?.direction || 'horizontal',
      itemWidth: pick(
        { auto: 25, big: 45, medium: 18, small: 10, custom: legend.width?.cusSize },
        legend.width?.value,
        25
      ),
      itemHeight: pick(
        { auto: 14, big: 30, medium: 20, small: 10, custom: legend.height?.cusSize },
        legend.height?.value,
        14
      ),
      itemGap: pick(
        { auto: 10, far: 20, near: 5, general: 15, custom: legend.distance?.cusGap },
        legend.distance?.value,
        10
      )
    },
    series: clone(Array.isArray(config.series) ? config.series : [])
  }
  // 2. 系列：原外掛給新系列存的顏色是 null（未指定），去掉後按 ECharts 的調色盤取色；
  // 線色、填充色各自設了就各用各的，只設了一種時另一種借用它，折線的線與資料點、柱子與圖例顏色一致
  option.series.forEach((item: Record<string, any>) => {
    if (item.type === 'pie') {
      delete item.itemStyle
      for (const data of item.data ?? []) {
        // 原外掛把「選中」存成字串
        if (data.selected === 'true') {
          data.selected = true
        }
        // 去掉空的樣式物件，按餅圖的預設樣式畫
        for (const key of ['label', 'labelLine', 'itemStyle']) {
          if (
            key === 'labelLine' &&
            data[key]?.lineStyle &&
            Object.keys(data[key].lineStyle).length === 0
          ) {
            delete data[key].lineStyle
          }
          if (data[key] && Object.keys(data[key]).length === 0) {
            delete data[key]
          }
        }
      }
      // 分離型餅圖：各塊預設選中並偏移
      if (item.data?.some((data: any) => data.selectedOffset)) {
        item.selectedMode = 'multiple'
        item.selectedOffset = 5
      }
      return
    }
    const lineStyle = compact(item.lineStyle ?? {})
    const itemStyle = compact(item.itemStyle ?? {})
    const itemColor = itemStyle.color ?? lineStyle.color
    if (item.type === 'line') {
      item.lineStyle = compact({ ...lineStyle, color: lineStyle.color ?? itemStyle.color })
    } else {
      delete lineStyle.color
      item.lineStyle = lineStyle
    }
    item.itemStyle = compact({ ...itemStyle, color: itemColor })
  })
  // 3. 座標軸：餅圖沒有
  if (chartType !== 'pie') {
    const axis = config.axis ?? {}
    const valueOnX = chartType === 'bar'
    option.xAxis = [
      toAxis(axis.xAxisDown ?? {}, valueOnX),
      toAxis({ ...(axis.xAxisUp ?? {}), type: axis.xAxisUp?.type }, false)
    ]
    option.yAxis = [
      toAxis(axis.yAxisLeft ?? {}, !valueOnX),
      toAxis({ ...(axis.yAxisRight ?? {}), type: axis.yAxisRight?.type }, false)
    ]
    // 不顯示的上軸、右軸沒有型別時 ECharts 6 會報錯，補成與主軸相同的型別
    option.xAxis[1].type = option.xAxis[1].type || option.xAxis[0].type || 'category'
    option.yAxis[1].type = option.yAxis[1].type || option.yAxis[0].type || 'value'
    option.xAxis[1].position = 'top'
    option.yAxis[1].position = 'right'
    if (option.xAxis[1].type === 'category' && !option.xAxis[1].data) {
      option.xAxis[1].data = option.xAxis[0].data ?? []
    }
    if (option.yAxis[1].type === 'category' && !option.yAxis[1].data) {
      option.yAxis[1].data = option.yAxis[0].data ?? []
    }
  }
  return option
}

/** 資料區域的文字：{row: [0, 2], column: [0, 1]} → A1:B3 */
export const rangeText = (range: { row: number[]; column: number[] }) => {
  const letters = (column: number) => {
    let text = ''
    for (let c = column; c >= 0; c = Math.floor(c / 26) - 1) {
      text = String.fromCharCode(65 + (c % 26)) + text
    }
    return text
  }
  const start = letters(range.column[0]) + (range.row[0] + 1)
  const end = letters(range.column[1]) + (range.row[1] + 1)
  return start === end ? start : start + ':' + end
}

/** 新圖表的編號，格式同原外掛：chart_ + 12 位隨機字元 + _ + 時間戳 */
export const newChartId = () => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'
  let random = ''
  for (let i = 0; i < 12; i++) random += chars.charAt(Math.floor(Math.random() * chars.length))
  return 'chart_' + random + '_' + Date.now()
}
