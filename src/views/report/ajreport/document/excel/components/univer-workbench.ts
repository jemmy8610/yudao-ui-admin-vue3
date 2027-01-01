/**
 * Excel 設計器工作臺（yudao-univer Workbench）的型別、AJ 合同選項與載入。
 *
 * 工作臺是通用資源包（@yudaocode/univer-runtime-bundle）的 sheets-workbench 入口（Univer 表格 + yudao-univer 的左欄、屬性面板），
 * 只給 Excel 設計器用（地址帶 designer=classic 時用同一資源包 sheets 入口的經典設計器）；後臺預覽、匿名分享用 sheets 入口。
 * 1. 清單快取、完整性校驗（SRI）、入口的版本與介面版本校驗都在 document/utils/univer-runtime.ts，這裡只宣告工作臺的介面；
 * 2. AJ 合同（佔位符語法、ajFormat、圖表元件鍵、介面裁剪、被攔截的命令）由宿主掛載時傳入：取值都在本檔案，
 *    Excel 經典、工作臺兩個掛載處共用；合同摘要（summarizeContract）也由宿主計算。
 */
import type {
  AjExcelChart,
  UniverCellInfo,
  UniverChartInstance,
  UniverHandle,
  UniverManifest,
  UniverMountOptions
} from '@/views/report/ajreport/document/utils'

import {
  attachUniverEntryStyle,
  loadUniverEntry,
  loadUniverManifest
} from '@/views/report/ajreport/document/utils'

export const UNIVER_WORKBENCH_ENTRY = 'sheets-workbench' as const // 工作臺入口名
/** 欄位樹的資料集：fields 是欄位名，鍵為「資料集編碼.欄位」；unavailable 的資料集只顯示、不列欄位 */
export interface UniverWorkbenchDataset {
  code: string
  name?: string
  fields?: string[]
  unavailable?: boolean
}

/** 合同摘要（儲存前檢查），由 summarizeContract 計算 */
export interface UniverWorkbenchContractSummary {
  sheets: { id: string; name: string; inOrder: boolean; cells: number; merges: number }[]
  charts: number
  drawings: number
  ajFormat: Record<string, any> | null
  boundCells: number
  foreignKeys: { where: string; key: string }[]
  resources: string[]
}

/** 被攔截的元件命令 */
export interface UniverWorkbenchBlocked {
  commandId: string
  reason: string
}

/** mountWorkbench 的選項 */
export interface UniverWorkbenchMountOptions {
  datasets?: UniverWorkbenchDataset[] // 左欄欄位樹的資料集
  renderChart?: (
    element: HTMLElement,
    chart: AjExcelChart,
    context: { mode: 'edit'; chartId: string; sheetId?: string }
  ) => UniverChartInstance | void // 圖表由宿主的 ECharts 畫在執行時提供的容器裡（見 univer-sheet.vue）
  onSelection?: (cell: UniverCellInfo) => void // 選區變化
  onDrop?: (cell: { row: number; column: number; sheetId: string }) => void // 欄位拖入單元格
  onBlocked?: (info: UniverWorkbenchBlocked) => void // 元件被攔截的命令（顯示原因）
  // 以下為宿主傳入的 AJ 合同選項（取值見本檔案的 AJ_*）
  cellMetaLayout?: UniverMountOptions['cellMetaLayout']
  placeholderSyntax?: UniverMountOptions['placeholderSyntax']
  implicitExpand?: UniverMountOptions['implicitExpand']
  dragFieldMimeTypes?: string[] // 拖入單元格時讀取的欄位 MIME，按順序取第一個有值的
  chartComponentKey?: string
  prepareSnapshot?: UniverMountOptions['prepareSnapshot']
  transformSavedSnapshot?: UniverMountOptions['transformSavedSnapshot']
  features?: Record<string, boolean>
  hiddenMenus?: string[]
  blockedCommands?: Record<string, string>
  localeOverrides?: Record<string, any>
}

/** mountWorkbench 返回的控制代碼：sheets 入口的控制代碼加欄位樹、攔截記錄（合同摘要由宿主的 summarizeContract 計算） */
export interface UniverWorkbenchHandle extends UniverHandle {
  setDatasets: (datasets: UniverWorkbenchDataset[]) => void
  getBlocked: () => (UniverWorkbenchBlocked & { at: string })[]
  isInspectorOpen: () => boolean // 右側屬性面板是否顯示；顯示或收起
  setInspectorOpen: (open: boolean) => void
}

/** sheets-workbench 入口的執行時模組 */
export interface UniverWorkbenchRuntime {
  RUNTIME: { univer: string; version: string; api: number; entry: string }
  createEmptySnapshot: () => Record<string, any>
  mountWorkbench: (
    container: HTMLElement,
    snapshot: Record<string, any> | null,
    options?: UniverWorkbenchMountOptions
  ) => Promise<UniverWorkbenchHandle>
}

const AJ_FORMAT_KEY = 'ajFormat' // 快照格式版本標記，同後端 AjUniverSnapshotUtil
const AJ_FORMAT = { type: 'univer', version: 1 }
/** 繪圖資源的名稱；浮動 DOM 的繪圖型別；圖表的元件鍵，同後端 AjUniverSnapshotUtil */
const RESOURCE_DRAWING = 'SHEET_DRAWING_PLUGIN'
const DRAWING_TYPE_DOM = 8
export const AJ_CHART_COMPONENT_KEY = 'AjExcelChart'

/** 掛載前：快照沒有格式標記時補上 ajFormat */
const ajPrepareSnapshot: NonNullable<UniverMountOptions['prepareSnapshot']> = (snapshot) => {
  snapshot.custom = snapshot.custom || {}
  if (!snapshot.custom[AJ_FORMAT_KEY]) {
    snapshot.custom[AJ_FORMAT_KEY] = { ...AJ_FORMAT }
  }
  return snapshot
}

/** 儲存時：寫回 ajFormat（後端據此識別 Univer 快照） */
const ajTransformSavedSnapshot: NonNullable<UniverMountOptions['transformSavedSnapshot']> = (
  snapshot
) => {
  snapshot.custom = snapshot.custom || {}
  snapshot.custom[AJ_FORMAT_KEY] = { ...AJ_FORMAT }
  return snapshot
}

export const AJ_SHEETS_CONTRACT_OPTIONS = {
  // 單元格屬性只寫頂層 expand、group（'1'、'0'）、hideIf、auto（'1'），不寫 yudaoMeta
  cellMetaLayout: 'flat',
  // 固定 #{資料集.欄位}
  placeholderSyntax: 'hash',
  // 沒設 expand 的佔位符按縱向擴充套件（角標同）：只有 'h' 橫向
  implicitExpand: 'v',
  chartComponentKey: AJ_CHART_COMPONENT_KEY,
  prepareSnapshot: ajPrepareSnapshot,
  transformSavedSnapshot: ajTransformSavedSnapshot
} satisfies Pick<
  UniverMountOptions,
  | 'cellMetaLayout'
  | 'placeholderSyntax'
  | 'implicitExpand'
  | 'chartComponentKey'
  | 'prepareSnapshot'
  | 'transformSavedSnapshot'
> // Excel 經典（sheets）、工作臺（sheets-workbench）兩個入口共用的 AJ 合同選項

/**
 * 工作臺的介面裁剪：只留資料集繫結與 AJ 後端讀取的單元格屬性，其餘面板項關閉；
 * contextualCellBinding：屬性面板按單元格區分，繫結格只顯示 expand、group、hideIf，靜態格只顯示 auto，合併格不能新設橫向擴充套件、分組（已有的保留）
 */
const AJ_WORKBENCH_FEATURES: Record<string, boolean> = {
  datasetBinding: true,
  printTemplate: false,
  sampleDataFill: false,
  syntaxSelector: false,
  advancedCellBinding: false,
  contextualCellBinding: true,
  visualTab: false,
  analyticsTab: false,
  fillTab: false,
  aiCopilot: false,
  versionHistory: false,
  loopBlocks: false,
  outlines: false,
  queryParamsConfig: false,
  builtinPreviewModal: false
}

const AJ_WORKBENCH_HIDDEN_MENUS = [
  'yudao-sheets-ui.menu.import',
  'yudao-sheets-ui.menu.export',
  'yudao-sheets-ui.menu.fill-dataset',
  'yudao-sheets-ui.menu.print-preview'
] // 隱藏的元件選單，保留「屬性面板」開關

/** 工作臺裡不開放的元件命令：命令編號 → 原因。選單隱藏之外，執行前再攔一次 */
const AJ_WORKBENCH_BLOCKED_COMMANDS: Record<string, string> = {
  'yudao-sheets-ui.operation.import-file':
    '元件自帶的匯入只應用第一張工作表；請用頂部「匯入xlsx」（整個工作簿替換）',
  'yudao-sheets.command.apply-imported-sheet':
    '只替換當前（第一張）工作表的資料，會丟其他工作表；匯入請用頂部「匯入xlsx」',
  'yudao-sheets-ui.operation.open-modal':
    '元件自帶的動態展開預覽、套打與匯出在瀏覽器裡填數；請用頂部「預覽」，匯出、列印在檢視器裡',
  'yudao-sheets-ui.operation.fill-sample-dataset':
    '樣例填數會把示例資料寫進模板；AJ 的資料由服務端預覽按資料集取數',
  'yudao-sheets.command.fill-dataset':
    '瀏覽器填數會把資料寫進模板；AJ 的資料由服務端預覽按資料集取數',
  'yudao-sheets.command.generate-pivot-sheet': '透視表不在 AJ 的 Excel 合同裡，後端不處理',
  'yudao-sheets.command.toggle-group-collapse': '分組摺疊不在 AJ 的 Excel 合同裡，後端不處理',
  'sheets.command.toggle-tree-node': '樹形摺疊不在 AJ 的 Excel 合同裡，後端不處理',
  'yudao-sheets.command.insert-fill-row': '填報行不在 AJ 的 Excel 合同裡，後端不處理',
  'yudao-sheets.command.delete-fill-row': '填報行不在 AJ 的 Excel 合同裡，後端不處理',
  'yudao-sheets.command.save-version': '元件的記憶體版本與 AJ 的儲存版本號（樂觀鎖）是兩套，不開放',
  'yudao-sheets.command.restore-version':
    '元件的記憶體版本與 AJ 的儲存版本號（樂觀鎖）是兩套，不開放',
  'yudao-sheets-ui.operation.update-features': '工作臺的能力開關由 AJ 宿主決定'
}

export const AJ_WORKBENCH_OPTIONS = {
  ...AJ_SHEETS_CONTRACT_OPTIONS,
  // 元件左欄欄位樹的 MIME，外加 AJ 欄位的 MIME
  dragFieldMimeTypes: ['application/x-yudao-sheet-field', 'application/x-aj-field'],
  features: AJ_WORKBENCH_FEATURES,
  hiddenMenus: AJ_WORKBENCH_HIDDEN_MENUS,
  blockedCommands: AJ_WORKBENCH_BLOCKED_COMMANDS,
  // 列印配置不開放：標題只說繫結與擴充套件
  localeOverrides: {
    yudaoSheets: {
      ribbon: { inspector: '單元格屬性' },
      sidebar: { inspectorTitle: '單元格繫結與擴充套件' }
    }
  }
} satisfies UniverWorkbenchMountOptions // 工作臺的 AJ 合同選項：在 AJ_SHEETS_CONTRACT_OPTIONS 之上加拖拽欄位、介面裁剪、選單與命令限制

/**
 * 合同摘要（儲存前檢查）：工作表、圖表、格式標記、繫結格，以及不該出現在 AJ 快照裡的 yudao 鍵
 * （cell.custom.yudaoMeta、_yudao* 填報跟蹤、sheet.custom.yudao*、YUDAO_* 資源）
 */
export const summarizeContract = (
  snapshot: Record<string, any> | null | undefined
): UniverWorkbenchContractSummary => {
  const result: UniverWorkbenchContractSummary = {
    sheets: [],
    charts: 0,
    drawings: 0,
    ajFormat: null,
    boundCells: 0,
    foreignKeys: [],
    resources: []
  }
  if (!snapshot) {
    return result
  }
  result.ajFormat = snapshot.custom?.[AJ_FORMAT_KEY] || null
  result.resources = (snapshot.resources || [])
    .map((item: any) => item?.name)
    .filter(Boolean) as string[]
  for (const name of result.resources) {
    if (/^YUDAO/i.test(name)) {
      result.foreignKeys.push({ where: 'resources', key: name })
    }
  }
  // 繪圖資源：{ 工作表編號: { data: { 繪圖編號: 繪圖項 } } }，data 是 JSON 字串
  let drawings: Record<string, any> = {}
  const resource = (snapshot.resources || []).find((item: any) => item?.name === RESOURCE_DRAWING)
  if (resource?.data) {
    try {
      drawings = JSON.parse(resource.data) || {}
    } catch {
      drawings = {}
    }
  }
  for (const sheetId of Object.keys(drawings)) {
    const data = drawings[sheetId]?.data || {}
    for (const id of Object.keys(data)) {
      result.drawings++
      if (
        data[id]?.drawingType === DRAWING_TYPE_DOM &&
        data[id]?.componentKey === AJ_CHART_COMPONENT_KEY
      ) {
        result.charts++
      }
    }
  }
  const order: string[] = snapshot.sheetOrder || []
  for (const sheetId of Object.keys(snapshot.sheets || {})) {
    const sheet = snapshot.sheets[sheetId] || {}
    let cells = 0
    for (const key of Object.keys(sheet.custom || {})) {
      if (/^_?yudao/i.test(key)) {
        result.foreignKeys.push({ where: sheet.name || sheetId, key })
      }
    }
    const cellData = sheet.cellData || {}
    for (const r of Object.keys(cellData)) {
      for (const c of Object.keys(cellData[r] || {})) {
        const cell = cellData[r][c]
        if (!cell) {
          continue
        }
        cells++
        if (typeof cell.v === 'string' && cell.v.includes('#{')) {
          result.boundCells++
        }
        for (const key of Object.keys(cell.custom || {})) {
          if (/^_?yudao/i.test(key)) {
            result.foreignKeys.push({ where: `${sheet.name || sheetId}!${r},${c}`, key })
          }
        }
      }
    }
    result.sheets.push({
      id: sheetId,
      name: sheet.name || '',
      inOrder: order.includes(sheetId),
      cells,
      merges: (sheet.mergeData || []).length
    })
  }
  return result
}

/**
 * 檢查 AJ 合同（工作臺儲存前、匯入替換前）：每張工作表都在 sheetOrder 裡、帶 ajFormat、沒有 yudao 的後設資料鍵
 * （yudaoMeta、填報跟蹤、YUDAO_* 資源）。返回全部問題，空為透過；有問題時不儲存、不替換。
 * 匯入的檔案還沒掛載，格式標記由掛載時補上（見 ajPrepareSnapshot），檢查時傳 requireFormat: false
 */
export const checkContract = (
  summary: UniverWorkbenchContractSummary,
  options: { requireFormat?: boolean } = {}
): string[] => {
  const problems: string[] = []
  if (options.requireFormat !== false && !summary.ajFormat) {
    problems.push('快照缺少格式標記 ajFormat')
  }
  const lost = summary.sheets.filter((sheet) => !sheet.inOrder)
  if (lost.length) {
    problems.push(
      `工作表 ${lost.map((sheet) => sheet.name || sheet.id).join('、')} 不在工作表順序裡`
    )
  }
  if (summary.foreignKeys.length) {
    const first = summary.foreignKeys
      .slice(0, 3)
      .map((item) => `${item.where} 的 ${item.key}`)
      .join('、')
    problems.push(
      `快照裡有 AJ 後端不認識的元件資料（${first}${summary.foreignKeys.length > 3 ? ' 等' : ''}）`
    )
  }
  return problems
}

/** 載入工作臺入口指令碼（不掛樣式，樣式見 attachUniverWorkbenchStyle）；併發呼叫共用同一次載入 */
export const loadUniverWorkbench = async (): Promise<{
  runtime: UniverWorkbenchRuntime
  manifest: UniverManifest
}> => {
  const runtime = await loadUniverEntry<UniverWorkbenchRuntime>(
    UNIVER_WORKBENCH_ENTRY,
    (module) => typeof module.mountWorkbench === 'function',
    { withStyle: false }
  )
  return { runtime, manifest: await loadUniverManifest() }
}

/**
 * 掛上工作臺的樣式（帶完整性校驗），返回釋放函式：元件離開時呼叫，樣式不留在其他頁面上（引用計數見 document/utils/univer-runtime.ts）
 */
export const attachUniverWorkbenchStyle = (): Promise<() => void> =>
  attachUniverEntryStyle(UNIVER_WORKBENCH_ENTRY)
