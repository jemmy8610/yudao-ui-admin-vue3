/**
 * 日曆熱力圖 json：資料為「日期、數值」的行；不存在的日期跳過、閏日保留，無觀測日顯示底色（見 statChartData.ts）
 */
import type { WidgetTool } from '@/views/report/ajreport/dashboard/designer/tools/types'

import {
  flowDataItems,
  flowPositionItems,
  flowTitleGroup,
  flowTooltipGroup
} from '../flow-charts/common'
import { statBaseItems, statMarginGroup } from './common'

/** 樣例：2024 年（閏年）每隔幾天一條觀測，含 2 月 29 日；另有一條不存在的日期（按規則跳過） */
const sampleRows = () => {
  const rows: Record<string, string | number>[] = []
  const start = Date.UTC(2024, 0, 1)
  for (let day = 0; day < 366; day += 3) {
    const date = new Date(start + day * 86400000).toISOString().slice(0, 10)
    rows.push({ date, value: Math.round(50 + 45 * Math.sin(day / 18) + (day % 7) * 3) })
  }
  rows.push({ date: '2024-02-29', value: 99 })
  rows.push({ date: '2023-02-29', value: 10 })
  return rows
}

export const widgetCalendarHeatmap = {
  code: 'widget-calendar-heatmap',
  type: 'statChart',
  tabName: '統計圖',
  label: '日曆熱力圖',
  icon: 'iconrelitu',
  options: {
    setup: [
      ...statBaseItems('日曆熱力圖'),
      [
        {
          name: '日曆設定',
          list: [
            {
              type: 'el-input-text',
              label: '範圍(YYYY或YYYY-MM)',
              name: 'calendarRange',
              required: false,
              placeholder: '留空按資料自動',
              value: ''
            },
            {
              type: 'el-select',
              label: '方向',
              name: 'calendarOrient',
              required: false,
              selectOptions: [
                { code: 'horizontal', name: '橫向' },
                { code: 'vertical', name: '縱向' }
              ],
              value: 'horizontal'
            },
            {
              type: 'el-switch',
              label: '顯示年份',
              name: 'isShowYearLabel',
              required: false,
              value: true
            },
            {
              type: 'vue-color',
              label: '無觀測底色',
              name: 'calendarEmptyColor',
              required: false,
              value: 'rgba(255,255,255,0.06)'
            },
            {
              type: 'vue-color',
              label: '格子邊框',
              name: 'calendarBorderColor',
              required: false,
              value: '#0e1a2b'
            },
            {
              type: 'vue-color',
              label: '月份分隔線',
              name: 'calendarSplitColor',
              required: false,
              value: '#3a4659'
            }
          ]
        },
        {
          name: '色階設定',
          list: [
            {
              type: 'el-switch',
              label: '顯示色階',
              name: 'isShowVisualMap',
              required: false,
              value: true
            },
            {
              type: 'el-input-number',
              label: '最小值',
              name: 'visualMin',
              required: false,
              placeholder: '留空按資料',
              value: null
            },
            {
              type: 'el-input-number',
              label: '最大值',
              name: 'visualMax',
              required: false,
              placeholder: '留空按資料',
              value: null
            },
            {
              type: 'el-switch',
              label: '格內顯示數值',
              name: 'isShowValue',
              required: false,
              value: false
            },
            {
              type: 'vue-color',
              label: '文字顏色',
              name: 'fontColor',
              required: false,
              value: '#c0c4cc'
            },
            {
              type: 'el-input-number',
              label: '文字字號',
              name: 'fontSize',
              required: false,
              value: 10
            }
          ]
        },
        flowTitleGroup('日曆熱力圖'),
        flowTooltipGroup(),
        // 左邊距放得下星期和豎排年份，下邊距放得下色階兩端的數值（40、50 時年份被左邊緣裁掉、數值壓在最後一行格子上）
        statMarginGroup(60, 20, 60, 72),
        {
          name: '色階配色',
          list: [
            {
              type: 'customColor',
              label: '',
              name: 'customColor',
              required: false,
              value: [
                { color: '#0e3a5a' },
                { color: '#0CD2E6' },
                { color: '#FFC722' },
                { color: '#F56C6C' }
              ]
            }
          ]
        }
      ]
    ],
    data: flowDataItems('widget-calendar-heatmap', 'CALENDAR_HEATMAP_PROPERTIES', sampleRows()),
    position: flowPositionItems(900, 260)
  }
} satisfies WidgetTool
