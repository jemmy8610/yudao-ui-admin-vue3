/**
 * Word 設計器工作臺（通用資源包 @yudaocode/univer-runtime-bundle 的 docs-workbench 入口）的型別、AJ 合同選項與載入。
 *
 * 工作臺與 docs、sheets 入口在同一個資源包、同一份清單裡，地址同樣是 VITE_AJREPORT_UNIVER_BASE_URL（見 document/utils/univer-runtime.ts）；
 * 只有 Word 設計器用它（地址帶 designer=classic 時用同一資源包 docs 入口的經典設計器），後臺預覽、匿名分享用 docs 入口。
 * 1. AJ 合同（佔位符寫法、頁首頁尾拖入、儲存剝離臨時後設資料、介面裁剪、被攔截的命令）由宿主掛載時傳入，合同摘要也由宿主計算；
 * 2. 清單快取、入口指令碼與樣式的完整性校驗（SRI）、入口的版本與介面版本校驗都由共用的 document/utils/univer-runtime.ts 做（與 sheets、docs 入口同一份清單）；
 *    同一頁面入口指令碼只載入一次，失敗後清掉，下次進入可以重試；
 * 3. 工作臺的樣式（Univer 與 yudao-univer docs-ui 的全域性樣式）只在設計器頁面上：最後一個設計器離開時移除，再次進入時重新掛上。
 */
import type { UniverIoCapabilities } from '@/views/report/ajreport/document/utils'
import type {
  AjWordActiveRow,
  AjWordBrowserImportWarning,
  AjWordRowLoop,
  AjWordSelection
} from './univer-docs'

import {
  attachUniverEntryStyle,
  getUniverIoCapabilities,
  loadUniverEntry
} from '@/views/report/ajreport/document/utils'

export const UNIVER_DOCS_WORKBENCH_ENTRY = 'docs-workbench' as const // 工作臺入口名
export const UNIVER_DOCS_WORKBENCH_API = 1 // 前端按這個介面版本呼叫工作臺入口

/** 欄位樹的資料集：fields 是欄位名，欄位鍵為「資料集編碼.欄位」 */
export interface AjWordWorkbenchDataset {
  code: string
  name?: string
  fields: string[]
}

/** 被攔截的元件能力 */
export interface AjWordWorkbenchBlocked {
  commandId: string
  reason: string
}

export const AJ_WORD_BLOCKED_COMMANDS: Record<string, string> = {
  'yudao-docs.command.fill-dataset':
    '瀏覽器填數會把資料寫進模板；AJ 的資料由服務端預覽按資料集取數',
  'yudao-docs-ui.operation.fill-sample-dataset':
    '樣例填數會把示例值寫進模板；AJ 的資料由服務端預覽按資料集取數',
  'yudao-docs-ui.operation.import-file':
    '元件自帶的匯入會整體替換模板後設資料；請用頂部「匯入docx」（按次選擇服務端或瀏覽器）',
  'yudao-docs-ui.operation.open-modal':
    '元件自帶的套打預覽與匯出在瀏覽器填數；請用頂部「預覽」，匯出、列印在檢視器裡',
  'yudao-docs.command.replace-snapshot': '整體替換快照會覆蓋模板後設資料；匯入請用頂部「匯入docx」',
  'yudao-docs.command.set-mode': '工作臺模式由 AJ 宿主決定',
  'yudao-docs.command.evaluate-table-formulas': '後端不支援表格公式，計算結果會寫死進模板',
  'yudao-docs.command.set-track-changes': '修訂留痕不在 AJ 的 Word 合同裡，後端不處理',
  'yudao-docs.command.record-revision': '修訂留痕不在 AJ 的 Word 合同裡，後端不處理',
  'yudao-docs.command.resolve-revision': '修訂留痕不在 AJ 的 Word 合同裡，後端不處理',
  'yudao-docs.command.save-version':
    '元件的記憶體版本與 AJ 的儲存版本號（樂觀鎖）是兩套，工作臺不開放',
  'yudao-docs.command.restore-version':
    '元件的記憶體版本與 AJ 的儲存版本號（樂觀鎖）是兩套，工作臺不開放',
  'yudao-docs.command.insert-medical-formula': '專科公式塊是 yudao 自有結構，AJ 後端不匯出',
  'yudao-docs.command.insert-latex-formula': '數學公式塊是 yudao 自有結構，AJ 後端不匯出',
  'yudao-docs.command.insert-code-block': '程式碼塊是 yudao 自有結構，AJ 後端不匯出',
  'yudao-docs.command.insert-qr-or-barcode': '二維碼 / 條碼塊是 yudao 自有結構，AJ 後端不匯出',
  'yudao-docs.command.insert-callout': '標註塊是 yudao 自有結構，AJ 後端不匯出',
  'yudao-docs.command.insert-quote': '引用塊是 yudao 自有結構，AJ 後端不匯出',
  'yudao-docs.command.insert-doc-chart': '文件內圖表是 yudao 自有結構，AJ 後端不匯出',
  'yudao-docs.command.insert-doc-shape': '文件內形狀是 yudao 自有結構，AJ 後端不匯出',
  'yudao-docs.command.insert-repeating-section': '重複節控制元件 AJ 後端不填值',
  'yudao-docs.command.insert-toc': '自動目錄靠瀏覽器生成，AJ 後端不重新整理',
  'yudao-docs.command.refresh-toc': '自動目錄靠瀏覽器生成，AJ 後端不重新整理',
  'yudao-docs.command.insert-inline-formula': '行內公式的結果在瀏覽器算好寫死進模板，AJ 後端不重算',
  'yudao-docs.command.recalculate-inline-formulas':
    '行內公式的結果在瀏覽器算好寫死進模板，AJ 後端不重算',
  'yudao-docs.command.insert-bookmark': '書籤不在 AJ 的 Word 合同裡',
  'yudao-docs.command.set-active-role': '多方協同簽署角色不在 AJ 的 Word 合同裡'
} // 工作臺裡不開放的元件能力：命令編號 → 原因（經 blockedCommands 選項傳入，執行前攔截）

export const AJ_WORD_HIDDEN_MENUS = [
  'yudao-docs-ui.menu.import',
  'yudao-docs-ui.menu.preview-export',
  'yudao-docs-ui.menu.fill-sample',
  'yudao-docs-ui.menu.form-check'
] // 隱藏的元件選單：匯入、套打預覽匯出、樣例填數、表單校驗彈窗

export const AJ_WORD_SDT_OUTSIDE_BODY =
  '繫結欄位只能插入正文；頁首、頁尾請把欄位拖進去（寫成 #{資料集.欄位}），或用頂部「插入 #{} 文字」' // 游標在頁首頁尾時點選插入繫結欄位（SDT）的攔截原因：元件的插入命令只改正文

/**
 * docs-workbench 的 AJ 宿主選項（掛載時傳入）：
 *   features：關掉後端不處理的面板（樣例填數、預覽彈窗、表格 / 行內公式、修訂、AI、版本、簽署角色、專科塊、聯動顯隱、外觀、校驗），
 *             及 1.6.207 起可單獨關的入口（控制元件填寫輔助、目錄、標題摺疊、頁首頁尾控制元件、動態域、文字方向、腳註、命名區域、級聯規則、
 *             舊格式讀寫與批次合併、書籤）；正文、頁首頁尾的 #{} 文字與表格的增刪行列、合併拆分、跨頁表頭照常，
 *             表格框線面板（extendedTableBorders）保持預設開啟：全框線、外框線、無框線、自適應頁寬後端按標準表格屬性匯出，
 *             同一開關下的首格斜線隨面板一起顯示；
 *             段落分頁面板（paragraphAdvancedLayout）保持預設開啟：「與下段同頁」只有這裡能設，後端 AjWordDocxWriter 匯出 keepNext，
 *             同一開關下的段中不分頁、製表位前導符、段落邊框底紋、分隔線隨面板一起顯示；
 *             控制元件型別去掉起止日期區間、陣列重複節；保留欄位拖拽
 *   stripTransientMetadataOnSave：儲存時 datasets、sampleData 恢復成快照原值（保留 tableRowLoops 等）
 */
export const AJ_WORD_WORKBENCH_HOST_OPTIONS = {
  placeholderSyntax: 'hash' as const,
  headerFooterDropMode: 'token' as const,
  blockHeaderFooterSdtInsert: AJ_WORD_SDT_OUTSIDE_BODY,
  stripTransientMetadataOnSave: true,
  hiddenMenus: AJ_WORD_HIDDEN_MENUS,
  blockedCommands: AJ_WORD_BLOCKED_COMMANDS,
  features: {
    sdtControls: true,
    datasetBinding: true,
    fieldDrag: true,
    sampleFill: false,
    builtinPreviewModal: false,
    tableFormulas: false,
    inlineFormulas: false,
    trackChanges: false,
    aiCopilot: false,
    versionHistory: false,
    coSigningRoles: false,
    specialBlocks: false,
    v204Blocks: false,
    controlComputedAndVisibleIf: false,
    controlVisualChrome: false,
    controlValidator: false,
    controlFormExtras: false,
    tocInsert: false,
    headingCollapse: false,
    headerFooterSdt: false,
    dynamicFields: false,
    textDirection: false,
    footnotes: false,
    docAreas: false,
    cascadeRules: false,
    legacyFormatIo: false,
    bookmarks: false,
    allowedSdtKinds: [
      'text',
      'richText',
      'number',
      'date',
      'dropDownList',
      'comboBox',
      'cascader',
      'radio',
      'multiSelect',
      'checkbox',
      'picture',
      'signature',
      'group'
    ]
  }
}

/** 合同摘要（儲存前檢查），實現見本檔案的 summarizeContract */
export interface AjWordContractSummary {
  textTokens: { where: string; token: string }[]
  sdts: {
    where: string
    rangeId: string
    alias: string
    tag: string
    bindingPath: string
    effectivePath: string
    bindBy: '' | 'bindingPath' | 'xpath' | 'tag'
  }[]
  tableRowLoops: Record<string, AjWordRowLoop>
  metadataKeys: string[]
  hasTemplateResource: boolean
}

/** mountWorkbench 的選項 */
export interface AjWordWorkbenchMountOptions {
  datasets?: AjWordWorkbenchDataset[] // 左欄欄位樹的資料集
  onSelection?: (selection: AjWordSelection) => void // 游標、選區變化
  onBlocked?: (blocked: AjWordWorkbenchBlocked) => void // 元件被攔截的能力（顯示原因）
  onNotice?: (text: string) => void // 需要告知使用者的結果
  // 以下為宿主傳入的 AJ 合同選項，取值見 AJ_WORD_WORKBENCH_HOST_OPTIONS
  placeholderSyntax?: 'dollar' | 'hash'
  headerFooterDropMode?: 'sdt' | 'token'
  blockHeaderFooterSdtInsert?: boolean | string
  stripTransientMetadataOnSave?: boolean
  hiddenMenus?: string[]
  blockedCommands?: Record<string, string>
  features?: Record<string, any>
}

/** mountWorkbench 返回的控制代碼 */
export interface AjWordWorkbenchHandle {
  save: () => Record<string, any>
  dispose: () => void
  setDatasets: (datasets: AjWordWorkbenchDataset[]) => void
  getActiveRow: () => AjWordActiveRow | null
  setRowLoop: (tableId: string, rowIndex: number, config: AjWordRowLoop | null) => boolean
  getRowLoops: () => Record<string, AjWordRowLoop>
  insertText: (text: string) => boolean
  getBlocked: () => (AjWordWorkbenchBlocked & { at: string })[]
}

/** docs-workbench 入口的執行時模組 */
export interface UniverDocsWorkbenchRuntime {
  RUNTIME: { univer: string; version: string; api: number; entry: string }
  createEmptyDocument: () => Record<string, any>
  mountWorkbench: (
    container: HTMLElement,
    snapshot: Record<string, any> | null,
    options?: AjWordWorkbenchMountOptions
  ) => Promise<AjWordWorkbenchHandle>
  io: {
    encodeDocx: (snapshot: Record<string, any>) => Uint8Array<ArrayBuffer>
    decodeDocx: (
      bytes: Uint8Array,
      name?: string
    ) => Promise<{ snapshot: Record<string, any>; warnings: AjWordBrowserImportWarning[] }>
  }
}

const TEMPLATE_RESOURCE = 'YUDAO_DOCS_TEMPLATE_RESOURCE'
const TOKEN_RE = /[$#]\{#?([\p{L}\p{N}_.[\]-]+)\}/gu
const RANGE_TYPE_SDT = 2

/**
 * 合同摘要（宿主儲存前檢查用）：行內佔位符、SDT 繫結、明細行、模板後設資料的鍵。
 * SDT 的繫結路徑按後端 AjWordSnapshotFiller.sdtBindingPath：bindingPath、dataBinding.xpath、tag 依次取
 */
export const summarizeContract = (snapshot: Record<string, any> | null): AjWordContractSummary => {
  const result: AjWordContractSummary = {
    textTokens: [],
    sdts: [],
    tableRowLoops: {},
    metadataKeys: [],
    hasTemplateResource: false
  }
  if (!snapshot || !snapshot.body) {
    return result
  }
  const bodies: [string, any][] = [['body', snapshot.body]]
  for (const key of ['headers', 'footers']) {
    for (const [id, story] of Object.entries<any>(snapshot[key] || {})) {
      if (story && story.body) {
        bodies.push([key + ':' + id, story.body])
      }
    }
  }
  for (const [where, body] of bodies) {
    for (const match of String(body.dataStream || '').matchAll(TOKEN_RE)) {
      result.textTokens.push({ where, token: match[0] })
    }
    for (const range of body.customRanges || []) {
      if (range.rangeType !== RANGE_TYPE_SDT) {
        continue
      }
      const props = range.properties || {}
      const xpath = props.dataBinding && props.dataBinding.xpath
      result.sdts.push({
        where,
        rangeId: range.rangeId,
        alias: props.alias || '',
        tag: props.tag || '',
        bindingPath: props.bindingPath || '',
        effectivePath: props.bindingPath || xpath || props.tag || '',
        bindBy: props.bindingPath ? 'bindingPath' : xpath ? 'xpath' : props.tag ? 'tag' : ''
      })
    }
  }
  const resource = (snapshot.resources || []).find(
    (item: any) => item && item.name === TEMPLATE_RESOURCE
  )
  result.hasTemplateResource = !!resource
  // 同 yudao-univer 的 readDocTemplateMetadataFromSnapshot：資源的 data 是後設資料的 JSON 字串，解析失敗按沒有後設資料
  let metadata: Record<string, any> = {}
  try {
    const parsed = resource && resource.data ? JSON.parse(resource.data) : null
    if (parsed && typeof parsed === 'object') {
      metadata = parsed
    }
  } catch {
    metadata = {}
  }
  result.metadataKeys = Object.keys(metadata)
  result.tableRowLoops = JSON.parse(JSON.stringify(metadata.tableRowLoops || {}))
  return result
}

/** 工作臺入口宣告的瀏覽器處理能力；未宣告時只有服務端 */
export const getWordWorkbenchIoCapabilities = (): Promise<UniverIoCapabilities> =>
  getUniverIoCapabilities(UNIVER_DOCS_WORKBENCH_ENTRY)

/** 載入工作臺入口指令碼（不掛樣式，樣式見 attachWordWorkbenchStyle）；併發呼叫共用同一次載入 */
export const loadUniverDocsWorkbench = (): Promise<UniverDocsWorkbenchRuntime> =>
  loadUniverEntry<UniverDocsWorkbenchRuntime>(
    UNIVER_DOCS_WORKBENCH_ENTRY,
    (runtime) => typeof runtime.mountWorkbench === 'function' && !!runtime.io,
    { withStyle: false }
  )

/**
 * 掛上工作臺的樣式（帶完整性校驗），返回釋放函式：設計器離開時呼叫；同時在用的頁面共用一份，最後一個釋放後移除（引用計數見 document/utils/univer-runtime.ts）
 */
export const attachWordWorkbenchStyle = (): Promise<() => void> =>
  attachUniverEntryStyle(UNIVER_DOCS_WORKBENCH_ENTRY)
