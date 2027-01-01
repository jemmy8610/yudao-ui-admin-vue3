// 元件配置 schema 的型別：configure 下的元件定義與大屏根配置共用，只在設計器側使用（工具欄、配置面板、載入時回填預設值）。
// 欄位按現有配置的真實形狀收窄；require、relactiveDom 等拼寫已寫進儲存的大屏資料，不能改。

/** 下拉、單選的選項；code 多數是字串，少數是數字 */
export interface WidgetSelectOption {
  code: string | number
  name: string
}

/** 配置項的值：基本型別，或顏色表、表格列、演示資料等「欄位 -> 字串 / 數字」的物件陣列 */
export type WidgetOptionValue = string | number | boolean | null | Record<string, string | number>[]

/** 配置面板的一項，按 type 渲染對應控制元件 */
export interface WidgetOptionItem {
  type: string
  label: string
  name: string
  required?: boolean
  require?: boolean // 拼寫固定（已儲存的資料），與 required 二選一
  placeholder?: string | number // widget-bar-stack-more-show 的 fontDataName 寫成了數字 0
  value?: WidgetOptionValue // widget-image 的背景顏色沒有預設值；widget-scale-vertical 的動態資料預設為 null
  selectOptions?: WidgetSelectOption[] | '' // widget-gauge 的起止角度寫成了空串
  // 以下只出現在 data 區：資料來源切換、動態資料集
  selectValue?: boolean
  relactiveDom?: string // 拼寫固定：按哪個配置項的值顯示
  relactiveDomValue?: string
  chartType?: string
  dictKey?: string
  options?: { step?: number; min?: number; max?: number; showStops?: boolean; precision?: number } // 滑塊（step、min、max、showStops）或數字框（min、max、precision 小數位數）的引數；大屏根配置的重新整理間隔用數字框的 min、max
}

/** setup 裡的摺疊分組 */
export interface WidgetOptionGroup {
  name: string
  list: WidgetOptionItem[]
}

/** 一個元件的工具欄與配置定義（configure 下每個檔案匯出一份） */
export interface WidgetTool {
  code: string // 與渲染登錄檔和儲存資料裡的 type 對應
  type: string // 工具欄分組
  tabName: string
  label: string
  icon: string
  options: {
    setup: (WidgetOptionItem | WidgetOptionGroup[])[] // 配置項與摺疊分組可以交替出現
    data?: WidgetOptionItem[] // widget-input 沒有 data 區
    position: WidgetOptionItem[]
    methods?: unknown[] // widget-barchart、widget-scatter 保留的空陣列
  }
  widgetId?: string // 工具欄分組時寫入的空串
}

/** 大屏根配置：沒有工具欄分組 */
export interface ScreenConfig {
  code: string
  type: string
  label: string
  icon: string
  options: {
    setup: WidgetOptionItem[]
    data: WidgetOptionItem[]
    position: WidgetOptionItem[]
  }
}
