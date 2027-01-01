import type { WidgetTool } from '@/views/report/ajreport/dashboard/designer/tools/types'
export const widgetInput = {
  code: 'widget-input',
  type: 'form',
  tabName: '表單',
  label: '輸入框',
  icon: 'icondanhangshurukuang',
  options: {
    setup: [
      {
        type: 'el-input-text',
        label: '圖層名稱',
        name: 'layerName',
        required: false,
        placeholder: '',
        value: '輸入框'
      },
      {
        type: 'el-input-text',
        label: '提示內容',
        name: 'placeholder',
        required: false,
        placeholder: '',
        value: '請輸入內容'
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
        type: 'el-input-number',
        label: '字型大小',
        name: 'fontSize',
        required: false,
        placeholder: '',
        value: 16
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
      // 觸發事件固定為 change（輸入後回車或失去焦點觸發），不再提供選項
      // 元件聯動：與下拉框一致，輸入後向目標元件傳送 {value: 輸入內容}，目標按引數對映重新取數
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
