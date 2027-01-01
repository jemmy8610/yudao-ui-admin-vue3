/**
 * K 線圖 json：資料為「日期、開盤、收盤、最低、最高」的行，按用途讀取，缺值的日期留空（見 statChartData.ts）
 */
import type { WidgetTool } from '@/views/report/ajreport/dashboard/designer/tools/types'

import {
  flowDataItems,
  flowPositionItems,
  flowTitleGroup,
  flowTooltipGroup
} from '../flow-charts/common'
import { statAxisGroup, statBaseItems, statMarginGroup } from './common'

export const widgetCandlestick = {
  code: 'widget-candlestick',
  type: 'statChart',
  tabName: '統計圖',
  label: 'K線圖',
  icon: 'iconzhuxiantu',
  options: {
    setup: [
      ...statBaseItems('K線圖'),
      [
        {
          name: 'K線設定',
          list: [
            {
              type: 'vue-color',
              label: '上漲顏色',
              name: 'upColor',
              required: false,
              value: '#F56C6C'
            },
            {
              type: 'vue-color',
              label: '下跌顏色',
              name: 'downColor',
              required: false,
              value: '#2EC7A0'
            },
            {
              type: 'el-input-number',
              label: '最大柱寬',
              name: 'candleMaxWidth',
              required: false,
              value: 24
            }
          ]
        },
        flowTitleGroup('K線圖'),
        statAxisGroup(),
        flowTooltipGroup(),
        statMarginGroup(20, 20, 50, 20)
      ]
    ],
    // 樣例：週三缺最高價，按缺值留空
    data: flowDataItems('widget-candlestick', 'CANDLESTICK_PROPERTIES', [
      { name: '11-24', open: 20, close: 26, low: 18, high: 28 },
      { name: '11-25', open: 26, close: 24, low: 22, high: 29 },
      { name: '11-26', open: 24, close: 30, low: 23 },
      { name: '11-27', open: 30, close: 27, low: 25, high: 33 },
      { name: '11-28', open: 27, close: 35, low: 26, high: 36 },
      { name: '11-29', open: 35, close: 31, low: 29, high: 37 }
    ]),
    position: flowPositionItems(600, 360)
  }
} satisfies WidgetTool
