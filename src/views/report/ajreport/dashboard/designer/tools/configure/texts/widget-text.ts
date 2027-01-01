/*
 * @Descripttion: 文字json檔案
 * @version:
 * @Author: qianlishi
 * @Date: 2021-08-29 06:52:13
 * @LastEditors: qianlishi qianlishi@anji-plus.com
 * @LastEditTime: 2023-01-11 13:18:36
 */
import type { WidgetTool } from '@/views/report/ajreport/dashboard/designer/tools/types'
export const widgetText = {
  code: 'widget-text',
  type: 'text',
  tabName: '文字欄',
  label: '文字',
  icon: 'iconziyuan',
  options: {
    // 配置
    setup: [
      {
        type: 'el-input-text',
        label: '圖層名稱',
        name: 'layerName',
        required: false,
        placeholder: '',
        value: '文字框'
      },
      {
        type: 'el-input-textarea',
        label: '文字內容',
        name: 'text',
        required: false,
        placeholder: '',
        value: '文字框'
      },
      {
        type: 'el-input-text',
        label: '拼接內容',
        name: 'joinText',
        required: false,
        placeholder: '',
        value: ''
      },
      {
        type: 'el-input-number',
        label: '字型字號',
        name: 'fontSize',
        required: false,
        placeholder: '',
        value: '26'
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
        type: 'el-input-number',
        label: '字型間距',
        name: 'letterSpacing',
        required: false,
        placeholder: '',
        value: '0'
      },
      {
        type: 'vue-color',
        label: '字型背景',
        name: 'background',
        required: false,
        placeholder: '',
        value: 'rgba(115,170,229,.0)'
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
        value: 'center'
      },
      {
        type: 'el-input-number',
        label: '行高',
        name: 'lineHeight',
        required: false,
        placeholder: '',
        value: '40'
      },
      {
        type: 'el-input-number',
        label: '邊框寬度',
        name: 'borderWidth',
        required: false,
        placeholder: '',
        value: '0'
      },
      {
        type: 'vue-color',
        label: '邊框顏色',
        name: 'borderColor',
        required: false,
        placeholder: '',
        value: 'rgba(255,255,255,0)'
      },
      {
        type: 'el-select',
        label: '邊框型別',
        name: 'borderStyle',
        required: false,
        placeholder: '',
        selectOptions: [
          { code: 'solid', name: '實線' },
          { code: 'dashed', name: '虛線' }
        ],
        value: 'solid'
      },
      {
        type: 'el-input-number',
        label: '邊框圓角',
        name: 'borderRadius',
        required: false,
        placeholder: '',
        value: '0'
      },
      {
        type: 'el-switch',
        label: '識別換行符',
        name: 'whiteSpace',
        required: false,
        placeholder: '',
        value: false
      },
      [
        {
          name: '自定義樣式設定',
          list: [
            {
              type: 'el-switch',
              label: '啟用條件樣式',
              name: 'useCondition',
              required: false,
              placeholder: '',
              value: false
            },
            {
              type: 'el-select',
              label: '條件型別',
              name: 'conditionOperator',
              required: false,
              placeholder: '',
              selectOptions: [
                { code: '>', name: '大於' },
                { code: '<', name: '小於' },
                { code: '=', name: '等於' },
                { code: '>=', name: '大於等於' },
                { code: '<=', name: '小於等於' },
                { code: 'includes', name: '包含' }
              ],
              value: '='
            },
            {
              type: 'el-input-text',
              label: '條件值',
              name: 'conditionValue',
              required: false,
              placeholder: '輸入數值或文字',
              value: ''
            },
            {
              type: 'vue-color',
              label: '條件文字顏色',
              name: 'conditionTextColor',
              required: false,
              placeholder: '',
              value: '#FF0000'
            },
            {
              type: 'vue-color',
              label: '條件背景色',
              name: 'conditionBgColor',
              required: false,
              placeholder: '',
              value: 'rgba(255,255,255,0)'
            },
            {
              type: 'el-select',
              label: '條件文字粗細',
              name: 'conditionFontWeight',
              required: false,
              placeholder: '',
              selectOptions: [
                { code: 'normal', name: '正常' },
                { code: 'bold', name: '粗體' },
                { code: 'bolder', name: '特粗體' },
                { code: 'lighter', name: '細體' }
              ],
              value: 'bold'
            },
            {
              type: 'el-select',
              label: '條件字型樣式',
              name: 'conditionFontStyle',
              required: false,
              placeholder: '',
              selectOptions: [
                { code: 'normal', name: '正常' },
                { code: 'italic', name: '斜體' }
              ],
              value: 'normal'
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
        value: '文字框'
      },
      {
        type: 'dycustComponents',
        label: '',
        name: 'dynamicData',
        required: false,
        placeholder: '',
        relactiveDom: 'dataType',
        relactiveDomValue: 'dynamicData',
        chartType: 'widget-text',
        dictKey: 'TEXT_PROPERTIES',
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
        value: 100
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
