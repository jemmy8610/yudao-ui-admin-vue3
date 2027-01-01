import { JSONEditorOptions, JSONEditorMode } from 'jsoneditor'

export interface JsonEditorProps {
  /**
   * JSON資料，支援雙向繫結
   */
  modelValue: any

  /**
   * 編輯器模式
   * @default 'tree'
   */
  mode?: JSONEditorMode

  /**
   * 編輯器高度
   * @default '400px'
   */
  height?: string

  /**
   * 是否顯示模式選擇下拉選單
   * @default false
   */
  showModeSelection?: boolean

  /**
   * 是否顯示導航欄
   * @default false
   */
  showNavigationBar?: boolean

  /**
   * 是否顯示狀態列
   * @default true
   */
  showStatusBar?: boolean

  /**
   * 是否顯示主選單欄
   * @default true
   */
  showMainMenuBar?: boolean

  /**
   * JSONEditor配置選項
   * @see https://github.com/josdejong/jsoneditor/blob/develop/docs/api.md
   */
  options?: Partial<JSONEditorOptions>
}

/**
 * JsonEditor元件觸發的事件
 */
export interface JsonEditorEmits {
  /**
   * 資料更新時觸發
   */
  (e: 'update:modelValue', value: any): void

  /**
   * 資料變化時觸發
   */
  (e: 'change', value: any): void

  /**
   * 驗證錯誤時觸發
   */
  (e: 'error', errors: any): void
}

/**
 * JsonEditor元件暴露的方法
 */
export interface JsonEditorExpose {
  /**
   * 取得原始的JSONEditor例項
   */
  getEditor: () => any
}
