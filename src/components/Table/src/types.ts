import type { ComponentSize } from 'element-plus'
import type { CSSProperties, VNodeChild } from 'vue'

// 注意：本檔案是 Table 型別的唯一定義處，外部請透過公共入口 @/components/Table 以 import type 匯入

/** 列固定方式：false 表示不固定 */
export type ColumnFixed = false | 'left' | 'right'

export interface TableColumn {
  field: string
  label?: string
  type?: string
  /**
   * 是否隱藏
   */
  hidden?: boolean
  children?: TableColumn[]
  slots?: {
    default?: (...args: any[]) => VNodeChild
    header?: (...args: any[]) => VNodeChild
  }
  index?: number | ((index: number) => number)
  columnKey?: string
  width?: string | number
  minWidth?: string | number
  // true 與 ElTableColumn 一致，等同於 left
  fixed?: boolean | 'left' | 'right'
  renderHeader?: (...args: any[]) => VNodeChild
  sortMethod?: (...args: any[]) => number
  sortBy?: string | string[] | ((...args: any[]) => string | string[])
  sortOrders?: (string | null)[]
  resizable?: boolean
  formatter?: (...args: any[]) => any
  /**
   * 字典型別：未配置 slots / formatter 時，使用 DictTag 渲染單元格，例如 DICT_TYPE.COMMON_STATUS
   */
  dictType?: string
  /**
   * 字典值型別（相容原 CrudSchema 的配置）：DictTag 按字串比較字典值，表格渲染不依賴該值
   */
  dictClass?: 'string' | 'number' | 'boolean'
  showOverflowTooltip?: boolean
  align?: 'left' | 'center' | 'right'
  headerAlign?: 'left' | 'center' | 'right'
  className?: string
  labelClassName?: string
  selectable?: (...args: any[]) => boolean
  reserveSelection?: boolean
  filters?: Array<{ text: string; value: string }>
  filterPlacement?: string
  filterMultiple?: boolean
  filterMethod?: (...args: any[]) => boolean
  filteredValue?: string[]
  [key: string]: any
}

export interface TableSlotDefault {
  row: Recordable
  column: TableColumn
  $index: number
  [key: string]: any
}

export interface Pagination {
  small?: boolean
  background?: boolean
  pageSize?: number
  defaultPageSize?: number
  total?: number
  pageCount?: number
  pagerCount?: number
  currentPage?: number
  defaultCurrentPage?: number
  layout?: string
  pageSizes?: number[]
  popperClass?: string
  prevText?: string
  nextText?: string
  disabled?: boolean
  hideOnSinglePage?: boolean
}

export interface TableSetProps {
  field: string
  path: string
  value: any
}

// 芋道原有名稱
export type TableSetPropsType = TableSetProps

// 列設定中使用者確認的偏好（按順序），只疊加在渲染列上，不寫回源列
export interface ColumnPreference {
  key: string
  hidden: boolean
  fixed: ColumnFixed
}

export type TableProps = {
  pageSize?: number
  currentPage?: number
  // 是否多選
  selection?: boolean
  // 是否展開行
  expand?: boolean
  // 是否展示表格的工具列
  showAction?: boolean
  // 是否所有的超出隱藏，優先順序低於schema中的showOverflowTooltip,
  showOverflowTooltip?: boolean
  // 表頭
  columns?: TableColumn[]
  // 列設定“還原”使用的預設列
  defaultColumns?: TableColumn[]
  // 是否展示分頁
  pagination?: Pagination | undefined
  // 僅對 type=selection 的列有效，型別為 Boolean，為 true 則會在資料更新之後保留之前選中的資料（需指定 row-key）
  reserveSelection?: boolean
  // 載入狀態
  loading?: boolean
  // 是否疊加索引
  reserveIndex?: boolean
  // 對齊方式
  align?: 'left' | 'center' | 'right'
  // 表頭對齊方式
  headerAlign?: 'left' | 'center' | 'right'
  data?: Recordable
  // 圖片、影片自動預覽欄位陣列
  imagePreview?: string[]
  videoPreview?: string[]
  size?: ComponentSize
  rowKey?: string | ((row: Recordable) => string | number)
  // 自定義內容（卡片模式）
  customContent?: boolean
  cardBodyStyle?: CSSProperties
  cardBodyClass?: string
  cardWrapStyle?: CSSProperties
  cardWrapClass?: string
} & Recordable
