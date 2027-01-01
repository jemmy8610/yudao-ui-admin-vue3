/**
 * 數字翻牌器（widgetFlipNumber.vue）的數值解析與格式化，都是不依賴元件例項的純函式。
 * 取到的值按小數位數、千分位格式化成文字；空值、非數字統一顯示佔位符，不當 0 處理。
 * 資料集的 decimal、大 Long 可能以數字文字返回：一律按十進位制文字處理（舍入、補零都在文字上做），不轉 Number，避免丟精度；
 * 不依賴 Intl.NumberFormat 精確格式化字串（Firefox 116+），構建目標的 Firefox 114/115 結果一致
 */

export const FLIP_NUMBER_EMPTY = '--' // 空值佔位：null、undefined、空串、非數字（含 NaN、Infinity）時顯示，不翻成 0

const MAX_DECIMALS = 10 // 小數位數上限：大屏數字用不到太多位

const MAX_EXPONENT = 400 // 指數絕對值上限：覆蓋 double 範圍（約 ±324），更大的按非數字處理

/** 十進位制數字文字：符號、整數部分、小數部分、指數（如 Java BigDecimal 的 1E+3） */
const NUMBER_TEXT = /^([+-]?)(\d*)(?:\.(\d*))?(?:e([+-]?\d+))?$/i

/**
 * 取到的值正規化成十進位制文字的三段：是否負數、整數部分（無前導零）、小數部分（按原文，不補不刪）。
 * 數值、bigint 先轉字串（數值為最短表示，可能帶指數，如 1e-21）；數字文字去掉首尾空格。
 * null、undefined、空串、布林、物件、非數字文字、NaN、Infinity、指數過大為 null（按空值顯示）
 */
const toDecimal = (value: unknown) => {
  if (typeof value === 'number' && !Number.isFinite(value)) {
    return null
  }
  const text =
    typeof value === 'number' || typeof value === 'bigint'
      ? String(value)
      : typeof value === 'string'
        ? value.trim()
        : ''
  const match = NUMBER_TEXT.exec(text)
  if (!match || !(match[2] || match[3])) {
    return null
  }
  const [, sign, integer, fraction = '', exponent = '0'] = match
  const shift = Number(exponent)
  if (Math.abs(shift) > MAX_EXPONENT) {
    return null
  }
  // 按指數移動小數點：點前不夠時補前導零，點後不夠時補尾隨零
  const point = integer.length + shift
  const digits = '0'.repeat(Math.max(-point, 0)) + integer + fraction
  const at = Math.max(point, 0)
  return {
    negative: sign === '-',
    integer: digits.padEnd(at, '0').slice(0, at).replace(/^0+/, '') || '0',
    fraction: digits.slice(at)
  }
}

/** 配置的小數位數：清空（null、空串）或不是數字時為 null，表示按原值顯示、不補零不四捨五入；其餘取整後限制在 0~10 */
export const toFlipDecimals = (value: unknown): number | null => {
  if (value === null || value === undefined || value === '') {
    return null
  }
  const num = Number(value)
  if (!Number.isFinite(num)) {
    return null
  }
  return Math.min(Math.max(Math.trunc(num), 0), MAX_DECIMALS)
}

/**
 * 格式化成翻牌顯示的文字（不含前字尾），固定 en-US：逗號分組、點作小數點。
 * - 空值、非數字：FLIP_NUMBER_EMPTY
 * - 小數位數為 null：按原值顯示；有值時截到該位數、補零，捨去的首位 ≥ 5 時進一（遠離零，同 Intl 預設的 halfExpand）
 * - 負號只用於非零負數：舍入後為零（如 -0.001 保留 2 位）顯示為 0.00
 */
export const formatFlipNumber = (
  value: unknown,
  options: { decimals: number | null; thousands: boolean }
): string => {
  const num = toDecimal(value)
  if (!num) {
    return FLIP_NUMBER_EMPTY
  }
  let { integer, fraction } = num
  const decimals = options.decimals
  if (decimals !== null) {
    // 整數、保留的小數拼成一個整數進位，再按位數拆回
    const kept = fraction.padEnd(decimals, '0').slice(0, decimals)
    const carry = fraction[decimals] >= '5' ? 1n : 0n
    const text = (BigInt(integer + kept) + carry).toString().padStart(decimals + 1, '0')
    integer = text.slice(0, text.length - decimals)
    fraction = text.slice(text.length - decimals)
  }
  const sign = num.negative && /[1-9]/.test(integer + fraction) ? '-' : ''
  const grouped = options.thousands
    ? new Intl.NumberFormat('en-US').format(BigInt(integer))
    : integer
  return sign + grouped + (fraction ? '.' + fraction : '')
}
