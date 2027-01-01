import { toNumber } from 'lodash-es'
import { isObject } from './is'

/**
 * @param str 需要轉下劃線的駝峰字串
 * @returns 字串下劃線
 */
export const humpToUnderline = (str: string): string => {
  return str.replace(/([A-Z])/g, '-$1').toLowerCase()
}

/**
 * @param str 需要轉駝峰的下劃線字串
 * @returns 字串駝峰
 */
export const underlineToHump = (str: string): string => {
  if (!str) return ''
  return str.replace(/\-(\w)/g, (_, letter: string) => {
    return letter.toUpperCase()
  })
}

/**
 * 駝峰轉橫槓
 */
export const humpToDash = (str: string): string => {
  return str.replace(/([A-Z])/g, '-$1').toLowerCase()
}

export const setCssVar = (prop: string, val: any, dom = document.documentElement) => {
  dom.style.setProperty(prop, val)
}

/**
 * 讀取 CSS 變數的計算值，未定義時返回空字串
 *
 * 與上游不同：結果會去掉首尾空白
 */
export const getCssVar = (prop: string, dom = document.documentElement): string => {
  return getComputedStyle(dom).getPropertyValue(prop).trim()
}

/**
 * 查詢陣列物件的某個下標
 * @param {Array} ary 查詢的陣列
 * @param {Functon} fn 判斷的方法
 */
export const findIndex = <T = Recordable>(ary: Array<T>, fn: Fn): number => {
  if (ary.findIndex) {
    return ary.findIndex(fn)
  }
  let index = -1
  ary.some((item: T, i: number, ary: Array<T>) => {
    const ret: T = fn(item, i, ary)
    if (ret) {
      index = i
      return ret
    }
  })
  return index
}

export const trim = (str: string) => {
  return str.replace(/(^\s*)|(\s*$)/g, '')
}

/**
 * @param {Date | number | string} time 需要轉換的時間
 * @param {String} fmt 需要轉換的格式 如 yyyy-MM-dd、yyyy-MM-dd HH:mm:ss
 */
export function formatTime(time: Date | number | string, fmt: string) {
  if (!time) return ''
  else {
    const date = new Date(time)
    const o = {
      'M+': date.getMonth() + 1,
      'd+': date.getDate(),
      'H+': date.getHours(),
      'm+': date.getMinutes(),
      's+': date.getSeconds(),
      'q+': Math.floor((date.getMonth() + 3) / 3),
      S: date.getMilliseconds()
    }
    if (/(y+)/.test(fmt)) {
      fmt = fmt.replace(RegExp.$1, (date.getFullYear() + '').substr(4 - RegExp.$1.length))
    }
    for (const k in o) {
      if (new RegExp('(' + k + ')').test(fmt)) {
        fmt = fmt.replace(
          RegExp.$1,
          RegExp.$1.length === 1 ? o[k] : ('00' + o[k]).substr(('' + o[k]).length)
        )
      }
    }
    return fmt
  }
}

/**
 * 生成隨機字串
 */
export function toAnyString() {
  const str: string = 'xxxxx-xxxxx-4xxxx-yxxxx-xxxxx'.replace(/[xy]/g, (c: string) => {
    const r: number = (Math.random() * 16) | 0
    const v: number = c === 'x' ? r : (r & 0x3) | 0x8
    return v.toString()
  })
  return str
}

/**
 * 生成指定長度的隨機字串
 *
 * @param length 字串長度
 */
export function generateRandomStr(length: number): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'
  let result = ''
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length))
  }
  return result
}

/**
 * 根據支援的檔案型別生成 accept 屬性值
 *
 * @param supportedFileTypes 支援的檔案型別陣列，如 ['PDF', 'DOC', 'DOCX']
 * @returns 用於檔案上傳元件 accept 屬性的字串
 */
export const generateAcceptedFileTypes = (supportedFileTypes: string[]): string => {
  const allowedExtensions = supportedFileTypes.map((ext) => ext.toLowerCase())
  const mimeTypes: string[] = []

  // 新增常見的 MIME 型別對映
  if (allowedExtensions.includes('txt')) {
    mimeTypes.push('text/plain')
  }
  if (allowedExtensions.includes('pdf')) {
    mimeTypes.push('application/pdf')
  }
  if (allowedExtensions.includes('html') || allowedExtensions.includes('htm')) {
    mimeTypes.push('text/html')
  }
  if (allowedExtensions.includes('csv')) {
    mimeTypes.push('text/csv')
  }
  if (allowedExtensions.includes('xlsx') || allowedExtensions.includes('xls')) {
    mimeTypes.push('application/vnd.ms-excel')
    mimeTypes.push('application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
  }
  if (allowedExtensions.includes('docx') || allowedExtensions.includes('doc')) {
    mimeTypes.push('application/msword')
    mimeTypes.push('application/vnd.openxmlformats-officedocument.wordprocessingml.document')
  }
  if (allowedExtensions.includes('pptx') || allowedExtensions.includes('ppt')) {
    mimeTypes.push('application/vnd.ms-powerpoint')
    mimeTypes.push('application/vnd.openxmlformats-officedocument.presentationml.presentation')
  }
  if (allowedExtensions.includes('xml')) {
    mimeTypes.push('application/xml')
    mimeTypes.push('text/xml')
  }
  if (allowedExtensions.includes('md') || allowedExtensions.includes('markdown')) {
    mimeTypes.push('text/markdown')
  }
  if (allowedExtensions.includes('epub')) {
    mimeTypes.push('application/epub+zip')
  }
  if (allowedExtensions.includes('eml')) {
    mimeTypes.push('message/rfc822')
  }
  if (allowedExtensions.includes('msg')) {
    mimeTypes.push('application/vnd.ms-outlook')
  }

  // 新增副檔名
  const extensions = allowedExtensions.map((ext) => `.${ext}`)

  return [...mimeTypes, ...extensions].join(',')
}

/**
 * 首字母大寫
 */
export function firstUpperCase(str: string) {
  return str.toLowerCase().replace(/( |^)[a-z]/g, (L) => L.toUpperCase())
}

export const generateUUID = () => {
  if (typeof crypto === 'object') {
    if (typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID()
    }
    if (typeof crypto.getRandomValues === 'function' && typeof Uint8Array === 'function') {
      const callback = (c: any) => {
        const num = Number(c)
        return (num ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (num / 4)))).toString(
          16
        )
      }
      return '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, callback)
    }
  }
  let timestamp = new Date().getTime()
  let performanceNow =
    (typeof performance !== 'undefined' && performance.now && performance.now() * 1000) || 0
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    let random = Math.random() * 16
    if (timestamp > 0) {
      random = ((timestamp + random) % 16) | 0
      timestamp = Math.floor(timestamp / 16)
    } else {
      random = ((performanceNow + random) % 16) | 0
      performanceNow = Math.floor(performanceNow / 16)
    }
    return (c === 'x' ? random : (random & 0x3) | 0x8).toString(16)
  })
}

/**
 * element plus 的檔案大小 Formatter 實現
 *
 * @param row 行資料
 * @param column 欄位
 * @param cellValue 欄位值
 */
// @ts-ignore
export const fileSizeFormatter = (row, column, cellValue) => {
  const fileSize = cellValue
  const unitArr = ['Bytes', 'KB', 'MB', 'GB', 'TB', 'PB', 'EB', 'ZB', 'YB']
  const srcSize = parseFloat(fileSize)
  const index = Math.floor(Math.log(srcSize) / Math.log(1024))
  const size = srcSize / Math.pow(1024, index)
  const sizeStr = size.toFixed(2) //保留的小數位數
  return sizeStr + ' ' + unitArr[index]
}

/**
 * 將值複製到目標物件，且以目標物件屬性為準，例：target: {a:1} source:{a:2,b:3} 結果為：{a:2}
 * @param target 目標物件
 * @param source 源物件
 */
export const copyValueToTarget = (target: any, source: any) => {
  const newObj = Object.assign({}, target, source)
  // 刪除多餘屬性
  Object.keys(newObj).forEach((key) => {
    // 如果不是target中的屬性則刪除
    if (Object.keys(target).indexOf(key) === -1) {
      delete newObj[key]
    }
  })
  // 更新目標物件值
  Object.assign(target, newObj)
}

/**
 * 取得連結的引數值
 * @param key 引數鍵名
 * @param urlStr 連結地址，預設為目前瀏覽器的地址
 */
export const getUrlValue = (key: string, urlStr: string = location.href): string => {
  if (!urlStr || !key) return ''
  const url = new URL(decodeURIComponent(urlStr))
  return url.searchParams.get(key) ?? ''
}

/**
 * 取得連結的引數值（值型別）
 * @param key 引數鍵名
 * @param urlStr 連結地址，預設為目前瀏覽器的地址
 */
export const getUrlNumberValue = (key: string, urlStr: string = location.href): number => {
  return toNumber(getUrlValue(key, urlStr))
}

/**
 * 構建排序欄位
 * @param prop 欄位名稱
 * @param order 順序
 */
export const buildSortingField = ({ prop, order }) => {
  return { field: prop, order: order === 'ascending' ? 'asc' : 'desc' }
}

// ========== NumberUtils 數字方法 ==========

/**
 * 陣列求和
 *
 * @param values 數字陣列
 * @return 求和結果，預設為 0
 */
export const getSumValue = (values: number[]): number => {
  return values.reduce((prev, curr) => {
    const value = Number(curr)
    if (!Number.isNaN(value)) {
      return prev + curr
    } else {
      return prev
    }
  }, 0)
}

// ========== 通用金額方法 ==========

/**
 * 將一個整數轉換為分數保留兩位小數
 * @param num
 */
export const formatToFraction = (num: number | string | undefined): string => {
  if (typeof num === 'undefined') return '0.00'
  const parsedNumber = typeof num === 'string' ? parseFloat(num) : num
  return (parsedNumber / 100.0).toFixed(2)
}

/**
 * 將一個數轉換為 1.00 這樣
 * 資料呈現的時候使用
 *
 * @param num 整數
 */
// TODO @芋艿：看看怎麼融合掉
export const floatToFixed2 = (num: number | string | undefined): string => {
  let str = '0.00'
  if (typeof num === 'undefined') {
    return str
  }
  const f = formatToFraction(num)
  const decimalPart = f.toString().split('.')[1]
  const len = decimalPart ? decimalPart.length : 0
  switch (len) {
    case 0:
      str = f.toString() + '.00'
      break
    case 1:
      str = f.toString() + '0'
      break
    case 2:
      str = f.toString()
      break
  }
  return str
}

/**
 * 將一個分數轉換為整數
 * @param num
 */
// TODO @芋艿：看看怎麼融合掉
export const convertToInteger = (num: number | string | undefined): number => {
  if (typeof num === 'undefined') return 0
  const parsedNumber = typeof num === 'string' ? parseFloat(num) : num
  // TODO 分轉元后還有小數則四捨五入
  return Math.round(parsedNumber * 100)
}

/**
 * 元轉分
 */
export const yuanToFen = (amount: string | number): number => {
  return convertToInteger(amount)
}

/**
 * 分轉元
 */
export const fenToYuan = (price: string | number): string => {
  return formatToFraction(price)
}

/**
 * 分轉元，返回數字
 */
export const fenToYuanNumber = (price: string | number): number => {
  return Number(fenToYuan(price))
}

/**
 * 計算環比
 *
 * @param value 目前數值
 * @param reference 對比數值
 */
export const calculateRelativeRate = (value?: number, reference?: number) => {
  // 防止除0
  if (!reference || reference == 0) return 0

  return ((100 * ((value || 0) - reference)) / reference).toFixed(0)
}

// ========== ERP 專屬方法 ==========

const ERP_COUNT_DIGIT = 3
const ERP_PRICE_DIGIT = 2

/**
 * 【ERP】格式化 Input 數字
 *
 * 例如說：庫存數量
 *
 * @param num 數量
 * @package digit 保留的小數位數
 * @return 格式化後的數量
 */
export const erpNumberFormatter = (num: number | string | undefined, digit: number) => {
  if (num == null) {
    return ''
  }
  if (typeof num === 'string') {
    num = parseFloat(num)
  }
  // 如果非 number，則直接返回空串
  if (isNaN(num)) {
    return ''
  }
  return num.toFixed(digit)
}

/**
 * 【ERP】格式化數量，保留三位小數
 *
 * 例如說：庫存數量
 *
 * @param num 數量
 * @return 格式化後的數量
 */
export const erpCountInputFormatter = (num: number | string | undefined) => {
  return erpNumberFormatter(num, ERP_COUNT_DIGIT)
}

// noinspection JSCommentMatchesSignature
/**
 * 【ERP】格式化數量，保留三位小數
 *
 * @param cellValue 數量
 * @return 格式化後的數量
 */
export const erpCountTableColumnFormatter = (_, __, cellValue: any, ___) => {
  return erpNumberFormatter(cellValue, ERP_COUNT_DIGIT)
}

/**
 * 【ERP】格式化金額，保留二位小數
 *
 * 例如說：庫存數量
 *
 * @param num 數量
 * @return 格式化後的數量
 */
export const erpPriceInputFormatter = (num: number | string | undefined) => {
  return erpNumberFormatter(num, ERP_PRICE_DIGIT)
}

// noinspection JSCommentMatchesSignature
/**
 * 【ERP】格式化金額，保留二位小數
 *
 * @param cellValue 數量
 * @return 格式化後的數量
 */
export const erpPriceTableColumnFormatter = (_, __, cellValue: any, ___) => {
  return erpNumberFormatter(cellValue, ERP_PRICE_DIGIT)
}

/**
 * 【ERP】價格計算，四捨五入保留兩位小數
 *
 * @param price 價格
 * @param count 數量
 * @return 總價格。如果有任一為空，則返回 undefined
 */
export const erpPriceMultiply = (price: number, count: number) => {
  if (price == null || count == null) {
    return undefined
  }
  return parseFloat((price * count).toFixed(ERP_PRICE_DIGIT))
}

/**
 * 【ERP】百分比計算，四捨五入保留兩位小數
 *
 * 如果 total 為 0，則返回 0
 *
 * @param value 目前值
 * @param total 總值
 */
export const erpCalculatePercentage = (value: number, total: number) => {
  if (total === 0) return 0
  return ((value / total) * 100).toFixed(2)
}

/**
 * 適配 echarts map 的地名
 *
 * @param areaName 地區名稱
 */
export const areaReplace = (areaName: string) => {
  if (!areaName) {
    return areaName
  }
  return areaName
    .replace('維吾爾自治區', '')
    .replace('壯族自治區', '')
    .replace('回族自治區', '')
    .replace('自治區', '')
    .replace('省', '')
}

/**
 * 解析 JSON 字串
 *
 * @param str
 */
export function jsonParse(str: string) {
  try {
    return JSON.parse(str)
  } catch (e) {
    console.warn(`str[${str}] 不是一個 JSON 字串`)
    return str
  }
}

/**
 * 解析 JSON 物件字串
 *
 * @param str JSON 字串
 * @return JSON 物件；為空、格式錯誤或不是物件時，返回 undefined
 */
export const jsonParseObject = (str?: string): Record<string, any> | undefined => {
  if (!str?.trim()) {
    return undefined
  }
  try {
    const value = JSON.parse(str)
    return isObject(value) ? value : undefined
  } catch {
    return undefined
  }
}

/**
 * 擷取字串
 *
 * @param str 字串
 * @param start 開始位置
 * @param end 結束位置
 */
export const subString = (str: string, start: number, end: number) => {
  if (str.length > end) {
    return str.slice(start, end)
  }
  return str
}

/** HTML 轉義函式，防止 XSS */
export const escapeHtml = (text: string): string => {
  const map: Record<string, string> = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;'
  }
  return text.replace(/[&<>"']/g, (char) => map[char])
}

/**
 * 把物件轉為 FormData
 *
 * 與上游不同：值為 undefined、null 的欄位跳過，不寫入 'undefined'、'null' 字串；
 * 0、false、'' 照常寫入；Blob / File 原樣寫入（File 保留檔名），其它值按字串寫入，
 * 不展開巢狀物件或陣列，需要時請先自行 JSON.stringify
 */
export const objToFormData = (obj: Recordable): FormData => {
  const formData = new FormData()
  Object.keys(obj).forEach((key) => {
    const value = obj[key]
    if (value === undefined || value === null) {
      return
    }
    formData.append(key, value instanceof Blob ? value : String(value))
  })
  return formData
}

export { cloneDeep, isEqual, isPlainObject } from 'lodash-es'
export { parseId } from './id'
export { isEmpty } from './is'

export function uniqueByField<T>(arr: T[], key: keyof T): T[] {
  const seen = new Map<any, T>()
  return arr.filter((item) => {
    const value = item[key]
    return seen.has(value) ? false : (seen.set(value, item), true)
  })
}
