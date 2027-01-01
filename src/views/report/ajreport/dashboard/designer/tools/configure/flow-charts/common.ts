/**
 * 桑基圖、矩形樹圖共用的配置分組：標題、標籤、提示語、配色、邊距、資料、座標。
 * 配置項的 name 與其他圖表元件同名（text、isShowTitle、fontSize、isShowTooltip、customColor 等），面板控制元件沿用 DynamicForm
 */
import type {
  WidgetOptionGroup,
  WidgetOptionItem
} from '@/views/report/ajreport/dashboard/designer/tools/types'

/** 標題設定 */
export const flowTitleGroup = (text: string): WidgetOptionGroup => ({
  name: '標題設定',
  list: [
    { type: 'el-switch', label: '標題顯示', name: 'isShowTitle', required: false, value: true },
    { type: 'el-input-text', label: '標題名', name: 'text', required: false, value: text },
    { type: 'vue-color', label: '字型顏色', name: 'textColor', required: false, value: '#FFD700' },
    {
      type: 'el-input-number',
      label: '字型字號',
      name: 'textFontSize',
      required: false,
      value: 20
    },
    {
      type: 'el-select',
      label: '左右位置',
      name: 'titleLeft',
      required: false,
      selectOptions: [
        { code: 'center', name: '居中' },
        { code: 'left', name: '左對齊' },
        { code: 'right', name: '右對齊' }
      ],
      value: 'center'
    },
    { type: 'el-slider', label: '上下間距', name: 'titleTop', required: false, value: 2 }
  ]
})

/** 標籤（節點、矩形上的名稱） */
export const flowLabelGroup = (): WidgetOptionGroup => ({
  name: '標籤設定',
  list: [
    { type: 'el-switch', label: '顯示', name: 'isShow', required: false, value: true },
    { type: 'el-switch', label: '顯示數值', name: 'isShowValue', required: false, value: false },
    { type: 'vue-color', label: '字型顏色', name: 'fontColor', required: false, value: '#fff' },
    { type: 'el-input-number', label: '字型字號', name: 'fontSize', required: false, value: 12 }
  ]
})

/** 提示語設定 */
export const flowTooltipGroup = (): WidgetOptionGroup => ({
  name: '提示語設定',
  list: [
    { type: 'el-switch', label: '顯示', name: 'isShowTooltip', required: false, value: true },
    {
      type: 'vue-color',
      label: '背景顏色',
      name: 'tooltipBackgroundColor',
      required: false,
      value: '#333'
    },
    { type: 'vue-color', label: '字型顏色', name: 'tooltipColor', required: false, value: '#fff' },
    {
      type: 'el-input-number',
      label: '字型字號',
      name: 'tooltipFontSize',
      required: false,
      value: 12
    }
  ]
})

/** 邊距設定（px）：圖表主體到元件邊緣的距離 */
export const flowMarginGroup = (): WidgetOptionGroup => ({
  name: '邊距設定',
  list: [
    { type: 'el-input-number', label: '左邊距', name: 'marginLeft', required: false, value: 20 },
    { type: 'el-input-number', label: '右邊距', name: 'marginRight', required: false, value: 60 },
    { type: 'el-input-number', label: '上邊距', name: 'marginTop', required: false, value: 50 },
    { type: 'el-input-number', label: '下邊距', name: 'marginBottom', required: false, value: 20 }
  ]
})

/** 自定義配色 */
export const flowColorGroup = (): WidgetOptionGroup => ({
  name: '自定義配色',
  list: [
    {
      type: 'customColor',
      label: '',
      name: 'customColor',
      required: false,
      value: [
        { color: '#0CD2E6' },
        { color: '#00BFA5' },
        { color: '#FFC722' },
        { color: '#886EFF' },
        { color: '#008DEC' }
      ]
    }
  ]
})

/** 資料：靜態資料（staticData）或資料集（dynamicData，按 dictKey 選欄位用途） */
export const flowDataItems = (
  chartType: string,
  dictKey: string,
  staticData: Record<string, string | number>[]
): WidgetOptionItem[] => [
  {
    type: 'el-radio-group',
    label: '資料型別',
    name: 'dataType',
    require: false,
    placeholder: '',
    selectValue: true,
    selectOptions: [
      { code: 'staticData', name: '靜態資料' },
      { code: 'dynamicData', name: '動態資料' }
    ],
    value: 'staticData'
  },
  {
    type: 'el-input-number',
    label: '重新整理時間(毫秒)',
    name: 'refreshTime',
    relactiveDom: 'dataType',
    relactiveDomValue: 'dynamicData',
    value: 600000
  },
  {
    type: 'el-button',
    label: '靜態資料',
    name: 'staticData',
    required: false,
    placeholder: '',
    relactiveDom: 'dataType',
    relactiveDomValue: 'staticData',
    value: staticData
  },
  {
    type: 'dycustComponents',
    label: '',
    name: 'dynamicData',
    required: false,
    placeholder: '',
    relactiveDom: 'dataType',
    relactiveDomValue: 'dynamicData',
    chartType,
    dictKey,
    value: ''
  }
]

/** 座標 */
export const flowPositionItems = (width: number, height: number): WidgetOptionItem[] => [
  { type: 'el-input-number', label: '左邊距', name: 'left', required: false, value: 0 },
  { type: 'el-input-number', label: '上邊距', name: 'top', required: false, value: 0 },
  {
    type: 'el-input-number',
    label: '寬度',
    name: 'width',
    required: false,
    placeholder: '該容器在1920px大屏中的寬度',
    value: width
  },
  {
    type: 'el-input-number',
    label: '高度',
    name: 'height',
    required: false,
    placeholder: '該容器在1080px大屏中的高度',
    value: height
  }
]
