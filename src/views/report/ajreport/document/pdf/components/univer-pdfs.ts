/**
 * PDF 報表執行時（通用資源包 @yudaocode/univer-runtime-bundle 的 pdf、pdf-workbench 入口）的型別、AJ 合同選項、載入與快照處理。
 *
 * 兩個入口與 sheets、docs 在同一個資源包、同一份清單裡，地址同樣是 VITE_AJREPORT_UNIVER_BASE_URL；清單、完整性校驗、
 * 入口的版本與介面版本校驗都由共用的 document/utils/univer-runtime.ts 做，本檔案只宣告入口介面：
 * 1. 兩個入口都匯出 RUNTIME、mountPdf 與瀏覽器編解碼 io（介面見 yudao-univer runtime-bundle 的 browser-src/pdf-workbench.ts、pdf-strict-viewer.ts），
 *    設計器用 pdf-workbench 入口的 workbench 模式（元件原生的左欄、畫布、右側屬性面板）；
 * 2. 檢視器、匿名分享由 io.encodePdf 用中文字型（見 resolveAjPdfFonts）把預覽返回的已填快照生成一次 PDF，
 *    pdf 入口的 view 模式（只讀，帶 pdf.css）顯示它，瀏覽器下載、列印也用這同一份位元組；
 * 3. pdf-workbench 的樣式只在設計器頁面上，離開時釋放（同 docs-workbench）；
 * 4. 欄位樹：宿主按 { code, name, fields: [欄位名] } 傳給 mountPdf 的 datasets、handle.setDatasets（入口寫到 metadata.datasets，不進撤銷棧），
 *    元件把「資料集編碼.欄位」（單值）或資料集編碼（明細表）寫到元素的 bindingField，同後端 AjPdfSnapshotFiller；儲存前去掉（不寫進模板），見 stripHostMetadata。
 */
import type { UniverIoCapabilities } from '@/views/report/ajreport/document/utils'

import {
  attachUniverEntryStyle,
  checkUniverEntry,
  getUniverIoCapabilities,
  loadUniverEntry
} from '@/views/report/ajreport/document/utils'

export const PDF_MIME_TYPE = 'application/pdf' // PDF 的檔案型別

export const UNIVER_PDF_ENTRY = 'pdf' as const // 檢視器入口名
export const UNIVER_PDF_WORKBENCH_ENTRY = 'pdf-workbench' as const // 設計器工作臺入口名

/** PDF 快照（yudao-univer 的 IPdfUnitData），宿主只讀寫 metadata，其餘原樣儲存 */
export type AjPdfSnapshot = Record<string, any>

/** 掛載模式：workbench 設計器、view 只讀檢視 */
export type AjPdfMountMode = 'workbench' | 'view'

/** 處理方式：browser 由資源包在本地處理，server 由宿主調後端 */
export type AjPdfIoTarget = 'auto' | 'browser' | 'server'

/** 宿主形狀的資料集（同 Word 工作臺）：入口轉成欄位樹，欄位鍵為「資料集編碼.欄位」 */
export interface AjPdfHostDataset {
  code: string
  name?: string
  fields: string[]
}

/** mountPdf 的選項（宿主只用到這些） */
export interface AjPdfMountOptions {
  mode?: AjPdfMountMode
  snapshot?: AjPdfSnapshot
  datasets?: AjPdfHostDataset[] // 左欄欄位樹的資料集
  locale?: 'zh-CN' | 'en-US'
  onSave?: (snapshot: AjPdfSnapshot) => Promise<void> | void // 只在呼叫 handle.save() 時回撥（入口沒有儲存快捷鍵）；宿主儲存走自己的工具欄，不呼叫 handle.save()
  onBlocked?: (blocked: { commandId: string; reason: string }) => void // 元件自帶的、不在 AJ 合同裡的能力被攔截時回撥（顯示原因）
  onNotice?: (text: string) => void // 需要告知使用者的結果（如瀏覽器解析去掉了指令碼、頁數變化）
  // ---- 以下為宿主傳入的 AJ 合同選項，取值見 buildAjPdfHostOptions ----
  features?: {
    datasetBinding?: boolean
    reportWidgets?: boolean | Record<string, boolean>
    basePdfOverlay?: boolean
  }
  hiddenMenus?: string[]
  blockedCommands?: Record<string, string>
  commandGuard?: (
    info: { id: string; params?: unknown },
    context: { getSnapshot: () => any }
  ) => string | null | undefined
  disallowedInteractionModes?: ('ink' | 'form')[]
  validator?: AjPdfValidator
  browserValidator?: AjPdfValidator
  requireExplicitIoTarget?: boolean
  rejectRotatedOrCroppedBasePdf?: boolean
  flattenBasePdfAcroForm?: boolean
  stripTransientMetadataOnSave?: boolean
  stripSampleDataWhenNoData?: boolean
}

/** 校驗函式（通用包 PdfSnapshotValidator）：返回問題列表，空陣列為透過 */
export type AjPdfValidator = (
  snapshot: AjPdfSnapshot,
  context: { phase: 'view' | 'export' | 'inspect'; target: 'browser' | 'server' }
) => { code: string; message: string; pageId?: string; elementId?: string }[]

/** mountPdf 返回的控制代碼（同 runtime-bundle 的 IDesignerHandle） */
export interface AjPdfHandle {
  readonly type: 'pdf'
  readonly unitId: string
  getSnapshot: () => AjPdfSnapshot
  loadSnapshot: (snapshot: AjPdfSnapshot) => Promise<void>
  setMode: (mode: AjPdfMountMode) => Promise<void>
  exportFile: (options?: {
    target?: AjPdfIoTarget
    data?: Record<string, unknown>
  }) => Promise<Uint8Array | string>
  /**
   * 元件原生的匯入是「原位換底圖」（保留已有元素，解析失敗時退回 A4 空白頁），與服務端匯入的乾淨快照不一致，
   * 設計器不用它，瀏覽器匯入改走 runtime.io.decodePdf + buildImportedSnapshot
   */
  importFile: (file: File, options?: { target?: AjPdfIoTarget }) => Promise<AjPdfSnapshot>
  setDatasets: (datasets: AjPdfHostDataset[]) => void | Promise<void> // 更新左欄欄位樹：入口只改 metadata.datasets，不進撤銷棧（pdfs.mutation.update-unit-props）
  save: () => Promise<void>
  dispose: () => void
}

/** 瀏覽器嚴格解析的結果（io.decodePdf）：只有底圖與頁尺寸，不含元素 */
export interface AjPdfDecodeResult {
  outcome: {
    sourceDocumentRef: {
      id?: string
      fileName?: string
      mimeType: string
      dataUri: string
      pageCount?: number
    }
    pageSizes: { width: number; height: number; preset?: string }[]
  }
  warnings: string[]
}

/** pdf 入口只讀檢視（view 模式）的選項：顯示瀏覽器生成的 PDF */
export interface AjPdfViewOptions {
  mode: 'view'
  pdf: Blob | Uint8Array | string // 要顯示的 PDF（PDF 二進位制，或不帶 data: 字首的 base64）
}

/** 瀏覽器渲染的結構化告警（資源包的 IPdfRenderWarning） */
export interface AjPdfRenderWarning {
  code: 'FONT_FALLBACK_ACTIVATED' | 'MISSING_GLYPH' | 'TABLE_OVERFLOW' | string
  message: string
  pageId?: string
  elementId?: string
  details?: Record<string, unknown>
}

/** 宿主提供的 TrueType 字型（資源包的 IPdfFontSource）：位元組或地址，地址可帶完整性摘要 */
export interface AjPdfFontSource {
  family?: string
  weight?: 'normal' | 'bold'
  bytes?: Uint8Array
  url?: string
  integrity?: string
}

/** 瀏覽器渲染選項（資源包的 IPdfBrowserRenderOptions，宿主只用到這些）：io.encodePdf 的 render */
export interface AjPdfRenderOptions {
  cjkTextMode?: 'raster-hd' | 'cid-vector' | 'subset-ttf'
  fonts?: AjPdfFontSource[]
  fallback?: 'error' | 'raster-hd' | 'cid-vector'
  missingGlyph?: 'error' | 'warn'
  onWarning?: (warning: AjPdfRenderWarning) => void
  tablePagination?: 'auto' | 'none'
  repeatHeader?: boolean
}

/** pdf 入口只讀檢視返回的控制代碼（宿主只用到這些） */
export interface AjPdfViewHandle {
  getPageCount: () => number
  dispose: () => void | Promise<void>
}

/** pdf、pdf-workbench 入口的執行時模組 */
export interface UniverPdfRuntime {
  RUNTIME: { univer: string; version: string; api: number; entry: string }
  mountPdf: {
    (container: HTMLElement, options: AjPdfViewOptions): Promise<AjPdfViewHandle>
    (container: HTMLElement, options?: AjPdfMountOptions): AjPdfHandle | Promise<AjPdfHandle>
  }
  /**
   * 瀏覽器編解碼（兩個入口都匯出）：宿主按 AJ_PDF_DECODE_OPTIONS、AJ_PDF_ENCODE_OPTIONS 傳入 AJ 合同；
   * decodePdf 對非 PDF、損壞、加密、頁面帶旋轉、裁剪框或頁面框原點不是 (0, 0) 的檔案直接報錯，去掉指令碼等活動內容並在 warnings 裡列出，不會像元件原生匯入那樣退回 A4；
   * encodePdf 按 AJ 合同生成 PDF，範圍外的內容（如表格）整體報錯，不靜默跳過
   */
  io: {
    decodePdf: (
      input: Uint8Array | File,
      fileName?: string,
      options?: { rejectRotatedOrCroppedPages?: boolean; flattenAcroForm?: boolean }
    ) => Promise<AjPdfDecodeResult>
    encodePdf: (
      snapshot: AjPdfSnapshot,
      options?: {
        validator?: AjPdfValidator
        stripSampleDataWhenNoData?: boolean
        render?: AjPdfRenderOptions // 瀏覽器渲染選項：宿主字型、表格分頁
      }
    ) => Promise<Uint8Array>
    calculateTableRowCapacity?: (...args: unknown[]) => unknown // 表格單頁可容納的行數：嚴格瀏覽器生成（表格分頁）的能力
    /**
     * 獨立開放許可字型檔包 @yudaocode/univer-pdf-fonts 的字型條目：純函式，只生成地址與完整性摘要，
     * 生成 PDF 時才由資源包下載；預設只要常規體
     */
    createCjkFontSources?: (options?: {
      weights?: 'normal' | 'bold' | 'both' | ('normal' | 'bold')[]
    }) => AjPdfFontSource[]
  }
}

// ========== AJ 合同（宿主側，掛載、編解碼時傳入） ==========

export const AJ_PDF_SCOPE = {
  elementTypes: ['text', 'image', 'shape', 'line', 'ellipse'],
  shapeTypes: ['rect', 'line', 'ellipse']
} // AJ PDF 合同範圍：瀏覽器能生成的元素型別與圖形型別

export const AJ_PDF_DESIGN_SCOPE = {
  elementTypes: [...AJ_PDF_SCOPE.elementTypes, 'table'],
  shapeTypes: AJ_PDF_SCOPE.shapeTypes
} // 設計器的設計範圍：瀏覽器範圍另開放後端已支援的單頁表格

type AjPdfScope = { elementTypes: string[]; shapeTypes: string[] }

const ELEMENT_LABELS: Record<string, string> = {
  text: '文字',
  list: '列表',
  image: '圖片',
  svg: 'SVG',
  table: '表格',
  qrcode: '二維碼',
  barcode: '條碼',
  shape: '圖形',
  line: '直線',
  ellipse: '橢圓',
  polygon: '多邊形',
  stamp: '印章',
  ink: '手寫筆跡',
  checkbox: '核取方塊',
  radioGroup: '單選組',
  select: '下拉框',
  annotation: '審閱批註',
  redaction: '脫敏塗黑'
}

/** 元素型別的顯示名，未登記的型別原樣返回 */
const describeElement = (type: string) => ELEMENT_LABELS[type] || String(type)

const UNSUPPORTED_METADATA: Record<string, string> = {
  watermarkText: '防偽水印',
  excludeBasePdfOnExport: '匯出時去掉底圖',
  startPageNumber: '起始頁碼',
  bookmarks: '書籤',
  batesConfig: 'Bates 編號',
  nativeTextSpansByPage: '底圖原生文字編輯'
} // 合同外的模板後設資料：元件能設定，但 AJ 後端不處理

const PDF_DATA_URI_PREFIX = 'data:application/pdf;base64,'
const IMAGE_DATA_URI_RE = /^data:image\/(png|jpe?g);base64,/i

/** 元素與頁面沒有交集：匯出時不會出現在紙面上 */
const isOutsidePage = (element: any, size: any) => {
  const t = element?.transform
  if (!t || !size) {
    return false
  }
  return (
    t.left >= size.width || t.top >= size.height || t.left + t.width <= 0 || t.top + t.height <= 0
  )
}

/**
 * 按 AJ 合同檢查快照，逐條列出範圍外的內容（純函式，不改快照）。
 * scopeLabel 是提示裡範圍的名稱
 */
export const createAjPdfValidator =
  (scope: AjPdfScope, scopeLabel = 'AJ PDF 合同'): AjPdfValidator =>
  (snapshot) => {
    const problems: { code: string; message: string; pageId?: string; elementId?: string }[] = []
    const add = (code: string, message: string, extra?: { pageId?: string; elementId?: string }) =>
      problems.push({ code, message, ...(extra || {}) })
    const doc = snapshot.document
    const ref = snapshot.sourceDocumentRef
    let basePdfPageCount = 0
    if (ref) {
      if (!ref.dataUri) {
        add('BASE_PDF_MISSING', '底圖沒有內容（sourceDocumentRef.dataUri 為空）')
      } else if (!ref.dataUri.startsWith(PDF_DATA_URI_PREFIX)) {
        add('BASE_PDF_EXTERNAL', '底圖必須內嵌為 data:application/pdf;base64，不支援外部地址')
      }
      basePdfPageCount = Number(ref.pageCount) || 0
    }
    doc.pageOrder.forEach((pageId: string, index: number) => {
      const page = doc.pages[pageId]
      const label = `第 ${index + 1} 頁`
      if (page.sourcePageNumber != null) {
        if (!ref) {
          add('BASE_PDF_PAGE', `${label}引用了底圖第 ${page.sourcePageNumber} 頁，但模板沒有底圖`, {
            pageId
          })
        } else if (basePdfPageCount && page.sourcePageNumber > basePdfPageCount) {
          add(
            'BASE_PDF_PAGE',
            `${label}引用了底圖第 ${page.sourcePageNumber} 頁，底圖只有 ${basePdfPageCount} 頁`,
            { pageId }
          )
        }
      }
      if (page.rotation) {
        add('PAGE_ROTATION', `${label}設定了旋轉 ${page.rotation}°，不在 AJ PDF 合同裡`, { pageId })
      }
      if (page.cropBox) {
        add('PAGE_CROP_BOX', `${label}設定了裁剪框，不在 AJ PDF 合同裡`, { pageId })
      }
      const elements: Record<string, any> = snapshot.editState?.elementsByPage?.[pageId] || {}
      const size = page.pageSize || doc.pageSize
      for (const [elementId, element] of Object.entries(elements)) {
        const where = { pageId, elementId }
        const name = `${label}的${describeElement(element.type)}「${element.name || elementId}」`
        if (!element.hidden && isOutsidePage(element, size)) {
          add(
            'ELEMENT_OUT_OF_PAGE',
            `${name}：整個在頁面之外（頁面 ${Math.round(size.width)}×${Math.round(size.height)} pt），不會輸出`,
            where
          )
        }
        if (!scope.elementTypes.includes(element.type)) {
          add('ELEMENT_TYPE', `${name}：${describeElement(element.type)}不在${scopeLabel}裡`, where)
          continue
        }
        if (element.type === 'shape' && !scope.shapeTypes.includes(element.shapeType || 'rect')) {
          add('SHAPE_TYPE', `${name}：形狀 ${element.shapeType} 不在${scopeLabel}裡`, where)
        }
        if (element.type === 'image') {
          let src = element.src || ''
          if (element.resourceId) {
            const binding = snapshot.resourceBindings?.[element.resourceId]
            if (!binding) {
              add('IMAGE_RESOURCE', `${name}：引用的資源 ${element.resourceId} 不存在`, where)
            } else {
              src = binding.dataUri || ''
            }
          }
          if (src && !IMAGE_DATA_URI_RE.test(src)) {
            add(
              'IMAGE_SOURCE',
              `${name}：圖片必須內嵌為 PNG 或 JPEG（data URI），不支援外部地址、SVG、WebP、GIF`,
              where
            )
          } else if (!src && !element.bindingField) {
            add('IMAGE_EMPTY', `${name}：沒有圖片內容，也沒有繫結欄位`, where)
          }
        }
        if (
          element.type === 'text' &&
          Array.isArray(element.richSpans) &&
          element.richSpans.length
        ) {
          add('TEXT_FEATURE', `${name}：富文字片段（richSpans）不在 AJ PDF 合同裡`, where)
        }
        if (element.type === 'text' && Number(element.columns) > 1) {
          add(
            'TEXT_FEATURE',
            `${name}：多欄文字（columns=${element.columns}）不在 AJ PDF 合同裡`,
            where
          )
        }
        if (element.type === 'table' && (element.showPageSubtotal || element.showGrandTotal)) {
          add('TABLE_FEATURE', `${name}：表格的頁小計、總計不在 AJ PDF 合同裡`, where)
        }
        if (element.linkUrl || element.linkPageIndex != null) {
          add('ELEMENT_LINK', `${name}：設定了連結，匯出的 PDF 不保留連結等活動內容`, where)
        }
      }
    })
    for (const [key, label] of Object.entries(UNSUPPORTED_METADATA)) {
      const value = snapshot.metadata?.[key]
      if (value === undefined || value === null || value === false || value === '') {
        continue
      }
      if (typeof value === 'object' && !Array.isArray(value) && !Object.keys(value).length) {
        continue
      }
      if (Array.isArray(value) && !value.length) {
        continue
      }
      add('METADATA', `模板設定了${label}（metadata.${key}），不在 AJ PDF 合同裡`)
    }
    if (Object.keys(snapshot.editState?.nativeTextSpansByPage || {}).length) {
      add(
        'METADATA',
        '模板帶有底圖原生文字編輯（editState.nativeTextSpansByPage），不在 AJ PDF 合同裡'
      )
    }
    if (snapshot.editState?.suppressedSourceIds?.length) {
      add('METADATA', '模板隱藏了底圖原生文字（editState.suppressedSourceIds），不在 AJ PDF 合同裡')
    }
    return problems
  }

/** 瀏覽器生成範圍的校驗：瀏覽器匯出（io.encodePdf）、瀏覽器預覽、inspect().browserProblems */
export const ajPdfBrowserValidator = createAjPdfValidator(AJ_PDF_SCOPE, '瀏覽器生成範圍')

export const AJ_PDF_BLOCKED_COMMANDS: Record<string, string> = {
  'pdfs-ui.operation.upload-base-pdf':
    '元件自帶的匯入不能選擇處理方式；請用頂部「匯入PDF」（按次選擇服務端或瀏覽器）',
  'pdfs-ui.operation.open-preview':
    '元件自帶的預覽、JSON 交換在瀏覽器填數或整體改寫模板；請用頂部「預覽」，匯出在預覽裡',
  'pdfs-ui.operation.save-to-host': '儲存請用頂部「儲存」（帶 AJ 的版本號）',
  'pdfs.command.replace-snapshot':
    '整體替換模板（AI 生成、JSON 應用）會覆蓋整個模板，不在 AJ PDF 合同裡',
  'pdfs.command.save-version': '元件的記憶體版本與 AJ 的儲存版本號（樂觀鎖）是兩套，工作臺不開放',
  'pdfs.command.restore-version': '元件的記憶體版本與 AJ 的儲存版本號（樂觀鎖）是兩套，工作臺不開放',
  'pdfs.command.set-bates-config': 'Bates 編號不在 AJ PDF 合同裡，服務端匯出不處理',
  'pdfs.command.set-bookmarks': '書籤不在 AJ PDF 合同裡，服務端匯出不處理',
  'pdfs.command.set-native-text-spans': '底圖原生文字編輯不在 AJ PDF 合同裡，服務端匯出不處理',
  'pdfs.command.replace-native-text': '底圖原生文字編輯不在 AJ PDF 合同裡，服務端匯出不處理',
  'pdfs.command.set-page-crop-box': '頁面裁剪不在 AJ PDF 合同裡，服務端匯出不處理',
  'pdfs.command.rotate-page': '頁面旋轉不在 AJ PDF 合同裡，服務端匯出不處理'
} // 工作臺裡不開放的元件能力：命令編號 → 原因（blockedCommands）

/** 元素（形狀再看形狀型別）是否在當前範圍內允許 */
const isAllowedElement = (scope: AjPdfScope, type: string, shapeType?: string) =>
  scope.elementTypes.includes(type) &&
  (type !== 'shape' || scope.shapeTypes.includes(shapeType || 'rect'))

/** 動態命令檢查（commandGuard）：命令越出合同時返回原因 */
export const createAjPdfCommandGuard =
  (scope: AjPdfScope): NonNullable<AjPdfMountOptions['commandGuard']> =>
  (info, context) => {
    const params: any = info.params || {}
    switch (info.id) {
      case 'pdfs.command.add-element': {
        const type = params.elementType || params.element?.type || 'text'
        const shapeType = params.element?.shapeType
        if (isAllowedElement(scope, type, shapeType)) {
          return ''
        }
        return `${describeElement(type)}${type === 'shape' && shapeType ? '（' + shapeType + '）' : ''}不在 AJ PDF 合同裡，服務端匯出不處理`
      }
      case 'pdfs.command.update-elements': {
        const linked = (params.updates || []).some((item: any) => {
          const value = item.patch || item.element || {}
          return (
            !!value.linkUrl || (value.linkPageIndex !== undefined && value.linkPageIndex !== null)
          )
        })
        return linked ? '元素連結是 PDF 活動內容，AJ PDF 合同不保留' : ''
      }
      case 'pdfs-ui.operation.set-interaction-mode':
        return params.mode === 'ink' || params.mode === 'form'
          ? '手寫筆跡、表單填寫模式不在 AJ PDF 合同裡'
          : ''
      case 'pdfs.command.find-and-replace-text': {
        if (params.includeNativeText === false) {
          return ''
        }
        const spans = context.getSnapshot()?.editState?.nativeTextSpansByPage
        return spans && Object.keys(spans).length
          ? '替換底圖原生文字不在 AJ PDF 合同裡；請取消「包含底圖文字」後再替換'
          : ''
      }
      default:
        return ''
    }
  }

const INSERT_MENUS: Record<string, [string, string?]> = {
  'pdfs-ui.menu.insert-text': ['text'],
  'pdfs-ui.menu.start-insert-text': ['text'],
  'pdfs-ui.menu.insert-paragraph': ['text'],
  'pdfs-ui.menu.insert-list': ['list'],
  'pdfs-ui.menu.insert-divider': ['shape', 'line'],
  'pdfs-ui.menu.insert-image': ['image'],
  'pdfs-ui.menu.insert-image-2': ['image'],
  'pdfs-ui.menu.insert-table': ['table'],
  'pdfs-ui.menu.insert-table-2': ['table'],
  'pdfs-ui.menu.insert-static-table': ['table'],
  'pdfs-ui.menu.insert-qrcode': ['qrcode'],
  'pdfs-ui.menu.insert-qrcode-2': ['qrcode'],
  'pdfs-ui.menu.insert-barcode': ['barcode'],
  'pdfs-ui.menu.insert-barcode-2': ['barcode'],
  'pdfs-ui.menu.insert-shape': ['shape', 'rect'],
  'pdfs-ui.menu.insert-stamp': ['stamp'],
  'pdfs-ui.menu.insert-stamp-2': ['stamp']
} // 插入類選單 → [元素型別, 形狀]：不在範圍內的隱藏

const ALWAYS_HIDDEN_MENUS = [
  'pdfs-ui.operation.upload-base-pdf',
  'pdfs-ui.operation.open-preview',
  'pdfs-ui.menu.open-json',
  'pdfs-ui.menu.mode-ink',
  'pdfs-ui.menu.annotate-highlight',
  'pdfs-ui.menu.annotate-underline',
  'pdfs-ui.menu.annotate-strike',
  'pdfs-ui.menu.annotate-stamp'
] // 始終隱藏的元件選單：匯入、預覽、JSON 交換、手寫筆跡與批註

/** mountPdf 的 AJ 宿主選項：介面裁剪、選單與命令限制、校驗、匯入匯出必須顯式指定 target、儲存剝離臨時後設資料 */
export const buildAjPdfHostOptions = (
  scope: AjPdfScope = AJ_PDF_DESIGN_SCOPE
): Partial<AjPdfMountOptions> => ({
  features: {
    datasetBinding: true,
    reportWidgets: {
      qrcode: scope.elementTypes.includes('qrcode'),
      barcode: scope.elementTypes.includes('barcode'),
      dynamicTable: scope.elementTypes.includes('table')
    },
    // 元件自帶的底圖上傳、移除按鈕：匯入只走宿主按鈕
    basePdfOverlay: false
  },
  hiddenMenus: [
    ...ALWAYS_HIDDEN_MENUS,
    ...Object.entries(INSERT_MENUS)
      .filter(([, [type, shapeType]]) => !isAllowedElement(scope, type, shapeType))
      .map(([id]) => id)
  ],
  blockedCommands: AJ_PDF_BLOCKED_COMMANDS,
  commandGuard: createAjPdfCommandGuard(scope),
  disallowedInteractionModes: ['ink', 'form'],
  validator: createAjPdfValidator(scope),
  browserValidator: ajPdfBrowserValidator,
  // 匯入、匯出必須顯式指定 target，不自動選擇
  requireExplicitIoTarget: true,
  rejectRotatedOrCroppedBasePdf: true,
  flattenBasePdfAcroForm: true,
  // 欄位樹、示例資料不寫進模板；不傳 data 時不用快照裡的示例資料填數
  stripTransientMetadataOnSave: true,
  stripSampleDataWhenNoData: true
})

/**
 * 瀏覽器嚴格解析 PDF 的選項（io.decodePdf 的第三個引數）：拒絕旋轉、裁剪、頁面框原點不是 (0, 0) 的頁面，
 * 表單域固化進底圖（固化失敗報 PDF_FORM_FLATTEN）
 */
export const AJ_PDF_DECODE_OPTIONS = { rejectRotatedOrCroppedPages: true, flattenAcroForm: true }

export const AJ_PDF_ENCODE_OPTIONS = {
  validator: ajPdfBrowserValidator,
  stripSampleDataWhenNoData: true
} // 瀏覽器生成 PDF 的選項（io.encodePdf 的第二個引數）：限定在瀏覽器生成範圍

// ========== 瀏覽器生成 PDF ==========

/** 中文字型地址：可選配置 VITE_AJREPORT_PDF_FONT_URL（見 .env），為空時用資源包的預設字型檔 */
export const getAjPdfBrowserFontUrl = (): string =>
  (import.meta.env.VITE_AJREPORT_PDF_FONT_URL || '').trim()

/** 瀏覽器生成 PDF 的範圍：同設計範圍（表格按資源包自動分頁、續頁重複表頭；頁小計、總計不開放） */
export const ajPdfBrowserRenderValidator = createAjPdfValidator(
  AJ_PDF_DESIGN_SCOPE,
  '瀏覽器生成範圍'
)

let fontLoading: Promise<Uint8Array> | null = null // 字型位元組：同一頁面只下載一次；失敗後清掉，下次預覽重試

/** 下載配置地址上的中文 TrueType 字型（不帶登入憑據）；地址無效、下載失敗或內容為空時報錯 */
export const loadAjPdfFontBytes = (): Promise<Uint8Array> => {
  const url = getAjPdfBrowserFontUrl()
  if (!fontLoading) {
    fontLoading = (async () => {
      let href: string
      try {
        href = new URL(url, window.location.href).href
      } catch {
        throw new Error(`中文字型地址無效（${url}）`)
      }
      let response: Response
      try {
        response = await fetch(href, { credentials: 'omit' })
      } catch (error) {
        throw new Error(`中文字型下載失敗（${url}）：${(error as Error).message}`)
      }
      if (!response.ok) {
        throw new Error(`中文字型下載失敗（${url}）：HTTP ${response.status}`)
      }
      const bytes = new Uint8Array(await response.arrayBuffer())
      if (!bytes.length) {
        throw new Error(`中文字型是空檔案（${url}）`)
      }
      return bytes
    })()
    fontLoading.catch(() => {
      fontLoading = null
    })
  }
  return fontLoading
}

/**
 * 中文字型（交給 render.fonts；顯式字型時資源包不讀快照自帶的字型，不可用、缺字都報錯）：
 * 1. 配置了 VITE_AJREPORT_PDF_FONT_URL 時只用它，不帶憑據下載後交位元組；
 * 2. 否則用資源包 io.createCjkFontSources 的預設字型檔（固定版本、帶完整性摘要，由資源包下載、校驗）。
 *    只要常規體，粗體由資源包描邊模擬
 *
 * @return fonts 交給 render.fonts；label 是字型來源，用於提示
 */
export const resolveAjPdfFonts = async (
  runtime: UniverPdfRuntime
): Promise<{ fonts: AjPdfFontSource[]; label: string }> => {
  const url = getAjPdfBrowserFontUrl()
  if (url) {
    const bytes = await loadAjPdfFontBytes()
    return {
      fonts: [{ family: 'AJ PDF 中文字型', weight: 'normal', bytes }],
      label: `配置的中文字型 ${url}`
    }
  }
  // 入口能力已由 loadAjPdfBrowserRuntime 校驗
  const fonts = runtime.io.createCjkFontSources!()
  if (!fonts?.length || fonts.some((font) => !font.url)) {
    throw new Error('資源包的預設字型檔沒有返回字型地址')
  }
  return { fonts, label: `預設字型檔 ${fonts.map((font) => font.url).join('、')}` }
}

/**
 * 渲染選項：嵌入字型子集（subset-ttf），字型不可用、缺字都報錯（fallback、missingGlyph 都是 error）；
 * 表格超出元素高度時自動分頁、續頁重複表頭
 */
export const buildAjPdfRenderOptions = (
  fonts: AjPdfFontSource[],
  onWarning: (warning: AjPdfRenderWarning) => void
): AjPdfRenderOptions => ({
  cjkTextMode: 'subset-ttf',
  fonts,
  fallback: 'error',
  missingGlyph: 'error',
  onWarning,
  tablePagination: 'auto',
  repeatHeader: true
})

/** 生成失敗的說明：字型不可用、缺字（資源包的 PdfRenderError）標明原因，其餘原樣 */
export const describeAjPdfRenderError = (error: any): string => {
  const message = error?.message || String(error)
  if (error?.code === 'FONT_UNAVAILABLE') {
    return `中文字型不可用（下載失敗、校驗不符、損壞或不是 TrueType 字型）：${message}`
  }
  if (error?.code === 'MISSING_GLYPH') {
    return `中文字型缺少文件要用的字：${message}`
  }
  return message
}

/**
 * 載入檢視入口用於生成 PDF（同一頁面只載入一次，失敗可重試）。入口須有 io.encodePdf、io.createCjkFontSources、
 * io.calculateTableRowCapacity，缺任一項即報錯：自配字型時也不能用只帶舊 encodePdf 的資源包
 */
export const loadAjPdfBrowserRuntime = async (): Promise<UniverPdfRuntime> => {
  const runtime = await loadUniverPdfRuntime()
  const io = runtime.io
  if (
    typeof io?.encodePdf !== 'function' ||
    typeof io.createCjkFontSources !== 'function' ||
    typeof io.calculateTableRowCapacity !== 'function'
  ) {
    throw new Error('資源包的 PDF 入口不支援嚴格瀏覽器生成')
  }
  return runtime
}

/** 是否 PDF 執行時入口 */
const isPdfRuntime = (runtime: any) => typeof runtime.mountPdf === 'function' && !!runtime.io

/** 載入檢視入口（不掛樣式）；同一頁面只載入一次 */
export const loadUniverPdfRuntime = (): Promise<UniverPdfRuntime> =>
  loadUniverEntry<UniverPdfRuntime>(UNIVER_PDF_ENTRY, isPdfRuntime, { withStyle: false })

/** 載入檢視入口並掛上它的樣式（只讀檢視器用，樣式一直保留，同 sheets、docs）；與上面共用同一次載入 */
export const loadUniverPdfView = (): Promise<UniverPdfRuntime> =>
  loadUniverEntry<UniverPdfRuntime>(UNIVER_PDF_ENTRY, isPdfRuntime)

/** 載入設計器工作臺入口（不掛樣式，樣式見 attachPdfWorkbenchStyle）；併發呼叫共用同一次載入 */
export const loadUniverPdfWorkbench = (): Promise<UniverPdfRuntime> =>
  loadUniverEntry<UniverPdfRuntime>(UNIVER_PDF_WORKBENCH_ENTRY, isPdfRuntime, {
    withStyle: false
  })

/** 資源包裡有沒有介面版本一致的工作臺入口；不能用（含沒有配置資源地址、清單讀不到）時返回原因 */
export const checkPdfWorkbench = (): Promise<{ available: boolean; reason: string }> =>
  checkUniverEntry(UNIVER_PDF_WORKBENCH_ENTRY)

/** 掛上工作臺樣式，返回釋放函式：設計器離開時呼叫（引用計數見 document/utils/univer-runtime.ts） */
export const attachPdfWorkbenchStyle = (): Promise<() => void> =>
  attachUniverEntryStyle(UNIVER_PDF_WORKBENCH_ENTRY)

/** 入口宣告的瀏覽器處理能力；未宣告時只有服務端 */
export const getPdfIoCapabilities = (
  entry: typeof UNIVER_PDF_ENTRY | typeof UNIVER_PDF_WORKBENCH_ENTRY
): Promise<UniverIoCapabilities> => getUniverIoCapabilities(entry)

/** 解析 PDF 快照（JSON 字串）；空內容返回 null，不是 PDF 快照時拋錯 */
export const parsePdfSnapshot = (content?: string | null): AjPdfSnapshot | null => {
  if (!content) {
    return null
  }
  const snapshot = JSON.parse(content)
  if (
    !snapshot ||
    typeof snapshot !== 'object' ||
    snapshot.schema !== 'univer-pdf-unit' ||
    !snapshot.document
  ) {
    throw new Error('報表內容不是 PDF 報表快照')
  }
  return snapshot
}

export const AJ_PDF_CONTENT_MAX_BYTES = 16777215 // 報表內容（content 列 mediumtext）的上限：JSON 的 UTF-8 位元組數

/** 快照的 JSON 超過 content 列上限時報錯（瀏覽器匯入替換當前內容前檢查；服務端匯入由後端校驗） */
export const assertContentSize = (snapshot: AjPdfSnapshot) => {
  const size = new TextEncoder().encode(JSON.stringify(snapshot)).length
  if (size > AJ_PDF_CONTENT_MAX_BYTES) {
    throw new Error(
      `匯入後的內容有 ${size} 位元組，超過報表內容上限 ${AJ_PDF_CONTENT_MAX_BYTES} 位元組，無法儲存`
    )
  }
}

/** 短隨機編號，形如 pdf-xxxxxxxx */
const randomId = (prefix: string) => {
  const bytes = crypto.getRandomValues(new Uint8Array(4))
  return prefix + '-' + Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
}

/**
 * 瀏覽器匯入的乾淨快照：與後端 /report/aj/document/import（type 為 pdf）的結果同形（見 pdf-backend/contract.md §3.4），
 * 只有底圖、頁數與頁尺寸，沒有元素、資源與 metadata，替換整個模板；兩種匯入的結果一致
 */
export const buildImportedSnapshot = (
  decoded: AjPdfDecodeResult,
  fileName: string
): AjPdfSnapshot => {
  const { sourceDocumentRef, pageSizes } = decoded.outcome
  if (
    !sourceDocumentRef?.dataUri?.startsWith('data:application/pdf;base64,') ||
    !pageSizes?.length
  ) {
    throw new Error('瀏覽器解析結果沒有底圖或頁面')
  }
  const pages: Record<string, any> = {}
  const pageOrder: string[] = []
  pageSizes.forEach((size, index) => {
    const id = randomId('page')
    pageOrder.push(id)
    pages[id] = {
      id,
      title: 'Page ' + (index + 1),
      sourcePageNumber: index + 1,
      pageSize: { width: size.width, height: size.height, preset: size.preset || 'CUSTOM' },
      backgroundColor: '#ffffff'
    }
  })
  return {
    schema: 'univer-pdf-unit',
    schemaVersion: 1,
    id: randomId('pdf'),
    rev: 1,
    name: fileName.replace(/\.pdf$/i, ''),
    sourceDocumentRef: {
      ...sourceDocumentRef,
      id: sourceDocumentRef.id || randomId('src'),
      fileName: sourceDocumentRef.fileName || fileName,
      pageCount: pageSizes.length
    },
    document: { pageSize: { ...pages[pageOrder[0]].pageSize }, pages, pageOrder },
    editState: {
      elementsByPage: Object.fromEntries(pageOrder.map((id) => [id, {}])),
      elementOrderByPage: Object.fromEntries(pageOrder.map((id) => [id, []]))
    },
    resourceBindings: {},
    metadata: {}
  }
}

const HOST_METADATA_KEYS = ['datasets', 'sampleData'] as const // 宿主注入到 metadata 的鍵：欄位樹、示例資料，不屬於模板

/** 記下快照自帶（不是宿主注入）的 metadata.datasets、sampleData，儲存時還原 */
export const pickBaselineMetadata = (snapshot: AjPdfSnapshot | null): Record<string, unknown> => {
  const baseline: Record<string, unknown> = {}
  for (const key of HOST_METADATA_KEYS) {
    if (snapshot?.metadata && key in snapshot.metadata) {
      baseline[key] = snapshot.metadata[key]
    }
  }
  return baseline
}

/**
 * 儲存前去掉宿主注入的欄位樹、示例資料（還原快照自帶的值）；metadata 因此變空時一併去掉
 */
export const stripHostMetadata = (
  snapshot: AjPdfSnapshot,
  baseline: Record<string, unknown>
): AjPdfSnapshot => {
  if (!snapshot.metadata) {
    return snapshot
  }
  const metadata: Record<string, unknown> = { ...snapshot.metadata }
  for (const key of HOST_METADATA_KEYS) {
    if (key in baseline) {
      metadata[key] = baseline[key]
    } else {
      delete metadata[key]
    }
  }
  const { metadata: _ignored, ...rest } = snapshot
  return Object.keys(metadata).length ? { ...rest, metadata } : rest
}

/** PDF 位元組轉 Blob：開頭不是 %PDF- 時報錯（如介面報錯的 JSON），不當作 PDF 顯示或下載 */
export const toPdfBlob = (bytes: Uint8Array, what: string): Blob => {
  const header = String.fromCharCode(...bytes.subarray(0, 5))
  if (header !== '%PDF-') {
    throw new Error(`${what}不是 PDF 檔案`)
  }
  return new Blob([bytes as BlobPart], { type: PDF_MIME_TYPE })
}
