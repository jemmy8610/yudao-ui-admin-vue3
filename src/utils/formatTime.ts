import dayjs from 'dayjs'
import type { TableColumnCtx } from 'element-plus'

/**
 * 日期快捷選項適用於 el-date-picker
 */
export const defaultShortcuts = [
  {
    text: '今天',
    value: () => {
      const date = dayjs()
      return [date.startOf('day').toDate(), date.endOf('day').toDate()]
    }
  },
  {
    text: '昨天',
    value: () => {
      const date = dayjs().subtract(1, 'day')
      return [date.startOf('day').toDate(), date.endOf('day').toDate()]
    }
  },
  {
    text: '最近七天',
    value: () => {
      const date = dayjs()
      // 包含今天在內，共 7 個自然日
      return [date.subtract(6, 'day').startOf('day').toDate(), date.endOf('day').toDate()]
    }
  },
  {
    text: '最近 30 天',
    value: () => {
      const date = dayjs()
      // 包含今天在內，共 30 個自然日
      return [date.subtract(29, 'day').startOf('day').toDate(), date.endOf('day').toDate()]
    }
  },
  {
    text: '本月',
    value: () => {
      const date = dayjs()
      return [date.startOf('month').toDate(), date.endOf('day').toDate()]
    }
  },
  {
    text: '今年',
    value: () => {
      const date = dayjs()
      return [date.startOf('year').toDate(), date.endOf('day').toDate()]
    }
  }
]

/**
 * 時間日期轉換
 * @param date 目前時間，支援 new Date()、字串、時間戳、dayjs 等格式
 * @param format 需要轉換的時間格式字串
 * @description format 字串隨意，如 `YYYY-MM、YYYY-MM-DD`
 * @description format 季度："YYYY-MM-DD HH:mm:ss QQQQ"
 * @description format 星期："YYYY-MM-DD HH:mm:ss WWW"
 * @description format 幾周："YYYY-MM-DD HH:mm:ss ZZZ"
 * @description format 季度 + 星期 + 幾周："YYYY-MM-DD HH:mm:ss WWW QQQQ ZZZ"
 * @returns 返回拼接後的時間字串
 */
export function formatDate(date: dayjs.ConfigType, format?: string): string {
  // 日期不存在，則返回空
  if (!date) {
    return ''
  }
  // 日期存在，則進行格式化
  return date ? dayjs(date).format(format ?? 'YYYY-MM-DD HH:mm:ss') : ''
}

export function formatDateTime(date: dayjs.ConfigType): string {
  return formatDate(date, 'YYYY-MM-DD HH:mm:ss')
}

/**
 * 格式化可為空的時間日期
 *
 * @param date 目前時間，支援 new Date()、字串或者時間戳格式
 * @param format 需要轉換的時間格式字串
 * @param emptyText 空值展示文案
 * @returns 返回格式化後的時間字串
 */
export function formatNullableDate(
  date?: Date | string | number | null,
  format = 'YYYY-MM-DD HH:mm:ss',
  emptyText = '-'
): string {
  if (!date) {
    return emptyText
  }
  return formatDate(date, format) || emptyText
}

/**
 * 取得目前的日期+時間
 */
export function getNowDateTime() {
  return dayjs()
}

/**
 * 取得目前日期是第幾周
 * @param dateTime 目前傳入的日期值
 * @returns 返回第幾週數字值
 */
export function getWeek(dateTime: Date): number {
  const temptTime = new Date(dateTime.getTime())
  // 周幾
  const weekday = temptTime.getDay() || 7
  // 周1+5天=週六
  temptTime.setDate(temptTime.getDate() - weekday + 1 + 5)
  let firstDay = new Date(temptTime.getFullYear(), 0, 1)
  const dayOfWeek = firstDay.getDay()
  let spendDay = 1
  if (dayOfWeek != 0) spendDay = 7 - dayOfWeek + 1
  firstDay = new Date(temptTime.getFullYear(), 0, 1 + spendDay)
  const d = Math.ceil((temptTime.valueOf() - firstDay.valueOf()) / 86400000)
  return Math.ceil(d / 7)
}

/**
 * 將時間轉換為 `幾秒前`、`幾分鐘前`、`幾小時前`、`幾天前`
 * @param param 目前時間，new Date() 格式或者字串時間格式
 * @param format 需要轉換的時間格式字串
 * @description param 10秒：  10 * 1000
 * @description param 1分：   60 * 1000
 * @description param 1小時： 60 * 60 * 1000
 * @description param 24小時：60 * 60 * 24 * 1000
 * @description param 3天：   60 * 60* 24 * 1000 * 3
 * @returns 返回拼接後的時間字串
 */
export function formatPast(param: string | Date, format = 'YYYY-MM-DD HH:mm:ss'): string {
  // 傳入格式處理、儲存轉換值
  let t: any, s: number
  // 取得js 時間戳
  let time: number = new Date().getTime()
  // 是否是物件
  typeof param === 'string' || 'object' ? (t = new Date(param).getTime()) : (t = param)
  // 目前時間戳 - 傳入時間戳
  time = Number.parseInt(`${time - t}`)
  if (time < 10000) {
    // 10秒內
    return '剛剛'
  } else if (time < 60000 && time >= 10000) {
    // 超過10秒少於1分鐘內
    s = Math.floor(time / 1000)
    return `${s}秒前`
  } else if (time < 3600000 && time >= 60000) {
    // 超過1分鐘少於1小時
    s = Math.floor(time / 60000)
    return `${s}分鐘前`
  } else if (time < 86400000 && time >= 3600000) {
    // 超過1小時少於24小時
    s = Math.floor(time / 3600000)
    return `${s}小時前`
  } else if (time < 259200000 && time >= 86400000) {
    // 超過1天少於3天內
    s = Math.floor(time / 86400000)
    return `${s}天前`
  } else {
    // 超過3天
    const date = typeof param === 'string' || 'object' ? new Date(param) : param
    return formatDate(date, format)
  }
}

/**
 * 時間問候語
 * @param param 目前時間，new Date() 格式
 * @description param 呼叫 `formatAxis(new Date())` 輸出 `上午好`
 * @returns 返回拼接後的時間字串
 */
export function formatAxis(param: Date): string {
  const hour: number = new Date(param).getHours()
  if (hour < 6) return '凌晨好'
  else if (hour < 9) return '早上好'
  else if (hour < 12) return '上午好'
  else if (hour < 14) return '中午好'
  else if (hour < 17) return '下午好'
  else if (hour < 19) return '傍晚好'
  else if (hour < 22) return '晚上好'
  else return '夜裡好'
}

/**
 * 將毫秒，轉換成時間字串。例如說，xx 分鐘
 *
 * @param ms 毫秒
 * @returns {string} 字串
 */
export function formatPast2(ms: number): string {
  const day = Math.floor(ms / (24 * 60 * 60 * 1000))
  const hour = Math.floor(ms / (60 * 60 * 1000) - day * 24)
  const minute = Math.floor(ms / (60 * 1000) - day * 24 * 60 - hour * 60)
  const second = Math.floor(ms / 1000 - day * 24 * 60 * 60 - hour * 60 * 60 - minute * 60)
  if (day > 0) {
    return day + ' 天' + hour + ' 小時 ' + minute + ' 分鐘'
  }
  if (hour > 0) {
    return hour + ' 小時 ' + minute + ' 分鐘'
  }
  if (minute > 0) {
    return minute + ' 分鐘'
  }
  if (second > 0) {
    return second + ' 秒'
  } else {
    return 0 + ' 秒'
  }
}

/**
 * 將秒數格式化為 mm:ss，適用於音影片時長、倒計時等
 *
 * @param seconds 秒數
 */
export function formatSeconds(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds || 0))
  const mm = Math.floor(s / 60)
    .toString()
    .padStart(2, '0')
  const ss = (s % 60).toString().padStart(2, '0')
  return `${mm}:${ss}`
}

/**
 * element plus 的時間 Formatter 實現，使用 YYYY-MM-DD HH:mm:ss 格式
 *
 * @param row 行資料
 * @param column 欄位
 * @param cellValue 欄位值
 */
export function dateFormatter(_row: any, _column: TableColumnCtx<any>, cellValue: any): string {
  return cellValue ? formatDate(cellValue) : ''
}

export const dateTimeColumnFormatter = dateFormatter

/**
 * element plus 的時間 Formatter 實現，使用 YYYY-MM-DD 格式
 *
 * @param row 行資料
 * @param column 欄位
 * @param cellValue 欄位值
 */
export function dateFormatter2(_row: any, _column: TableColumnCtx<any>, cellValue: any): string {
  return cellValue ? formatDate(cellValue, 'YYYY-MM-DD') : ''
}

/**
 * 設定起始日期，時間為00:00:00
 * @param param 傳入日期
 * @returns 帶時間00:00:00的日期
 */
export function beginOfDay(param: Date): Date {
  return new Date(param.getFullYear(), param.getMonth(), param.getDate(), 0, 0, 0)
}

/**
 * 設定結束日期，時間為23:59:59
 * @param param 傳入日期
 * @returns 帶時間23:59:59的日期
 */
export function endOfDay(param: Date): Date {
  return new Date(param.getFullYear(), param.getMonth(), param.getDate(), 23, 59, 59)
}

/**
 * 計算兩個日期間隔天數
 * @param param1 日期1
 * @param param2 日期2
 */
export function betweenDay(param1: Date, param2: Date): number {
  param1 = convertDate(param1)
  param2 = convertDate(param2)
  // 計算差值
  return Math.floor((param2.getTime() - param1.getTime()) / (24 * 3600 * 1000))
}

/**
 * 日期計算
 * @param param1 日期
 * @param param2 新增的時間
 */
export function addTime(param1: Date, param2: number): Date {
  param1 = convertDate(param1)
  return new Date(param1.getTime() + param2)
}

/**
 * 日期轉換
 * @param param 日期
 */
export function convertDate(param: Date | string): Date {
  if (typeof param === 'string') {
    return new Date(param)
  }
  return param
}

/**
 * 指定的兩個日期, 是否為同一天
 * @param a 日期 A
 * @param b 日期 B
 */
export function isSameDay(a: dayjs.ConfigType, b: dayjs.ConfigType): boolean {
  if (!a || !b) return false

  const aa = dayjs(a)
  const bb = dayjs(b)
  return aa.year() == bb.year() && aa.month() == bb.month() && aa.date() == bb.date()
}

/**
 * 取得一天的開始時間、截止時間
 * @param date 日期
 * @param days 天數
 */
export function getDayRange(
  date: dayjs.ConfigType,
  days: number
): [dayjs.ConfigType, dayjs.ConfigType] {
  const day = dayjs(date).add(days, 'd')
  return getDateRange(day, day)
}

/**
 * 取得最近7天的開始時間、截止時間
 */
export function getLast7Days(): [dayjs.ConfigType, dayjs.ConfigType] {
  const lastWeekDay = dayjs().subtract(7, 'd')
  const yesterday = dayjs().subtract(1, 'd')
  return getDateRange(lastWeekDay, yesterday)
}

/**
 * 取得最近30天的開始時間、截止時間
 */
export function getLast30Days(): [string, string] {
  const lastMonthDay = dayjs().subtract(30, 'd')
  const yesterday = dayjs().subtract(1, 'd')
  return getDateRange(lastMonthDay, yesterday)
}

/** 日期範圍選擇器預設起止時間 */
export const DEFAULT_TIME_RANGE: [Date, Date] = [
  new Date(2000, 0, 1, 0, 0, 0),
  new Date(2000, 0, 1, 23, 59, 59)
]

/**
 * 取得最近1年的開始時間、截止時間
 */
export function getLast1Year(): [dayjs.ConfigType, dayjs.ConfigType] {
  const lastYearDay = dayjs().subtract(1, 'y')
  const yesterday = dayjs().subtract(1, 'd')
  return getDateRange(lastYearDay, yesterday)
}

/**
 * 取得指定日期的開始時間、截止時間
 * @param beginDate 開始日期
 * @param endDate 截止日期
 */
export function getDateRange(
  beginDate: dayjs.ConfigType,
  endDate: dayjs.ConfigType
): [string, string] {
  return [
    dayjs(beginDate).startOf('d').format('YYYY-MM-DD HH:mm:ss'),
    dayjs(endDate).endOf('d').format('YYYY-MM-DD HH:mm:ss')
  ]
}

/**
 * 將日期選擇器的起止陣列轉換為左右閉合的日期時間範圍
 *
 * @param dateRange 開始日期、結束日期
 * @returns 開始日期零點至結束日期最後一秒；範圍無效時返回 undefined
 */
export function getDateRangeFromArray(
  dateRange?: dayjs.ConfigType[]
): [string, string] | undefined {
  if (dateRange?.length !== 2) {
    return undefined
  }
  const [beginDate, endDate] = dateRange
  if (
    beginDate === undefined ||
    beginDate === null ||
    beginDate === '' ||
    endDate === undefined ||
    endDate === null ||
    endDate === '' ||
    !dayjs(beginDate).isValid() ||
    !dayjs(endDate).isValid()
  ) {
    return undefined
  }
  return getDateRange(beginDate, endDate)
}

/**
 * 取得指定月份的開始時間、截止時間
 *
 * @param month 月份
 * @return 月初零點至月末最後一秒的閉區間
 */
export function getMonthRange(month: dayjs.ConfigType): [string, string] {
  const monthDate = dayjs(month)
  return getDateRange(monthDate.startOf('M'), monthDate.endOf('M'))
}
