/*
 * 一維碼：把一段文字畫成 CODE128 條碼，可設線條顏色、條碼底色、左右留白、是否顯示文字、文字大小。
 * 只支援英文、數字和常用符號（可列印 ASCII），字串的前導零原樣保留。
 * 資料同二維碼：靜態資料為一段文字；動態資料沿用文字元件的取數約定（chartType widget-text、欄位用途 TEXT_PROPERTIES），取第一行
 */
import type { WidgetTool } from '@/views/report/ajreport/dashboard/designer/tools/types'
export const widgetBarcode = {
  code: 'widget-barcode',
  type: 'text',
  tabName: '文字欄',
  label: '一維碼',
  icon: 'iconliebiao',
  options: {
    // 配置
    setup: [
      {
        type: 'el-input-text',
        label: '圖層名稱',
        name: 'layerName',
        required: false,
        placeholder: '',
        value: '一維碼'
      },
      {
        type: 'vue-color',
        label: '線條顏色',
        name: 'lineColor',
        required: false,
        placeholder: '',
        value: '#000000'
      },
      {
        type: 'vue-color',
        label: '條碼底色',
        name: 'barcodeBackground',
        required: false,
        placeholder: '',
        value: '#FFFFFF'
      },
      {
        // 單位同線寬 2 的條碼，隨元件縮放；20 約為 CODE128 要求的 10 個模組靜區；上下固定 4
        type: 'el-input-number',
        label: '左右留白',
        name: 'margin',
        required: false,
        placeholder: '掃碼需要的兩側空白',
        options: { min: 0, max: 50 },
        value: 20
      },
      {
        type: 'el-switch',
        label: '顯示文字',
        name: 'displayValue',
        required: false,
        placeholder: '',
        value: true
      },
      {
        // 單位同留白，隨元件縮放
        type: 'el-input-number',
        label: '文字大小',
        name: 'fontSize',
        required: false,
        placeholder: '',
        options: { min: 1 },
        value: 20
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
        type: 'el-input-text',
        label: '條碼內容',
        name: 'staticData',
        required: false,
        placeholder: '英文、數字或常用符號',
        relactiveDom: 'dataType',
        relactiveDomValue: 'staticData',
        value: '0012345678'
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
        value: 300
      },
      {
        type: 'el-input-number',
        label: '高度',
        name: 'height',
        required: false,
        placeholder: '該容器在1080px大屏中的高度',
        value: 120
      }
    ]
  }
} satisfies WidgetTool
