import type { ColumnFixed, TableColumn } from './types'

// 列設定中不參與顯隱/排序/固定的特殊列（與上游 constants 一致，僅在 Table 內使用）
export const DEFAULT_FILTER_COLUMN = ['expand', 'selection']

// 列的穩定標識（列設定偏好與 ElTableColumn 的 VNode key 共用）：
// 優先顯式 columnKey（區分同 field 的列），其次 field，再次 type，最後 label
export const getColumnKey = (column: TableColumn): string =>
  column.columnKey || column.field || (column.type ? `__type_${column.type}` : column.label || '')

// 統一列固定值：true 與 ElTableColumn 一致視為 left，其餘非 left/right 視為不固定
export const normalizeColumnFixed = (fixed: unknown): ColumnFixed => {
  if (fixed === 'right') return 'right'
  if (fixed === 'left' || fixed === true) return 'left'
  return false
}

export const setIndex = (reserveIndex: boolean, index: number, size: number, current: number) => {
  const newIndex = index + 1
  if (reserveIndex) {
    return size * (current - 1) + newIndex
  } else {
    return newIndex
  }
}
