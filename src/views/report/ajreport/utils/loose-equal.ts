/**
 * 與 `a == b` 結果相同的比較（ECMAScript IsLooselyEqual）。
 *
 * 大屏的取數結果、靜態資料的單元格之間按 == 比較：同一列可能混有數字與數字字串、null 與預設值，
 * 改成 === 會改變匹配結果。這裡把同樣的規則顯式寫出來
 */
export function looseEqual(a: unknown, b: unknown): boolean {
  if (a === b) {
    return true
  }
  const aNil = a === null || a === undefined
  const bNil = b === null || b === undefined
  if (aNil || bNil) {
    return aNil && bNil
  }
  // 同型別（含兩個物件）且不全等：不相等，NaN 也在這裡
  if (typeof a === typeof b || (isObjectLike(a) && isObjectLike(b))) {
    return false
  }
  if (isObjectLike(a)) {
    return looseEqual(toPrimitive(a), b)
  }
  if (isObjectLike(b)) {
    return looseEqual(a, toPrimitive(b))
  }
  if (typeof a === 'symbol' || typeof b === 'symbol') {
    return false
  }
  if (typeof a === 'bigint' || typeof b === 'bigint') {
    try {
      return toBigInt(a) === toBigInt(b)
    } catch {
      return false
    }
  }
  // 數字、字串、布林之間：都轉成數字比較
  return Number(a) === Number(b)
}

/** BigInt 與字串、數字、布林比較時的轉換；轉換失敗（如小數、非數字字串）即不相等 */
function toBigInt(value: unknown) {
  return BigInt(value as bigint | boolean | number | string)
}

function isObjectLike(value: unknown): value is object {
  return value !== null && (typeof value === 'object' || typeof value === 'function')
}

/** ToPrimitive(value, default)：同 == 對物件的處理 */
function toPrimitive(value: object): unknown {
  const target = value as Record<PropertyKey, unknown>
  const exotic = target[Symbol.toPrimitive]
  if (typeof exotic === 'function') {
    return exotic.call(value, 'default')
  }
  for (const method of ['valueOf', 'toString']) {
    const fn = target[method]
    if (typeof fn === 'function') {
      const result: unknown = fn.call(value)
      if (!isObjectLike(result)) {
        return result
      }
    }
  }
  throw new TypeError('Cannot convert object to primitive value')
}
