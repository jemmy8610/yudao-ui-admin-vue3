/**
 * 極座標柱 json：資料為「名稱、數值」的行（見 statChartData.ts 的 buildPolarBarData）
 */
import type { WidgetTool } from '@/views/report/ajreport/dashboard/designer/tools/types'

import {
  flowColorGroup,
  flowDataItems,
  flowPositionItems,
  flowTitleGroup,
  flowTooltipGroup
} from '../flow-charts/common'
import { statBaseItems } from './common'

export const widgetPolarBar = {
  code: 'widget-polar-bar',
  type: 'statChart',
  tabName: '統計圖',
  label: '極座標柱',
  icon: 'iconyibiaopan',
  options: {
    setup: [
      ...statBaseItems('極座標柱'),
      [
        {
          name: '極座標設定',
          list: [
            {
              type: 'el-select',
              label: '方向',
              name: 'polarDirection',
              required: false,
              selectOptions: [
                { code: 'radial', name: '徑向' },
                { code: 'ring', name: '環形' }
              ],
              value: 'radial'
            },
            {
              type: 'el-slider',
              label: '內半徑(%)',
              name: 'polarInnerRadius',
              required: false,
              value: 15
            },
            {
              type: 'el-slider',
              label: '外半徑(%)',
              name: 'polarOuterRadius',
              required: false,
              value: 72
            },
            {
              type: 'el-slider',
              label: '柱寬(%)',
              name: 'polarBarWidth',
              required: false,
              value: 60
            },
            {
              type: 'el-input-number',
              label: '數值上限',
              name: 'polarMax',
              required: false,
              placeholder: '留空按資料',
              value: null
            },
            {
              type: 'el-switch',
              label: '圓角',
              name: 'polarRoundCap',
              required: false,
              value: true
            },
            {
              type: 'el-switch',
              label: '數值刻度',
              name: 'isShowValueAxis',
              required: false,
              value: true
            }
          ]
        },
        {
          name: '標籤設定',
          list: [
            {
              type: 'el-switch',
              label: '顯示數值',
              name: 'isShowValue',
              required: false,
              value: false
            },
            {
              type: 'vue-color',
              label: '字型顏色',
              name: 'fontColor',
              required: false,
              value: '#fff'
            },
            {
              type: 'el-input-number',
              label: '字型字號',
              name: 'fontSize',
              required: false,
              value: 12
            }
          ]
        },
        {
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
            {
              type: 'el-switch',
              label: '分隔線',
              name: 'isShowSplitLine',
              required: false,
              value: true
            },
            {
              type: 'vue-color',
              label: '分隔線顏色',
              name: 'splitLineColor',
              required: false,
              value: 'rgba(255,255,255,0.12)'
            }
          ]
        },
        flowTitleGroup('極座標柱'),
        flowTooltipGroup(),
        flowColorGroup()
      ]
    ],
    // 樣例：杭州缺數值，保留扇區
    data: flowDataItems('widget-polar-bar', 'POLAR_BAR_PROPERTIES', [
      { name: '北京', value: 92 },
      { name: '上海', value: 85 },
      { name: '廣州', value: 76 },
      { name: '深圳', value: 88 },
      { name: '杭州', value: '' },
      { name: '成都', value: 64 }
    ]),
    position: flowPositionItems(480, 420)
  }
} satisfies WidgetTool
