/**
 * 統計圖族（瀑布、關係、箱線、K 線、日曆熱力、平行座標、主題河流、極座標柱）共用的配置分組。
 * 標題、標籤、提示語、配色、資料、座標沿用桑基圖的 flowCharts/common.ts；這裡補邊距（預設值按圖型給）和座標軸分組。
 * 渲染側對應 components/widgets/stat/statOptions.ts
 */
import type {
  WidgetOptionGroup,
  WidgetOptionItem
} from '@/views/report/ajreport/dashboard/designer/tools/types'

/** 邊距設定（px）：圖表主體到元件邊緣的距離；各圖型的預設值不同 */
export const statMarginGroup = (
  left: number,
  right: number,
  top: number,
  bottom: number
): WidgetOptionGroup => ({
  name: '邊距設定',
  list: [
    { type: 'el-input-number', label: '左邊距', name: 'marginLeft', required: false, value: left },
    {
      type: 'el-input-number',
      label: '右邊距',
      name: 'marginRight',
      required: false,
      value: right
    },
    { type: 'el-input-number', label: '上邊距', name: 'marginTop', required: false, value: top },
    {
      type: 'el-input-number',
      label: '下邊距',
      name: 'marginBottom',
      required: false,
      value: bottom
    }
  ]
})

/** 座標軸：文字顏色、字號、軸線顏色、分隔線 */
export const statAxisGroup = (): WidgetOptionGroup => ({
  name: '座標軸設定',
  list: [
    {
      type: 'vue-color',
      label: '文字顏色',
      name: 'axisLabelColor',
      required: false,
      value: '#c0c4cc'
    },
    {
      type: 'el-input-number',
      label: '文字字號',
      name: 'axisFontSize',
      required: false,
      value: 12
    },
    {
      type: 'vue-color',
      label: '軸線顏色',
      name: 'axisLineColor',
      required: false,
      value: '#5b6b7f'
    },
    { type: 'el-switch', label: '分隔線', name: 'isShowSplitLine', required: false, value: true },
    {
      type: 'vue-color',
      label: '分隔線顏色',
      name: 'splitLineColor',
      required: false,
      value: 'rgba(255,255,255,0.12)'
    }
  ]
})

/** 圖例開關 */
export const statLegendItem = (value = true): WidgetOptionItem => ({
  type: 'el-switch',
  label: '顯示圖例',
  name: 'isShowLegend',
  required: false,
  value
})

/** 圖層名稱、背景顏色：每個元件 setup 的前兩項 */
export const statBaseItems = (layerName: string): WidgetOptionItem[] => [
  {
    type: 'el-input-text',
    label: '圖層名稱',
    name: 'layerName',
    required: false,
    value: layerName
  },
  { type: 'vue-color', label: '背景顏色', name: 'background', required: false, value: '' }
]
