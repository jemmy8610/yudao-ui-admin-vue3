/**
 * 二維碼元件（widgetQrcode.vue）的取值與顏色換算，都是不依賴元件例項的純函式。
 * 宿主 Qrcode 用的 qrcode 庫只接受十六進位制顏色，配置面板的取色器（帶透明度）給的是 rgba()，這裡統一換成 #rrggbbaa
 */
import { jsonValueToString } from '@/views/report/ajreport/utils'

/** 十六進位制顏色：#rgb、#rgba、#rrggbb、#rrggbbaa（qrcode 庫支援的寫法） */
const HEX_COLOR = /^#(?:[0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/i

/** rgb()、rgba()：逗號或空格分隔，透明度可為 0~1 小數或百分比 */
const RGB_COLOR =
  /^rgba?\(\s*(\d{1,3})\s*[,\s]\s*(\d{1,3})\s*[,\s]\s*(\d{1,3})\s*(?:[,/]\s*([\d.]+%?)\s*)?\)$/i

/** 0~255 的整數轉兩位十六進位制 */
const toHexByte = (value: number) =>
  Math.round(Math.min(Math.max(value, 0), 255))
    .toString(16)
    .padStart(2, '0')

/**
 * 配置的顏色轉成 qrcode 庫用的十六進位制顏色；空值、無法識別時用 fallback。
 * transparent 轉成全透明，rgba 的透明度換算成末兩位
 */
export const toQrcodeColor = (color: unknown, fallback: string): string => {
  if (typeof color !== 'string') {
    return fallback
  }
  const text = color.trim()
  if (HEX_COLOR.test(text)) {
    return text
  }
  if (text.toLowerCase() === 'transparent') {
    return '#00000000'
  }
  const match = RGB_COLOR.exec(text)
  if (!match) {
    return fallback
  }
  const [, r, g, b, alpha] = match
  let a = 1
  if (alpha !== undefined) {
    a = alpha.endsWith('%') ? parseFloat(alpha) / 100 : parseFloat(alpha)
    if (!Number.isFinite(a)) {
      a = 1
    }
  }
  return '#' + toHexByte(+r) + toHexByte(+g) + toHexByte(+b) + toHexByte(a * 255)
}

/**
 * 取到的值轉成二維碼內容：null、undefined 為空串；物件、陣列按 JSON 文字；其餘轉字串並去掉首尾空格
 * （首尾空格掃碼後會成為連結的一部分，導致打不開）
 */
export const toQrcodeText = (value: unknown): string => {
  if (value === null || value === undefined) {
    return ''
  }
  if (typeof value === 'object') {
    return JSON.stringify(value)
  }
  return jsonValueToString(value).trim()
}
