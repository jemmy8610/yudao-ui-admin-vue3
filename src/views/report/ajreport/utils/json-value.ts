/**
 * 取數結果、靜態資料裡的值（都來自 JSON）轉成文字，結果與 `String(value)` 相同：
 * 陣列按逗號連線，物件為 `[object Object]`，其餘（字串、數字、布林、null、undefined）同 String
 */
export function jsonValueToString(value: unknown): string {
  if (Array.isArray(value)) {
    return value.join(',')
  }
  if (value !== null && typeof value === 'object') {
    return '[object Object]'
  }
  return String(value)
}
