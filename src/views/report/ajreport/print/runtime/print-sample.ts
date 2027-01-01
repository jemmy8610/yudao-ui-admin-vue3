/**
 * 列印模板的樣例資料：設計器用它列出可繫結欄位，管理預覽用它直接渲染；樣例由使用者貼上，只在頁面記憶體，不儲存、不發後端。
 * 單份傳物件，批次傳物件陣列；普通欄位綁 `a.b`（路徑落在陣列上時取首行），表格綁陣列欄位，表格列綁行內欄位
 */

export type PrintSampleData = Record<string, any> | Record<string, any>[]

const isPlainObject = (value: unknown): value is Record<string, any> =>
  Object.prototype.toString.call(value) === '[object Object]'

/**
 * 解析樣例 JSON：只接受物件，或由物件組成的非空陣列
 *
 * @throws Error 帶可讀原因，呼叫方直接提示
 */
export const parsePrintSample = (text: string): PrintSampleData => {
  let value: unknown
  try {
    value = JSON.parse(text)
  } catch (error: any) {
    throw new Error(`樣例不是合法的 JSON：${error?.message || String(error)}`)
  }
  if (isPlainObject(value)) {
    return value
  }
  if (Array.isArray(value)) {
    if (!value.length) {
      throw new Error('樣例陣列不能為空：批次列印時每個物件一份')
    }
    const index = value.findIndex((item) => !isPlainObject(item))
    if (index >= 0) {
      throw new Error(`樣例陣列第 ${index + 1} 項不是物件：批次列印時每項都必須是物件`)
    }
    return value as Record<string, any>[]
  }
  throw new Error('樣例必須是物件（單份）或物件陣列（批次）')
}

/** 逐份遍歷樣例：巢狀物件展開為點分路徑，其餘值（含陣列）按路徑回撥 */
const walkSample = (
  sample: PrintSampleData | undefined,
  onValue: (path: string, value: any) => void
) => {
  const visit = (record: Record<string, any>, prefix: string) => {
    for (const [key, value] of Object.entries(record)) {
      if (!key || key.includes('.')) {
        continue // 含點的鍵無法用點分路徑繫結
      }
      const path = prefix ? `${prefix}.${key}` : key
      if (isPlainObject(value)) {
        visit(value, path)
      } else {
        onValue(path, value)
      }
    }
  }
  for (const record of Array.isArray(sample) ? sample : sample ? [sample] : []) {
    if (isPlainObject(record)) {
      visit(record, '')
    }
  }
}

/** 收集可繫結欄位：批次合併各份；陣列視為表格（空陣列也列出），列為行內普通欄位的並集 */
export const collectPrintSampleFields = (sample: PrintSampleData | undefined) => {
  const fields = new Set<string>()
  // 用 Map 收集，constructor、toString 這類合法鍵不會取到原型上的屬性
  const tableMap = new Map<string, Set<string>>()
  walkSample(sample, (path, value) => {
    if (!Array.isArray(value)) {
      fields.add(path)
      return
    }
    const columns = tableMap.get(path) || new Set<string>()
    for (const row of value) {
      if (!isPlainObject(row)) {
        continue
      }
      for (const [column, cell] of Object.entries(row)) {
        if (column && !column.includes('.') && !isPlainObject(cell) && !Array.isArray(cell)) {
          columns.add(column)
        }
      }
    }
    tableMap.set(path, columns)
  })
  // 無原型物件：按路徑查列時不會命中原型屬性
  const tables: Record<string, string[]> = Object.create(null)
  tableMap.forEach((columns, path) => (tables[path] = [...columns]))
  return { fields: [...fields].map((value) => ({ label: value, value })), tables }
}

/** 樣例摘要：份數與各明細表行數，供預覽側欄顯示 */
export const summarizePrintSample = (sample: PrintSampleData | undefined) => {
  if (!sample) {
    return ''
  }
  const records = Array.isArray(sample) ? sample : [sample]
  // 無原型字典：按 Object.keys 順序列出明細路徑，原型同名鍵不會誤命中
  const tables: Record<string, true> = Object.create(null)
  walkSample(sample, (path, value) => {
    if (Array.isArray(value)) {
      tables[path] = true
    }
  })
  const detail = Object.keys(tables)
    .map((path) => {
      const keys = path.split('.')
      // 逐份按自有屬性取值，累加陣列行數
      const rows = records.reduce((total, record) => {
        const value = keys.reduce(
          (current: any, key) =>
            current != null && Object.prototype.hasOwnProperty.call(current, key)
              ? current[key]
              : undefined,
          record
        )
        return total + (Array.isArray(value) ? value.length : 0)
      }, 0)
      return `${path} ${rows} 行`
    })
    .join('，')
  return `${records.length} 份${detail ? `；${detail}` : ''}`
}
