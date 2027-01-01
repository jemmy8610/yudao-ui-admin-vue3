/**
 * Excel 檢視器的展示分頁（上游跟進 AF.23）：把預覽快照裡的一個工作表按行切頁，隻影響瀏覽器裡的顯示。
 *
 * 語義：
 * 1. 服務端仍按查詢引數返回完整的預覽快照（公式已按全部資料算好），這裡不重新取數、不重算；匯出、列印仍是完整工作簿
 * 2. 只切一個工作表：檢視設定裡選的工作表，沒選或找不到（含已隱藏）時為第一個可見的工作表；其他工作表原樣保留，仍可切換檢視。
 *    Univer 掛載時總是顯示排在最前的可見工作表，所以分頁的工作表不是第一個時，檢視器裡把它的標籤移到最前（隻影響顯示順序）
 * 3. 從第 1 行起的 headerRows 行是表頭，每頁都顯示；其後到最後一行有內容（含只有樣式的格、合併、圖片、圖表）為表體，
 *    隱藏行不計入，按 pageSize 行切頁，表尾（合計行等）隨表體落在最後一頁
 * 4. 跨頁的合併：裁到本頁的部分；合併的左上格不在本頁時，把它的內容帶到本頁的第一格，續頁上仍能看到值。
 *    表頭與表體之間的合併只保留表頭部分
 * 5. 圖片、圖表：錨點（左上角）在表頭的保留；在表體的只出現在錨點所在的頁，按行號平移
 * 6. 按行切頁，不按記錄：一條記錄佔多行（如分組合並）時可能被分到兩頁，跨頁合併按第 4 條處理
 * 7. 條件格式：分頁工作表的規則都只看格子本身（見 canPageConditionalFormats）時，區間按行號對映到本頁；
 *    跨頁合併的左上格內容帶到續頁時，命中原左上格的規則也對映到帶過去的那一格；
 *    有規則命中合併裡左上格以下的格、卻不命中左上格時（帶過去的值會被標錯）不分頁，檢視器顯示完整工作表並提示。
 *    有其他規則（公式、平均值、前幾名、重複值、資料條、色階、圖示集等要看整個區間或別的格子的）時不分頁，
 *    檢視器顯示完整工作表並提示，避免在本頁標錯。其他工作表的規則原樣保留，不影響分頁
 * 8. 篩選：分頁工作表有生效的篩選（有篩選條件或已篩掉的行，資源裡按整張表的行號記錄）時不分頁，檢視器顯示完整工作表並提示；
 *    只有篩選範圍、沒有條件時照常分頁
 * 9. 其他外掛的資源（資料驗證、沒有生效的篩選）原樣保留，不隨行號平移
 */
import type { AjExcelPaginationConfig } from './view-config'
import { AJ_EXCEL_PAGE_SIZES } from '@/views/report/ajreport/utils'

import {
  getDrawings,
  getUsedSize,
  RESOURCE_CONDITIONAL_FORMATTING,
  RESOURCE_DRAWING
} from './view-config'

/** 分頁的結果 */
export interface SheetPageResult {
  snapshot: Record<string, any> // 當前頁的快照：其他工作表不變
  sheetId: string
  sheetName: string
  total: number // 表體行數（不含表頭、隱藏行）
  page: number // 實際的頁碼（超出範圍時已收回）
  pageSize: number
}

/** 分頁的工作表：配置的工作表存在且未隱藏時用它，否則為第一個可見的工作表；都沒有時為 null */
export const resolvePagedSheetId = (
  snapshot: Record<string, any>,
  config?: AjExcelPaginationConfig
): string | null => {
  const sheets = snapshot?.sheets ?? {}
  const visible = ((snapshot?.sheetOrder ?? []) as string[]).filter(
    (id) => sheets[id] && !sheets[id].hidden
  )
  if (config?.sheetId && visible.includes(config.sheetId)) {
    return config.sheetId
  }
  return visible[0] ?? null
}

/** 繪圖項的錨點：sheetTransform、axisAlignSheetTransform 兩份同時平移 */
const shiftDrawing = (drawing: any, delta: number) => {
  const copy = { ...drawing }
  for (const key of ['sheetTransform', 'axisAlignSheetTransform']) {
    const transform = drawing?.[key]
    if (!transform) {
      continue
    }
    copy[key] = {
      ...transform,
      from: transform.from
        ? { ...transform.from, row: transform.from.row + delta }
        : transform.from,
      to: transform.to ? { ...transform.to, row: transform.to.row + delta } : transform.to
    }
  }
  return copy
}

/** 繪圖項錨點所在的行 */
const drawingRow = (drawing: any): number | null => {
  const from = (drawing?.sheetTransform ?? drawing?.axisAlignSheetTransform)?.from
  return from && Number.isFinite(Number(from.row)) ? Number(from.row) : null
}

/**
 * 只看格子本身的條件格式（Univer highlightCell 的子型別）：數值比較、文字、發生日期（timePeriod），每格只按自己的值判斷，
 * 換了行號結果不變。其他子型別（formula、average、rank、uniqueValues、duplicateValues）要看別的格子或整個區間
 */
const CELL_LOCAL_SUBTYPES = ['number', 'text', 'timePeriod']
/** 區間型別，同 Univer RANGE_TYPE：普通、整行按行號對映；整列、全表不分行，原樣保留 */
const RANGE_TYPE_NORMAL = 0
const RANGE_TYPE_ROW = 1
const RANGE_TYPE_COLUMN = 2
const RANGE_TYPE_ALL = 3

/** 區間不分行（整列、全表） */
const isWholeColumn = (range: any) =>
  range?.rangeType === RANGE_TYPE_COLUMN || range?.rangeType === RANGE_TYPE_ALL

/** 規則能按行號對映：highlightCell 的只看格子本身的子型別，且每個區間都是認得的型別、行號是數字 */
const isCellLocalRule = (item: any) =>
  item?.rule?.type === 'highlightCell' &&
  CELL_LOCAL_SUBTYPES.includes(item.rule.subType) &&
  Array.isArray(item.ranges) &&
  item.ranges.length > 0 &&
  item.ranges.every(
    (range: any) =>
      isWholeColumn(range) ||
      ([undefined, RANGE_TYPE_NORMAL, RANGE_TYPE_ROW].includes(range?.rangeType) &&
        Number.isInteger(range.startRow) &&
        Number.isInteger(range.endRow))
  )

/**
 * 條件格式資源裡某個工作表的規則
 *
 * @return all 為整個資源（{ 工作表編號: 規則[] }），index 為資源的下標，rules 為該工作表的規則（沒有時為空陣列）；
 *         沒有條件格式資源時為 undefined，資源解析不了時為 null
 */
const readConditionalRules = (
  snapshot: Record<string, any>,
  sheetId: string
): { all: Record<string, any>; index: number; rules: any[] } | null | undefined => {
  const index = (snapshot.resources ?? []).findIndex(
    (item: any) => item?.name === RESOURCE_CONDITIONAL_FORMATTING
  )
  if (index < 0 || !snapshot.resources[index]?.data) {
    return undefined
  }
  try {
    const all = JSON.parse(snapshot.resources[index].data)
    if (!all || typeof all !== 'object') {
      return null
    }
    const rules = all[sheetId]
    if (rules == null) {
      return {
        all,
        index,
        rules: []
      }
    }
    return Array.isArray(rules) ? { all, index, rules } : null
  } catch {
    return null
  }
}

/**
 * 分頁工作表的條件格式能否按行號對映到本頁：沒有規則，或規則都只看格子本身時為 true；
 * 有公式、要看整個區間的、不認得的規則，或資源解析不了時為 false，檢視器回退到完整工作表並提示
 */
export const canPageConditionalFormats = (snapshot: Record<string, any>, sheetId: string) => {
  const conditional = readConditionalRules(snapshot, sheetId)
  if (conditional === undefined) {
    return true
  }
  return !!conditional && conditional.rules.every(isCellLocalRule)
}

const RESOURCE_FILTER = 'SHEET_FILTER_PLUGIN' // 篩選資源的名稱，同 Univer 篩選外掛

/** 工作表有生效的篩選：有篩選條件或已篩掉的行；資源解析不了時也按有處理（寧可不分頁） */
const hasActiveFilter = (snapshot: Record<string, any>, sheetId: string) => {
  const resource = (snapshot.resources ?? []).find((item: any) => item?.name === RESOURCE_FILTER)
  if (!resource?.data) {
    return false
  }
  try {
    const filter = JSON.parse(resource.data)?.[sheetId]
    return !!filter && (filter.filterColumns?.length > 0 || filter.cachedFilteredOut?.length > 0)
  } catch {
    return true
  }
}

/**
 * 分頁工作表不能分頁的原因：有生效的篩選、或有不能按頁對映的條件格式；能分頁時為 null。
 * 只看這一張表，與頁碼無關，檢視器據此顯示完整工作表並提示
 */
export const getPagingFallbackReason = (
  snapshot: Record<string, any>,
  sheetId: string
): string | null => {
  if (hasActiveFilter(snapshot, sheetId)) {
    return '啟用了篩選（篩選結果按整張表的行號記錄），分頁後會錯位'
  }
  if (!canPageConditionalFormats(snapshot, sheetId)) {
    return '含公式、資料條、色階等要按整個區間計算的條件格式，分頁後可能標錯'
  }
  if (hasCarriedAnchorConflict(snapshot, sheetId)) {
    return '有條件格式只覆蓋合併單元格的下方格、不含左上格，分頁後續頁上合併的值會被標錯'
  }
  return null
}

/** 區間是否包含某一列第 rowFrom ~ rowTo 行中的任一格：整列、全表、整行按各自的維度判斷 */
const rangeHits = (range: any, rowFrom: number, rowTo: number, column: number) => {
  if (range?.rangeType === RANGE_TYPE_ALL) {
    return true
  }
  const inRows =
    range?.rangeType === RANGE_TYPE_COLUMN || (rowTo >= range.startRow && rowFrom <= range.endRow)
  const inColumns =
    range?.rangeType === RANGE_TYPE_ROW ||
    (column >= range.startColumn && column <= range.endColumn)
  return inRows && inColumns
}

/** 區間是否包含某一格 */
const rangeCovers = (range: any, row: number, column: number) => rangeHits(range, row, row, column)

/**
 * 跨頁合併的左上格帶到續頁時會不會被標錯：合併裡左上格以下的任一行都可能成為某頁的首行（隨每頁行數變化），
 * 帶過去的值落在那一格上；有規則命中這些格卻不命中左上格時，帶過去的值會被染上不屬於它的顏色。
 * 與頁碼、每頁行數無關，規則須已透過 canPageConditionalFormats
 */
const hasCarriedAnchorConflict = (snapshot: Record<string, any>, sheetId: string) => {
  const rules = readConditionalRules(snapshot, sheetId)?.rules ?? []
  if (rules.length === 0) {
    return false
  }
  const sheet = snapshot.sheets?.[sheetId]
  return ((sheet?.mergeData ?? []) as any[]).some(({ startRow, endRow, startColumn }) => {
    // 只有左上格有內容才會被帶到續頁
    if (!(endRow > startRow) || !sheet.cellData?.[startRow]?.[startColumn]) {
      return false
    }
    return rules.some(
      (item) =>
        !item.ranges.some((range: any) => rangeCovers(range, startRow, startColumn)) &&
        item.ranges.some((range: any) => rangeHits(range, startRow + 1, endRow, startColumn))
    )
  })
}

/** 區間對映到本頁：整列、全表的原樣保留；其他的取落在本頁的行，本頁行號連續的合成一個區間 */
const mapRange = (range: any, mapping: Map<number, number>): any[] => {
  if (isWholeColumn(range)) {
    return [range]
  }
  const { startRow, endRow } = range
  const result: any[] = []
  let run: any = null
  // mapping 按本頁行號從小到大
  for (const [source, target] of mapping) {
    if (source < startRow || source > endRow) {
      continue
    }
    if (run && target === run.endRow + 1) {
      run.endRow = target
    } else {
      run = { ...range, startRow: target, endRow: target }
      result.push(run)
    }
  }
  return result
}

/**
 * 切出第 page 頁
 *
 * @param snapshot 預覽快照（不修改）
 * @param config 展示分頁設定，enabled 為 true
 * @param page 頁碼，從 1 起；超出範圍時收回到首頁或末頁
 * @param pageSize 每頁行數；為空時用設定裡的
 * @return 當前頁；沒有可分頁的工作表，或它不能分頁（見 getPagingFallbackReason）時為 null（檢視器按不分頁顯示）
 */
export const paginateSnapshot = (
  snapshot: Record<string, any>,
  config: AjExcelPaginationConfig,
  page: number,
  pageSize?: number
): SheetPageResult | null => {
  const sheetId = resolvePagedSheetId(snapshot, config)
  if (!sheetId || getPagingFallbackReason(snapshot, sheetId)) {
    return null
  }
  const sheet = snapshot.sheets[sheetId]
  const drawingResource = getDrawings(snapshot)
  const size = pageSize || config.pageSize || AJ_EXCEL_PAGE_SIZES[0]

  // 1. 表頭、表體的行：表體到最後一行有內容為止，去掉隱藏行
  const used = getUsedSize(sheet, drawingResource[sheetId] ?? [])
  const lastRow = used ? used.rowCount - 1 : -1
  const headerRows = Math.min(Math.max(Math.floor(config.headerRows ?? 1), 0), lastRow + 1)
  const rowData = sheet.rowData ?? {}
  const bodyRows: number[] = []
  for (let row = headerRows; row <= lastRow; row++) {
    if (!rowData[row]?.hd) {
      bodyRows.push(row)
    }
  }
  const pageCount = Math.max(1, Math.ceil(bodyRows.length / size))
  const current = Math.min(Math.max(Math.floor(page) || 1, 1), pageCount)
  const pageRows = bodyRows.slice((current - 1) * size, current * size)
  // 原行號 → 本頁行號：表頭不變，表體接在表頭之後
  const mapping = new Map<number, number>()
  for (let row = 0; row < headerRows; row++) mapping.set(row, row)
  pageRows.forEach((row, index) => mapping.set(row, headerRows + index))

  // 2. 單元格、行高
  const cellData: Record<string, any> = {}
  const nextRowData: Record<string, any> = {}
  for (const [row, target] of mapping) {
    if (sheet.cellData?.[row]) {
      cellData[target] = sheet.cellData[row]
    }
    if (rowData[row]) {
      nextRowData[target] = rowData[row]
    }
  }

  // 3. 合併：表頭內的保留；跨表頭、表體的只留表頭部分；表體內的裁到本頁，左上格不在本頁時把內容帶到本頁的第一格
  const mergeData: any[] = []
  // 帶到續頁的左上格：原位置 → 本頁位置，條件格式據此補對映
  const carriedAnchors: { row: number; column: number; target: number }[] = []
  for (const merge of sheet.mergeData ?? []) {
    const { startRow, endRow, startColumn, endColumn } = merge
    if (endRow < headerRows) {
      mergeData.push(merge)
      continue
    }
    if (startRow < headerRows) {
      if (headerRows - 1 > startRow || endColumn > startColumn) {
        mergeData.push({ ...merge, endRow: headerRows - 1 })
      }
      continue
    }
    const rows = pageRows.filter((row) => row >= startRow && row <= endRow)
    if (rows.length === 0) {
      continue
    }
    const top = mapping.get(rows[0])!
    const bottom = mapping.get(rows[rows.length - 1])!
    if (rows[0] !== startRow) {
      const anchor = sheet.cellData?.[startRow]?.[startColumn]
      if (anchor) {
        cellData[top] = { ...cellData[top], [startColumn]: anchor }
        carriedAnchors.push({ row: startRow, column: startColumn, target: top })
      }
    }
    if (bottom > top || endColumn > startColumn) {
      mergeData.push({ ...merge, startRow: top, endRow: bottom })
    }
  }

  // 4. 圖片、圖表：錨點在表頭的保留，在表體的只出現在錨點所在的頁
  let resources = snapshot.resources
  const drawingIndex = (snapshot.resources ?? []).findIndex(
    (item: any) => item?.name === RESOURCE_DRAWING
  )
  if (drawingIndex >= 0) {
    try {
      const all = JSON.parse(snapshot.resources[drawingIndex].data) ?? {}
      const own = all[sheetId]
      if (own?.data) {
        const data: Record<string, any> = {}
        for (const [id, drawing] of Object.entries<any>(own.data)) {
          const row = drawingRow(drawing)
          if (row == null || row < headerRows) {
            data[id] = drawing
          } else if (mapping.has(row)) {
            data[id] = shiftDrawing(drawing, mapping.get(row)! - row)
          }
        }
        const order = ((own.order ?? []) as string[]).filter((id) => data[id])
        resources = [...snapshot.resources]
        resources[drawingIndex] = {
          ...snapshot.resources[drawingIndex],
          data: JSON.stringify({ ...all, [sheetId]: { ...own, data, order } })
        }
      }
    } catch {
      // 繪圖資源解析失敗時原樣保留，由執行時處理
    }
  }

  // 5. 條件格式：本表的規則（都只看格子本身，開頭已檢查）按行號對映到本頁，不在本頁的去掉；其他工作表的不變。
  //    命中原左上格的規則，在帶到續頁的那一格上同樣生效（規則只看格子本身，換位置結果不變）
  const conditional = readConditionalRules(snapshot, sheetId)
  if (conditional && conditional.rules.length > 0) {
    const rules = conditional.rules
      .map((item) => ({
        ...item,
        ranges: [
          ...item.ranges.flatMap((range: any) => mapRange(range, mapping)),
          ...carriedAnchors
            .filter((anchor) =>
              item.ranges.some((range: any) => rangeCovers(range, anchor.row, anchor.column))
            )
            .map((anchor) => ({
              startRow: anchor.target,
              endRow: anchor.target,
              startColumn: anchor.column,
              endColumn: anchor.column,
              rangeType: RANGE_TYPE_NORMAL
            }))
        ]
      }))
      .filter((item) => item.ranges.length > 0)
    resources = [...resources]
    resources[conditional.index] = {
      ...resources[conditional.index],
      data: JSON.stringify({ ...conditional.all, [sheetId]: rules })
    }
  }

  // 6. 組裝：分頁的工作表放到標籤最前（Univer 總是顯示最前的可見工作表）；行數留幾行空白，同不分頁時的觀感
  const pagedSheet = {
    ...sheet,
    cellData,
    rowData: nextRowData,
    mergeData,
    rowCount: headerRows + pageRows.length + 5
  }
  const order = ((snapshot.sheetOrder ?? []) as string[]).filter((id) => id !== sheetId)
  return {
    snapshot: {
      ...snapshot,
      sheetOrder: [sheetId, ...order],
      sheets: { ...snapshot.sheets, [sheetId]: pagedSheet },
      resources
    },
    sheetId,
    sheetName: sheet.name || sheetId,
    total: bodyRows.length,
    page: current,
    pageSize: size
  }
}
