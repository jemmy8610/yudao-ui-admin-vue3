/**
 * Excel 報表 XLSX 匯入匯出的兩種處理方式（服務端、瀏覽器）共用的邏輯，設計器匯入見 xlsx-import-form.vue，檢視器匯出見 viewer/index.vue。
 * 1. 服務端處理：匯入上傳給後端用 POI 解析（AjXlsxSnapshotImporter），匯出由後端按查詢引數重新取數生成；
 * 2. 瀏覽器處理：複用資源包 sheets、sheets-workbench 入口的編解碼（io.decodeXlsx、encodeXlsxWithReport），檔案不上傳；
 *    匯出只編碼檢視器裡這一版已完成的預覽快照（後臺、匿名分享各自介面按同一許可權取好的數），不重新取數、不請求後臺：
 *    公式按預覽帶的展開後公式寫回、預覽算好的值作快取，AjExcelChart 圖表按服務端匯出的口徑轉成原生圖表，有圖表轉不了時整次匯出失敗並列出原因
 *    （見 xlsxNative.ts），編碼器報告的警告隨檔案一起返回、由檢視器提示。
 *    匯入、匯出按各自用到的方法分別開放，見 document/utils/univer-runtime.ts 的 getUniverIoCapabilities、canExportXlsxInBrowser；
 * 3. AJ 合同：圖表只認 AjExcelChart 浮動圖表（後端 AjExcelChartUtil 展開、匯出）。編解碼還原的原生圖表能對應的轉成 AjExcelChart，
 *    轉不了的、以及其他元件模板資料（__templateMetadata）後端不展開、不匯出，匯入時去掉並逐項列入未匯入項；
 *    解析出的工作簿在 AJ 裡不能正常儲存時（同工作臺儲存前的 checkContract）拒絕匯入。兩種方式都不自動換另一種方式
 */
import type { UniverSheetsIo } from '@/views/report/ajreport/document/utils'
import type { NativeSheetChart } from './xlsx-native'

import { importDocument } from '@/api/report/ajreport/document'
import { AJ_REPORT_TYPE } from '@/utils/constants'

import { checkContract, summarizeContract } from './univer-workbench'
import { parseSnapshot } from './view-config'
import { fromNativeCharts, toEncodableSnapshot } from './xlsx-native'

/** 處理方式 */
export const XLSX_IO_MODE = { SERVER: 'server', BROWSER: 'browser' } as const
export type XlsxIoMode = (typeof XLSX_IO_MODE)[keyof typeof XLSX_IO_MODE]

/** 處理方式的顯示名 */
export const xlsxIoModeLabel = (mode: XlsxIoMode) =>
  mode === XLSX_IO_MODE.BROWSER ? '瀏覽器處理' : '服務端處理'

const CONTENT_MAX_BYTES = 16_777_215 // 報表內容（快照 JSON）的上限：超過時儲存不了，匯入時就拒絕

/** 元件模板資料：編解碼把原生圖表等放在快照頂層的 __templateMetadata，或同名外掛資源裡 */
const TEMPLATE_METADATA_KEY = '__templateMetadata'
const TEMPLATE_METADATA_RESOURCE = 'SHEET_TEMPLATE_METADATA_PLUGIN'
/** 列印設定的副本：編解碼把各工作表 custom.printConfig 彙總寫進這個資源及 __templateMetadata.printConfig，以工作表上的為準 */
const PRINT_CONFIG_RESOURCE = 'YUDAO_SHEETS_PRINT_CONFIG'

/** 解析出的工作簿：快照，及沒有匯入或已降級的內容（瀏覽器處理逐項列出） */
export interface XlsxImportResult {
  snapshot: Record<string, any>
  warnings: string[]
}

/** 位元組數顯示為 MiB */
const toMiB = (bytes: number) => (bytes / 1024 / 1024).toFixed(1)

/**
 * 解析出的工作簿在 AJ 裡不能正常儲存、往返時拒絕（同工作臺儲存前的合同檢查；格式標記掛載時補，不查）；
 * 另查 sheetOrder 是不重複、都有對應工作表的一組編號，損壞的快照在替換前攔住
 */
const assertContract = (snapshot: Record<string, any>) => {
  const order: unknown[] = Array.isArray(snapshot.sheetOrder) ? snapshot.sheetOrder : []
  const sheets = snapshot.sheets ?? {}
  // 編號是 sheets 的自有鍵，且對應的是工作表物件
  const isSheetId = (id: unknown) =>
    typeof id === 'string' &&
    Object.prototype.hasOwnProperty.call(sheets, id) &&
    !!sheets[id] &&
    typeof sheets[id] === 'object' &&
    !Array.isArray(sheets[id])
  const problems = checkContract(summarizeContract(snapshot), { requireFormat: false })
  if (!order.length || new Set(order).size !== order.length || !order.every(isSheetId)) {
    problems.unshift('工作表順序（sheetOrder）為空、有重複或指向不存在的工作表')
  }
  if (problems.length) {
    throw new Error(`這個工作簿在 AJ 裡不能正常儲存，沒有匯入：${problems.join('；')}`)
  }
}

/** 服務端處理：上傳給後端用 POI 解析成工作簿快照（不落庫） */
export const importXlsxOnServer = async (file: File): Promise<XlsxImportResult> => {
  const result = await importDocument(AJ_REPORT_TYPE.EXCEL, file)
  const snapshot = parseSnapshot(result.content)
  if (!snapshot?.sheetOrder?.length) {
    throw new Error('讀取 Excel 檔案內容失敗，目前不支援 xls 檔案')
  }
  assertContract(snapshot)
  return { snapshot, warnings: [] }
}

/** 按鍵排序後比較兩份 JSON 值是否相同 */
const sameJson = (a: unknown, b: unknown): boolean => {
  const normalize = (value: any): any =>
    Array.isArray(value)
      ? value.map(normalize)
      : value && typeof value === 'object'
        ? Object.fromEntries(
            Object.keys(value)
              .sort()
              .map((key) => [key, normalize(value[key])])
          )
        : value
  return JSON.stringify(normalize(a)) === JSON.stringify(normalize(b))
}

/** 是否普通物件（不含陣列、null） */
const isPlainObject = (value: unknown): value is Record<string, any> =>
  !!value && typeof value === 'object' && !Array.isArray(value)

/**
 * 核對列印設定的派生副本：編解碼先寫各工作表的 custom.printConfig，再彙總成副本（首張表的設定，多表不同時另帶 bySheetId）。
 * 副本與對應工作表上的設定逐項相同才可以去掉；讀不出、為空、指向不存在或沒有列印設定的工作表、內容不同時拒絕匯入，不按副本改工作表
 */
const assertPrintConfigCopies = (snapshot: Record<string, any>, copies: unknown[]) => {
  const sheets = snapshot.sheets ?? {}
  const order: unknown[] = Array.isArray(snapshot.sheetOrder) ? snapshot.sheetOrder : []
  const problems = new Set<string>()
  for (const copy of copies) {
    if (!isPlainObject(copy)) {
      problems.add('副本讀不出')
      continue
    }
    const { bySheetId, ...base } = copy
    if (bySheetId !== undefined && !isPlainObject(bySheetId)) {
      problems.add('副本的 bySheetId 不是物件')
      continue
    }
    const perSheet: Record<string, unknown> = bySheetId
      ? { ...bySheetId }
      : Object.keys(base).length
        ? { [String(order[0])]: base }
        : {}
    if (!Object.keys(perSheet).length) {
      problems.add('副本為空')
      continue
    }
    // 帶 bySheetId 時，工作簿級的是首張表的設定，首張表沒有時是第一張有設定的表的
    if (bySheetId) {
      const first = perSheet[String(order[0])] ?? Object.values(perSheet)[0]
      if (!sameJson(base, first)) {
        problems.add('副本的工作簿級設定與首張表的不同')
      }
    }
    for (const [sheetId, config] of Object.entries(perSheet)) {
      const sheet = Object.prototype.hasOwnProperty.call(sheets, sheetId) ? sheets[sheetId] : null
      if (!isPlainObject(sheet)) {
        problems.add(`工作表 ${sheetId} 不存在`)
      } else if (!isPlainObject(sheet.custom?.printConfig)) {
        problems.add(`工作表 ${sheet.name || sheetId} 上沒有列印設定`)
      } else if (!isPlainObject(config) || !sameJson(sheet.custom.printConfig, config)) {
        problems.add(`工作表 ${sheet.name || sheetId} 的列印設定與副本不同`)
      }
    }
  }
  if (problems.size) {
    throw new Error(
      `這個工作簿的列印設定沒能核對，沒有匯入：${[...problems].join('；')}（YUDAO_SHEETS_PRINT_CONFIG）`
    )
  }
}

/**
 * 去掉編解碼帶出的元件模板資料（__templateMetadata 及同名外掛資源）：AJ 後端不展開、不匯出，留著只在設計器裡顯示，
 * 預覽、匯出裡沒有。其中的原生圖表能對應的轉成 AjExcelChart（見 xlsxNative.ts 的 fromNativeCharts）；
 * 列印設定的副本（printConfig 及 YUDAO_SHEETS_PRINT_CONFIG 資源）與各工作表的 custom.printConfig 核對一致後去掉，不一致時拒絕匯入。
 * 返回未匯入項的說明
 */
const dropTemplateMetadata = (snapshot: Record<string, any>): string[] => {
  const parts: Record<string, any>[] = []
  const printCopies: unknown[] = []
  if (snapshot[TEMPLATE_METADATA_KEY] && typeof snapshot[TEMPLATE_METADATA_KEY] === 'object') {
    parts.push(snapshot[TEMPLATE_METADATA_KEY])
  }
  delete snapshot[TEMPLATE_METADATA_KEY]
  if (Array.isArray(snapshot.resources)) {
    snapshot.resources = snapshot.resources.filter((item: any) => {
      if (item?.name !== TEMPLATE_METADATA_RESOURCE && item?.name !== PRINT_CONFIG_RESOURCE) {
        return true
      }
      if (item.name === PRINT_CONFIG_RESOURCE) {
        let data: unknown
        try {
          data = JSON.parse(item.data)
        } catch {
          data = undefined
        }
        printCopies.push(data)
        return false
      }
      try {
        const data = JSON.parse(item.data || '{}')
        if (data && typeof data === 'object') {
          parts.push(data)
        }
      } catch {
        parts.push({ unreadable: true })
      }
      return false
    })
  }
  for (const part of parts) {
    if (Object.prototype.hasOwnProperty.call(part, 'printConfig')) {
      printCopies.push(part.printConfig)
      delete part.printConfig
    }
  }
  assertPrintConfigCopies(snapshot, printCopies)
  // 圖表：同編碼器，頂層的優先，沒有時取外掛資源裡的
  const charts = (parts.find((part) => Array.isArray(part.charts))?.charts ??
    []) as NativeSheetChart[]
  const others = new Set<string>()
  for (const part of parts) {
    for (const [key, value] of Object.entries(part)) {
      if (key !== 'charts' && value != null && !(Array.isArray(value) && value.length === 0)) {
        others.add(key)
      }
    }
  }
  const warnings: string[] = []
  const lost = fromNativeCharts(snapshot, charts)
  if (lost.length) {
    warnings.push(
      `原生圖表 ${lost.length} 個沒有匯入（${lost.join('；')}），請選中資料區域用「插入圖表」重建`
    )
  }
  if (others.size) {
    warnings.push(`元件的模板設定（${[...others].join('、')}）沒有匯入`)
  }
  return warnings
}

/**
 * 瀏覽器處理：用資源包的編解碼在本地解析（不上傳檔案），編解碼報告的丟失項與 AJ 合同去掉的內容都列入未匯入項；
 * 轉出的快照超過報表內容的上限、或在 AJ 裡不能正常儲存時拒絕
 */
export const importXlsxInBrowser = async (
  file: File,
  io: Pick<UniverSheetsIo, 'decodeXlsx'>
): Promise<XlsxImportResult> => {
  const decoded = await io.decodeXlsx(new Uint8Array(await file.arrayBuffer()), file.name)
  const snapshot = decoded?.snapshot
  if (!snapshot?.sheetOrder?.length) {
    throw new Error('讀取 Excel 檔案內容失敗，檔案裡沒有工作表')
  }
  const warnings = (decoded.warnings ?? []).map((item) => item.message)
  warnings.push(...dropTemplateMetadata(snapshot))
  const bytes = new TextEncoder().encode(JSON.stringify(snapshot)).byteLength
  if (bytes > CONTENT_MAX_BYTES) {
    throw new Error(
      `轉出的工作簿快照 ${toMiB(bytes)} MiB，超過報表內容的上限 ${toMiB(CONTENT_MAX_BYTES)} MiB，儲存不了`
    )
  }
  assertContract(snapshot)
  return { snapshot, warnings }
}

/** 瀏覽器匯出的結果：檔案內容，及編碼器報告的沒有保留或已降級的內容（可讀說明；沒有時為空） */
export interface XlsxExportResult {
  bytes: Uint8Array<ArrayBuffer>
  warnings: string[]
}

/**
 * 瀏覽器處理匯出：把檢視器的預覽快照（完整工作簿，不是分頁、收起空白後的顯示用快照）轉成通用編碼器能原樣編碼的快照後，
 * 用 io.encodeXlsxWithReport 編碼，不請求後臺。有 AJ 圖表轉不了原生圖表時拋錯，列出原因（見 xlsxNative.ts 的 toEncodableSnapshot）；
 * 編碼器報告的警告（如跳過了暫不支援的圖表）不影響生成檔案，轉成可讀說明返回（原因文字，多處時註明共幾處）
 */
export const exportXlsxInBrowser = async (
  preview: Record<string, any>,
  io: Pick<UniverSheetsIo, 'encodeXlsxWithReport'>
): Promise<XlsxExportResult> => {
  const snapshot = toEncodableSnapshot(preview)
  const report = await io.encodeXlsxWithReport(snapshot)
  if (!(report?.bytes instanceof Uint8Array)) {
    throw new Error('編碼器沒有返回檔案內容')
  }
  const warnings = (Array.isArray(report.warnings) ? report.warnings : []).map((item) => {
    const text = item.message || item.code
    const times = item.count > 1 ? `，共 ${item.count} 處` : ''
    return text + times
  })
  return { bytes: report.bytes, warnings }
}
