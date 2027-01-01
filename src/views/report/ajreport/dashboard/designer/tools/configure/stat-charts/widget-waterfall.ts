/**
 * 瀑布圖 json：資料為「名稱、數值、型別（可選）」的行，首行為期初、其餘為增減，型別為合計、期末等的行畫累計（見 statChartData.ts）
 */
import type { WidgetTool } from '@/views/report/ajreport/dashboard/designer/tools/types'

import {
  flowDataItems,
  flowLabelGroup,
  flowPositionItems,
  flowTitleGroup,
  flowTooltipGroup
} from '../flow-charts/common'
import { statAxisGroup, statBaseItems, statMarginGroup } from './common'

export const widgetWaterfall = {
  code: 'widget-waterfall',
  type: 'statChart',
  tabName: '統計圖',
  label: '瀑布圖',
  icon: 'iconzhuzhuangtu',
  options: {
    setup: [
      ...statBaseItems('瀑布圖'),
      [
        {
          name: '瀑布設定',
          list: [
            {
              type: 'el-switch',
              label: '首行為期初',
              name: 'waterfallFirstAsStart',
              required: false,
              value: true
            },
            {
              type: 'el-switch',
              label: '自動追加期末',
              name: 'waterfallAppendTotal',
              required: false,
              value: true
            },
            {
              type: 'el-input-text',
              label: '期末名稱',
              name: 'waterfallTotalName',
              required: false,
              value: '期末'
            },
            {
              type: 'vue-color',
              label: '增加顏色',
              name: 'increaseColor',
              required: false,
              value: '#36CBCB'
            },
            {
              type: 'vue-color',
              label: '減少顏色',
              name: 'decreaseColor',
              required: false,
              value: '#F56C6C'
            },
            {
              type: 'vue-color',
              label: '期初/合計顏色',
              name: 'totalColor',
              required: false,
              value: '#409EFF'
            },
            {
              type: 'el-slider',
              label: '柱寬(%)',
              name: 'waterfallBarWidth',
              required: false,
              value: 50
            }
          ]
        },
        flowTitleGroup('瀑布圖'),
        flowLabelGroup(),
        statAxisGroup(),
        flowTooltipGroup(),
        statMarginGroup(20, 20, 50, 20)
      ]
    ],
    // 樣例：期初 120，增 80、減 50、增 30、減 40，自動追加期末 140
    data: flowDataItems('widget-waterfall', 'WATERFALL_PROPERTIES', [
      { name: '期初餘額', value: 120 },
      { name: '銷售收入', value: 80 },
      { name: '採購支出', value: -50 },
      { name: '其他收入', value: 30 },
      { name: '運營支出', value: -40 }
    ]),
    position: flowPositionItems(600, 360)
  }
} satisfies WidgetTool
