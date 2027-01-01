/*
 * @Descripttion: 下拉框
 * @Author: qianlishi qianlishi@anji-plus.com
 * @Date: 2023-01-09 13:02:59
 * @LastEditors: qianlishi qianlishi@anji-plus.com
 * @LastEditTime: 2023-03-24 10:27:23
 */

import type { WidgetTool } from '@/views/report/ajreport/dashboard/designer/tools/types'
export const widgetSelect = {
  code: 'widget-select',
  type: 'form',
  tabName: '表單',
  label: '下拉框',
  icon: 'iconxialakuang1',
  options: {
    setup: [
      {
        type: 'el-input-text',
        label: '圖層名稱',
        name: 'layerName',
        required: false,
        placeholder: '',
        value: '下拉框'
      },
      {
        type: 'el-input-text',
        label: '提示內容',
        name: 'select_text',
        require: false,
        placeholder: '',
        value: '請選擇'
      },
      {
        type: 'vue-color',
        label: '字型顏色',
        name: 'select_color',
        required: false,
        placeholder: '',
        value: '#FAD400'
      },
      {
        type: 'vue-color',
        label: '字型背景',
        name: 'select_background',
        required: false,
        placeholder: '',
        value: 'rgba(115,170,229,.5)'
      },
      {
        type: 'el-input-text',
        label: '預設值',
        name: 'defaultValue',
        required: false,
        placeholder: '',
        value: ''
      },
      {
        type: 'el-select',
        label: '模式',
        name: 'model',
        required: false,
        placeholder: '',
        selectOptions: [
          { code: '1', name: '下拉框' },
          { code: '2', name: 'TAB按鈕' }
        ],
        value: '1'
      },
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
    data: [
      {
        type: 'el-radio-group',
        label: '資料型別',
        name: 'dataType',
        require: false,
        placeholder: '',
        selectValue: true,
        selectOptions: [
          {
            code: 'staticData',
            name: '靜態資料'
          },
          {
            code: 'dynamicData',
            name: '動態資料'
          }
        ],
        value: 'staticData'
      },
      {
        type: 'el-input-number',
        label: '重新整理時間(毫秒)',
        name: 'refreshTime',
        relactiveDom: 'dataType',
        relactiveDomValue: 'dynamicData',
        value: 600000
      },
      {
        type: 'el-button',
        label: '靜態資料',
        name: 'staticData',
        required: false,
        placeholder: '',
        relactiveDom: 'dataType',
        relactiveDomValue: 'staticData',
        value: [
          { label: '蘋果', value: 1000 },
          { label: '三星', value: 2229 },
          { label: '小米', value: 3879 },
          { label: 'oppo', value: 2379 },
          { label: 'vivo', value: 4079 }
        ]
      },
      {
        type: 'dycustComponents',
        label: '',
        name: 'dynamicData',
        required: false,
        placeholder: '',
        relactiveDom: 'dataType',
        relactiveDomValue: 'dynamicData',
        chartType: 'widget-select',
        dictKey: 'SELECT_PROPERTIES',
        value: ''
      }
    ],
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
        value: 200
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
