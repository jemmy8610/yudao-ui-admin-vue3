/*
 * @Descripttion: 超連結文字
 * @version:
 * @Author: qianlishi
 * @Date: 2021-08-29 07:03:58
 * @LastEditors: qianlishi qianlishi@anji-plus.com
 * @LastEditTime: 2023-01-11 13:16:21
 */
import type { WidgetTool } from '@/views/report/ajreport/dashboard/designer/tools/types'
export const widgetHref = {
  code: 'widget-href',
  type: 'text',
  tabName: '文字欄',
  label: '超連結',
  icon: 'iconchaolianjie',
  options: {
    // 配置
    setup: [
      {
        type: 'el-input-text',
        label: '圖層名稱',
        name: 'layerName',
        required: false,
        placeholder: '',
        value: '超連結'
      },
      {
        type: 'el-input-text',
        label: '文字內容',
        name: 'text',
        required: false,
        placeholder: '',
        value: '超連結'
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
        value: 'rgba(115,170,229,.5)'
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
        // 預設頂部，同原來：舊大屏載入時缺的項按這裡的預設值補，編輯其它項儲存後也仍在頂部
        type: 'el-select',
        label: '垂直對齊',
        name: 'verticalAlign',
        required: false,
        placeholder: '',
        selectOptions: [
          { code: 'top', name: '頂部' },
          { code: 'center', name: '居中' },
          { code: 'bottom', name: '底部' }
        ],
        value: 'top'
      },
      {
        type: 'el-radio-group',
        label: '跳轉方式',
        name: 'jumpMode',
        required: false,
        placeholder: '',
        selectOptions: [
          {
            code: 'self',
            name: '本視窗'
          },
          {
            code: 'other',
            name: '新視窗'
          }
        ],
        value: 'self'
      },
      {
        type: 'el-input-text',
        label: '超鏈地址',
        name: 'linkAdress',
        required: false,
        placeholder: '',
        value: 'http://www.baidu.com'
      },
      {
        // 只顯示 http、https 或本站路徑的圖片，與文字同在連結內
        type: 'image-select',
        label: '圖示',
        name: 'iconUrl',
        required: false,
        placeholder: '',
        value: ''
      },
      {
        type: 'el-select',
        label: '圖示位置',
        name: 'iconPosition',
        required: false,
        placeholder: '',
        selectOptions: [
          { code: 'left', name: '左圖右文' },
          { code: 'right', name: '左文右圖' },
          { code: 'top', name: '上圖下文' },
          { code: 'bottom', name: '上文下圖' }
        ],
        value: 'left'
      },
      {
        type: 'el-input-number',
        label: '圖示大小',
        name: 'iconSize',
        required: false,
        placeholder: '',
        value: 24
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
