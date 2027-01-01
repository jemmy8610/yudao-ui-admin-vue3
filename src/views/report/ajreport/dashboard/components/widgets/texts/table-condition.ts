/**
 * 表格元件 widgetTable 的列「條件樣式」：按單元格的值匹配規則，改文字顏色、背景色。
 *
 * 規則存在列配置 dynamicAddTable[].conditions（編輯列彈窗 dynamic-add-table.vue 裡配置），沒有該欄位的列不變。
 * 設計器、後臺預覽、匿名分享都由 widgetTable 渲染，同一個值顯示相同；匯出 XLSX、CSV 不帶樣式。
 */

/** 一條條件規則：值滿足 operator、value 時，單元格使用 color（文字）、backgroundColor（背景） */
export interface TableConditionRule {
  operator?: string
  value?: string
  color?: string
  backgroundColor?: string
}

export const AJ_TABLE_CONDITION_OPERATOR_OPTIONS = [
  { label: '大於', value: '>' },
  { label: '大於等於', value: '>=' },
  { label: '小於', value: '<' },
  { label: '小於等於', value: '<=' },
  { label: '等於', value: '=' },
  { label: '不等於', value: '!=' },
  { label: '包含', value: 'includes' },
  { label: '為空', value: 'empty' }
] // 編輯列彈窗的「條件」選項；大於、小於等只比較數字，等於、不等於兩邊都是數字時按數值比較，否則按文字比較

/** 空值：null、undefined、空串或只有空白的字串 */
const isEmptyValue = (value: unknown) =>
  value === null || value === undefined || (typeof value === 'string' && value.trim() === '')

/** 按數字取值：數字、數字字串（如 '12.5'）可比較，其餘（含空串、NaN、Infinity）不是數字 */
const toNumber = (value: unknown) => {
  if (typeof value !== 'number' && typeof value !== 'string') {
    return undefined
  }
  if (typeof value === 'string' && value.trim() === '') {
    return undefined
  }
  const number = Number(value)
  return Number.isFinite(number) ? number : undefined
}

/**
 * 支援的顏色：編輯列彈窗的取色器給出的 #十六進位制（3、4、6、8 位）、rgb()/rgba()、hsl()/hsla()；
 * 其餘寫法（顏色名、帶分號的文字等）不生效
 */
const COLOR_PATTERN =
  /^(#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})|(rgb|hsl)a?\(\s*[\d.%\s,/+-]+\))$/i

/** 是否支援的顏色寫法 */
export const isSupportedColor = (color: unknown): color is string =>
  typeof color === 'string' && COLOR_PATTERN.test(color.trim())

/**
 * 單元格的值是否滿足規則。
 * 空值只匹配「為空」；除「為空」外，比較值沒填的規則不生效；數字比較時任一邊不是數字就不滿足
 */
export const matchTableCondition = (rule: TableConditionRule, cellValue: unknown) => {
  if (rule.operator === 'empty') {
    return isEmptyValue(cellValue)
  }
  if (isEmptyValue(cellValue) || isEmptyValue(rule.value)) {
    return false
  }
  const cellNumber = toNumber(cellValue)
  const ruleNumber = toNumber(rule.value)
  const bothNumber = cellNumber !== undefined && ruleNumber !== undefined
  switch (rule.operator) {
    case '>':
      return bothNumber && cellNumber! > ruleNumber!
    case '>=':
      return bothNumber && cellNumber! >= ruleNumber!
    case '<':
      return bothNumber && cellNumber! < ruleNumber!
    case '<=':
      return bothNumber && cellNumber! <= ruleNumber!
    case '=':
      return bothNumber ? cellNumber === ruleNumber : String(cellValue) === String(rule.value)
    case '!=':
      return bothNumber ? cellNumber !== ruleNumber : String(cellValue) !== String(rule.value)
    case 'includes':
      return String(cellValue).includes(String(rule.value))
    default:
      return false
  }
}

/**
 * 單元格的條件樣式：按規則順序，取第一條滿足且配了有效顏色的規則（排在前面的優先）；
 * 沒有命中時返回 undefined，沿用表體、奇偶行樣式
 */
export const getTableConditionStyle = (rules: unknown, cellValue: unknown) => {
  if (!Array.isArray(rules)) {
    return undefined
  }
  for (const rule of rules as TableConditionRule[]) {
    if (!rule || !matchTableCondition(rule, cellValue)) {
      continue
    }
    const style: Record<string, string> = {}
    if (isSupportedColor(rule.color)) {
      style.color = rule.color.trim()
    }
    if (isSupportedColor(rule.backgroundColor)) {
      style['background-color'] = rule.backgroundColor.trim()
    }
    if (Object.keys(style).length) {
      return style
    }
  }
  return undefined
}
