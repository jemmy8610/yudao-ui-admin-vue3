/*
 * @Descripttion: 時間控制元件json
 * @version:
 * @Author: qianlishi
 * @Date: 2021-08-29 07:05:52
 * @LastEditors: qianlishi qianlishi@anji-plus.com
 * @LastEditTime: 2023-01-11 13:18:54
 */
import type { WidgetTool } from '@/views/report/ajreport/dashboard/designer/tools/types'
export const widgetTime = {
  code: 'widget-time',
  type: 'text',
  tabName: '文字欄',
  label: '當前時間',
  icon: 'iconshijian',
  options: {
    // 配置
    setup: [
      {
        type: 'el-input-text',
        label: '圖層名稱',
        name: 'layerName',
        required: false,
        placeholder: '',
        value: '當前時間'
      },
      {
        type: 'el-select',
        label: '時間格式',
        name: 'timeFormat',
        required: false,
        placeholder: '',
        selectOptions: [
          { code: 'yyyy-MM-dd', name: '日期' },
          { code: 'yyyy-MM-dd hh:mm', name: '日期+時分' },
          { code: 'yyyy-MM-dd hh:mm:ss', name: '日期+時分秒' },
          { code: 'MM-dd', name: '日期無年' },
          { code: 'hh:mm', name: '時分' },
          { code: 'hh:mm:ss', name: '時分秒' },
          { code: 'year-week', name: '日期+星期' },
          { code: 'year-h-m-week', name: '日期+時分+星期' },
          { code: 'year-h-m-s-week', name: '日期+時分秒+星期' },
          { code: 'week', name: '星期' }
        ],
        value: 'yyyy-MM-dd hh:mm:ss'
      },
      {
        type: 'el-input-number',
        label: '字型間距',
        name: 'letterSpacing',
        required: false,
        placeholder: '',
        value: '0'
      },
      {
        type: 'el-input-number',
        label: '字型字號',
        name: 'fontSize',
        required: false,
        placeholder: '',
        value: '36'
      },
      {
        type: 'vue-color',
        label: '字型顏色',
        name: 'color',
        required: false,
        placeholder: '',
        value: '#FAD400'
      },
      {
        type: 'vue-color',
        label: '字型背景',
        name: 'background',
        required: false,
        placeholder: '',
        value: ''
      },
      {
        type: 'el-select',
        label: '文字粗細',
        name: 'fontWeight',
        required: false,
        placeholder: '',
        selectOptions: [
          { code: 'normal', name: '正常' },
          { code: 'bold', name: '粗體' },
          { code: 'bolder', name: '特粗體' },
          { code: 'lighter', name: '細體' }
        ],
        value: 'normal'
      },
      {
        type: 'el-select',
        label: '對齊方式',
        name: 'textAlign',
        required: false,
        placeholder: '',
        selectOptions: [
          { code: 'center', name: '居中' },
          { code: 'left', name: '左對齊' },
          { code: 'right', name: '右對齊' }
        ],
        value: 'left'
      }
    ],
    // 資料
    data: [],
    // 座標
    position: [
      {
        type: 'el-input-number',
        label: '左邊距',
        name: 'left',
        required: false,
        placeholder: '',
        value: 0
      },
      {
        type: 'el-input-number',
        label: '上邊距',
        name: 'top',
        required: false,
        placeholder: '',
        value: 0
      },
      {
        type: 'el-input-number',
        label: '寬度',
        name: 'width',
        required: false,
        placeholder: '該容器在1920px大屏中的寬度',
        value: 400
      },
      {
        type: 'el-input-number',
        label: '高度',
        name: 'height',
        required: false,
        placeholder: '該容器在1080px大屏中的高度',
        value: 50
      }
    ]
  }
} satisfies WidgetTool
