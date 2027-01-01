/**
 * Word 文件執行時（資源包的 docs 入口）的型別與載入：資源地址、清單校驗、完整性校驗與 Excel 共用一個載入器（見 document/utils/univer-runtime.ts），
 * 本檔案只宣告 docs 入口的介面。介面說明見資源包 src/docs.js 的 mountDocument 註釋。
 */
import { loadUniverEntry } from '@/views/report/ajreport/document/utils'

/** 明細行無資料時的處理，同 yudao-univer 的 DocEmptyRowStrategy、後端 AjWordSnapshotFiller */
export type AjWordEmptyStrategy = 'keep-blank' | 'remove' | 'placeholder'

/** 明細行配置（模板後設資料 tableRowLoops 的一項，鍵為「表格編號:行號」） */
export interface AjWordRowLoop {
  tableId?: string
  rowIndex?: number
  listKey: string // 資料集編碼：按它的每行資料複製該行
  repeatHeaderRow?: boolean // 第一行作為跨頁重複的表頭（w:tblHeader），預設是
  emptyStrategy?: AjWordEmptyStrategy // 沒有資料時：keep-blank 留空行（預設）、remove 刪除該行、placeholder 第一格寫提示文字
  emptyPlaceholderText?: string
}

/** 游標所在的正文表格行 */
export interface AjWordActiveRow {
  tableId: string
  rowIndex: number
  rowCount: number
  text: string // 各單元格的文字，用 Tab 分隔
  setCodes: string[] // 行內 #{資料集.欄位} 引用的資料集編碼
  loop: AjWordRowLoop | null
}

/** 游標、選區變化 */
export interface AjWordSelection {
  segmentId: string // 頁首、頁尾的編號；正文為空
  offset: number
  row: AjWordActiveRow | null
}

/** mountDocument 的選項 */
export interface UniverDocMountOptions {
  mode?: 'edit' | 'view' // edit 設計器；view 只讀檢視服務端填好資料的文件快照
  onSelection?: (selection: AjWordSelection) => void // 游標、選區變化（設計器）
}

/** mountDocument 返回的控制代碼 */
export interface UniverDocHandle {
  save: () => Record<string, any> // 當前文件快照（設計器儲存用）
  dispose: () => void
  insertText: (text: string) => boolean
  getActiveRow: () => AjWordActiveRow | null
  setRowLoop: (tableId: string, rowIndex: number, config: AjWordRowLoop | null) => boolean
  getRowLoops: () => Record<string, AjWordRowLoop>
}

/** 瀏覽器 DOCX 匯入的丟失項，同 yudao-univer 的 IDocImportWarning */
export interface AjWordBrowserImportWarning {
  code: string
  message: string
  count?: number
}

/** docs 入口的執行時模組 */
export interface UniverDocsRuntime {
  RUNTIME: { univer: string; version: string; api: number; entry: string }
  createEmptyDocument: () => Record<string, any>
  mountDocument: (
    container: HTMLElement,
    snapshot: Record<string, any> | null,
    options?: UniverDocMountOptions
  ) => Promise<UniverDocHandle>
  /** 瀏覽器編解碼：檢視器「瀏覽器處理」匯出只編碼當前預覽快照；設計器用 decodeDocx 匯入 */
  io: {
    encodeDocx: (snapshot: Record<string, any>) => Uint8Array<ArrayBuffer>
    decodeDocx: (
      bytes: Uint8Array,
      name?: string
    ) => Promise<{ snapshot: Record<string, any>; warnings: AjWordBrowserImportWarning[] }>
    inspectDocx: (snapshot: Record<string, any>) => {
      tableCount: number
      imageCount: number
      headerCount: number
      footerCount: number
      snapshotByteSize: number
      warnings: string[]
    }
  }
}

/** 載入 Word 的 docs 入口；同一頁面只載入一次 */
export const loadUniverDocsRuntime = (): Promise<UniverDocsRuntime> =>
  loadUniverEntry<UniverDocsRuntime>(
    'docs',
    (runtime) => typeof runtime.mountDocument === 'function' && !!runtime.io
  )

/** 解析文件快照（JSON 字串）；空內容返回 null，不是文件快照時拋錯 */
export const parseDocSnapshot = (content?: string | null): Record<string, any> | null => {
  if (!content) {
    return null
  }
  const snapshot = JSON.parse(content)
  if (!snapshot || typeof snapshot !== 'object' || !snapshot.body) {
    throw new Error('報表內容不是 Word 文件快照')
  }
  return snapshot
}

export const DOCX_MIME_TYPE =
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document' // docx 的檔案型別
