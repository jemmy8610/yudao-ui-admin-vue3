/**
 * 柱狀圖「按值配色」（setup.valueColor）：寫成「閾值:顏色」，多段用 | 分隔，如 80:#E01F28|60:#E4D225。
 * 柱子的值不小於某個閾值時用該顏色，同時滿足多段時取閾值最大的一段；都不滿足、值不是數值（見 toBarNumber）時仍用原配色。
 * 按值配色時柱子顏色是回撥，圖例圖示取系列的 color：呼叫方要把配置的基準色寫到系列 color 上，圖例仍是原配色。
 * 閾值不是數字或顏色為空的段忽略；為空（舊大屏沒有該項）時不生效
 */

interface ValueColorRule {
  threshold: number
  color: string
}

/**
 * 解析按值配色，按閾值從大到小排序
 *
 * @param text 配置的按值配色
 */
export function parseValueColors(text: unknown): ValueColorRule[] {
  if (typeof text !== 'string' || !text.trim()) {
    return []
  }
  const rules: ValueColorRule[] = []
  for (const part of text.split('|')) {
    const index = part.indexOf(':')
    if (index <= 0) {
      continue
    }
    const thresholdText = part.slice(0, index).trim()
    const color = part.slice(index + 1).trim()
    const threshold = Number(thresholdText)
    if (!thresholdText || !Number.isFinite(threshold) || !color) {
      continue
    }
    rules.push({ threshold, color })
  }
  return rules.sort((a, b) => b.threshold - a.threshold)
}

/** 按值配色是否生效：至少有一段有效 */
export const hasValueColors = (text: unknown) => parseValueColors(text).length > 0

/** 柱子的值轉數字：只認數字和非空白的數字字串；空白、布林、null 等不是數值，不按閾值配色 */
const toBarNumber = (value: unknown) => {
  if (typeof value === 'number') {
    return value
  }
  if (typeof value === 'string' && value.trim()) {
    return Number(value)
  }
  return NaN
}

/**
 * 在原柱子顏色上疊加按值配色：沒有有效的段時原樣返回
 *
 * @param color 原柱子顏色：固定顏色，或按 ECharts 回撥引數取色的函式
 * @param text 配置的按值配色
 */
export function withValueColor(color: any, text: unknown) {
  const rules = parseValueColors(text)
  if (!rules.length) {
    return color
  }
  return (params) => {
    const value = toBarNumber(params.value)
    const rule = Number.isFinite(value) ? rules.find((item) => value >= item.threshold) : undefined
    if (rule) {
      return rule.color
    }
    return typeof color === 'function' ? color(params) : color
  }
}
