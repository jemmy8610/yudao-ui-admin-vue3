/**
 * 報表元件執行時（Univer + yudao-univer）的地址解析與按入口載入（上游跟進 AF.24，yudao-univer 接入 Y2）。
 *
 * 執行時是通用資源包 @yudaocode/univer-runtime-bundle 的 browser/ 目錄（鎖定版本的 Univer 開源包加 yudao-univer 原始碼打成的外接 ESM），
 * 不隨前端釋出，也不進前端的 dist；地址透過構建變數 VITE_AJREPORT_UNIVER_BASE_URL 配置（只有這一個地址，預設見 .env）：
 * 公共 CDN 的 npm 路徑，或部署方把同一製品的 browser/ 目錄原樣放到自己的靜態伺服器、內網目錄。AJ 合同（佔位符、快照格式、
 * 介面裁剪、命令攔截、PDF 校驗等）由宿主掛載時傳入，見 excel/components/univer-workbench.ts、word/components/univer-docs-workbench.ts、pdf/components/univer-pdfs.ts。
 * 資源包的入口：sheets（Excel 經典設計器、檢視器、匿名分享）、docs（Word 經典設計器、檢視器、匿名分享）、
 * sheets-workbench、docs-workbench（Excel、Word 設計器工作臺，只在設計器頁面載入），
 * PDF 套打的 pdf（檢視器、匿名分享）、pdf-workbench（設計器），都按 mountPdf 掛載、模式不同；
 * 所有入口在同一個版本目錄、同一份清單裡，開啟對應頁面時才下載，同一頁面每個入口只載入一次。
 * 1. 資源包目錄裡有 manifest.json（包名、版本、載入器、各入口的介面版本與瀏覽器 IO 能力、各檔案的完整性摘要）、載入器 index.js、
 *    各入口的指令碼與樣式和 chunks/；清單的包名須為 @yudaocode/univer-runtime-bundle（地址要指向該包 1.6.210 及以上的 browser/ 目錄）；
 * 2. 清單每個頁面只讀一次（不走快取），所有入口共用；載入器按清單摘要校驗（SRI）後匯入，並直接複用這份清單：
 *    清單與載入器的版本、入口的介面版本、入口指令碼與樣式的完整性、入口 RUNTIME 都由載入器校驗，工作臺樣式也由它按引用計數釋放；
 *    入口再按帶內容雜湊的檔名載入分塊，瀏覽器不逐個校驗分塊；
 * 3. 資源伺服器與管理後臺不同源時，要對整個目錄返回 Access-Control-Allow-Origin（* 或管理後臺的源）；
 * 4. 宿主頁面如果自己設定了 CSP，要在 script-src、style-src、connect-src 裡放行資源伺服器的源；不需要 unsafe-eval。
 */

export const UNIVER_RUNTIME_PACKAGE = '@yudaocode/univer-runtime-bundle' // 通用資源包的包名（清單的 name）：只接受這個製品，版本與部署地址不限

export const UNIVER_BASE_URL_MISSING =
  '未配置報表元件（Univer）的資源地址：請部署方把資源包放到靜態伺服器或 CDN，設定 VITE_AJREPORT_UNIVER_BASE_URL 後重新構建前端' // 未配置資源地址時的提示

/** 資源包的入口：sheets、docs、pdf 給 Excel、Word 的經典設計器與 Excel、Word、PDF 的只讀檢視；*-workbench 給設計器工作臺 */
export type UniverEntryName =
  'sheets' | 'docs' | 'sheets-workbench' | 'docs-workbench' | 'pdf' | 'pdf-workbench'

export const UNIVER_RUNTIME_API: Record<UniverEntryName, number> = {
  sheets: 3,
  docs: 1,
  'sheets-workbench': 2,
  'docs-workbench': 1,
  pdf: 1,
  'pdf-workbench': 1
} // 前端按這些介面版本呼叫各入口；清單裡入口的 api 不一致時拒絕載入，提示更換資源包

const ENTRY_LABELS: Record<UniverEntryName, string> = {
  sheets: 'Excel 表格元件',
  docs: 'Word 文件元件',
  'sheets-workbench': 'Excel 設計器工作臺',
  'docs-workbench': 'Word 設計器工作臺',
  pdf: 'PDF 報表元件',
  'pdf-workbench': 'PDF 報表設計器工作臺'
} // 入口的顯示名，用於提示

/** 瀏覽器處理能力：宿主開放、且清單宣告支援的格式為 true，宿主據此決定選單裡是否出現「瀏覽器處理」（見 getUniverIoCapabilities） */
export interface UniverIoCapabilities {
  xlsxExport?: boolean
  xlsxImport?: boolean
  docxExport?: boolean
  docxImport?: boolean
  pdfExport?: boolean
  pdfImport?: boolean
}

/** 資源包清單（manifest.json） */
export interface UniverManifest {
  name: string
  version: string
  univer: string
  loader?: string
  entries: Record<string, { api: number; entry: string; style: string; io?: UniverIoCapabilities }>
  files: Record<string, { size: number; integrity: string }>
}

/** 圖表設定：沿用原圖表外掛（chartmix）的結構，後端的展開、取數、匯出都按它處理，見後端 AjExcelChartUtil */
export interface AjExcelChart {
  chart_id: string
  chartOptions: Record<string, any>
  [key: string]: any
}

/** 單元格資訊 */
export interface UniverCellInfo {
  sheetId: string
  row: number
  column: number
  value: any
  formula: string
  custom: Record<string, any>
  merged: boolean
}

/** 宿主在圖表容器裡畫圖後返回的控制代碼 */
export interface UniverChartInstance {
  update?: (chart: AjExcelChart) => void
  dispose?: () => void
}

/** mountWorkbook 的選項；後半部分是宿主傳入的 AJ 合同選項（取值見 excel/components/univer-workbench.ts） */
export interface UniverMountOptions {
  mode?: 'edit' | 'view'
  hideHeaders?: boolean
  renderChart?: (
    element: HTMLElement,
    chart: AjExcelChart,
    context: { mode: 'edit' | 'view'; chartId: string; sheetId?: string }
  ) => UniverChartInstance | void
  onSelection?: (cell: UniverCellInfo) => void
  onDrop?: (cell: { row: number; column: number; sheetId: string }) => void
  cellMetaLayout?: 'nested' | 'flat' // 單元格屬性的寫法：'flat' 只寫頂層 expand、group、hideIf、auto，不寫 yudaoMeta；預設 'nested'
  placeholderSyntax?: 'dollar' | 'hash' // 繫結、拖入欄位生成的佔位符：'hash' 為 #{資料集.欄位}；預設 'dollar'
  implicitExpand?: 'none' | 'v' // 沒設 expand 的普通佔位符預設的擴充套件方向與角標：'v' 縱向；預設 'none'
  chartComponentKey?: string // 圖表的浮動元件鍵，與存量快照、後端 AjUniverSnapshotUtil 一致
  prepareSnapshot?: (
    snapshot: Record<string, any>,
    context: { mode: 'edit' | 'view' }
  ) => Record<string, any> // 掛載前處理快照（在副本上改，返回要掛載的快照）
  transformSavedSnapshot?: (snapshot: Record<string, any>) => Record<string, any> // 儲存時處理快照（在副本上改，返回要儲存的快照）
}

/** mountWorkbook 返回的控制代碼 */
export interface UniverHandle {
  save: () => Record<string, any>
  endEditing: () => Promise<void>
  dispose: () => void
  getActiveCell: () => UniverCellInfo | null
  setCellValue: (row: number, column: number, value: any) => void
  setCellCustom: (row: number, column: number, patch: Record<string, any>) => void
  getSelectionRange: () => {
    sheetId: string
    row: [number, number]
    column: [number, number]
  } | null
  getRangeValues: (
    sheetId: string,
    range: { row: [number, number]; column: [number, number] }
  ) => { v: any; m: string }[][]
  listCharts: () => {
    id: string
    sheetId: string
    chart: AjExcelChart
    box: Record<string, number>
  }[]
  addChart: (
    chart: AjExcelChart,
    box: { left: number; top: number; width: number; height: number }
  ) => string | null
  updateChart: (id: string, chart: AjExcelChart) => boolean
  removeChart: (id: string) => boolean
}

/** 瀏覽器 XLSX 匯入的丟失項，同 yudao-univer 的 IXlsxImportWarning */
export interface UniverXlsxImportWarning {
  code: string
  message: string
  count?: number
}

/** 瀏覽器 XLSX 匯出的警告（沒有保留或已降級的內容），同 yudao-univer 的 IXlsxExportWarning */
export interface UniverXlsxExportWarning {
  code: string
  message: string
  count: number
  ref?: string
}

/**
 * sheets、sheets-workbench 入口的瀏覽器編解碼（資源包的 io，兩個入口相同）。
 * 匯出用 encodeXlsxWithReport（檔案照常生成，同時返回結構化警告），匯入用 decodeXlsx，見 loadUniverSheetsIo
 */
export interface UniverSheetsIo {
  encodeXlsxWithReport: (
    snapshot: Record<string, any>
  ) => Promise<{ bytes: Uint8Array<ArrayBuffer>; warnings: UniverXlsxExportWarning[] }>
  decodeXlsx: (
    bytes: Uint8Array,
    name?: string
  ) => Promise<{ snapshot: Record<string, any>; warnings: UniverXlsxImportWarning[] }>
}

/** sheets 入口的執行時模組（資源包的 sheets.js） */
export interface UniverRuntime {
  RUNTIME: { univer: string; version: string; api: number; entry: string }
  createEmptySnapshot: () => Record<string, any>
  mountWorkbook: (
    container: HTMLElement,
    snapshot: Record<string, any> | null,
    options?: UniverMountOptions
  ) => Promise<UniverHandle>
  io?: UniverSheetsIo
}

/** 把資源地址規整成以 / 結尾的絕對地址；未配置或不是 http(s) 地址時拋錯 */
export const resolveUniverBaseUrl = (): string => {
  const raw = (import.meta.env.VITE_AJREPORT_UNIVER_BASE_URL || '').trim()
  if (!raw) {
    throw new Error(UNIVER_BASE_URL_MISSING)
  }
  let url: URL
  try {
    url = new URL(raw.endsWith('/') ? raw : raw + '/', window.location.href)
  } catch {
    throw new Error(`報表元件的資源地址不合法：${raw}`)
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new Error(`報表元件的資源地址必須是 http 或 https 地址：${raw}`)
  }
  url.search = ''
  url.hash = ''
  return url.href
}

/** 載入器（資源包的 index.js，由 createBrowserLoader 建立）裡宿主用到的部分 */
interface UniverBrowserLoader {
  loadEntry: <T>(name: UniverEntryName, options?: { loadStyle?: boolean }) => Promise<T>
  acquireEntryStyle: (name: UniverEntryName) => Promise<() => void>
}

/** 清單與載入器：同一頁面各只載入一次；失敗後清掉，下次進入可以重試（載入器重試時複用已讀到的清單） */
let manifestLoading: Promise<UniverManifest> | null = null
let loaderLoading: Promise<UniverBrowserLoader> | null = null
let loaderRetry = 0 // 載入器取回或匯入失敗的次數，重試時作為 __retry 引數

/** 以 modulepreload 取回指令碼並按摘要校驗，隨後的 import() 複用這次取回的內容；重試時同一地址不重複掛 */
const preloadModule = (href: string, integrity: string) =>
  new Promise<void>((resolve, reject) => {
    document.head
      .querySelectorAll<HTMLLinkElement>('link[data-aj-univer="modulepreload"]')
      .forEach((item) => item.href === href && item.remove())
    const link = document.createElement('link')
    link.rel = 'modulepreload'
    link.href = href
    link.integrity = integrity
    link.crossOrigin = 'anonymous'
    link.dataset.ajUniver = 'modulepreload'
    link.onload = () => resolve()
    link.onerror = () => {
      link.remove()
      reject(new Error(`資源載入失敗（可能是檔案缺失、跨域未放行或完整性校驗未透過）：${href}`))
    }
    document.head.appendChild(link)
  })

/** 清單：版本、各入口的介面版本與完整性摘要；不快取地讀取，換資源包後重新整理頁面即生效 */
const fetchManifest = async (baseUrl: string): Promise<UniverManifest> => {
  let manifest: UniverManifest
  try {
    const response = await fetch(baseUrl + 'manifest.json', {
      cache: 'no-cache',
      credentials: 'omit'
    })
    if (!response.ok) {
      throw new Error('HTTP ' + response.status)
    }
    manifest = await response.json()
  } catch (error) {
    throw new Error(
      `報表元件的資源清單載入失敗（${baseUrl}manifest.json）：${(error as Error).message}`
    )
  }
  if (manifest?.name !== UNIVER_RUNTIME_PACKAGE) {
    throw new Error(
      `報表元件的資源包不是 ${UNIVER_RUNTIME_PACKAGE}（清單的包名為 ${manifest?.name || '空'}），` +
        `請把 VITE_AJREPORT_UNIVER_BASE_URL 指向該包的 browser/ 目錄`
    )
  }
  return manifest
}

/** 讀資源包清單（每個頁面只讀一次，所有入口共用；失敗後清掉，下次可以重試） */
export const loadUniverManifest = (): Promise<UniverManifest> => loadManifest()

const loadManifest = (): Promise<UniverManifest> => {
  if (!manifestLoading) {
    manifestLoading = (async () => fetchManifest(resolveUniverBaseUrl()))().catch((error) => {
      manifestLoading = null
      throw error
    })
  }
  return manifestLoading
}

/**
 * 載入器：按清單的 loader 與摘要校驗後匯入，並用同一份清單建立（不再讀第二次），清單與載入器的版本由載入器核對。
 * 1.6.210 起載入器才匯出 resolveBrowserManifest、能複用宿主讀到的清單；更早的自託管資源包提示更換
 */
const loadLoader = (): Promise<UniverBrowserLoader> => {
  loaderLoading ??= (async () => {
    const manifest = await loadManifest()
    const baseUrl = resolveUniverBaseUrl()
    const { loader = '' } = manifest
    const unsupported = new Error(
      `資源包 ${manifest.version || ''} 過舊或清單缺少載入器的完整性摘要，請更換 1.6.210 及以上的資源包`
    )
    const integrity = manifest.files?.[loader]?.integrity
    // 載入器須是 browser/ 目錄下的指令碼檔案（如 index.js），不帶引數
    const url = new URL(loader, baseUrl)
    if (!integrity || !url.href.startsWith(baseUrl) || url.search || url.hash) {
      throw unsupported
    }
    // 取回或匯入失敗後，瀏覽器在本頁快取這次失敗：重試時帶上遞增的 __retry 引數，按同一摘要重新取
    if (loaderRetry) {
      url.searchParams.set('__retry', String(loaderRetry))
    }
    let bootstrap: any
    try {
      await preloadModule(url.href, integrity)
      bootstrap = await import(/* @vite-ignore */ url.href)
    } catch (error) {
      loaderRetry++
      throw error
    }
    if (typeof bootstrap.resolveBrowserManifest !== 'function') {
      throw unsupported
    }
    return bootstrap.createBrowserLoader(baseUrl, {
      manifest,
      expectedVersion: manifest.version,
      expectedApis: UNIVER_RUNTIME_API
    })
  })().catch((error) => {
    loaderLoading = null
    throw error
  })
  return loaderLoading
}

/**
 * 資源包裡這個入口能否用（不載入入口指令碼）：PDF 設計器開啟前據此提示資源包問題。
 * 不能用（含沒有配置資源地址、清單讀不到、不是通用資源包、資源包過舊、沒有入口或介面版本不一致）時返回原因
 */
export const checkUniverEntry = async (
  name: UniverEntryName
): Promise<{ available: boolean; reason: string }> => {
  try {
    await loadLoader()
    const { version, entries } = await loadManifest()
    const api = entries?.[name]?.api
    if (api === UNIVER_RUNTIME_API[name]) {
      return {
        available: true,
        reason: ''
      }
    }
    return {
      available: false,
      reason:
        api === undefined
          ? `資源包 ${version} 沒有 ${name} 入口`
          : `資源包 ${version} 的 ${name} 入口介面版本 ${api}，前端需要 ${UNIVER_RUNTIME_API[name]}，請更換對應版本的資源包`
    }
  } catch (error) {
    return { available: false, reason: (error as Error).message }
  }
}

/** 失敗時在載入器報出的原因前加上元件名 */
const withLabel = <T>(name: UniverEntryName, task: Promise<T>): Promise<T> =>
  task.catch((error) => {
    throw new Error(`${ENTRY_LABELS[name]}載入失敗：${(error as Error).message}`)
  })

/**
 * 掛上入口的樣式（帶完整性校驗），返回釋放函式（可重複呼叫，只釋放自己這一份）。sheets、docs 入口載入時已掛上（一直保留）；
 * 工作臺入口的樣式由設計器掛上、離開頁面時釋放，載入器按引用計數在最後一個使用者釋放後移除；掛載失敗不佔引用
 */
export const attachUniverEntryStyle = (name: UniverEntryName): Promise<() => void> =>
  withLabel(
    name,
    loadLoader().then((loader) => loader.acquireEntryStyle(name))
  )

/**
 * 按入口名載入執行時；同一入口的併發呼叫由載入器共用同一次載入，失敗後可以重試。
 * withStyle 為 false 時不掛樣式（工作臺入口：由設計器用 attachUniverEntryStyle 掛上、離開時移除）
 */
export const loadUniverEntry = <T>(
  name: UniverEntryName,
  check: (module: any) => boolean,
  options: { withStyle?: boolean } = {}
): Promise<T> =>
  withLabel(
    name,
    loadLoader()
      .then((loader) => loader.loadEntry<T>(name, { loadStyle: options.withStyle !== false }))
      .then((runtime) => {
        if (!check(runtime)) {
          throw new Error('入口指令碼缺少前端需要的介面，請檢查資源包是否完整')
        }
        return runtime
      })
  )

/** 載入 Excel 的 sheets 入口 */
export const loadUniverRuntime = (): Promise<UniverRuntime> =>
  loadUniverEntry<UniverRuntime>('sheets', (runtime) => typeof runtime.mountWorkbook === 'function')

/**
 * 宿主開放的瀏覽器處理能力：資源包清單宣告的是引擎自身的編解碼能力（如 sheets 的 xlsxExport、csvExport、pdfExport），
 * 是否開放由宿主決定
 */
const AJ_UNIVER_IO_POLICY: Record<UniverEntryName, UniverIoCapabilities> = {
  sheets: { xlsxExport: true, xlsxImport: true },
  'sheets-workbench': { xlsxImport: true },
  docs: { docxExport: true, docxImport: true },
  'docs-workbench': { docxExport: true, docxImport: true },
  pdf: { pdfExport: true },
  'pdf-workbench': { pdfExport: true, pdfImport: true }
}

/**
 * 入口的瀏覽器處理能力：宿主開放、且資源包清單也宣告支援的才為 true；
 * 清單載入失敗或沒有宣告時都按不支援處理，選單裡只保留服務端
 */
export const getUniverIoCapabilities = async (
  name: UniverEntryName
): Promise<UniverIoCapabilities> => {
  let declared: UniverIoCapabilities
  try {
    declared = (await loadManifest()).entries?.[name]?.io ?? {}
  } catch {
    return {}
  }
  const allowed = AJ_UNIVER_IO_POLICY[name] ?? {}
  return Object.fromEntries(
    (Object.keys(allowed) as (keyof UniverIoCapabilities)[])
      .filter((key) => allowed[key] && declared[key] === true)
      .map((key) => [key, true])
  ) as UniverIoCapabilities
}

/**
 * 載入 sheets 或 sheets-workbench 入口的瀏覽器編解碼；入口已載入時直接複用（工作臺入口不掛樣式，由設計器掛）。
 * method 是這次要用的方法（匯入 decodeXlsx、匯出 encodeXlsxWithReport），只按它判斷，缺另一個不影響；缺少時拋錯
 */
export const loadUniverSheetsIo = async <K extends keyof UniverSheetsIo>(
  name: 'sheets' | 'sheets-workbench',
  method: K
): Promise<Pick<UniverSheetsIo, K>> => {
  const runtime = await loadUniverEntry<{ io?: Partial<UniverSheetsIo> }>(
    name,
    (module) => !!module.io && typeof module.io === 'object',
    { withStyle: name === 'sheets' }
  )
  if (typeof runtime.io?.[method] !== 'function') {
    throw new Error(`資源包的 ${name} 入口沒有瀏覽器編解碼方法 io.${method}，請更換資源包`)
  }
  return runtime.io as Pick<UniverSheetsIo, K>
}

/**
 * 檢視器能否開放瀏覽器 xlsx 匯出：宿主與清單都開放 xlsxExport，且 sheets 入口實際提供 io.encodeXlsxWithReport。
 * 只按實際方法判斷、不看版本號；沒有該方法的資源包不開放（不改用不報告丟失項的編碼），入口載入失敗時同樣不開放
 */
export const canExportXlsxInBrowser = async (): Promise<boolean> => {
  if (!(await getUniverIoCapabilities('sheets')).xlsxExport) {
    return false
  }
  try {
    await loadUniverSheetsIo('sheets', 'encodeXlsxWithReport')
    return true
  } catch {
    return false
  }
}
