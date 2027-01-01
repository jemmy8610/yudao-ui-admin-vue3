/*
 * @Descripttion: 超連結文字
 * @version:
 * @Author: qianlishi
 * @Date: 2021-08-29 07:03:58
 * @LastEditors: qianlishi qianlishi@anji-plus.com
 * @LastEditTime: 2023-01-11 13:16:21
 */
import type { WidgetTool } from '@/views/report/ajreport/dashboard/designer/tools/types'
export const widgetButton = {
  code: 'widget-button',
  type: 'form',
  tabName: '表單',
  label: '按鈕',
  icon: 'iconanniu',
  options: {
    // 配置
    setup: [
      {
        type: 'el-input-text',
        label: '圖層名稱',
        name: 'layerName',
        required: false,
        placeholder: '',
        value: '按鈕'
      },
      {
        type: 'el-input-text',
        label: '按鈕文字',
        name: 'text',
        required: false,
        placeholder: '',
        value: '按鈕'
      },
      {
        type: 'el-input-number',
        label: '字型字號',
        name: 'fontSize',
        required: false,
        placeholder: '',
        value: '16'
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
        name: 'backgroundColor',
        required: false,
        placeholder: '',
        value: 'rgba(115,170,229,.5)'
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
        type: 'el-switch',
        label: '是否圓角邊框',
        name: 'isBorderRadius',
        required: false,
        placeholder: '',
        // 源裡是字串 'false'（真值，按鈕預設就是圓角）。Element Plus 的 el-switch 掛載時發現值不是布林會補發 change，
        // 新拖入按鈕時會連帶改寫上一個元件的配置（圖層名稱等），所以改成等效的布林 true（外觀不變）
        value: true
      },
      {
        type: 'el-input-number',
        label: '圓角邊框設定',
        name: 'borderRadius',
        required: false,
        placeholder: '單位px',
        value: '10'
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
        value: 30000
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
          { paramKey: 'key1', paramValue: 'value1' },
          { paramKey: 'key2', paramValue: 'value2' },
          { paramKey: 'key3', paramValue: 'value3' }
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
        chartType: 'widget-button',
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
