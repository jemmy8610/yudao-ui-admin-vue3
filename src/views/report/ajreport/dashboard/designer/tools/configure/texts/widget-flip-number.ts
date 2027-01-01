/*
 * 數字翻牌器：顯示一個數值，數值變化時變化的位做翻牌動畫；支援小數位數、千分位、前字尾、字號顏色。
 * 靜態資料為一個數值；動態資料沿用文字元件的取數約定（chartType widget-text、欄位用途 TEXT_PROPERTIES），取第一行
 */
import type { WidgetTool } from '@/views/report/ajreport/dashboard/designer/tools/types'
export const widgetFlipNumber = {
  code: 'widget-flip-number',
  type: 'text',
  tabName: '文字欄',
  label: '數字翻牌器',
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
        value: '數字翻牌器'
      },
      {
        type: 'el-input-text',
        label: '字首',
        name: 'prefix',
        required: false,
        placeholder: '如 ¥',
        value: ''
      },
      {
        type: 'el-input-text',
        label: '字尾',
        name: 'suffix',
        required: false,
        placeholder: '如 元、%',
        value: '元'
      },
      {
        type: 'el-input-number',
        label: '小數位數',
        name: 'decimals',
        required: false,
        placeholder: '清空表示按原值顯示',
        options: { min: 0, max: 10 },
        value: 2
      },
      {
        type: 'el-switch',
        label: '千分位',
        name: 'thousands',
        required: false,
        placeholder: '',
        value: true
      },
      {
        type: 'el-input-number',
        label: '字型字號',
        name: 'fontSize',
        required: false,
        placeholder: '',
        value: 48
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
        type: 'el-select',
        label: '文字粗細',
        name: 'fontWeight',
        required: false,
        placeholder: '',
        selectOptions: [
          { code: 'normal', name: '正常' },
          { code: 'bold', name: '粗體' }
        ],
        value: 'bold'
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
        type: 'vue-color',
        label: '翻牌背景',
        name: 'cardBackground',
        required: false,
        placeholder: '',
        value: 'rgba(16,58,110,0.9)'
      },
      {
        type: 'vue-color',
        label: '背景顏色',
        name: 'background',
        required: false,
        placeholder: '',
        value: 'rgba(0,0,0,0)'
      }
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
        value: 1234567.89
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
        value: 520
      },
      {
        type: 'el-input-number',
        label: '高度',
        name: 'height',
        required: false,
        placeholder: '該容器在1080px大屏中的高度',
        value: 80
      }
    ]
  }
} satisfies WidgetTool
