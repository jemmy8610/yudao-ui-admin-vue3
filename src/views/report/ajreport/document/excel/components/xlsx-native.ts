/**
 * AJ Excel 快照與資源包通用 XLSX 編解碼（io.encodeXlsxWithReport、decodeXlsx）之間的公式、圖表轉換；純函式，不碰表格引擎、不請求後臺，用法見 xlsxIo.ts。
 *
 * 通用編解碼認兩樣：單元格的 f（寫成 <f> 與快取值 <v>）；快照頂層 __templateMetadata.charts 裡的通用圖表描述（同 yudao-univer 的
 * ISheetFloatingChart：分類區域、數值區域，可帶逐個系列的 series（系列名、分類、數值引用，可跨工作表），平滑、圖例顯隱與位置），
 * 其中柱形、條形、折線（含平滑）、餅、圓環圖讀寫成原生圖表。
 * 1. 瀏覽器匯出（toEncodableSnapshot）：只用檢視器這一版預覽快照（後臺、匿名分享各自按同一許可權展開、重算好的），不重新取數、不帶模板：
 *    1.1 公式：預覽的公式格值是服務端 POI 重算的結果，展開後改寫過引用的公式在 custom.ajFormula（後端 AjUniverSnapshotWriter），
 *        寫回 f，值留作快取，同服務端匯出的 xlsx；
 *    1.2 圖表：AjExcelChart 浮動圖表帶重算後的 chartData 與區域劃分（後端 AjExcelChartUtil#refreshCharts），按服務端匯出 xlsx 的口徑
 *        （AjExcelChartUtil#writeChart：不轉置時每個內容列一個系列，系列名取標題行、分類取標題列）轉成通用圖表描述，引用工作表裡同一塊單元格；
 *        顯式系列（seriesRefs，見 1.3）逐個寫成 series，引用後端展開時改寫過的區域。平滑、圖例顯隱與五個位置按 LEGEND_POSITIONS 寫出，
 *        其他圖例位置不寫（Excel 預設右側）。通用描述表達不了的（轉置、矩形區域調過系列順序、多行列標題、沒有分類列、數值區有文字、
 *        各列展開行數不同、資料標籤等樣式）及 chartData 與引用的單元格對不上的，逐個列出原因，整次匯出失敗，不靜默丟棄、不寫過期資料
 *    1.3 顯式系列 chartOptions.seriesRefs：{categoryRef, series: [{nameRef | name, valueRef}]}，引用帶工作表名（同 Excel 圖表的系列公式），
 *        chartData 由引用合成（第 0 行系列名、第 0 列分類，見 readSeriesChartData），後端展開按公式引用的規則改寫、預覽按它重取（AjExcelChartUtil）
 * 2. 瀏覽器匯入（fromNativeCharts）：編解碼還原的通用圖表描述轉成 AjExcelChart（同設計器「插入圖表」的圖表設定）：
 *    資料是圖表所在工作表裡「左側一列分類、緊挨著的若干列數值、上方可有一行系列名」的矩形時用資料區域（rangeArray，同舊圖表）；
 *    跨工作表、跨多個工作表、不相鄰的列、字面系列名等寫成顯式系列（1.3）；轉不了的逐個列出原因，作為未匯入項。
 *    AJ 圖表沒有系列顏色、資料標記點（marker）的設定，這兩項不匯入，按 AJ 的預設樣式顯示（Excel 折線圖常見的「無標記點」也是如此），
 *    不作為未匯入的原因；各系列平滑不同的整張不匯入（AJ 只有整張圖的平滑折線）
 */
import {
  AJ_EXCEL_CHART_TYPES,
  createChartOptions,
  newChartId,
  rangeText,
  refreshChartOptions
} from './excel-chart'

/** 通用圖表描述裡這裡讀寫的部分，同 yudao-univer 的 ISheetFloatingChart */
export interface NativeSheetChart {
  id: string
  sheetId?: string
  sourceSheetId?: string
  isChartSheet?: boolean
  title: string
  chartType: string
  categoryRange: string
  valueRange: string
  left: number
  top: number
  width: number
  height: number
  plotVisibleOnly?: boolean
  anchorType?: 'oneCell' | 'twoCell'
  [key: string]: any
}

/** 繪圖資源的名稱、浮動 DOM 的繪圖型別、AJ 圖表的元件鍵，同 univerWorkbench.ts 與後端 AjUniverSnapshotUtil */
const RESOURCE_DRAWING = 'SHEET_DRAWING_PLUGIN'
const DRAWING_TYPE_DOM = 8
const AJ_CHART_COMPONENT_KEY = 'AjExcelChart'
const PREVIEW_FORMULA_KEY = 'ajFormula' // 預覽公式的鍵，同後端 AjUniverSnapshotUtil#KEY_PREVIEW_FORMULA
const CELL_TYPE_BOOLEAN = 3 // 布林值的單元格型別，同 Univer 的 CellValueType.BOOLEAN
/** 繪圖項快取位置裡的行號欄寬、列標欄高（畫素），同後端 AjUniverSnapshotWriter#headerSize 的預設值；Univer 載入時按錨點重新擺放 */
const ROW_HEADER_WIDTH = 46
const COLUMN_HEADER_HEIGHT = 20
/** 通用編解碼換算畫素位置時的預設列寬、行高，同 yudao-univer 的 xlsx-chart-ooxml */
const CODEC_COLUMN_WIDTH = 88
const CODEC_ROW_HEIGHT = 24

/**
 * AJ 圖表的「型別|樣式」與通用圖表型別：只列兩邊都能原樣表達的（資料標籤、面積、分離型餅圖，通用描述裡沒有）；
 * 平滑折線是 line 加 smooth，匯入時先按 line|default 找到，再按 smooth 換成 line|smooth
 */
const CHART_TYPE_PAIRS: [string, string][] = [
  ['column|default', 'column'],
  ['column|stack', 'columnStacked'],
  ['bar|default', 'bar'],
  ['bar|stack', 'barStacked'],
  ['line|default', 'line'],
  ['line|smooth', 'line'],
  ['pie|default', 'pie'],
  ['pie|ring', 'doughnut']
]

/**
 * AJ 圖例位置（defaultOption.legend.position.value、direction）與通用描述的 legendPosition（Excel 的 t、b、l、r、tr），一一對應；
 * 其他 AJ 位置匯出時不寫（Excel 預設右側，同舊行為），匯入時沒有位置按 Excel 預設的右側
 */
const LEGEND_POSITIONS: { aj: string; direction: 'horizontal' | 'vertical'; native: string }[] = [
  { aj: 'center-top', direction: 'horizontal', native: 'top' },
  { aj: 'center-bottom', direction: 'horizontal', native: 'bottom' },
  { aj: 'left-middle', direction: 'vertical', native: 'left' },
  { aj: 'right-middle', direction: 'vertical', native: 'right' },
  { aj: 'right-top', direction: 'vertical', native: 'topRight' }
]

interface CellRange {
  row: [number, number]
  column: [number, number]
}

/** 顯式系列（檔案註釋的 1.3）：引用帶工作表名，絕對引用，如 '銷售資料'!$B$2:$B$4 */
export interface AjChartSeriesRefs {
  categoryRef: string
  series: { nameRef?: string; name?: string; valueRef: string }[]
}

/** 解析後的引用：工作表名、區域 */
interface SheetRange {
  sheetName: string
  range: CellRange
}

/** 行列尺寸：rowData、columnData 及預設行高列寬 */
type SheetGeometry = {
  rowData?: Record<string, any>
  columnData?: Record<string, any>
  defaultRowHeight?: number
  defaultColumnWidth?: number
}

const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value))

const isEmpty = (value: any) => value === undefined || value === null || value === ''

/** 單元格的文字：有值取值，富文字取文件的文字（去掉結尾的段落符） */
const cellText = (cell: any): any => {
  if (!cell) {
    return undefined
  }
  if (!isEmpty(cell.v)) {
    return cell.v
  }
  const stream = cell.p?.body?.dataStream
  return typeof stream === 'string' ? stream.replace(/\r?\n$/, '').replace(/\r/g, '\n') : cell.v
}

/** 兩個單元格值是否相同：數字按數值比，其餘按文字比（換行統一成 \n），都為空也算相同 */
const sameValue = (a: any, b: any) => {
  if (isEmpty(a) || isEmpty(b)) {
    return isEmpty(a) && isEmpty(b)
  }
  if (typeof a === 'number' || typeof b === 'number') {
    return Number(a) === Number(b)
  }
  const text = (value: any) => String(value).replace(/\r\n?/g, '\n')
  return text(a) === text(b)
}

/** 行高（列寬）：隱藏的為 0，沒有設定時用預設值；通用編解碼換算錨點用同一口徑 */
const axisSize = (geometry: SheetGeometry, index: number, isRow: boolean) => {
  const item = (isRow ? geometry.rowData : geometry.columnData)?.[index]
  if (item?.hd === 1) {
    return 0
  }
  const size = isRow ? item?.h : item?.w
  if (typeof size === 'number') {
    return size
  }
  return isRow
    ? (geometry.defaultRowHeight ?? CODEC_ROW_HEIGHT)
    : (geometry.defaultColumnWidth ?? CODEC_COLUMN_WIDTH)
}

/** 錨點（所在的格與格內偏移）→ 工作表內容區的畫素位置 */
const anchorToPx = (geometry: SheetGeometry, from: Record<string, any>) => {
  let x = Number(from.columnOffset) || 0
  for (let c = 0; c < (Number(from.column) || 0); c++) x += axisSize(geometry, c, false)
  let y = Number(from.rowOffset) || 0
  for (let r = 0; r < (Number(from.row) || 0); r++) y += axisSize(geometry, r, true)
  return { x, y }
}

/** 畫素位置 → 錨點，anchorToPx 的反向 */
const pxToAnchor = (geometry: SheetGeometry, x: number, y: number) => {
  const locate = (target: number, isRow: boolean) => {
    let index = 0
    let start = 0
    // 上限同 xlsx 的最大行列，防止尺寸全為 0（都隱藏）時死迴圈
    const max = isRow ? 1_048_575 : 16_383
    while (index < max && start + axisSize(geometry, index, isRow) <= target) {
      start += axisSize(geometry, index, isRow)
      index++
    }
    return [index, Math.max(0, target - start)]
  }
  const [column, columnOffset] = locate(x, false)
  const [row, rowOffset] = locate(y, true)
  return { column, columnOffset, row, rowOffset }
}

/** 列號轉字母：0 → A */
const columnLetters = (column: number) =>
  rangeText({ row: [0, 0], column: [column, column] }).replace(/\d+$/, '')

/** 字母轉列號：A → 0 */
const columnIndex = (letters: string) =>
  letters.split('').reduce((sum, char) => sum * 26 + char.charCodeAt(0) - 64, 0) - 1

const MAX_ROWS = 1_048_576 // xlsx 的最大行數、列數（1,048,576 行、16,384 列 XFD）
const MAX_COLUMNS = 16_384

/** 解析 'Sheet 1'!$A$2:$A$9、Sheet1!B2、B2:C9（只認一塊區域）；解析不了、超出 xlsx 的行列範圍時返回 null */
const parseRangeRef = (
  ref: string | undefined
): { sheetName?: string; range: CellRange } | null => {
  const matched = String(ref ?? '')
    .trim()
    .match(/^(?:(?:'((?:[^']|'')+)'|([^'!]+))!)?\$?([A-Z]+)\$?(\d+)(?::\$?([A-Z]+)\$?(\d+))?$/i)
  if (!matched) {
    return null
  }
  const sheetName = matched[1] !== undefined ? matched[1].replace(/''/g, "'") : matched[2]
  const rows = [Number(matched[4]) - 1, Number(matched[6] ?? matched[4]) - 1]
  const columns = [
    columnIndex(matched[3].toUpperCase()),
    columnIndex((matched[5] ?? matched[3]).toUpperCase())
  ]
  if (rows.some((n) => n < 0 || n >= MAX_ROWS) || columns.some((n) => n < 0 || n >= MAX_COLUMNS)) {
    return null
  }
  return {
    sheetName,
    range: {
      row: [Math.min(rows[0], rows[1]), Math.max(rows[0], rows[1])],
      column: [Math.min(columns[0], columns[1]), Math.max(columns[0], columns[1])]
    }
  }
}

/** 區域寫成不帶工作表名的 A1 引用：A3:A4；一格時為 A3 */
const formatRange = (range: CellRange) =>
  `${columnLetters(range.column[0])}${range.row[0] + 1}` +
  (range.row[0] === range.row[1] && range.column[0] === range.column[1]
    ? ''
    : `:${columnLetters(range.column[1])}${range.row[1] + 1}`)

/**
 * 帶工作表名的絕對引用：'銷售資料'!$B$2:$B$4；一格時為 '銷售資料'!$B$1。工作表名總加引號（編解碼、後端 POI 都認）
 *
 * @param area 一格時也寫成區域（'銷售資料'!$B$2:$B$2）：分類、數值是一段資料，後端展開時按區域延伸，不當作單格引用（只取展開的第一行）
 */
const formatSheetRef = ({ sheetName, range }: SheetRange, area = false) => {
  const cell = (row: number, column: number) => `$${columnLetters(column)}$${row + 1}`
  const single = range.row[0] === range.row[1] && range.column[0] === range.column[1]
  return (
    `'${sheetName.replace(/'/g, "''")}'!${cell(range.row[0], range.column[0])}` +
    (single && !area ? '' : `:${cell(range.row[1], range.column[1])}`)
  )
}

/** 按名稱找工作表（不區分大小寫，同 Excel）；同名時取第一個 */
const findSheet = (snapshot: Record<string, any>, name: string): Record<string, any> | null => {
  const lower = name.toLowerCase()
  for (const sheetId of snapshot.sheetOrder ?? Object.keys(snapshot.sheets ?? {})) {
    const sheet = snapshot.sheets?.[sheetId]
    if (sheet && String(sheet.name ?? '').toLowerCase() === lower) {
      return sheet
    }
  }
  return null
}

/** 區域是一行或一列 */
const isLine = (range: CellRange) =>
  range.row[0] === range.row[1] || range.column[0] === range.column[1]

/**
 * 按引用讀一行或一列單元格的文字（同 cellText），按行（一列時）或列（一行時）的順序；
 * 截到工作表的行數、列數（rowCount、columnCount），同後端 AjExcelChartUtil 按工作表的有效範圍擷取
 *
 * @return 各格的值；引用解析不了、工作表不存在、不是一行或一列時返回原因
 */
const readLine = (snapshot: Record<string, any>, ref: string | undefined): any[] | string => {
  const parsed = parseRangeRef(ref)
  if (!parsed || parsed.sheetName === undefined) {
    return `引用 ${ref || '（空）'} 不是帶工作表名的單元格區域`
  }
  const sheet = findSheet(snapshot, parsed.sheetName)
  if (!sheet) {
    return `引用的工作表「${parsed.sheetName}」不存在`
  }
  const { row, column } = parsed.range
  if (!isLine(parsed.range)) {
    return `引用 ${ref} 不是一行或一列`
  }
  const limit = (count: any, last: number) =>
    Number(count) > 0 ? Math.min(last, Number(count) - 1) : last
  const cells = sheet.cellData ?? {}
  const values: any[] = []
  for (let r = row[0]; r <= limit(sheet.rowCount, row[1]); r++) {
    for (let c = column[0]; c <= limit(sheet.columnCount, column[1]); c++) {
      values.push(cellText(cells[r]?.[c]))
    }
  }
  return values
}

/** 顯式系列是否結構完整：有分類引用、至少一個系列，每個系列有數值引用 */
const isSeriesRefs = (refs: any): refs is AjChartSeriesRefs =>
  !!refs &&
  typeof refs === 'object' &&
  typeof refs.categoryRef === 'string' &&
  Array.isArray(refs.series) &&
  refs.series.length > 0 &&
  refs.series.every((item: any) => item && typeof item.valueRef === 'string')

/**
 * 按顯式系列的引用從快照的單元格合成 chartData（檔案註釋的 1.3）：第 0 行為 [空, 各系列名]，之後每行為 [分類, 各系列的值]，
 * 行數取分類與各系列中最長的，短的補空，末尾分類、各值都為空的行去掉（中間的空位保留：引用超出工作表行列數的部分都是空的，
 * 前端按 rowCount、後端按有效範圍擷取後結果相同）；系列名取 nameRef 的單元格，沒有時用字面的 name，都沒有時為「系列N」（同 Excel）。
 * 設計器儲存前、瀏覽器匯入與匯出共用，同後端 AjExcelChartUtil 預覽時按改寫後的引用重取的口徑
 *
 * @return chartData；引用解析不了、工作表不存在時返回原因
 */
export const readSeriesChartData = (
  snapshot: Record<string, any>,
  refs: AjChartSeriesRefs
): { v: any; m: string }[][] | string => {
  if (!isSeriesRefs(refs)) {
    return '顯式系列不完整'
  }
  const point = (value: any) => ({ v: value, m: isEmpty(value) ? '' : String(value) })
  const category = readLine(snapshot, refs.categoryRef)
  if (typeof category === 'string') {
    return category
  }
  const names: any[] = []
  const values: any[][] = []
  for (let i = 0; i < refs.series.length; i++) {
    const item = refs.series[i]
    const line = readLine(snapshot, item.valueRef)
    if (typeof line === 'string') {
      return line
    }
    values.push(line)
    if (item.nameRef) {
      const name = readLine(snapshot, item.nameRef)
      if (typeof name === 'string') {
        return name
      }
      names.push(name[0])
    } else {
      names.push(isEmpty(item.name) ? `系列${i + 1}` : item.name)
    }
  }
  let rows = Math.max(category.length, ...values.map((line) => line.length))
  while (rows > 0 && [category, ...values].every((line) => isEmpty(line[rows - 1]))) rows--
  const chartData = [[point(''), ...names.map(point)]]
  for (let k = 0; k < rows; k++) {
    chartData.push([point(category[k]), ...values.map((line) => point(line[k]))])
  }
  return chartData
}

/**
 * 顯式系列的引用失效時清空 chartData：第 0 行的系列名保留，其餘各格為空（行列數不變），不再顯示、儲存舊的資料；
 * 同後端 AjExcelChartUtil 預覽時引用失效的處理
 */
export const blankChartData = (chartData: any[][]): any[][] =>
  chartData.map((line, i) =>
    i === 0 || !Array.isArray(line) ? line : line.map(() => ({ v: null, m: '' }))
  )

/** chartData 裡一格的值：物件取 v，v 為空時取 m */
const pointValue = (point: any) =>
  point && typeof point === 'object' ? (isEmpty(point.v) ? point.m : point.v) : point

/** AJ 圖表的平滑、圖例 → 通用描述的 smooth、showLegend、legendPosition（見 LEGEND_POSITIONS） */
const toNativeLooks = (options: Record<string, any>, style: string, chartType: string) => {
  const looks: Partial<NativeSheetChart> = {}
  if (chartType === 'line' && style === 'smooth') {
    looks.smooth = true
  }
  const legend = options.defaultOption?.legend
  if (legend?.show === false) {
    looks.showLegend = false
  } else {
    const found = LEGEND_POSITIONS.find((item) => item.aj === legend?.position?.value)
    if (found) {
      looks.legendPosition = found.native
    }
  }
  return looks
}

/** 通用描述的圖例 → AJ 圖例的顯隱、位置與方向（沒有位置按 Excel 預設的右側；不認識的位置不改） */
const applyNativeLegend = (options: Record<string, any>, chart: NativeSheetChart) => {
  const legend = (options.defaultOption.legend ??= {})
  if (chart.showLegend === false) {
    legend.show = false
    return
  }
  legend.show = true
  const found = LEGEND_POSITIONS.find((item) => item.native === (chart.legendPosition ?? 'right'))
  if (found) {
    legend.position = { ...legend.position, value: found.aj, direction: found.direction }
  }
}

/** AJ 圖表型別、樣式的顯示名，如「平滑折線圖」；不認識時原樣返回 */
const chartTypeLabel = (type: string, style: string) => {
  const group = AJ_EXCEL_CHART_TYPES.find((item) => item.type === type)
  const found = group?.styles.find((item) => item.style === style)
  return found?.name ?? (type ? `${type}|${style}` : '未設定')
}

/** 讀繪圖資源 { 工作表編號: { data: { 繪圖編號: 繪圖項 }, order: [繪圖編號] } }；沒有或解析失敗時為 null */
const readDrawings = (snapshot: Record<string, any>): Record<string, any> | null => {
  const resource = (snapshot.resources ?? []).find((item: any) => item?.name === RESOURCE_DRAWING)
  if (!resource?.data) {
    return null
  }
  try {
    const drawings = JSON.parse(resource.data)
    return drawings && typeof drawings === 'object' ? drawings : null
  } catch {
    return null
  }
}

/** 寫回繪圖資源：沒有時新增 */
const writeDrawings = (snapshot: Record<string, any>, drawings: Record<string, any>) => {
  if (!Array.isArray(snapshot.resources)) {
    snapshot.resources = []
  }
  const data = JSON.stringify(drawings)
  const resource = snapshot.resources.find((item: any) => item?.name === RESOURCE_DRAWING)
  if (resource) {
    resource.data = data
  } else {
    snapshot.resources.push({ name: RESOURCE_DRAWING, data })
  }
}

/** 是否 AJ 圖表的繪圖物件 */
const isAjChart = (item: any) =>
  item?.drawingType === DRAWING_TYPE_DOM && item?.componentKey === AJ_CHART_COMPONENT_KEY

// ========== 瀏覽器匯出：預覽快照 → 可編碼的快照 ==========

/**
 * 圖表的位置、大小：錨點按通用編碼器的同一口徑換成畫素，寫出時還原成同一錨點
 *
 * @return 工作表內容區的畫素位置與大小；沒有大小時返回原因
 */
const nativePlacement = (
  item: Record<string, any>,
  sheet: Record<string, any>
): { left: number; top: number; width: number; height: number } | string => {
  const anchor = item.sheetTransform?.from ?? item.axisAlignSheetTransform?.from
  const transform = item.transform ?? {}
  const width = Number(transform.width)
  const height = Number(transform.height)
  if (!(width > 0) || !(height > 0)) {
    return '沒有位置或大小'
  }
  const origin = anchor
    ? anchorToPx(sheet, anchor)
    : {
        x: Math.max(0, (Number(transform.left) || 0) - ROW_HEADER_WIDTH),
        y: Math.max(0, (Number(transform.top) || 0) - COLUMN_HEADER_HEIGHT)
      }
  return { left: origin.x, top: origin.y, width, height }
}

/**
 * 顯式系列（檔案註釋的 1.3）轉成通用描述的 series：引用取預覽快照裡後端展開時改寫過的區域，先按它從單元格重取一遍，
 * 與 chartData 對不上時報錯（不寫過期資料）；系列按顯示順序寫出，餅圖只寫排在第一位的
 *
 * @return 分類、數值區域與各系列；表達不了時返回原因
 */
const toNativeSeries = (
  options: Record<string, any>,
  snapshot: Record<string, any>,
  pie: boolean
): Pick<NativeSheetChart, 'categoryRange' | 'valueRange' | 'series'> | string => {
  // 1. 引用的單元格須與 chartData 一致
  const refs = options.seriesRefs
  const expected = readSeriesChartData(snapshot, refs)
  if (typeof expected === 'string') {
    return expected
  }
  const chartData = options.chartData
  const mismatch = '圖表資料與系列引用的單元格不一致'
  if (!Array.isArray(chartData) || chartData.length !== expected.length) {
    return mismatch
  }
  for (let i = 0; i < expected.length; i++) {
    const line = chartData[i]
    if (!Array.isArray(line) || line.length !== expected[i].length) {
      return mismatch
    }
    for (let j = 0; j < line.length; j++) {
      if (!sameValue(pointValue(line[j]), pointValue(expected[i][j]))) {
        return mismatch
      }
    }
  }
  // 2. 數值須是數字
  for (let i = 1; i < expected.length; i++) {
    for (let j = 1; j < expected[i].length; j++) {
      const value = expected[i][j].v
      if (!isEmpty(value) && (typeof value !== 'number' || !Number.isFinite(value))) {
        return '數值區域有不是數字的單元格'
      }
    }
  }
  // 3. 引用統一成帶引號的絕對引用（分類、數值一格時也寫成區域）；按顯示順序（{原系列下標: 顯示位置}）排列。
  //    沒有系列名的只寫 nameRef: null，不把顯示用的「系列N」寫成真的標題（Excel 開啟時同樣顯示預設的「系列N」）
  const normalize = (ref: string, area: boolean) => {
    const parsed = parseRangeRef(ref)!
    return formatSheetRef({ sheetName: parsed.sheetName!, range: parsed.range }, area)
  }
  const categoryRange = normalize(refs.categoryRef, true)
  const count = refs.series.length
  const order = options.chartDataSeriesOrder
  const series: NonNullable<NativeSheetChart['series']> = []
  refs.series.forEach((item: AjChartSeriesRefs['series'][number], i: number) => {
    const position = order && order.length === count && Number.isInteger(order[i]) ? order[i] : i
    series[position] = {
      ...(item.nameRef
        ? { nameRef: normalize(item.nameRef, false) }
        : isEmpty(item.name)
          ? { nameRef: null }
          : { nameRef: null, name: String(item.name) }),
      categoryRange,
      valueRange: normalize(item.valueRef, true)
    }
  })
  const written = (pie ? series.slice(0, 1) : series).filter(Boolean)
  if (written.length !== (pie ? 1 : count)) {
    return '系列順序不完整'
  }
  return { categoryRange, valueRange: written[0].valueRange, series: written }
}

/**
 * 一個 AJ 圖表轉成通用圖表描述，規則見檔案註釋的 1.2
 *
 * @return 通用圖表描述；表達不了時返回原因
 */
const toNativeChart = (
  item: Record<string, any>,
  sheet: Record<string, any>,
  sheetId: string,
  snapshot: Record<string, any>
): NativeSheetChart | string => {
  // 1. 型別、樣式、圖例
  const options = item.data?.chartOptions
  if (!options || typeof options !== 'object') {
    return '沒有圖表設定'
  }
  const [, type = '', style = 'default'] = String(options.chartAllType || '').split('|')
  const chartType = CHART_TYPE_PAIRS.find(([aj]) => aj === `${type}|${style}`)?.[1]
  if (!chartType) {
    return `「${chartTypeLabel(type, style)}」沒有對應的 Excel 原生圖表`
  }
  if (options.rangeConfigCheck) {
    return '按行取系列（轉置）'
  }
  const title = options.defaultOption?.title
  const common = {
    id: String(item.drawingId ?? options.chart_id ?? item.data?.chart_id ?? newChartId()),
    sheetId,
    title: title?.show && String(title.text ?? '').trim() ? String(title.text) : '',
    chartType,
    ...toNativeLooks(options, style, type),
    // AJ 的圖表資料含隱藏行，同預覽；錨點同服務端匯出，隨單元格移動、縮放
    plotVisibleOnly: false,
    anchorType: 'twoCell' as const
  }

  // 2. 顯式系列：逐個寫成 series
  if (options.seriesRefs) {
    const placement = nativePlacement(item, sheet)
    if (typeof placement === 'string') {
      return placement
    }
    const series = toNativeSeries(
      options,
      snapshot,
      chartType === 'pie' || chartType === 'doughnut'
    )
    if (typeof series === 'string') {
      return series
    }
    return {
      ...common,
      ...series,
      ...placement
    }
  }

  // 3. 資料區域：chartData 須正好是工作表裡這塊矩形（各列展開行數不同、按模板行配對時對不上）
  const range =
    Array.isArray(options.rangeArray) && options.rangeArray.length === 1
      ? options.rangeArray[0]
      : null
  const split = options.rangeSplitArray
  const chartData = options.chartData
  if (!range || !split?.content || !Array.isArray(chartData)) {
    return '沒有資料區域'
  }
  const [r0, r1] = range.row ?? []
  const [c0, c1] = range.column ?? []
  if (![r0, r1, c0, c1].every(Number.isInteger)) {
    return '沒有資料區域'
  }
  const cells = sheet.cellData ?? {}
  const cellAt = (r: number, c: number) => cells[r]?.[c]
  const mismatch = '資料區域各列展開的行數不同，圖表資料不是工作表裡的同一塊單元格'
  if (chartData.length !== r1 - r0 + 1) {
    return mismatch
  }
  for (let i = 0; i < chartData.length; i++) {
    const line = chartData[i]
    if (!Array.isArray(line) || line.length !== c1 - c0 + 1) {
      return mismatch
    }
    for (let j = 0; j < line.length; j++) {
      const point = line[j]
      const value =
        point && typeof point === 'object' ? (isEmpty(point.v) ? point.m : point.v) : point
      if (!sameValue(value, cellText(cellAt(r0 + i, c0 + j)))) {
        return mismatch
      }
    }
  }

  // 4. 分類：須有標題列且只有一列；系列名：標題行至多一行，沒有標題行時數值區域上方一格須為空（否則 Excel 會拿它當系列名）
  const content = split.content
  const coltitle = split.coltitle
  const rowtitle = split.rowtitle
  if (!coltitle) {
    return '沒有分類列（標題列）'
  }
  if (coltitle.column[0] !== coltitle.column[1]) {
    return '分類取了多列標題'
  }
  if (rowtitle && rowtitle.row[0] !== rowtitle.row[1]) {
    return '系列名取了多行標題'
  }
  const rows: [number, number] = [r0 + content.row[0], r0 + content.row[1]]
  const columns: [number, number] = [c0 + content.column[0], c0 + content.column[1]]
  if (rows[0] > rows[1] || columns[0] > columns[1]) {
    return '沒有數值區域'
  }
  // 餅圖只畫排在第一位的系列，其他圖表的系列須是原順序（{原系列下標: 顯示位置}）
  const count = columns[1] - columns[0] + 1
  const order = options.chartDataSeriesOrder
  const positions = Array.from({ length: count }, (_, i) =>
    order && order.length === count && Number.isInteger(order[i]) ? order[i] : i
  )
  if (chartType === 'pie' || chartType === 'doughnut') {
    const first = columns[0] + Math.max(0, positions.indexOf(0))
    columns[0] = first
    columns[1] = first
  } else if (positions.some((position, i) => position !== i)) {
    return '調整過系列順序'
  }
  const headerRow = rows[0] - 1
  for (let c = columns[0]; c <= columns[1]; c++) {
    if (!rowtitle && headerRow >= 0 && !isEmpty(cellText(cellAt(headerRow, c)))) {
      return '數值區域上方有內容但沒有作為系列名'
    }
    if (rowtitle && cellAt(headerRow, c)?.p && isEmpty(cellAt(headerRow, c)?.v)) {
      return '系列名是富文字'
    }
    for (let r = rows[0]; r <= rows[1]; r++) {
      const value = cellAt(r, c)?.v
      if (!isEmpty(value) && (typeof value !== 'number' || !Number.isFinite(value))) {
        return '數值區域有不是數字的單元格'
      }
    }
  }
  const categoryColumn = c0 + coltitle.column[0]
  for (let r = rows[0]; r <= rows[1]; r++) {
    const cell = cellAt(r, categoryColumn)
    if (cell?.p && isEmpty(cell.v)) {
      return '分類是富文字'
    }
  }

  // 5. 位置、大小
  const placement = nativePlacement(item, sheet)
  if (typeof placement === 'string') {
    return placement
  }
  return {
    ...common,
    categoryRange: formatRange({ row: rows, column: [categoryColumn, categoryColumn] }),
    valueRange: formatRange({ row: rows, column: columns }),
    ...placement
  }
}

/**
 * 預覽快照轉成通用編碼器能原樣編碼的快照（在副本上改），規則見檔案註釋的 1：公式寫回 f、值留作快取；
 * AjExcelChart 浮動圖表轉成 __templateMetadata.charts 的通用描述，並從繪圖資源裡去掉。有圖表表達不了時拋錯，列出各圖表的原因
 */
export const toEncodableSnapshot = (preview: Record<string, any>): Record<string, any> => {
  const snapshot = clone(preview)
  // 1. 公式：custom.ajFormula 寫回 f；布林結果按布林快取（預覽裡是 1、0）
  for (const sheet of Object.values<Record<string, any>>(snapshot.sheets ?? {})) {
    for (const row of Object.values<Record<string, any>>(sheet?.cellData ?? {})) {
      for (const cell of Object.values<Record<string, any>>(row ?? {})) {
        const formula = cell?.custom?.[PREVIEW_FORMULA_KEY]
        if (typeof formula !== 'string' || !formula.trim()) {
          continue
        }
        cell.f = formula.trim().startsWith('=') ? formula.trim() : '=' + formula.trim()
        if (cell.t === CELL_TYPE_BOOLEAN && typeof cell.v === 'number') {
          cell.v = cell.v !== 0
        }
        delete cell.custom[PREVIEW_FORMULA_KEY]
        if (Object.keys(cell.custom).length === 0) {
          delete cell.custom
        }
      }
    }
  }
  // 2. 圖表：逐個轉換，轉不了的記下原因；轉過的從繪圖資源裡去掉（編碼器只認通用描述）
  const charts: NativeSheetChart[] = []
  const problems: string[] = []
  const drawings = readDrawings(snapshot)
  for (const [sheetId, sheetDrawings] of Object.entries<Record<string, any>>(drawings ?? {})) {
    const data = sheetDrawings?.data
    if (!data || typeof data !== 'object') {
      continue
    }
    const sheet = snapshot.sheets?.[sheetId]
    for (const [id, item] of Object.entries<Record<string, any>>(data)) {
      if (!isAjChart(item)) {
        continue
      }
      const result = sheet ? toNativeChart(item, sheet, sheetId, snapshot) : '所在的工作表不存在'
      if (typeof result === 'string') {
        // 圖表的稱呼：有顯示的標題用標題，否則用左上角所在的單元格
        const title = item.data?.chartOptions?.defaultOption?.title
        const from = item.sheetTransform?.from ?? item.axisAlignSheetTransform?.from
        const name =
          title?.show && title.text
            ? `「${title.text}」`
            : from
              ? `（${rangeText({ row: [from.row, from.row], column: [from.column, from.column] })} 處）`
              : ''
        problems.push(`工作表「${sheet?.name || sheetId}」的圖表${name}${result}`)
        continue
      }
      charts.push(result)
      delete data[id]
      if (Array.isArray(sheetDrawings.order)) {
        sheetDrawings.order = sheetDrawings.order.filter((drawingId: string) => drawingId !== id)
      }
    }
  }
  if (problems.length) {
    throw new Error(`以下圖表不能在瀏覽器端原樣匯出為 Excel 原生圖表：${problems.join('；')}`)
  }
  if (drawings) {
    writeDrawings(snapshot, drawings)
  }
  // 預覽快照不帶元件模板資料；匯出的圖表只取上面轉換的，與螢幕上的一致
  snapshot.__templateMetadata = { charts }
  return snapshot
}

// ========== 瀏覽器匯入：通用圖表描述 → AJ 圖表 ==========

/** 原生圖表的一個系列（解析後的引用）：系列名引用或字面名、分類、數值 */
interface NativeSeries {
  nameRef: SheetRange | null
  name?: string
  category: SheetRange | null
  value: SheetRange
}

/** 工作表名是否相同（不區分大小寫，同 findSheet） */
const sameSheet = (a: string, b: string) => a.toLowerCase() === b.toLowerCase()

/**
 * 原生圖表的各個系列：有 series 時逐個取（沒寫分類的用圖表的分類）；沒有時數值區域每列（seriesOrientation 為 rows 時每行）一個，
 * 數值區域上方一行（左側一列）有內容且沒有關掉 hasSeriesHeader 時，系列名取那一格，同舊的匯入。引用不帶工作表名時
 * 取 sourceSheetId 的工作表，沒有時取圖表所在的工作表
 *
 * @return 各系列；引用解析不了時返回原因
 */
const nativeSeries = (
  snapshot: Record<string, any>,
  chart: NativeSheetChart,
  sheet: Record<string, any>
): NativeSeries[] | string => {
  const defaultName = chart.sourceSheetId
    ? snapshot.sheets?.[chart.sourceSheetId]?.name
    : sheet.name
  if (typeof defaultName !== 'string') {
    return '資料所在的工作表不存在'
  }
  // 空引用為 null，解析不了為 undefined
  const parse = (ref: any): SheetRange | null | undefined => {
    if (isEmpty(ref)) {
      return null
    }
    const parsed = parseRangeRef(ref)
    return parsed ? { sheetName: parsed.sheetName ?? defaultName, range: parsed.range } : undefined
  }
  // 1. 逐個系列
  if (Array.isArray(chart.series) && chart.series.length) {
    const list: NativeSeries[] = []
    for (const item of chart.series) {
      const value = parse(item?.valueRange)
      const category = parse(item?.categoryRange ?? chart.categoryRange)
      const nameRef = parse(item?.nameRef)
      if (!value || category === undefined || nameRef === undefined) {
        return '系列的引用不是一塊單元格區域'
      }
      list.push({ value, category, nameRef, name: nameRef ? undefined : item?.name })
    }
    return list
  }
  // 2. 數值區域按列（行）切成系列
  const value = parse(chart.valueRange)
  const category = parse(chart.categoryRange)
  if (!value || category === undefined) {
    return '資料區域不是一塊單元格區域'
  }
  const byRow = chart.seriesOrientation === 'rows'
  const { row, column } = value.range
  const cells = findSheet(snapshot, value.sheetName)?.cellData ?? {}
  const header = byRow ? column[0] - 1 : row[0] - 1
  const count = byRow ? row[1] - row[0] + 1 : column[1] - column[0] + 1
  const headerAt = (i: number): CellRange =>
    byRow
      ? { row: [row[0] + i, row[0] + i], column: [header, header] }
      : { row: [header, header], column: [column[0] + i, column[0] + i] }
  let hasHeader = false
  for (let i = 0; header >= 0 && chart.hasSeriesHeader !== false && i < count; i++) {
    const at = headerAt(i)
    hasHeader ||= !isEmpty(cellText(cells[at.row[0]]?.[at.column[0]]))
  }
  return Array.from({ length: count }, (_, i) => ({
    value: {
      sheetName: value.sheetName,
      range: byRow
        ? { row: [row[0] + i, row[0] + i], column }
        : { row, column: [column[0] + i, column[0] + i] }
    },
    category,
    nameRef: hasHeader ? { sheetName: value.sheetName, range: headerAt(i) } : null
  }))
}

/**
 * 各系列是否正好是圖表所在工作表裡「左側一列分類、緊挨著的若干列數值、上方可有一行系列名」的矩形（舊圖表的資料區域）：
 * 系列名要麼都取數值上方一行的單元格，要麼都沒有（這時上方一行須為空，否則 AJ 會把它當系列名）
 *
 * @return 資料區域與是否有標題行；不是時返回 null，按顯式系列匯入
 */
const asRectangle = (
  list: NativeSeries[],
  sheet: Record<string, any>
): { range: CellRange; hasHeader: boolean } | null => {
  const name = String(sheet.name ?? '')
  const own = (ref: SheetRange | null) => !ref || sameSheet(ref.sheetName, name)
  if (
    !list.every(
      (item) => item.category && own(item.category) && own(item.value) && own(item.nameRef)
    )
  ) {
    return null
  }
  const rows = list[0].value.range.row
  const first = list[0].value.range.column[0]
  const category = list[0].category!.range
  const sameRange = (a: CellRange, b: CellRange) =>
    a.row[0] === b.row[0] &&
    a.row[1] === b.row[1] &&
    a.column[0] === b.column[0] &&
    a.column[1] === b.column[1]
  const columnRange = (column: number): CellRange => ({ row: rows, column: [column, column] })
  if (!sameRange(category, columnRange(first - 1))) {
    return null
  }
  if (
    !list.every(
      (item, i) =>
        sameRange(item.value.range, columnRange(first + i)) &&
        sameRange(item.category!.range, category)
    )
  ) {
    return null
  }
  const headerRow = rows[0] - 1
  const named = list.every(
    (item, i) =>
      item.nameRef &&
      sameRange(item.nameRef.range, { row: [headerRow, headerRow], column: [first + i, first + i] })
  )
  const unnamed = list.every((item) => !item.nameRef && isEmpty(item.name))
  if (!named && !unnamed) {
    return null
  }
  if (unnamed && headerRow >= 0) {
    const cells = sheet.cellData ?? {}
    if (list.some((_, i) => !isEmpty(cellText(cells[headerRow]?.[first + i])))) {
      return null
    }
  }
  return {
    range: {
      row: [named ? headerRow : rows[0], rows[1]],
      column: [first - 1, first + list.length - 1]
    },
    hasHeader: named
  }
}

/**
 * 各系列寫成顯式系列（檔案註釋的 1.3）：AJ 只有一條分類軸，各系列的分類須是同一塊一行或一列的區域；
 * 數值是一行或一列，系列名引用是一格
 *
 * @return 顯式系列；表達不了時返回原因
 */
const toSeriesRefs = (list: NativeSeries[]): AjChartSeriesRefs | string => {
  const category = list[0].category
  if (!category) {
    return '沒有分類區域'
  }
  if (!isLine(category.range)) {
    return '分類不是一行或一列'
  }
  // 分類、數值一格時也寫成區域（見 formatSheetRef），系列名是一格
  const categoryRef = formatSheetRef(category, true)
  const series: AjChartSeriesRefs['series'] = []
  for (const item of list) {
    if (
      !item.category ||
      formatSheetRef(item.category, true).toLowerCase() !== categoryRef.toLowerCase()
    ) {
      return '各系列的分類不是同一塊區域'
    }
    if (!isLine(item.value.range)) {
      return '系列的數值不是一行或一列'
    }
    const valueRef = formatSheetRef(item.value, true)
    if (item.nameRef) {
      const { row, column } = item.nameRef.range
      if (row[0] !== row[1] || column[0] !== column[1]) {
        return '系列名不是一個單元格'
      }
      series.push({ nameRef: formatSheetRef(item.nameRef), valueRef })
    } else if (!isEmpty(item.name)) {
      series.push({ name: String(item.name), valueRef })
    } else {
      series.push({ valueRef })
    }
  }
  return { categoryRef, series }
}

/**
 * 一個通用圖表描述轉成 AJ 圖表的繪圖項，規則見檔案註釋的 2
 *
 * @return 繪圖項；轉不了時返回原因
 */
const toAjChartDrawing = (
  snapshot: Record<string, any>,
  chart: NativeSheetChart
): { sheetId: string; drawing: Record<string, any> } | string => {
  // 1. 型別與工作表；平滑折線換成 line|smooth（各系列須一致）
  let ajType = CHART_TYPE_PAIRS.find(([, native]) => native === chart.chartType)?.[0]
  if (!ajType) {
    return `型別 ${chart.chartType || '未知'} 沒有對應的 AJ 圖表`
  }
  if (chart.isChartSheet) {
    return '是獨立的圖表工作表'
  }
  if (chart.yAxisScale === 'log') {
    return '用了對數座標軸'
  }
  if ((chart.trendline && chart.trendline !== 'none') || chart.errorBars?.length || chart.threeD) {
    return '帶趨勢線、誤差線或三維效果'
  }
  const sheetId = String(chart.sheetId ?? '')
  const sheet = snapshot.sheets?.[sheetId]
  if (!sheet) {
    return '所在的工作表不存在'
  }
  if (ajType === 'line|default') {
    const flags: boolean[] = chart.series?.length
      ? chart.series.map((item: any) => item?.smooth ?? chart.smooth === true)
      : [chart.smooth === true]
    if (flags.some((flag) => flag !== flags[0])) {
      return '各系列的平滑設定不同'
    }
    if (flags[0]) {
      ajType = 'line|smooth'
    }
  }
  // 2. 各系列的引用
  const list = nativeSeries(snapshot, chart, sheet)
  if (typeof list === 'string') {
    return list
  }
  // 3. 資料：圖表所在工作表裡的矩形用資料區域（同舊圖表），其他寫成顯式系列；標題行列固定，不按內容識別
  let chartData: { v: any; m: string }[][]
  let rangeArray: CellRange[] = []
  let rangeTxt: string
  let seriesRefs: AjChartSeriesRefs | undefined
  let hasHeader = true
  const rectangle = asRectangle(list, sheet)
  if (rectangle) {
    const { range } = rectangle
    const cells = sheet.cellData ?? {}
    hasHeader = rectangle.hasHeader
    chartData = []
    for (let r = range.row[0]; r <= range.row[1]; r++) {
      const line: { v: any; m: string }[] = []
      for (let c = range.column[0]; c <= range.column[1]; c++) {
        const text = cellText(cells[r]?.[c])
        line.push({ v: text, m: isEmpty(text) ? '' : String(text) })
      }
      chartData.push(line)
    }
    rangeArray = [range]
    rangeTxt = rangeText(range)
  } else {
    const refs = toSeriesRefs(list)
    if (typeof refs === 'string') {
      return refs
    }
    const data = readSeriesChartData(snapshot, refs)
    if (typeof data === 'string') {
      return data
    }
    chartData = data
    seriesRefs = refs
    rangeTxt = [refs.categoryRef, ...refs.series.map((item) => item.valueRef)].join(',')
  }
  // 4. 圖表設定：同「插入圖表」；標題、圖例按原生圖表
  const id = newChartId()
  let chartOptions = createChartOptions(id, `echarts|${ajType}`, chartData, rangeArray, rangeTxt)
  chartOptions.rangeRowCheck = { exits: hasHeader, range: [0, 0] }
  chartOptions.rangeColCheck = { exits: true, range: [0, 0] }
  if (seriesRefs) {
    chartOptions.seriesRefs = seriesRefs
  }
  chartOptions = refreshChartOptions(chartOptions)
  if (chart.title) {
    chartOptions.defaultOption.title = {
      ...chartOptions.defaultOption.title,
      show: true,
      text: chart.title
    }
  }
  applyNativeLegend(chartOptions, chart)
  // 5. 位置：編解碼按 rowData、columnData（不含預設行高列寬）換算的畫素，按同一口徑還原錨點
  const geometry = { rowData: sheet.rowData, columnData: sheet.columnData }
  const left = Math.max(0, Number(chart.left) || 0)
  const top = Math.max(0, Number(chart.top) || 0)
  const width = Math.max(1, Number(chart.width) || 480)
  const height = Math.max(1, Number(chart.height) || 288)
  const anchor = {
    from: pxToAnchor(geometry, left, top),
    to: pxToAnchor(geometry, left + width, top + height)
  }
  return {
    sheetId,
    drawing: {
      unitId: snapshot.id,
      subUnitId: sheetId,
      drawingId: id,
      drawingType: DRAWING_TYPE_DOM,
      componentKey: AJ_CHART_COMPONENT_KEY,
      allowTransform: true,
      transform: { left: left + ROW_HEADER_WIDTH, top: top + COLUMN_HEADER_HEIGHT, width, height },
      sheetTransform: anchor,
      axisAlignSheetTransform: clone(anchor),
      data: { chart_id: id, sheetIndex: sheetId, needRangeShow: false, chartOptions }
    }
  }
}

/**
 * 把編解碼還原的通用圖表描述轉成 AJ 圖表，寫進快照的繪圖資源（就地修改），規則見檔案註釋的 2
 *
 * @return 沒有匯入的圖表及原因
 */
export const fromNativeCharts = (
  snapshot: Record<string, any>,
  charts: NativeSheetChart[]
): string[] => {
  const problems: string[] = []
  if (!charts.length) {
    return problems
  }
  const drawings = readDrawings(snapshot) ?? {}
  let added = 0
  charts.forEach((chart, index) => {
    const result = toAjChartDrawing(snapshot, chart)
    if (typeof result === 'string') {
      const sheetName = snapshot.sheets?.[chart.sheetId ?? '']?.name || chart.sheetId || ''
      const name = chart.title ? `「${chart.title}」` : `（第 ${index + 1} 個）`
      problems.push(`工作表「${sheetName}」的圖表${name}${result}`)
      return
    }
    const sheetDrawings = (drawings[result.sheetId] ??= { data: {}, order: [] })
    sheetDrawings.data ??= {}
    sheetDrawings.order ??= Object.keys(sheetDrawings.data)
    sheetDrawings.data[result.drawing.drawingId] = result.drawing
    sheetDrawings.order.push(result.drawing.drawingId)
    added++
  })
  if (added) {
    writeDrawings(snapshot, drawings)
  }
  return problems
}
