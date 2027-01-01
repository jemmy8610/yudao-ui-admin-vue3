// 大屏根配置（選中畫布空白處時右側面板顯示的「大屏設定」），原在 tools/index.js
import type { ScreenConfig } from '@/views/report/ajreport/dashboard/designer/tools/types'
import { AJ_DASHBOARD_FIT_MODE } from '@/utils/constants'
import { AJ_DASHBOARD_FIT_OPTIONS } from '@/views/report/ajreport/utils'

export const screenConfig = {
  code: 'screen',
  type: 'screen',
  label: '大屏設定',
  icon: '',
  options: {
    setup: [
      {
        type: 'el-input-number',
        label: '大屏寬度',
        name: 'width',
        required: false,
        placeholder: 'px',
        value: '1920'
      },
      {
        type: 'el-input-number',
        label: '大屏高度',
        name: 'height',
        required: false,
        placeholder: 'px',
        value: '1080'
      },
      {
        type: 'el-input-text',
        label: '標題',
        name: 'title',
        require: false,
        placeholder: '',
        value: '大屏'
      },
      {
        type: 'el-input-textarea',
        label: '大屏簡介',
        name: 'description',
        required: false,
        placeholder: '',
        value: ''
      },
      {
        type: 'vue-color',
        label: '背景顏色',
        name: 'backgroundColor',
        required: false,
        placeholder: '',
        value: '#1E1E1E'
      },
      {
        type: 'image-select',
        label: '圖片地址',
        name: 'backgroundImageUrl',
        required: false,
        placeholder: '',
        value: ''
      },
      // 整屏重新整理間隔：按秒輸入，0 ~ 14400，0 不重新整理
      {
        type: 'el-input-number',
        label: '重新整理間隔(秒)',
        name: 'refreshSeconds',
        require: false,
        placeholder: '',
        value: 0,
        options: {
          min: 0,
          max: 14400
        }
      },
      // 適配方式：後臺預覽、匿名分享按它縮放；預設等比居中，同庫裡列預設值
      {
        type: 'el-select',
        label: '適配方式',
        name: 'fitMode',
        required: false,
        placeholder: '',
        selectOptions: AJ_DASHBOARD_FIT_OPTIONS.map(({ code, name }) => ({ code, name })),
        value: AJ_DASHBOARD_FIT_MODE.CONTAIN
      }
    ],
    data: [],
    position: []
  }
} satisfies ScreenConfig
