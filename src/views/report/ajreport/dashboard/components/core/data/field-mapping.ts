/**
 * 元件級欄位對映（宣告式）：同一個資料集被多個元件使用時，每個元件可以給欄位起自己的顯示名（如柱狀圖把 sales 顯示為「銷售額」，
 * 折線圖顯示為「銷量」），儲存在元件自己的 dynamicData.fieldMapping 裡，不改資料集、不影響其他元件，也不執行任何指令碼。
 * 選擇哪些欄位沿用原有的「欄位用途」（chartProperties）：沒選用途的欄位本來就不參與圖表。
 *
 * 只在前端取數結果上生效（見 data/widgetData.ts）：fieldMapping 不發給服務端，取數引數、合併在途請求都與沒有對映時相同。
 * 只改顯示：先按原欄位名整形（原欄位名是穩定的標識，系列、頂點、座標軸的先後與沒有對映時相同），
 * 再把整形結果裡顯示的名字換成顯示名（見 renameChartData）。不在整形前改行的鍵：顯示名為 2024 這類整數樣式時，
 * 物件的鍵會被排到最前，系列、座標軸的順序隨之改變；平行座標的顯示名還可能與內部的 name 鍵相撞
 */

/** 一條對映：原欄位名 → 顯示名 */
export interface AjFieldMappingItem {
  field: string
  alias: string
}

/**
 * 顯示欄位名的圖表型別（chartType）：柱狀、折線、柱線、散點的系列名，雷達圖的頂點名，平行座標的軸名都取欄位名，改名後可見。
 * 其餘型別的欄位名不出現在圖上（餅圖、桑基圖等按用途取值；表格有自己的表頭設定），資料面板不顯示對映
 */
export const FIELD_MAPPING_CHART_TYPES = new Set([
  'widget-barchart',
  'widget-linechart',
  'widget-barlinechart',
  'widget-scatter',
  'widget-radar',
  'widget-parallel'
])

/** 儲存的對映 → 合法的條目：欄位名、顯示名都是去掉首尾空格後非空的文字，且顯示名與原名不同；同一欄位只取第一條 */
export const normalizeFieldMapping = (value: unknown): AjFieldMappingItem[] => {
  if (!Array.isArray(value)) {
    return []
  }
  const seen = new Set<string>()
  const result: AjFieldMappingItem[] = []
  for (const item of value) {
    const field = typeof item?.field === 'string' ? item.field : ''
    const alias = typeof item?.alias === 'string' ? item.alias.trim() : ''
    if (!field || !alias || alias === field || seen.has(field)) {
      continue
    }
    seen.add(field)
    result.push({ field, alias })
  }
  return result
}

/**
 * 實際生效的改名：原欄位名 → 顯示名。
 * 衝突時保留原名、不覆蓋資料：顯示名與另一個原欄位同名（且那個欄位沒有被改名），或兩條對映的顯示名相同（其中一條不生效）
 *
 * @param rows 取數結果的行
 * @param chartProperties 欄位 → 用途
 * @param mapping dynamicData.fieldMapping
 */
export function resolveFieldRename(
  rows: Record<string, any>[],
  chartProperties: Record<string, string> | undefined,
  mapping: unknown
): Map<string, string> {
  const items = normalizeFieldMapping(mapping)
  const rename = new Map<string, string>(items.map((item) => [item.field, item.alias]))
  if (!rename.size) {
    return rename
  }
  const fields = new Set<string>(Object.keys(chartProperties || {}))
  rows.forEach((row) => Object.keys(row || {}).forEach((key) => fields.add(key)))
  // 改名後不能有兩個欄位同名：有衝突時撤掉其中一條對映（後出現的欄位優先撤），直到沒有衝突；
  // 互換（a → b、b → a）不算衝突。每輪至少撤掉一條，必然結束
  let conflict = true
  while (conflict) {
    conflict = false
    const finals = new Map<string, string>() // 改名後的名字 → 原欄位
    for (const field of fields) {
      const name = rename.get(field) ?? field
      const other = finals.get(name)
      if (other !== undefined) {
        const victim = rename.has(field) ? field : other
        console.warn(`欄位對映：顯示名「${name}」與其他欄位重名，「${victim}」保留原名`)
        rename.delete(victim)
        conflict = true
        break
      }
      finals.set(name, field)
    }
  }
  return rename
}

/** 按改名錶換掉物件的鍵，其餘鍵不變；返回新的物件 */
const renameKeys = <T>(source: Record<string, T>, rename: Map<string, string>) => {
  const target: Record<string, T> = {}
  Object.keys(source).forEach((key) => {
    target[rename.get(key) ?? key] = source[key]
  })
  return target
}

/**
 * 按對映改名：行的鍵和欄位用途的鍵一起改，其餘欄位不變；返回新的物件，不改傳入的行。
 * 用於直接使用行資料的場合（如表格分頁）；圖表按 renameChartData 只改顯示
 *
 * @param rows 取數結果的行
 * @param chartProperties 欄位 → 用途
 * @param mapping dynamicData.fieldMapping
 */
export function applyFieldMapping(
  rows: Record<string, any>[],
  chartProperties: Record<string, string> | undefined,
  mapping: unknown
): { rows: Record<string, any>[]; chartProperties: Record<string, string> | undefined } {
  const rename = resolveFieldRename(rows, chartProperties, mapping)
  if (!rename.size) {
    return {
      rows,
      chartProperties
    }
  }
  return {
    rows: rows.map((row) => (row && typeof row === 'object' ? renameKeys(row, rename) : row)),
    chartProperties: chartProperties && renameKeys(chartProperties, rename)
  }
}

/**
 * 按原欄位名整形後的圖表資料 → 顯示名（見 resolveFieldRename），只改顯示的名字，順序、數值不變；返回新的物件，不改傳入的資料：
 * - 柱狀、折線、柱線、散點：系列名；
 * - 雷達圖：行、頂點（keys）、名稱欄位都保持原欄位名（元件按配置的頂點 key 讀取行裡的值），只附上 fieldNames（原欄位名 → 顯示名），
 *   元件按頂點的 key 查到顯示名，只改頂點名（indicator.name）；
 * - 平行座標：座標軸的顯示名（axisFields，見 chartData.ts 的 parallelRowsFn），行的鍵仍是原欄位名。
 * 其餘型別原樣返回
 */
export function renameChartData<T>(
  chartType: string | undefined,
  data: T,
  rename: Map<string, string>
): T {
  if (!rename.size || !data || typeof data !== 'object') {
    return data
  }
  const rn = (name: unknown) => (typeof name === 'string' ? (rename.get(name) ?? name) : name)
  const value = data as any
  if (chartType === 'widget-parallel' && Array.isArray(value.axisFields)) {
    const rows = value.slice()
    rows.axisFields = value.axisFields.map((axis) => ({ ...axis, name: rn(axis.name) }))
    return rows
  }
  if (Array.isArray(value)) {
    return data
  }
  if (
    chartType === 'widget-barchart' ||
    chartType === 'widget-linechart' ||
    chartType === 'widget-barlinechart' ||
    chartType === 'widget-scatter'
  ) {
    if (!Array.isArray(value.series)) {
      return data
    }
    return {
      ...value,
      series: value.series.map((item) => ({ ...item, name: rn(item?.name) }))
    }
  }
  if (chartType === 'widget-radar') {
    return {
      ...value,
      fieldNames: Object.fromEntries(rename)
    }
  }
  return data
}
