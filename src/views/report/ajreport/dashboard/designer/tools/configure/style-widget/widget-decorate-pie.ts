/*
 * @Descripttion: 裝飾餅圖
 * @version:
 * @Author: foming
 * @Date:
 * @LastEditors: qianlishi qianlishi@anji-plus.com
 * @LastEditTime: 2023-01-10 14:04:50
 */
import type { WidgetTool } from '@/views/report/ajreport/dashboard/designer/tools/types'
export const widgetDecoratePie = {
  code: 'widgetDecoratePieChart',
  type: 'border',
  tabName: '樣式元件',
  label: '裝飾餅圖',
  icon: 'iconicon_tubiao_bingtu',
  options: {
    // 配置
    setup: [
      {
        type: 'el-input-text',
        label: '圖層名稱',
        name: 'layerName',
        required: false,
        placeholder: '',
        value: '靜態裝飾餅圖'
      },
      {
        type: 'vue-color',
        label: '背景顏色',
        name: 'background',
        required: false,
        placeholder: '',
        value: ''
      },
      [
        {
          name: '最外環設定',
          list: [
            {
              type: 'el-switch',
              label: '顯示',
              name: 'isLastRingShow',
              required: false,
              placeholder: '',
              value: true
            },
            {
              type: 'vue-color',
              label: '0%顏色',
              name: 'lastRing0Color',
              required: false,
              placeholder: '',
              value: '#4FADFD'
            },
            {
              type: 'vue-color',
              label: '100%顏色',
              name: 'lastRing100Color',
              required: false,
              placeholder: '',
              value: '#28E8FA'
            }
          ]
        },
        {
          name: '八分環設定',
          list: [
            {
              type: 'vue-color',
              label: '顏色',
              name: 'eightColor',
              required: false,
              placeholder: '',
              value: '#4FADFD'
            }
          ]
        },
        {
          name: '虛線環設定',
          list: [
            {
              type: 'el-input-number',
              label: '虛線數量',
              name: 'dottedNum',
              required: false,
              placeholder: '',
              value: 40
            },
            {
              type: 'vue-color',
              label: '顏色',
              name: 'dottedColor',
              required: false,
              placeholder: '',
              value: '#28E8FA'
            }
          ]
        },
        {
          name: '三分環設定',
          list: [
            {
              type: 'vue-color',
              label: '一段顏色',
              name: 'three1Color',
              required: false,
              placeholder: '',
              value: '#fc8d89'
            },
            {
              type: 'vue-color',
              label: '二段顏色',
              name: 'three2Color',
              required: false,
              placeholder: '',
              value: '#46d3f3'
            },
            {
              type: 'vue-color',
              label: '三段顏色',
              name: 'three3Color',
              required: false,
              placeholder: '',
              value: 'rgba(203,203,203,.2)'
            }
          ]
        },
        {
          name: '外指標環設定',
          list: [
            {
              type: 'el-switch',
              label: '環顯示',
              name: 'isOutRingShow',
              required: false,
              placeholder: '',
              value: false
            },
            {
              type: 'vue-color',
              label: '環顏色',
              name: 'outRingColor',
              required: false,
              placeholder: '',
              value: '#0dc2fe'
            },
            {
              type: 'el-input-number',
              label: '環寬度',
              name: 'outRingWidth',
              required: false,
              placeholder: '',
              value: 1
            },
            {
              type: 'el-switch',
              label: '指標線顯示',
              name: 'isOutSplitShow',
              required: false,
              placeholder: '',
              value: true
            },
            {
              type: 'el-input-number',
              label: '指標線數量',
              name: 'outSplitNum',
              required: false,
              placeholder: '',
              value: 30
            },
            {
              type: 'el-input-number',
              label: '指標線長度',
              name: 'outSplitLength',
              required: false,
              placeholder: '',
              value: 32
            },
            {
              type: 'el-input-number',
              label: '指標線寬度',
              name: 'outSplitWidth',
              required: false,
              placeholder: '',
              value: 2
            },
            {
              type: 'vue-color',
              label: '指標線顏色',
              name: 'outSplitColor',
              required: false,
              placeholder: '',
              value: '#0dc2fe'
            },
            {
              type: 'el-switch',
              label: '刻度線顯示',
              name: 'isOutTickShow',
              required: false,
              placeholder: '',
              value: false
            },
            {
              type: 'el-input-number',
              label: '刻度線數量',
              name: 'outTickNum',
              required: false,
              placeholder: '',
              value: 5
            },
            {
              type: 'el-input-number',
              label: '刻度線長度',
              name: 'outTickLength',
              required: false,
              placeholder: '',
              value: 20
            },
            {
              type: 'el-input-number',
              label: '刻度線寬度',
              name: 'outTickWidth',
              required: false,
              placeholder: '',
              value: 2
            },
            {
              type: 'vue-color',
              label: '刻度線顏色',
              name: 'outTickColor',
              required: false,
              placeholder: '',
              value: '#0dc2fe'
            }
          ]
        },
        {
          name: '裡指標環設定',
          list: [
            {
              type: 'el-switch',
              label: '環顯示',
              name: 'isInRingShow',
              required: false,
              placeholder: '',
              value: false
            },
            {
              type: 'vue-color',
              label: '環顏色',
              name: 'inRingColor',
              required: false,
              placeholder: '',
              value: '#0dc2fe'
            },
            {
              type: 'el-input-number',
              label: '環寬度',
              name: 'inRingWidth',
              required: false,
              placeholder: '',
              value: 1
            },
            {
              type: 'el-switch',
              label: '指標線顯示',
              name: 'isInSplitShow',
              required: false,
              placeholder: '',
              value: false
            },
            {
              type: 'el-input-number',
              label: '指標線數量',
              name: 'inSplitNum',
              required: false,
              placeholder: '',
              value: 30
            },
            {
              type: 'el-input-number',
              label: '指標線長度',
              name: 'inSplitLength',
              required: false,
              placeholder: '',
              value: 20
            },
            {
              type: 'el-input-number',
              label: '指標線寬度',
              name: 'inSplitWidth',
              required: false,
              placeholder: '',
              value: 2
            },
            {
              type: 'vue-color',
              label: '指標線顏色',
              name: 'inSplitColor',
              required: false,
              placeholder: '',
              value: '#0dc2fe'
            },
            {
              type: 'el-switch',
              label: '刻度線顯示',
              name: 'isInTickShow',
              required: false,
              placeholder: '',
              value: true
            },
            {
              type: 'el-input-number',
              label: '刻度線數量',
              name: 'inTickNum',
              required: false,
              placeholder: '',
              value: 5
            },
            {
              type: 'el-input-number',
              label: '刻度線長度',
              name: 'inTickLength',
              required: false,
              placeholder: '',
              value: 20
            },
            {
              type: 'el-input-number',
              label: '刻度線寬度',
              name: 'inTickWidth',
              required: false,
              placeholder: '',
              value: 2
            },
            {
              type: 'vue-color',
              label: '刻度線顏色',
              name: 'inTickColor',
              required: false,
              placeholder: '',
              value: '#0dc2fe'
            }
          ]
        },
        {
          name: '環外環設定',
          list: [
            {
              type: 'el-switch',
              label: '顯示',
              name: 'isRingOnRingShow',
              required: false,
              placeholder: '',
              value: true
            },
            {
              type: 'vue-color',
              label: '顏色',
              name: 'ringOnRingColor',
              required: false,
              placeholder: '',
              value: '#4FADFD'
            }
          ]
        },
        {
          name: '中餅圖設定',
          list: [
            {
              type: 'el-input-number',
              label: '半徑',
              name: 'pieWidth',
              required: false,
              placeholder: '',
              value: 40
            },
            {
              type: 'vue-color',
              label: '顏色',
              name: 'pieColor',
              required: false,
              placeholder: '',
              value: '#0dc2fe'
            },
            {
              type: 'vue-color',
              label: '邊框顏色',
              name: 'pieBorderColor',
              required: false,
              placeholder: '',
              value: '#3D4268'
            },
            {
              type: 'el-select',
              label: '分塊',
              name: 'pieBlocks',
              required: false,
              placeholder: '',
              selectOptions: [
                { code: 'four', name: '十字星' },
                { code: 'five', name: '五角星' },
                { code: 'six', name: '六芒星' }
              ],
              value: 'six'
            }
          ]
        }
      ]
    ],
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
