/**
 * 關係圖 json：資料為「源節點、目標節點、權重、分類」的行，目標為空的行是孤立節點（見 statChartData.ts 的 buildGraphData）
 */
import type { WidgetTool } from '@/views/report/ajreport/dashboard/designer/tools/types'

import {
  flowColorGroup,
  flowDataItems,
  flowLabelGroup,
  flowPositionItems,
  flowTitleGroup,
  flowTooltipGroup
} from '../flow-charts/common'
import { statBaseItems, statLegendItem, statMarginGroup } from './common'

export const widgetGraph = {
  code: 'widget-graph',
  type: 'statChart',
  tabName: '統計圖',
  label: '關係圖',
  icon: 'iconAPIwangguan',
  options: {
    setup: [
      ...statBaseItems('關係圖'),
      [
        {
          name: '佈局設定',
          list: [
            {
              type: 'el-select',
              label: '佈局',
              name: 'graphLayout',
              required: false,
              selectOptions: [
                { code: 'force', name: '力導向' },
                { code: 'circular', name: '環形' }
              ],
              value: 'force'
            },
            {
              type: 'el-switch',
              label: '縮放平移',
              name: 'graphRoam',
              required: false,
              value: true
            },
            {
              type: 'el-switch',
              label: '有向箭頭',
              name: 'graphDirected',
              required: false,
              value: true
            },
            {
              type: 'el-input-number',
              label: '節點最小尺寸',
              name: 'nodeSizeMin',
              required: false,
              value: 16
            },
            {
              type: 'el-input-number',
              label: '節點最大尺寸',
              name: 'nodeSizeMax',
              required: false,
              value: 48
            },
            {
              type: 'el-input-number',
              label: '斥力',
              name: 'graphRepulsion',
              required: false,
              placeholder: '按 600×400 計，隨元件尺寸縮放',
              value: 400
            },
            {
              type: 'el-input-number',
              label: '邊長',
              name: 'graphEdgeLength',
              required: false,
              placeholder: '按 600×400 計，隨元件尺寸縮放',
              value: 110
            },
            statLegendItem()
          ]
        },
        {
          name: '連線設定',
          list: [
            {
              type: 'el-select',
              label: '顏色',
              name: 'graphLineColor',
              required: false,
              selectOptions: [
                { code: 'source', name: '同源節點' },
                { code: 'target', name: '同目標節點' },
                { code: '#7f8c9d', name: '灰色' }
              ],
              value: 'source'
            },
            { type: 'el-slider', label: '透明度', name: 'lineOpacity', required: false, value: 50 },
            {
              type: 'el-slider',
              label: '彎曲度',
              name: 'lineCurveness',
              required: false,
              value: 10
            }
          ]
        },
        flowTitleGroup('關係圖'),
        flowLabelGroup(),
        flowTooltipGroup(),
        statMarginGroup(30, 30, 50, 40),
        flowColorGroup()
      ]
    ],
    // 樣例：裝置依賴，備份機為孤立節點
    data: flowDataItems('widget-graph', 'GRAPH_PROPERTIES', [
      { source: '閘道器', target: '應用服務', value: 120, category: '接入層' },
      { source: '應用服務', target: '資料庫', value: 80, category: '服務層' },
      { source: '應用服務', target: '快取', value: 60 },
      { source: '應用服務', target: '訊息佇列', value: 40 },
      { source: '訊息佇列', target: '日誌中心', value: 30, category: '服務層' },
      { source: '資料庫', category: '儲存層' },
      { source: '備份機', category: '儲存層' }
    ]),
    position: flowPositionItems(600, 400)
  }
} satisfies WidgetTool
