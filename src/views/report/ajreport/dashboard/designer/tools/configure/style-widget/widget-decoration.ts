/**
 * author:wenqindong
 * date:2023-05-31
 */
import type {
  WidgetSelectOption,
  WidgetTool
} from '@/views/report/ajreport/dashboard/designer/tools/types'
const selectOptions: WidgetSelectOption[] = []
for (let i = 1; i < 13; i++) {
  selectOptions.push({ code: 'dv-decoration-' + i, name: '裝飾' + i })
}
export const widgetDecoration = {
  code: 'widget-decoration',
  type: 'border',
  tabName: '樣式元件',
  label: '裝飾',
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
        value: '裝飾'
      },
      {
        type: 'el-select',
        label: '樣式',
        name: 'showtype',
        required: false,
        placeholder: '',
        selectOptions: selectOptions,
        value: 'dv-decoration-1'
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
        value: 150
      }
    ]
  }
} satisfies WidgetTool
