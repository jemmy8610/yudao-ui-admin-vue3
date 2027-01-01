/**
 * 基礎圖形 json（上游 I4LRQA）：矩形、圓形、直線、箭頭；實線、虛線、點線；填充色、線條色可配置（見 widgetShape.vue）
 */
import type { WidgetTool } from '@/views/report/ajreport/dashboard/designer/tools/types'

export const widgetShape = {
  code: 'widget-shape',
  type: 'border',
  tabName: '樣式元件',
  label: '基礎圖形',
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
        value: '基礎圖形'
      },
      {
        type: 'el-select',
        label: '圖形',
        name: 'shapeType',
        required: false,
        placeholder: '',
        selectOptions: [
          { code: 'rect', name: '矩形' },
          { code: 'circle', name: '圓形' },
          { code: 'line', name: '直線' },
          { code: 'arrow', name: '箭頭' }
        ],
        value: 'rect'
      },
      {
        type: 'el-select',
        label: '線型',
        name: 'lineStyle',
        required: false,
        placeholder: '',
        selectOptions: [
          { code: 'solid', name: '實線' },
          { code: 'dashed', name: '虛線' },
          { code: 'dotted', name: '點線' }
        ],
        value: 'solid'
      },
      {
        type: 'vue-color',
        label: '線條顏色',
        name: 'strokeColor',
        required: false,
        placeholder: '',
        value: '#00BAFF'
      },
      {
        type: 'el-input-number',
        label: '線寬',
        name: 'strokeWidth',
        required: false,
        placeholder: '',
        value: 2
      },
      // 矩形、圓形的填充；預設透明，只顯示邊框。直線、箭頭沒有填充
      {
        type: 'vue-color',
        label: '填充顏色',
        name: 'fillColor',
        required: false,
        placeholder: '',
        value: 'rgba(0, 186, 255, 0)'
      },
      {
        type: 'el-input-number',
        label: '圓角(矩形)',
        name: 'borderRadius',
        required: false,
        placeholder: '',
        value: 0
      },
      {
        type: 'el-switch',
        label: '雙向箭頭',
        name: 'arrowBoth',
        required: false,
        placeholder: '',
        value: false
      },
      // 直線、箭頭預設水平向右，按角度順時針旋轉（如 90 向下）；矩形、圓形同樣可旋轉
      {
        type: 'el-input-number',
        label: '角度',
        name: 'rotate',
        required: false,
        placeholder: '',
        value: 0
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
        value: 200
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
