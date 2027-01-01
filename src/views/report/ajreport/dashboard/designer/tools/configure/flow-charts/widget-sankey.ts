/**
 * 桑基圖 json：資料為「源節點、目標節點、數值」的行，同一源、目標的多行合併為一條邊（見 flowChartData.ts）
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

export const widgetSankey = {
  code: 'widget-sankey',
  type: 'sankey',
  tabName: '桑基圖',
  label: '桑基圖',
  icon: 'iconzhongzhuan',
  options: {
    setup: [
      {
        type: 'el-input-text',
        label: '圖層名稱',
        name: 'layerName',
        required: false,
        value: '桑基圖'
      },
      { type: 'vue-color', label: '背景顏色', name: 'background', required: false, value: '' },
      [
        {
          name: '節點設定',
          list: [
            {
              type: 'el-select',
              label: '方向',
              name: 'sankeyOrient',
              required: false,
              selectOptions: [
                { code: 'horizontal', name: '橫向' },
                { code: 'vertical', name: '縱向' }
              ],
              value: 'horizontal'
            },
            {
              type: 'el-select',
              label: '對齊',
              name: 'sankeyNodeAlign',
              required: false,
              selectOptions: [
                { code: 'justify', name: '兩端' },
                { code: 'left', name: '起點' },
                { code: 'right', name: '終點' }
              ],
              value: 'justify'
            },
            {
              type: 'el-input-number',
              label: '節點寬度',
              name: 'nodeWidth',
              required: false,
              value: 20
            },
            {
              type: 'el-input-number',
              label: '節點間距',
              name: 'nodeGap',
              required: false,
              value: 8
            }
          ]
        },
        {
          name: '連線設定',
          list: [
            {
              type: 'el-select',
              label: '顏色',
              name: 'sankeyLineColor',
              required: false,
              selectOptions: [
                { code: 'gradient', name: '漸變' },
                { code: 'source', name: '同源節點' },
                { code: 'target', name: '同目標節點' }
              ],
              value: 'gradient'
            },
            { type: 'el-slider', label: '透明度', name: 'lineOpacity', required: false, value: 40 },
            {
              type: 'el-slider',
              label: '彎曲度',
              name: 'lineCurveness',
              required: false,
              value: 50
            }
          ]
        },
        flowTitleGroup('桑基圖'),
        flowLabelGroup(),
        flowTooltipGroup(),
        flowMarginGroup(),
        flowColorGroup()
      ]
    ],
    // 樣例：官網 → 註冊出現兩行，合併為 150
    data: flowDataItems('widget-sankey', 'SANKEY_PROPERTIES', [
      { source: '官網', target: '註冊', value: 120 },
      { source: '廣告', target: '註冊', value: 80 },
      { source: '註冊', target: '下單', value: 90 },
      { source: '註冊', target: '流失', value: 110 },
      { source: '下單', target: '復購', value: 35 },
      { source: '官網', target: '註冊', value: 30 }
    ]),
    position: flowPositionItems(600, 360)
  }
} satisfies WidgetTool
