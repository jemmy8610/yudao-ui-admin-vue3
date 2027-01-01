/**
 * 解析數字 ID，超出安全範圍時保留字串
 *
 * 返回型別相容現有 number 宣告，大 ID 在執行時仍為 string；無效值返回 undefined
 */
export function parseId(value: unknown): number | undefined {
  const raw = Array.isArray(value) ? value[0] : value
  if (typeof raw === 'number') {
    if (!Number.isSafeInteger(raw) || raw < 0) return undefined
    return (raw < Number.MAX_SAFE_INTEGER ? raw : String(raw)) as number
  }
  if (typeof raw !== 'string' || !/^(?:0|[1-9]\d*)$/.test(raw)) return undefined
  const id = Number(raw)
  return (id < Number.MAX_SAFE_INTEGER ? id : raw) as number
}

/** 判斷 ID 的值型別（number 或 string），不代替合法性驗證；靜態型別同 parseId 按 number 收窄 */
export function isIdType(value: unknown): value is number {
  return typeof value === 'number' || typeof value === 'string'
}

/** 判斷必須大於零的業務 ID */
export function isPositiveId(value: unknown): value is number | string {
  if (!isIdType(value)) return false
  const id = parseId(value)
  return id !== undefined && id !== 0
}

/** 精確比較數字 ID，空遊標按零比較 */
export function compareId(a?: number | string | null, b?: number | string | null): number {
  const left = a == null ? 0 : parseId(a)
  const right = b == null ? 0 : parseId(b)
  if (left === undefined || right === undefined) throw new Error('無效的 ID')
  const x = String(left)
  const y = String(right)
  return x.length !== y.length ? x.length - y.length : x === y ? 0 : x < y ? -1 : 1
}
