import type { VNodeChild } from 'vue'

export interface DescriptionsSchema {
  span?: number // 佔多少分
  field: string // 欄位名
  label?: string // label名
  mappedField?: string // 欄位對映
  width?: string | number
  minWidth?: string | number
  align?: 'left' | 'center' | 'right'
  labelAlign?: 'left' | 'center' | 'right'
  className?: string
  labelClassName?: string
  dateFormat?: string // add by 星語：支援時間的格式化
  dictType?: string // add by 星語：支援 dict 字典資料
  // 渲染函式：default 引數為整條 data，label 引數為目前 schema 項；同名範本插槽優先
  slots?: {
    default?: (...args: any[]) => VNodeChild
    label?: (...args: any[]) => VNodeChild
  }
}
