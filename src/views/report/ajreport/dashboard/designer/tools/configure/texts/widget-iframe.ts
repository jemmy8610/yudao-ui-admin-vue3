/*
 * @Descripttion: iframe json
 * @version:
 * @Author: qianlishi
 * @Date: 2021-08-29 07:17:55
 * @LastEditors: qianlishi qianlishi@anji-plus.com
 * @LastEditTime: 2023-01-11 13:17:35
 */
import type { WidgetTool } from '@/views/report/ajreport/dashboard/designer/tools/types'
export const widgetIframe = {
  code: 'widget-iframe',
  type: 'text',
  tabName: '文字欄',
  label: '內聯框架',
  icon: 'iconkuangjia',
  options: {
    // 配置
    setup: [
      {
        type: 'el-input-text',
        label: '圖層名稱',
        name: 'layerName',
        required: false,
        placeholder: '',
        value: 'iframe'
      },
      {
        type: 'el-select',
        label: '切換動畫',
        name: 'transitionEffect',
        required: false,
        placeholder: '請選擇切換動畫效果',
        selectOptions: [
          { name: '無動畫', code: 'none' },
          { name: '淡入淡出', code: 'fade' },
          { name: '滑動', code: 'slide' },
          { name: '縮放', code: 'zoom' }
        ],
        value: 'none'
      },
      {
        type: 'el-input-number',
        label: '切換間隔(秒)',
        name: 'autoSwitchInterval',
        required: false,
        placeholder: '0表示不自動切換',
        value: 0
      },
      {
        type: 'multiIframeManager',
        label: 'iframe地址管理',
        name: 'iframeUrls',
        required: false,
        value: [
          {
            name: '百度地圖',
            url: 'https://map.baidu.com/'
          },
          {
            name: 'gitee',
            url: 'https://gitee.com/'
          },
          {
            name: 'deepseek',
            url: 'https://chat.deepseek.com/'
          }
        ]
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
        value: 300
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
