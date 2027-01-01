/**
 * 箱線圖 json：資料為「分類 + 樣本值」或「分類 + 最小、Q1、中位、Q3、最大」的行（見 statChartData.ts 的 buildBoxplotData）
 */
import type { WidgetTool } from '@/views/report/ajreport/dashboard/designer/tools/types'

import {
  flowColorGroup,
  flowDataItems,
  flowPositionItems,
  flowTitleGroup,
  flowTooltipGroup
} from '../flow-charts/common'
import { statAxisGroup, statBaseItems, statMarginGroup } from './common'

export const widgetBoxplot = {
  code: 'widget-boxplot',
  type: 'statChart',
  tabName: '統計圖',
  label: '箱線圖',
  icon: 'iconduidietu',
  options: {
    setup: [
      ...statBaseItems('箱線圖'),
      [
        {
          name: '箱體設定',
          list: [
            { type: 'el-slider', label: '箱寬(%)', name: 'boxWidth', required: false, value: 40 },
            {
              type: 'vue-color',
              label: '填充顏色',
              name: 'boxFillColor',
              required: false,
              value: 'rgba(12,210,230,0.25)'
            },
            {
              type: 'el-switch',
              label: '顯示離群點',
              name: 'isShowOutlier',
              required: false,
              value: true
            },
            {
              type: 'vue-color',
              label: '離群點顏色',
              name: 'outlierColor',
              required: false,
              value: '#FFC722'
            }
          ]
        },
        flowTitleGroup('箱線圖'),
        statAxisGroup(),
        flowTooltipGroup(),
        statMarginGroup(20, 20, 50, 20),
        flowColorGroup()
      ]
    ],
    // 樣例：A、B 按樣本計算（A 含離群點 95），C 為已算好的五值
    data: flowDataItems('widget-boxplot', 'BOXPLOT_PROPERTIES', [
      { name: '一車間', value: 32 },
      { name: '一車間', value: 38 },
      { name: '一車間', value: 41 },
      { name: '一車間', value: 45 },
      { name: '一車間', value: 52 },
      { name: '一車間', value: 95 },
      { name: '二車間', value: 22 },
      { name: '二車間', value: 30 },
      { name: '二車間', value: 36 },
      { name: '二車間', value: 44 },
      { name: '二車間', value: 61 },
      { name: '三車間', min: 18, q1: 28, median: 40, q3: 52, max: 66 }
    ]),
    position: flowPositionItems(600, 360)
  }
} satisfies WidgetTool
