import type { PrintContent } from './template-safety'

import { HIPRINT_ENGINE_VERSION } from './manifest'
import { validatePrintContent } from './template-safety'

/**
 * 列印模板 JSON 檔案的匯出與匯入：都在瀏覽器完成，不上傳檔案，後端沒有模板檔案介面。
 * 匯出：模板內容外再包一層檔案頭（檔案型別 kind、檔案版本、引擎版本、編碼、名稱），不含任何資料或樣例。
 * 匯入：選檔案 → 解析 JSON → 結構與版本檢查（最低安全邊界）→ 返回內容與提示，由頁面先預覽，點儲存才入庫；不驗證檔案來源。
 */

export const PRINT_FILE_KIND = 'yudao-print'
export const PRINT_FILE_VERSION = 1

export interface PrintFileMeta {
  code?: string
  name?: string
}

export interface PrintFile extends PrintFileMeta {
  kind: typeof PRINT_FILE_KIND
  fileVersion: number
  engineVersion: string
  exportedAt: string
  content: PrintContent
}

export interface ParsedPrintFile {
  meta: PrintFileMeta
  content: PrintContent
  warnings: string[] // 版本差異等提示，不阻止匯入
}

/** 生成匯出檔案的內容 */
export const buildPrintFile = (content: PrintContent, meta: PrintFileMeta = {}): PrintFile => ({
  kind: PRINT_FILE_KIND,
  fileVersion: PRINT_FILE_VERSION,
  engineVersion: HIPRINT_ENGINE_VERSION,
  exportedAt: new Date().toISOString(),
  code: meta.code,
  name: meta.name,
  content: validatePrintContent(content)
})

/** 匯出為 JSON 檔案並觸發瀏覽器下載 */
export const downloadPrintFile = (content: PrintContent, meta: PrintFileMeta = {}) => {
  const file = buildPrintFile(content, meta)
  const blob = new Blob([JSON.stringify(file, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `${meta.code || meta.name || 'print'}.json`
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 0)
}

/**
 * 解析匯入的文字：接受本系統匯出的檔案，也接受只有模板內容（paper、template）的 JSON；
 * 不合法時拋錯（結構問題帶 JSON 位置），版本差異只提示
 */
export const parsePrintText = (text: string): ParsedPrintFile => {
  let json: any
  try {
    json = JSON.parse(text)
  } catch {
    throw new Error('檔案不是有效的 JSON')
  }
  if (typeof json !== 'object' || json === null || Array.isArray(json)) {
    throw new Error('檔案內容不是列印模板')
  }
  const warnings: string[] = []
  let meta: PrintFileMeta = {}
  let content: unknown = json
  if (json.kind !== undefined) {
    if (json.kind !== PRINT_FILE_KIND) {
      throw new Error(`不是列印模板檔案（kind 為 ${json.kind}）`)
    }
    if (json.fileVersion !== PRINT_FILE_VERSION) {
      warnings.push(
        `檔案格式版本為 ${json.fileVersion ?? '（缺失）'}，當前為 ${PRINT_FILE_VERSION}`
      )
    }
    if (json.engineVersion !== HIPRINT_ENGINE_VERSION) {
      warnings.push(
        `模板來自列印引擎 ${json.engineVersion || '（未知版本）'}，當前為 ${HIPRINT_ENGINE_VERSION}，請預覽確認後再儲存`
      )
    }
    meta = {
      code: typeof json.code === 'string' ? json.code : undefined,
      name: typeof json.name === 'string' ? json.name : undefined
    }
    content = json.content
  }
  return { meta, content: validatePrintContent(content), warnings }
}

/** 讀取使用者選的檔案並解析 */
export const parsePrintFile = async (file: File): Promise<ParsedPrintFile> =>
  parsePrintText(await file.text())
