/**
 * 統計圖族的資料整形：瀑布圖、關係圖、箱線圖、K 線圖、日曆熱力圖、平行座標、主題河流、極座標柱，都是不依賴元件例項的純函式。
 * 靜態資料直接是這裡的行；動態資料由 chartData.ts 按欄位用途換成同名的行後再整形（同桑基圖、矩形樹圖），兩邊規則一致。
 * 旭日圖與矩形樹圖同為「路徑、數值」的行，直接複用 flowChartData.ts 的 buildTreemapData。
 *
 * 對映嚴格：每種圖只讀自己用途名的鍵（如 K 線只認 open、close、low、high），不按列的先後猜欄位；
 * 缺值、非數字、不合法的行按各函式註釋跳過或留空，不補 0 冒充資料。
 */
import { toName, toNumber } from './flow-chart-data'

/** 有限數字；其餘（NaN、Infinity）為 null */
const toFinite = (value: unknown): number | null => {
  const num = toNumber(value)
  return Number.isFinite(num) ? num : null
}

// ========== 瀑布圖 ==========

/** 瀑布圖的一行：名稱、數值；type 可選，標記期初、合計 */
export interface WaterfallRow {
  name?: unknown
  value?: unknown
  type?: unknown
}

/** 瀑布圖的一根柱子：start、end 為柱子兩端的累計值 */
export interface WaterfallBar {
  name: string
  kind: 'start' | 'increase' | 'decrease' | 'total' // start 期初（從 0 畫到數值）、increase 增加、decrease 減少、total 合計（從 0 畫到當前累計）
  change: number // 本行數值：期初為數值本身，增減為變化量，合計為當前累計
  start: number
  end: number
}

const WATERFALL_START_TYPES = new Set(['start', 'begin', '期初', '初始']) // type 列裡表示期初、合計的寫法（不區分大小寫）
const WATERFALL_TOTAL_TYPES = new Set(['total', 'subtotal', 'end', '合計', '小計', '期末', '總計'])

/**
 * 瀑布圖的柱子
 *
 * 1. 名稱為空的行忽略；
 * 2. type 為 total、合計、小計、期末等的行是合計柱：從 0 畫到當前累計，數值列可以為空；
 * 3. type 為 start、期初的行，或開啟「首行為期初」時第一個沒有 type 的有效行，是期初柱：累計重置為它的數值；
 * 4. 其餘行是增減：數值不是數字的行忽略，正數為增加、負數為減少（0 按增加）；
 * 5. 開啟「自動追加期末」且最後一根不是合計柱時，在末尾追加一根合計柱，名稱為 totalName。
 */
export function buildWaterfallData(
  rows: WaterfallRow[] | null | undefined,
  options: { firstAsStart?: boolean; appendTotal?: boolean; totalName?: string } = {}
): WaterfallBar[] {
  const { firstAsStart = true, appendTotal = true, totalName = '期末' } = options
  const bars: WaterfallBar[] = []
  let running = 0
  for (const row of rows || []) {
    const name = toName(row?.name)
    if (!name) {
      continue
    }
    const type = toName(row?.type).toLowerCase()
    if (WATERFALL_TOTAL_TYPES.has(type)) {
      bars.push({ name, kind: 'total', change: running, start: 0, end: running })
      continue
    }
    const value = toFinite(row?.value)
    if (value === null) {
      continue
    }
    if (WATERFALL_START_TYPES.has(type) || (firstAsStart && !type && bars.length === 0)) {
      running = value
      bars.push({ name, kind: 'start', change: value, start: 0, end: value })
      continue
    }
    const start = running
    running += value
    bars.push({
      name,
      kind: value < 0 ? 'decrease' : 'increase',
      change: value,
      start,
      end: running
    })
  }
  const last = bars[bars.length - 1]
  if (appendTotal && last && last.kind !== 'total') {
    bars.push({ name: totalName || '期末', kind: 'total', change: running, start: 0, end: running })
  }
  return bars
}

export const EMPTY_VALUE = '-' // ECharts 堆疊柱的空位

/**
 * 柱子 → 三個堆疊系列：透明墊底 assist、正半段 positive、負半段 negative。
 * ECharts 預設按同號堆疊（stackStrategy samesign），正負各自從 0 往外疊：
 * 整根在 0 以上時墊底到較低端；整根在 0 以下時墊底到較高階（負數）；跨過 0 時不墊底，正、負兩段各畫一截
 */
export function toWaterfallSeries(bars: WaterfallBar[]) {
  const assist: (number | string)[] = []
  const positive: (number | string)[] = []
  const negative: (number | string)[] = []
  for (const bar of bars) {
    const low = Math.min(bar.start, bar.end)
    const high = Math.max(bar.start, bar.end)
    if (low >= 0) {
      assist.push(low)
      positive.push(high - low)
      negative.push(EMPTY_VALUE)
    } else if (high <= 0) {
      assist.push(high)
      positive.push(EMPTY_VALUE)
      negative.push(low - high)
    } else {
      assist.push(EMPTY_VALUE)
      positive.push(high)
      negative.push(low)
    }
  }
  return { categories: bars.map((bar) => bar.name), assist, positive, negative }
}

// ========== 關係圖 ==========

/** 關係圖的一行：源節點、目標節點（可空）、權重（可空）、源節點分類（可空） */
export interface GraphRow {
  source?: unknown
  target?: unknown
  value?: unknown
  category?: unknown
}

export interface GraphNode {
  name: string
  degree: number // 連線數（度）
  category?: number // 分類序號，對應 categories；沒有分類時為 undefined
}

export interface GraphLink {
  source: string
  target: string
  value?: number
}

/**
 * 關係圖的節點和邊
 *
 * 1. 源節點為空的行忽略；目標為空的行只登記源節點（孤立節點）；
 * 2. 自環（源、目標相同）不畫線，只登記節點；
 * 3. 同一源、目標的多行合併為一條邊，權重為數字時相加；
 * 4. 分類取該節點作為源節點時第一次出現的非空分類；節點按第一次出現的順序。
 */
export function buildGraphData(rows: GraphRow[] | null | undefined) {
  const nodes = new Map<string, GraphNode>()
  const categoryNames: string[] = []
  const addNode = (name: string) => {
    let node = nodes.get(name)
    if (!node) {
      node = { name, degree: 0 }
      nodes.set(name, node)
    }
    return node
  }
  const links = new Map<string, GraphLink>()
  for (const row of rows || []) {
    const source = toName(row?.source)
    if (!source) {
      continue
    }
    const sourceNode = addNode(source)
    const category = toName(row?.category)
    if (category && sourceNode.category === undefined) {
      let index = categoryNames.indexOf(category)
      if (index < 0) {
        index = categoryNames.push(category) - 1
      }
      sourceNode.category = index
    }
    const target = toName(row?.target)
    if (!target || target === source) {
      continue
    }
    addNode(target)
    const value = toFinite(row?.value)
    const key = JSON.stringify([source, target])
    const link = links.get(key)
    if (link) {
      if (value !== null) {
        link.value = (link.value || 0) + value
      }
      continue
    }
    links.set(key, value === null ? { source, target } : { source, target, value })
    sourceNode.degree++
    nodes.get(target)!.degree++
  }
  return {
    nodes: [...nodes.values()],
    links: [...links.values()],
    categories: categoryNames.map((name) => ({ name }))
  }
}

// ========== 箱線圖 ==========

/** 箱線圖的一行：分類，加原始樣本 value，或已算好的五個統計量 */
export interface BoxplotRow {
  name?: unknown
  value?: unknown
  min?: unknown
  q1?: unknown
  median?: unknown
  q3?: unknown
  max?: unknown
}

const BOX_KEYS = ['min', 'q1', 'median', 'q3', 'max'] as const

/** 線性插值分位數（同 Excel QUARTILE.INC）；sorted 已升序且非空 */
const quantile = (sorted: number[], p: number) => {
  const pos = (sorted.length - 1) * p
  const lower = Math.floor(pos)
  const upper = Math.ceil(pos)
  return sorted[lower] + (sorted[upper] - sorted[lower]) * (pos - lower)
}

/** 保留到 10 位小數，避免浮點尾差出現在提示裡 */
const round = (value: number) => Number(value.toFixed(10))

/**
 * 箱線圖
 *
 * 每個分類按第一次出現的順序排列（名稱為空的行忽略），取值二選一：
 * 1. 五值行：min、q1、median、q3、max 五個用途都對映了且都是數字、且從小到大有序時，直接作為該分類的箱體（同分類取第一行）；
 *    五個裡只填了一部分、有非數字或順序不對的行按不合法跳過，計入 invalid，不猜缺的統計量；
 * 2. 樣本行：只有 value 時作為該分類的一個樣本，按四分位（線性插值）算箱體，須線超出 1.5 倍四分位距的樣本作為離群點；
 * 一個分類既有五值行又有樣本行時以五值行為準。沒有任何有效值的分類保留位置、箱體為空。
 */
export function buildBoxplotData(rows: BoxplotRow[] | null | undefined) {
  const categories: string[] = []
  const given = new Map<string, number[]>()
  const samples = new Map<string, number[]>()
  let invalid = 0
  for (const row of rows || []) {
    const name = toName(row?.name)
    if (!name) {
      continue
    }
    if (!categories.includes(name)) {
      categories.push(name)
    }
    const present = BOX_KEYS.filter(
      (key) => row?.[key] !== undefined && row?.[key] !== null && row?.[key] !== ''
    )
    if (present.length > 0) {
      const values = BOX_KEYS.map((key) => toFinite(row?.[key]))
      const ordered =
        values.every((value) => value !== null) &&
        values.every((value, index) => index === 0 || values[index - 1]! <= value!)
      if (!ordered) {
        invalid++
        continue
      }
      if (!given.has(name)) {
        given.set(name, values as number[])
      }
      continue
    }
    const value = toFinite(row?.value)
    if (value === null) {
      invalid++
      continue
    }
    samples.set(name, [...(samples.get(name) || []), value])
  }
  const outliers: [number, number][] = []
  const boxes = categories.map((name, index) => {
    const box = given.get(name)
    if (box) {
      return box
    }
    const list = (samples.get(name) || []).slice().sort((a, b) => a - b)
    if (!list.length) {
      return EMPTY_VALUE
    }
    const q1 = quantile(list, 0.25)
    const median = quantile(list, 0.5)
    const q3 = quantile(list, 0.75)
    const iqr = q3 - q1
    const lowFence = q1 - 1.5 * iqr
    const highFence = q3 + 1.5 * iqr
    const inside = list.filter((value) => value >= lowFence && value <= highFence)
    list
      .filter((value) => value < lowFence || value > highFence)
      .forEach((value) => outliers.push([index, value]))
    return [inside[0], q1, median, q3, inside[inside.length - 1]].map(round)
  })
  return { categories, boxes, outliers, invalid }
}

// ========== K 線圖 ==========

/** K 線的一行：日期（分類）、開盤、收盤、最低、最高 */
export interface CandlestickRow {
  name?: unknown
  open?: unknown
  close?: unknown
  low?: unknown
  high?: unknown
}

/**
 * K 線圖：按行的順序排列（名稱為空的行忽略），ECharts 的資料順序為 [開盤, 收盤, 最低, 最高]，與資料集的列順序無關。
 * 四個值有缺、非數字，或最低高於開收盤、最高低於開收盤的行保留日期位置、K 線為空，計入 invalid
 */
export function buildCandlestickData(rows: CandlestickRow[] | null | undefined) {
  const categories: string[] = []
  const values: (number[] | string)[] = []
  let invalid = 0
  for (const row of rows || []) {
    const name = toName(row?.name)
    if (!name) {
      continue
    }
    categories.push(name)
    const open = toFinite(row?.open)
    const close = toFinite(row?.close)
    const low = toFinite(row?.low)
    const high = toFinite(row?.high)
    if (
      open === null ||
      close === null ||
      low === null ||
      high === null ||
      low > Math.min(open, close) ||
      high < Math.max(open, close)
    ) {
      values.push(EMPTY_VALUE)
      invalid++
      continue
    }
    values.push([open, close, low, high])
  }
  return { categories, values, invalid }
}

// ========== 日期（日曆熱力圖、主題河流共用） ==========

const pad2 = (value: number) => String(value).padStart(2, '0')

/** 是否真實存在的日期（含閏年 2 月 29 日） */
const isRealDate = (year: number, month: number, day: number) => {
  if (month < 1 || month > 12 || day < 1) {
    return false
  }
  const days = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]
  const leap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0
  return day <= (month === 2 && leap ? 29 : days[month - 1])
}

/**
 * 日期 → YYYY-MM-DD；無法識別或不存在的日期（如 2023-02-29、2024-13-01）為 null。
 * 文字按字面取年月日，不經時區換算：YYYY-MM-DD、YYYY/MM/DD、YYYY.MM.DD、YYYYMMDD，後面可帶時間；
 * 數字：8 位按 YYYYMMDD，其餘按毫秒時間戳取本地日期
 */
export function toDateKey(value: unknown): string | null {
  if (value instanceof Date) {
    return Number.isNaN(value.getTime())
      ? null
      : `${value.getFullYear()}-${pad2(value.getMonth() + 1)}-${pad2(value.getDate())}`
  }
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) {
      return null
    }
    if (/^\d{8}$/.test(String(value))) {
      return toDateKey(String(value))
    }
    return toDateKey(new Date(value))
  }
  const text = toName(value)
  const match =
    /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?:[ T].*)?$/.exec(text) ||
    /^(\d{4})(\d{2})(\d{2})$/.exec(text)
  if (!match) {
    return null
  }
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  return isRealDate(year, month, day) ? `${year}-${pad2(month)}-${pad2(day)}` : null
}

// ========== 日曆熱力圖 ==========

/** 日曆熱力圖的一行：日期、數值 */
export interface CalendarHeatmapRow {
  date?: unknown
  value?: unknown
}

/**
 * 日曆熱力圖
 *
 * 1. 日期無法識別或不存在、數值不是數字的行忽略，計入 invalid；沒有資料的日子不補 0，按「無觀測」顯示底色；
 * 2. 同一天的多行相加；按日期升序；
 * 3. 範圍：資料都在同一年時為該年全年（含閏日），跨年時為最早到最晚日期；沒有資料時為 null，由元件決定；
 * 4. min、max 為資料裡的最小、最大值，供色階自動範圍。
 */
export function buildCalendarHeatmapData(rows: CalendarHeatmapRow[] | null | undefined) {
  const days = new Map<string, number>()
  let invalid = 0
  for (const row of rows || []) {
    const date = toDateKey(row?.date)
    const value = toFinite(row?.value)
    if (!date || value === null) {
      invalid++
      continue
    }
    days.set(date, (days.get(date) || 0) + value)
  }
  const data = [...days.entries()].sort((a, b) => (a[0] < b[0] ? -1 : 1))
  const values = data.map((item) => item[1])
  let range: string | [string, string] | null = null
  if (data.length) {
    const first = data[0][0]
    const last = data[data.length - 1][0]
    range = first.slice(0, 4) === last.slice(0, 4) ? first.slice(0, 4) : [first, last]
  }
  return {
    data,
    range,
    min: values.length ? Math.min(...values) : 0,
    max: values.length ? Math.max(...values) : 0,
    invalid
  }
}

// ========== 平行座標 ==========

/** 平行座標的一行：name 為折線名稱，其餘鍵各是一根座標軸 */
export type ParallelRow = Record<string, unknown>

export interface ParallelAxis {
  name: string
  type: 'value' | 'category' // 有非數字的值時為分類軸
  data?: string[] // 分類軸的取值，按第一次出現的順序
}

/** 動態資料的一根座標軸：key 為行裡的鍵（原欄位名），name 為軸名（顯示名） */
export interface ParallelAxisField {
  key: string
  name: string
}

/**
 * 平行座標
 *
 * 1. 座標軸：行陣列帶 axisFields（動態資料，見 chartData.ts 的 parallelRowsFn）時按它的順序和軸名；
 *    否則（靜態資料）為各行除 name 外的鍵，按第一次出現的順序；
 * 2. 一根軸上有非空、非數字的值時按分類軸，取值轉成文字；否則按數值軸；
 * 3. 缺的值為 null（該折線在這根軸上斷開），不補 0；
 * 4. 折線名稱取 name，為空時為「第 n 行」。
 */
export function buildParallelData(
  rows: (ParallelRow[] & { axisFields?: ParallelAxisField[] }) | null | undefined
) {
  const list = (rows || []).filter((row) => row && typeof row === 'object')
  let fields: ParallelAxisField[]
  if (Array.isArray(rows?.axisFields)) {
    fields = rows.axisFields
  } else {
    fields = []
    for (const row of list) {
      for (const key of Object.keys(row)) {
        if (key !== 'name' && !fields.some((field) => field.key === key)) {
          fields.push({ key, name: key })
        }
      }
    }
  }
  const isEmpty = (value: unknown) => value === undefined || value === null || value === ''
  const axes: ParallelAxis[] = fields.map(({ key, name }) => {
    const values = list.map((row) => row[key]).filter((value) => !isEmpty(value))
    const category = values.some((value) => toFinite(value) === null)
    if (!category) {
      return {
        name,
        type: 'value'
      }
    }
    return { name, type: 'category', data: [...new Set(values.map((value) => toName(value)))] }
  })
  const series = list.map((row, index) => ({
    name: toName(row.name) || `第 ${index + 1} 行`,
    values: axes.map((axis, i) => {
      const value = row[fields[i].key]
      if (isEmpty(value)) {
        return null
      }
      return axis.type === 'value' ? toFinite(value) : toName(value)
    })
  }))
  return { axes, series }
}

// ========== 主題河流 ==========

/** 主題河流的一行：日期、數值、主題 */
export interface ThemeRiverRow {
  date?: unknown
  value?: unknown
  name?: unknown
}

/**
 * 主題河流
 *
 * 1. 日期無法識別、主題為空、數值不是數字或為負的行忽略，計入 invalid；
 * 2. 同一日期、主題的多行相加；
 * 3. ECharts 要求每個主題在每個日期上都有值：某主題缺的日期補 0（河道在該處收窄為 0，不是虛構的觀測值）；
 * 4. 日期升序，主題按第一次出現的順序。
 */
export function buildThemeRiverData(rows: ThemeRiverRow[] | null | undefined) {
  const values = new Map<string, number>()
  const dates = new Set<string>()
  const names: string[] = []
  let invalid = 0
  for (const row of rows || []) {
    const date = toDateKey(row?.date)
    const name = toName(row?.name)
    const value = toFinite(row?.value)
    if (!date || !name || value === null || value < 0) {
      invalid++
      continue
    }
    dates.add(date)
    if (!names.includes(name)) {
      names.push(name)
    }
    const key = JSON.stringify([date, name])
    values.set(key, (values.get(key) || 0) + value)
  }
  const sortedDates = [...dates].sort()
  const data: [string, number, string][] = []
  for (const name of names) {
    for (const date of sortedDates) {
      data.push([date, values.get(JSON.stringify([date, name])) || 0, name])
    }
  }
  return { data, names, dates: sortedDates, invalid }
}

// ========== 極座標柱 ==========

/** 極座標柱的一行：名稱、數值 */
export interface PolarBarRow {
  name?: unknown
  value?: unknown
}

/** 極座標柱：名稱為空的行忽略；數值不是數字的保留位置、柱子為空 */
export function buildPolarBarData(rows: PolarBarRow[] | null | undefined) {
  const categories: string[] = []
  const values: (number | string)[] = []
  for (const row of rows || []) {
    const name = toName(row?.name)
    if (!name) {
      continue
    }
    categories.push(name)
    const value = toFinite(row?.value)
    values.push(value === null ? EMPTY_VALUE : value)
  }
  return { categories, values }
}
