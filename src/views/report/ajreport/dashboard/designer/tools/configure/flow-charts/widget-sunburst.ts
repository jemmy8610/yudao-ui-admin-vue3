/**
 * 旭日圖 json：與矩形樹圖同為「路徑、數值」的行，路徑用 / 分隔各級，整形複用 buildTreemapData（見 flowChartData.ts）
 */
import type { WidgetTool } from '@/views/report/ajreport/dashboard/designer/tools/types'

import {
  flowColorGroup,
  flowDataItems,
  flowLabelGroup,
  flowPositionItems,
  flowTitleGroup,
  flowTooltipGroup
} from './common'

export const widgetSunburst = {
  code: 'widget-sunburst',
  type: 'treemap',
  tabName: '層級圖',
  label: '旭日圖',
  icon: 'iconicon_tubiao_bingtu',
  options: {
    setup: [
      {
        type: 'el-input-text',
        label: '圖層名稱',
        name: 'layerName',
        required: false,
        value: '旭日圖'
      },
      { type: 'vue-color', label: '背景顏色', name: 'background', required: false, value: '' },
      [
        {
          name: '扇區設定',
          list: [
            {
              type: 'el-select',
              label: '排序',
              name: 'sunburstSort',
              required: false,
              selectOptions: [
                { code: 'desc', name: '數值降序' },
                { code: 'asc', name: '數值升序' },
                { code: 'none', name: '資料順序' }
              ],
              value: 'desc'
            },
            {
              type: 'el-switch',
              label: '點選下鑽',
              name: 'sunburstDrill',
              required: false,
              value: false
            },
            {
              type: 'el-slider',
              label: '內半徑(%)',
              name: 'sunburstInnerRadius',
              required: false,
              value: 12
            },
            {
              type: 'el-slider',
              label: '外半徑(%)',
              name: 'sunburstOuterRadius',
              required: false,
              value: 88
            },
            {
              type: 'vue-color',
              label: '邊框顏色',
              name: 'sunburstBorderColor',
              required: false,
              value: '#0e1a2b'
            },
            {
              type: 'el-input-number',
              label: '邊框寬度',
              name: 'sunburstBorderWidth',
              required: false,
              value: 1
            }
          ]
        },
        flowTitleGroup('旭日圖'),
        flowLabelGroup(),
        flowTooltipGroup(),
        flowColorGroup()
      ]
    ],
    // 樣例：兩級組織；「華北/天津」數值為 0（空分支，扇區角度為 0）
    data: flowDataItems('widget-sunburst', 'TREEMAP_PROPERTIES', [
      { path: '華東/上海', value: 320 },
      { path: '華東/江蘇', value: 360 },
      { path: '華南/廣東', value: 560 },
      { path: '華南/福建', value: 140 },
      { path: '華北/北京', value: 280 },
      { path: '華北/天津', value: 0 }
    ]),
    position: flowPositionItems(420, 420)
  }
} satisfies WidgetTool
