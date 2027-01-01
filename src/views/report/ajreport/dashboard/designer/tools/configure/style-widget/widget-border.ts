/**
 * author:wenqindong
 * date:2023-05-31
 */
import type {
  WidgetSelectOption,
  WidgetTool
} from '@/views/report/ajreport/dashboard/designer/tools/types'
const selectOptions: WidgetSelectOption[] = []
for (let i = 1; i < 14; i++) {
  selectOptions.push({ code: 'dv-border-Box-' + i, name: '樣式' + i })
}
export const widgetBorder = {
  code: 'widget-border',
  type: 'border',
  tabName: '樣式元件',
  label: '邊框',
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
        value: '邊框'
      },
      {
        type: 'el-select',
        label: '樣式',
        name: 'showtype',
        required: false,
        placeholder: '',
        selectOptions: selectOptions,
        value: 'dv-border-Box-1'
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
        value: 300
      }
    ]
  }
} satisfies WidgetTool
