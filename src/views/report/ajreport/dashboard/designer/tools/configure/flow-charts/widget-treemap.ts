/**
 * 矩形樹圖 json：資料為「路徑、數值」的行，路徑用 / 分隔各級，同一路徑相加、父級為子級之和（見 flowChartData.ts）
 */
import type { WidgetTool } from '@/views/report/ajreport/dashboard/designer/tools/types'

import {
  flowColorGroup,
  flowDataItems,
  flowLabelGroup,
  flowMarginGroup,
  flowPositionItems,
  flowTitleGroup,
  flowTooltipGroup
} from './common'

export const widgetTreemap = {
  code: 'widget-treemap',
  type: 'treemap',
  tabName: '層級圖',
  label: '矩形樹圖',
  icon: 'icon511tongji_shutu',
  options: {
    setup: [
      {
        type: 'el-input-text',
        label: '圖層名稱',
        name: 'layerName',
        required: false,
        value: '矩形樹圖'
      },
      { type: 'vue-color', label: '背景顏色', name: 'background', required: false, value: '' },
      [
        {
          name: '矩形設定',
          list: [
            {
              type: 'el-select',
              label: '排序',
              name: 'treemapSort',
              required: false,
              selectOptions: [
                { code: 'desc', name: '數值降序' },
                { code: 'asc', name: '數值升序' },
                { code: 'none', name: '資料順序' }
              ],
              value: 'desc'
            },
            {
              // 開啟後點選矩形放大到該節點，並顯示麵包屑用於返回上級；預設關閉
              type: 'el-switch',
              label: '點選下鑽',
              name: 'treemapDrill',
              required: false,
              value: false
            },
            {
              type: 'vue-color',
              label: '邊框顏色',
              name: 'treemapBorderColor',
              required: false,
              value: '#0e1a2b'
            },
            {
              type: 'el-input-number',
              label: '間隔',
              name: 'treemapGapWidth',
              required: false,
              value: 1
            }
          ]
        },
        flowTitleGroup('矩形樹圖'),
        flowLabelGroup(),
        flowTooltipGroup(),
        flowMarginGroup(),
        flowColorGroup()
      ]
    ],
    // 樣例：華南/廣東/深圳 出現兩行，合併為 340
    data: flowDataItems('widget-treemap', 'TREEMAP_PROPERTIES', [
      { path: '華東/上海', value: 320 },
      { path: '華東/江蘇/南京', value: 150 },
      { path: '華東/江蘇/蘇州', value: 210 },
      { path: '華南/廣東/廣州', value: 260 },
      { path: '華南/廣東/深圳', value: 300 },
      { path: '華北/北京', value: 280 },
      { path: '華南/廣東/深圳', value: 40 }
    ]),
    position: flowPositionItems(600, 360)
  }
} satisfies WidgetTool
