/**
 * 平行座標 json：每行一條折線，name 為名稱，其餘鍵各是一根座標軸（見 statChartData.ts 的 buildParallelData）
 */
import type { WidgetTool } from '@/views/report/ajreport/dashboard/designer/tools/types'

import {
  flowColorGroup,
  flowDataItems,
  flowPositionItems,
  flowTitleGroup,
  flowTooltipGroup
} from '../flow-charts/common'
import { statBaseItems, statLegendItem, statMarginGroup } from './common'

export const widgetParallel = {
  code: 'widget-parallel',
  type: 'statChart',
  tabName: '統計圖',
  label: '平行座標',
  icon: 'iconzhexian',
  options: {
    setup: [
      ...statBaseItems('平行座標'),
      [
        {
          name: '折線設定',
          list: [
            {
              type: 'el-input-number',
              label: '線寬',
              name: 'parallelLineWidth',
              required: false,
              value: 2
            },
            { type: 'el-slider', label: '透明度', name: 'lineOpacity', required: false, value: 85 },
            {
              type: 'el-switch',
              label: '平滑',
              name: 'parallelSmooth',
              required: false,
              value: false
            },
            statLegendItem()
          ]
        },
        {
          name: '座標軸設定',
          list: [
            {
              type: 'vue-color',
              label: '軸名顏色',
              name: 'fontColor',
              required: false,
              value: '#fff'
            },
            {
              type: 'el-input-number',
              label: '軸名字號',
              name: 'fontSize',
              required: false,
              value: 12
            },
            {
              type: 'vue-color',
              label: '刻度顏色',
              name: 'axisLabelColor',
              required: false,
              value: '#c0c4cc'
            },
            {
              type: 'el-input-number',
              label: '刻度字號',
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
            }
          ]
        },
        flowTitleGroup('平行座標'),
        flowTooltipGroup(),
        // 上邊距放得下標題和軸名：軸名在座標軸頂端之上，60 時居中的標題壓在中間那根軸的軸名上
        statMarginGroup(50, 50, 84, 40),
        flowColorGroup()
      ]
    ],
    // 樣例：「等級」為分類軸；產品 C 缺成本，在該軸斷開
    data: flowDataItems('widget-parallel', 'PARALLEL_PROPERTIES', [
      { name: '產品A', 質量: 95, 效能: 82, 體驗: 71, 成本: 88, 等級: '高' },
      { name: '產品B', 質量: 78, 效能: 90, 體驗: 85, 成本: 70, 等級: '中' },
      { name: '產品C', 質量: 65, 效能: 72, 體驗: 93, 等級: '中' },
      { name: '產品D', 質量: 88, 效能: 68, 體驗: 76, 成本: 95, 等級: '低' }
    ]),
    position: flowPositionItems(640, 360)
  }
} satisfies WidgetTool
