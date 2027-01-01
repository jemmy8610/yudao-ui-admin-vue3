/*
 * @Descripttion: 時間篩選器
 * @Author: qianlishi qianlishi@anji-plus.com
 */
import type { WidgetTool } from '@/views/report/ajreport/dashboard/designer/tools/types'
export const widgetFormTime = {
  code: 'widget-form-time',
  type: 'form',
  tabName: '表單',
  label: '時間篩選器',
  icon: 'iconshijianshaixuan',
  options: {
    setup: [
      {
        type: 'el-input-text',
        label: '圖層名稱',
        name: 'layerName',
        required: false,
        placeholder: '',
        value: '時間篩選器'
      },
      {
        type: 'el-select',
        label: '日期型別',
        name: 'dateType',
        required: false,
        placeholder: '',
        selectOptions: [
          { code: 'datetimerange', name: 'yyyy-MM-dd HH:mm:ss' },
          { code: 'daterange', name: 'yyyy-MM-dd' },
          { code: 'monthrange', name: 'yyyyMM' },
          { code: 'monthrange2', name: 'yyyy-MM' },
          { code: 'daterange2', name: 'yyyyMMdd' }
        ],
        value: 'datetimerange'
      },
      {
        type: 'el-switch',
        label: '啟用快捷選擇',
        name: 'shortcuts',
        required: false,
        placeholder: '',
        value: true
      },
      {
        type: 'vue-color',
        label: '背景',
        name: 'select_background',
        required: false,
        placeholder: '',
        value: 'rgba(115,170,229,.5)'
      },
      [
        {
          // 以今天為基準：早於「今天往前 N 個單位」、晚於「今天往後 N 個單位」的日期不可選；數量為空不限制
          name: '可選範圍',
          list: [
            {
              type: 'el-input-number',
              label: '往前數量',
              name: 'beforeNumber',
              required: false,
              placeholder: '為空不限制',
              value: undefined
            },
            {
              type: 'el-select',
              label: '往前單位',
              name: 'beforeType',
              required: false,
              placeholder: '',
              selectOptions: [
                { code: 'year', name: '年' },
                { code: 'month', name: '月' },
                { code: 'day', name: '天' }
              ],
              value: 'month'
            },
            {
              type: 'el-input-number',
              label: '往後數量',
              name: 'afterNumber',
              required: false,
              placeholder: '為空不限制',
              value: undefined
            },
            {
              type: 'el-select',
              label: '往後單位',
              name: 'afterType',
              required: false,
              placeholder: '',
              selectOptions: [
                { code: 'year', name: '年' },
                { code: 'month', name: '月' },
                { code: 'day', name: '天' }
              ],
              value: 'month'
            }
          ]
        }
      ],
      [
        {
          name: '元件聯動',
          list: [
            {
              type: 'componentLinkage',
              label: '',
              name: 'componentLinkage',
              required: false,
              value: []
            }
          ]
        }
      ]
    ],
    data: [],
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
        value: 40
      }
    ]
  }
} satisfies WidgetTool
