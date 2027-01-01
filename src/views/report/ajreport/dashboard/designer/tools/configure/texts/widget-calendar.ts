/*
 * @Descripttion: 日曆元件json
 * @version:
 * @Author: lishuaiwu
 * @Date: 2025-06-05 13:44:32
 */
import type { WidgetTool } from '@/views/report/ajreport/dashboard/designer/tools/types'
export const widgetCalendar = {
  code: 'widget-calendar',
  type: 'text',
  tabName: '文字欄',
  label: '日曆',
  icon: 'iconbiaoge',
  options: {
    // 配置
    setup: [
      {
        type: 'el-input-text',
        label: '圖層名稱',
        name: 'layerName',
        required: false,
        placeholder: '',
        value: '日曆'
      },
      [
        {
          name: '日曆樣式',
          list: [
            {
              type: 'vue-color',
              label: '邊框線顏色',
              name: 'borderColor',
              required: false,
              placeholder: '',
              value: 'rgb(221, 221, 221)'
            },
            {
              type: 'vue-color',
              label: '頭部背景顏色',
              name: 'headerBackground',
              required: false,
              placeholder: '',
              value: 'rgb(10, 115, 255)'
            },
            {
              type: 'vue-color',
              label: '頭部文字顏色',
              name: 'headerTextColor',
              required: false,
              placeholder: '',
              value: 'rgb(255, 255, 255)'
            },
            {
              type: 'vue-color',
              label: '頭部按鈕顏色',
              name: 'headerBtnBackground',
              required: false,
              placeholder: '',
              value: 'rgb(10, 115, 255)'
            },
            {
              type: 'vue-color',
              label: '頭部按鈕文字',
              name: 'headerBtnTextColor',
              required: false,
              placeholder: '',
              value: 'rgb(255, 255, 255)'
            },
            {
              type: 'vue-color',
              label: '星期背景色',
              name: 'weekBackground',
              required: false,
              placeholder: '',
              value: 'rgb(10, 39, 50)'
            },
            {
              type: 'vue-color',
              label: '星期文字顏色',
              name: 'weekTextColor',
              required: false,
              placeholder: '',
              value: 'rgb(255, 255, 255)'
            },
            {
              type: 'vue-color',
              label: '日期背景色',
              name: 'dayBackground',
              required: false,
              placeholder: '',
              value: 'rgb(0, 59, 81)'
            },
            {
              type: 'vue-color',
              label: '日期文字顏色',
              name: 'dayTextColor',
              required: false,
              placeholder: '',
              value: 'rgb(255, 255, 255)'
            },
            {
              type: 'vue-color',
              label: '當日背景色',
              name: 'todayBackground',
              required: false,
              placeholder: '',
              value: 'rgba(0, 59, 81, .5)'
            },
            {
              type: 'vue-color',
              label: '當日文字顏色',
              name: 'todayTextColor',
              required: false,
              placeholder: '',
              value: 'rgb(0, 0, 0)'
            },
            {
              type: 'vue-color',
              label: '選中背景色',
              name: 'selectedBackground',
              required: false,
              placeholder: '',
              value: 'rgb(11, 180, 241)'
            },
            {
              type: 'vue-color',
              label: '選中文字顏色',
              name: 'selectedTextColor',
              required: false,
              placeholder: '',
              value: 'rgb(0, 0, 0)'
            },
            {
              type: 'el-switch',
              label: '按鈕顯隱',
              name: 'isButton',
              required: false,
              placeholder: '',
              value: true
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
          {
            date: '2025-06-01',
            data: '2單'
          },
          {
            date: '2025-06-02',
            data: '10單'
          }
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
        chartType: 'widget-calendar',
        dictKey: 'CALENDAR_PROPERTIES',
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
        value: 600
      },
      {
        type: 'el-input-number',
        label: '高度',
        name: 'height',
        required: false,
        placeholder: '該容器在1080px大屏中的高度',
        value: 400
      }
    ]
  }
} satisfies WidgetTool
