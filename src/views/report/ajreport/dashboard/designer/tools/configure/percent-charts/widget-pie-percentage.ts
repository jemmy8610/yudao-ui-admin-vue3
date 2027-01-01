/*
 * @Descripttion: 百分比圖 json
 * @version:
 * @Author: qianlishi
 * @Date: 2021-08-29 07:34:01
 * @LastEditors: qianlishi qianlishi@anji-plus.com
 * @LastEditTime: 2023-01-11 13:15:26
 */
import type { WidgetTool } from '@/views/report/ajreport/dashboard/designer/tools/types'
export const widgetPiePercentage = {
  code: 'widgetPiePercentageChart',
  type: 'percent',
  tabName: '百分比',
  label: '百分比圖',
  icon: 'iconbaifenbi',
  options: {
    // 配置
    setup: [
      {
        type: 'el-input-text',
        label: '圖層名稱',
        name: 'layerName',
        required: false,
        placeholder: '',
        value: '百分比圖'
      },
      {
        type: 'vue-color',
        label: '背景顏色',
        name: 'background',
        required: false,
        placeholder: '',
        value: ''
      },
      [
        {
          name: '圓環設定',
          list: [
            {
              type: 'el-slider',
              label: '內半徑',
              name: 'innerNumber',
              required: false,
              placeholder: '',
              value: 65
            },
            {
              type: 'el-slider',
              label: '外半徑',
              name: 'outerNumber',
              required: false,
              placeholder: '',
              value: 80
            },
            {
              type: 'el-input-number',
              label: '刻度數量',
              name: 'lineNumber',
              required: false,
              placeholder: '',
              value: 12
            },
            {
              type: 'el-input-number',
              label: '刻度長度',
              name: 'lineLength',
              required: false,
              placeholder: '',
              value: 20
            },
            {
              type: 'el-input-number',
              label: '刻度寬度',
              name: 'lineWidth',
              required: false,
              placeholder: '',
              value: 2
            },
            {
              type: 'el-input-number',
              label: '圓環刻度距離',
              name: 'lineDistance',
              required: false,
              placeholder: '',
              value: -10
            },
            {
              type: 'vue-color',
              label: '刻度顏色',
              name: 'lineColor',
              required: false,
              placeholder: '',
              value: '#061740'
            }
          ]
        },
        {
          name: '數值設定',
          list: [
            {
              type: 'vue-color',
              label: '數值顏色',
              name: 'textNumColor',
              required: false,
              placeholder: '',
              value: '#fff'
            },
            {
              type: 'el-input-number',
              label: '數值字型',
              name: 'textNumFontSize',
              required: false,
              placeholder: '',
              value: 40
            },
            {
              type: 'el-select',
              label: '數值粗細',
              name: 'textNumFontWeight',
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
              label: '數值風格',
              name: 'textNumFontStyle',
              required: false,
              placeholder: '',
              selectOptions: [
                { code: 'normal', name: '正常' },
                { code: 'italic', name: 'italic斜體' },
                { code: 'oblique', name: 'oblique斜體' }
              ],
              value: 'normal'
            },
            {
              type: 'el-select',
              label: '數值字型',
              name: 'textNumFontFamily',
              required: false,
              placeholder: '',
              selectOptions: [
                { code: 'sans-serif', name: 'sans-serif' },
                { code: 'serif', name: 'serif' },
                { code: 'Arial', name: 'Arial' },
                { code: 'Courier New', name: 'Courier New' }
              ],
              value: 'sans-serif'
            },
            {
              type: 'vue-color',
              label: '%號顏色',
              name: 'textPerColor',
              required: false,
              placeholder: '',
              value: '#fff'
            },
            {
              type: 'el-input-number',
              label: '%號字型',
              name: 'textPerFontSize',
              required: false,
              placeholder: '',
              value: 20
            },
            {
              type: 'el-select',
              label: '字型粗細',
              name: 'textPerFontWeight',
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
              label: '字型風格',
              name: 'textPerFontStyle',
              required: false,
              placeholder: '',
              selectOptions: [
                { code: 'normal', name: '正常' },
                { code: 'italic', name: 'italic斜體' },
                { code: 'oblique', name: 'oblique斜體' }
              ],
              value: 'normal'
            },
            {
              type: 'el-select',
              label: '字型系列',
              name: 'textPerFontFamily',
              required: false,
              placeholder: '',
              selectOptions: [
                { code: 'sans-serif', name: 'sans-serif' },
                { code: 'serif', name: 'serif' },
                { code: 'Arial', name: 'Arial' },
                { code: 'Courier New', name: 'Courier New' }
              ],
              value: 'sans-serif'
            }
          ]
        },
        {
          name: '漸變色',
          list: [
            {
              type: 'vue-color',
              label: '0%處顏色',
              name: 'color0Start',
              required: false,
              placeholder: '',
              value: '#4FADFD'
            },
            {
              type: 'vue-color',
              label: '100%顏色',
              name: 'color100End',
              required: false,
              placeholder: '',
              value: '#28E8FA'
            },
            {
              type: 'vue-color',
              label: '餘處顏色',
              name: 'colorsurplus',
              required: false,
              placeholder: '',
              value: '#173164'
            }
          ]
        }
      ]
    ],
    // 資料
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
        value: [{ num: 60 }]
      },
      {
        type: 'dycustComponents',
        label: '',
        name: 'dynamicData',
        required: false,
        placeholder: '',
        relactiveDom: 'dataType',
        chartType: 'widget-piechart',
        dictKey: 'TEXT_PROPERTIES',
        relactiveDomValue: 'dynamicData',
        value: ''
      }
    ],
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
        value: 300
      }
    ]
  }
} satisfies WidgetTool
