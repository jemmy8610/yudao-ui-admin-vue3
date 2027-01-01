/**
 * author:chenxg
 * date:2023-08-24
 */
import type { WidgetTool } from '@/views/report/ajreport/dashboard/designer/tools/types'
export const widgetDecorateFlowLine = {
  code: 'widget-decorate-flow-line',
  type: 'border',
  tabName: '樣式元件',
  label: '流光直線',
  icon: 'icontupian1',
  options: {
    // 配置
    setup: [
      {
        type: 'el-input-text',
        label: '圖層名稱',
        name: 'layerName',
        required: false,
        placeholder: '',
        value: '流光直線'
      },
      {
        type: 'vue-color',
        label: '背景顏色',
        name: 'background',
        required: false,
        placeholder: '',
        value: ''
      },
      {
        type: 'vue-color',
        label: '流光顏色',
        name: 'lightColor',
        required: false,
        placeholder: '',
        value: '#fff'
      },
      {
        type: 'el-select',
        label: '流動方向',
        name: 'flowDirection',
        required: false,
        placeholder: '',
        selectOptions: [
          { code: 'left', name: '自左向右' },
          { code: 'right', name: '自右向左' }
        ],
        value: 'left'
      },
      {
        type: 'el-select',
        label: '流動速度',
        name: 'flowingLightSpeed',
        required: false,
        placeholder: '',
        selectOptions: [
          { code: 'low', name: '低' },
          { code: 'medium', name: '中' },
          { code: 'high', name: '高' }
        ],
        value: 'medium'
      },
      {
        type: 'el-select',
        label: '旋轉中心',
        name: 'flowingLightRotationCenter',
        required: false,
        placeholder: '',
        selectOptions: [
          { code: 'left', name: '左' },
          { code: 'center', name: '中' },
          { code: 'right', name: '右' }
        ],
        value: 'center'
      },
      {
        type: 'el-input-number',
        label: '旋轉角度',
        name: 'rotationAngle',
        required: false,
        placeholder: '',
        value: '0'
      }
    ],
    // 資料
    data: [],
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
        value: 4
      }
    ]
  }
} satisfies WidgetTool
