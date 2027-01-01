/*
 * 二維碼：把一段文字或連結畫成二維碼，可設前景色、底色、留白、容錯級別。
 * 靜態資料為一段文字；動態資料沿用文字元件的取數約定（chartType widget-text、欄位用途 TEXT_PROPERTIES），取第一行
 */
import type { WidgetTool } from '@/views/report/ajreport/dashboard/designer/tools/types'
export const widgetQrcode = {
  code: 'widget-qrcode',
  type: 'text',
  tabName: '文字欄',
  label: '二維碼',
  icon: 'iconshouji',
  options: {
    // 配置
    setup: [
      {
        type: 'el-input-text',
        label: '圖層名稱',
        name: 'layerName',
        required: false,
        placeholder: '',
        value: '二維碼'
      },
      {
        type: 'vue-color',
        label: '前景色',
        name: 'foreground',
        required: false,
        placeholder: '',
        value: '#000000'
      },
      {
        type: 'vue-color',
        label: '二維碼底色',
        name: 'qrBackground',
        required: false,
        placeholder: '',
        value: '#FFFFFF'
      },
      {
        type: 'el-input-number',
        label: '留白',
        name: 'margin',
        required: false,
        placeholder: '四周空白的格數',
        options: { min: 0, max: 10 },
        value: 1
      },
      {
        type: 'el-select',
        label: '容錯級別',
        name: 'errorLevel',
        required: false,
        placeholder: '',
        selectOptions: [
          { code: 'auto', name: '自動' },
          { code: 'L', name: '低（7%）' },
          { code: 'M', name: '中（15%）' },
          { code: 'Q', name: '較高（25%）' },
          { code: 'H', name: '高（30%）' }
        ],
        value: 'auto'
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
        type: 'el-input-textarea',
        label: '二維碼內容',
        name: 'staticData',
        required: false,
        placeholder: '文字或連結',
        relactiveDom: 'dataType',
        relactiveDomValue: 'staticData',
        value: 'https://example.com'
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
        value: 200
      },
      {
        type: 'el-input-number',
        label: '高度',
        name: 'height',
        required: false,
        placeholder: '該容器在1080px大屏中的高度',
        value: 200
      }
    ]
  }
} satisfies WidgetTool
