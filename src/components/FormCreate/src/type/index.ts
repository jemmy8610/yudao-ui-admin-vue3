// 左側拖拽按鈕
export interface MenuItem {
  label: string
  name: string
  icon: string
}

// 左側拖拽按鈕分類
export interface Menu {
  title: string
  name: string
  list: MenuItem[]
}

// 通用下拉元件 Props 型別
export interface ApiSelectProps {
  name: string // 元件名稱
  labelField?: string // 選項標籤
  valueField?: string // 選項的值
  url?: string // url 介面
  isDict?: boolean // 是否字典選擇器
}

// 選擇元件規則配置型別
export interface SelectRuleOption {
  label: string // label 名稱
  name: string // 元件名稱
  icon: string // 元件圖示
  props?: any[] // 元件規則
  event?: any[] // 事件配置
}
