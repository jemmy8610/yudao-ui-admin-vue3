/**
 * 列印模板關聯資料集的取數結果 → 交給 HiPrint 的資料，結構同樣例 JSON（printSample），渲染、列印、下載 PDF 共用 PrintPreview。
 * 單份：首行欄位供單據、標籤的普通欄位，全部行放進 PRINT_DATA_SET_ROWS_FIELD 供表格（同一資料集的多行）；
 * 批次：每行一份獨立標籤，頁碼續排。只有一個資料集，不引入多資料集
 */
import type { PrintSampleData } from './print-sample'

import { collectPrintSampleFields } from './print-sample'

export const PRINT_DATA_SET_ROWS_FIELD = '_rows' // 單份時資料集全部行所在的欄位：表格繫結它，表格列繫結行內欄位

/** 資料集資料的列印方式 */
export type PrintDataSetMode = 'single' | 'batch'

export const PRINT_DATA_SET_MODES: { label: string; value: PrintDataSetMode }[] = [
  { label: '單份：首行欄位，表格為全部行', value: 'single' },
  { label: '批次：每行一份', value: 'batch' }
]

const isPlainObject = (value: unknown): value is Record<string, any> =>
  Object.prototype.toString.call(value) === '[object Object]'

/**
 * 按列印方式組裝資料
 *
 * @return 沒有資料行時返回 undefined，呼叫方提示空結果、不渲染
 */
export const buildPrintDataSetData = (
  rows: Record<string, any>[] | null | undefined,
  mode: PrintDataSetMode
): PrintSampleData | undefined => {
  const list = (rows || []).filter(isPlainObject)
  if (!list.length) {
    return undefined
  }
  if (mode === 'batch') {
    return list.map((row) => ({ ...row }))
  }
  return { ...list[0], [PRINT_DATA_SET_ROWS_FIELD]: list }
}

/**
 * 資料集的可繫結欄位：資料集結果樣例的欄位名，加上試查結果前幾行的欄位（巢狀物件按 a.b、陣列為表格，同樣例）；
 * 另列出 PRINT_DATA_SET_ROWS_FIELD 表格，列為同一批欄位
 */
export const collectPrintDataSetFields = (
  sampleFields?: string[] | null,
  rows?: Record<string, any>[] | null
) => {
  // 無原型物件：constructor、__proto__ 這類欄位名按普通鍵收集
  const record: Record<string, any> = Object.create(null)
  for (const name of sampleFields || []) record[name] = ''
  for (const row of (rows || []).filter(isPlainObject).slice(0, 20)) {
    for (const [key, value] of Object.entries(row)) {
      if (record[key] === undefined || record[key] === '') {
        record[key] = value
      }
    }
  }
  const flat = { ...record }
  return collectPrintSampleFields({ ...flat, [PRINT_DATA_SET_ROWS_FIELD]: [flat] })
}
