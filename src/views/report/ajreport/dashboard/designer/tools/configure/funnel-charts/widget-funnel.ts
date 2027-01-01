/*
 * @Descripttion: 漏斗圖 json
 * @version:
 * @Author: qianlishi
 * @Date: 2021-08-29 07:29:23
 * @LastEditors: qianlishi qianlishi@anji-plus.com
 * @LastEditTime: 2023-01-10 14:05:07
 */
import type { WidgetTool } from '@/views/report/ajreport/dashboard/designer/tools/types'
export const widgetFunnel = {
  code: 'widget-funnel',
  type: 'funnel',
  tabName: '漏斗圖',
  label: '漏斗圖',
  icon: 'iconloudoutu',
  options: {
    // 配置
    setup: [
      {
        type: 'el-input-text',
        label: '圖層名稱',
        name: 'layerName',
        required: false,
        placeholder: '',
        value: '漏斗圖'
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
        type: 'el-switch',
        label: '翻轉',
        name: 'ending',
        require: false,
        placeholder: '',
        value: false
      },
      {
        // 漏斗量程（標尺）：各層寬度按 [最小值, 最大值] 換算；空為自動（原行為：最小取 0 與資料最小值的較小者，最大取資料最大值）
        type: 'el-input-text',
        label: '量程最小值',
        name: 'funnelMin',
        required: false,
        placeholder: '空為自動',
        value: ''
      },
      {
        type: 'el-input-text',
        label: '量程最大值',
        name: 'funnelMax',
        required: false,
        placeholder: '空為資料最大值',
        value: ''
      },
      [
        {
          name: '標題設定',
          list: [
            {
              type: 'el-switch',
              label: '標題顯示',
              name: 'isShowTitle',
              required: false,
              placeholder: '',
              value: true
            },
            {
              type: 'el-input-text',
              label: '標題名',
              name: 'text',
              required: false,
              placeholder: '',
              value: ''
            },
            {
              type: 'vue-color',
              label: '字型顏色',
              name: 'textColor',
              required: false,
              placeholder: '',
              value: '#FFD700'
            },
            {
              type: 'el-input-number',
              label: '字型字號',
              name: 'textFontSize',
              required: false,
              placeholder: '',
              value: 20
            },
            {
              type: 'el-select',
              label: '字型粗細',
              name: 'textFontWeight',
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
              label: '字型風格',
              name: 'textFontStyle',
              required: false,
              placeholder: '',
              selectOptions: [
                { code: 'normal', name: '正常' },
                { code: 'italic', name: 'italic斜體' },
                { code: 'oblique', name: 'oblique斜體' }
              ],
              value: 'normal'
            },
            {
              type: 'el-select',
              label: '字型系列',
              name: 'textFontFamily',
              required: false,
              placeholder: '',
              selectOptions: [
                { code: 'sans-serif', name: 'sans-serif' },
                { code: 'serif', name: 'serif' },
                { code: 'Arial', name: 'Arial' },
                { code: 'Courier New', name: 'Courier New' }
              ],
              value: 'sans-serif'
            },
            {
              type: 'el-input-text',
              label: '副標題名',
              name: 'subtext',
              required: false,
              placeholder: '',
              value: ''
            },
            {
              type: 'vue-color',
              label: '字型顏色',
              name: 'subtextColor',
              required: false,
              placeholder: '',
              value: 'rgba(30, 144, 255, 1)'
            },
            {
              type: 'el-input-number',
              label: '字型字號',
              name: 'subtextFontSize',
              required: false,
              placeholder: '',
              value: 20
            },
            {
              type: 'el-select',
              label: '字型粗細',
              name: 'subtextFontWeight',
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
              label: '字型風格',
              name: 'subtextFontStyle',
              required: false,
              placeholder: '',
              selectOptions: [
                { code: 'normal', name: '正常' },
                { code: 'italic', name: 'italic斜體' },
                { code: 'oblique', name: 'oblique斜體' }
              ],
              value: 'normal'
            },
            {
              type: 'el-select',
              label: '字型系列',
              name: 'subtextFontFamily',
              required: false,
              placeholder: '',
              selectOptions: [
                { code: 'sans-serif', name: 'sans-serif' },
                { code: 'serif', name: 'serif' },
                { code: 'Arial', name: 'Arial' },
                { code: 'Courier New', name: 'Courier New' }
              ],
              value: 'sans-serif'
            },
            {
              type: 'el-select',
              label: '左右位置',
              name: 'titleLeft',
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
              type: 'el-slider',
              label: '上下間距',
              name: 'titleTop',
              required: false,
              placeholder: '',
              value: 5
            },
            {
              type: 'el-input-number',
              label: '主副標題間距',
              name: 'titleItemGap',
              required: false,
              placeholder: '',
              value: 0
            }
          ]
        },
        {
          name: '圖例操作',
          list: [
            {
              type: 'el-switch',
              label: '圖例顯示',
              name: 'isShowLegend',
              required: false,
              placeholder: '',
              value: true
            },
            {
              type: 'el-input-text',
              label: '名稱( | 分隔)',
              name: 'legendName',
              required: false,
              placeholder: '',
              value: ''
            },
            {
              type: 'vue-color',
              label: '字型顏色',
              name: 'legendColor',
              required: false,
              placeholder: '',
              value: '#fff'
            },
            {
              type: 'el-input-number',
              label: '字型字號',
              name: 'legendFontSize',
              required: false,
              placeholder: '',
              value: 12
            },
            {
              type: 'el-select',
              label: '字型粗細',
              name: 'legendFontWeight',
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
              label: '字型風格',
              name: 'legendFontStyle',
              required: false,
              placeholder: '',
              selectOptions: [
                { code: 'normal', name: '正常' },
                { code: 'italic', name: 'italic斜體' },
                { code: 'oblique', name: 'oblique斜體' }
              ],
              value: 'normal'
            },
            {
              type: 'el-select',
              label: '字型系列',
              name: 'legendFontFamily',
              required: false,
              placeholder: '',
              selectOptions: [
                { code: 'sans-serif', name: 'sans-serif' },
                { code: 'serif', name: 'serif' },
                { code: 'Arial', name: 'Arial' },
                { code: 'Courier New', name: 'Courier New' }
              ],
              value: 'sans-serif'
            },
            {
              type: 'el-input-number',
              label: '圖例寬度',
              name: 'legendWidth',
              required: false,
              placeholder: '',
              value: 12
            },
            {
              type: 'el-input-number',
              label: '圖例高度',
              name: 'legendHeight',
              required: false,
              placeholder: '',
              value: 12
            },
            {
              type: 'el-select',
              label: '橫向位置',
              name: 'lateralPosition',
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
              type: 'el-select',
              label: '縱向位置',
              name: 'longitudinalPosition',
              required: false,
              placeholder: '',
              selectOptions: [
                { code: 'top', name: '頂部' },
                { code: 'bottom', name: '底部' }
              ],
              value: 'top'
            },
            {
              type: 'el-select',
              label: '佈局前置',
              name: 'layoutFront',
              required: false,
              placeholder: '',
              selectOptions: [
                { code: 'vertical', name: '豎排' },
                { code: 'horizontal', name: '橫排' }
              ],
              value: 'horizontal'
            }
          ]
        },
        {
          name: '數值設定',
          list: [
            {
              type: 'el-switch',
              label: '顯示',
              name: 'isShow',
              require: false,
              placeholder: '',
              value: true
            },
            {
              type: 'el-switch',
              label: '百分比符號顯示',
              name: 'percentSign',
              required: false,
              placeholder: '',
              value: false
            },
            {
              type: 'el-select',
              label: '位置',
              name: 'fontPosition',
              required: false,
              placeholder: '',
              selectOptions: [
                { code: 'top', name: '上' },
                { code: 'left', name: '左' },
                { code: 'right', name: '右' },
                { code: 'inside', name: '裡' },
                { code: 'insideTop', name: '裡頂' },
                { code: 'insideLeft', name: '裡左' },
                { code: 'insideRight', name: '裡右' },
                { code: 'insideBottom', name: '裡底' }
              ],
              value: 'inside'
            },
            {
              type: 'el-input-number',
              label: '距離',
              name: 'fontDistance',
              required: false,
              placeholder: '',
              value: 0
            },
            {
              type: 'vue-color',
              label: '字型顏色',
              name: 'fontColor',
              required: false,
              placeholder: '',
              value: '#fff'
            },
            {
              type: 'el-input-number',
              label: '字型字號',
              name: 'fontSize',
              required: false,
              placeholder: '',
              value: 12
            },
            {
              type: 'el-select',
              label: '字型粗細',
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
              label: '數值風格',
              name: 'fontStyle',
              required: false,
              placeholder: '',
              selectOptions: [
                { code: 'normal', name: '正常' },
                { code: 'italic', name: 'italic斜體' },
                { code: 'oblique', name: 'oblique斜體' }
              ],
              value: 'normal'
            },
            {
              type: 'el-select',
              label: '數值字型',
              name: 'fontFamily',
              required: false,
              placeholder: '',
              selectOptions: [
                { code: 'sans-serif', name: 'sans-serif' },
                { code: 'serif', name: 'serif' },
                { code: 'Arial', name: 'Arial' },
                { code: 'Courier New', name: 'Courier New' }
              ],
              value: 'sans-serif'
            }
          ]
        },
        {
          name: '提示語設定',
          list: [
            {
              type: 'el-switch',
              label: '顯示',
              name: 'isShowTooltip',
              required: false,
              placeholder: '',
              value: true
            },
            {
              type: 'vue-color',
              label: '背景顏色',
              name: 'tooltipBackgroundColor',
              required: false,
              placeholder: '',
              value: '#333'
            },
            {
              type: 'el-input-number',
              label: '字型字號',
              name: 'tooltipFontSize',
              required: false,
              placeholder: '',
              value: 16
            },
            {
              type: 'vue-color',
              label: '字型顏色',
              name: 'tooltipColor',
              required: false,
              placeholder: '',
              value: '#00FEFF'
            },
            {
              type: 'el-select',
              label: '字型粗細',
              name: 'tooltipFontWeight',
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
              label: '字型風格',
              name: 'tooltipFontStyle',
              required: false,
              placeholder: '',
              selectOptions: [
                { code: 'normal', name: '正常' },
                { code: 'italic', name: 'italic斜體' },
                { code: 'oblique', name: 'oblique斜體' }
              ],
              value: 'normal'
            },
            {
              type: 'el-select',
              label: '字型系列',
              name: 'tooltipFontFamily',
              required: false,
              placeholder: '',
              selectOptions: [
                { code: 'sans-serif', name: 'sans-serif' },
                { code: 'serif', name: 'serif' },
                { code: 'Arial', name: 'Arial' },
                { code: 'Courier New', name: 'Courier New' }
              ],
              value: 'sans-serif'
            },
            {
              type: 'vue-color',
              label: '邊框顏色',
              name: 'tooltipBorderColor',
              required: false,
              placeholder: '',
              value: '#333'
            },
            {
              type: 'el-input-number',
              label: '邊框寬度',
              name: 'tooltipBorderWidth',
              required: false,
              placeholder: '',
              value: 0
            }
          ]
        },
        {
          name: '自定義配色',
          list: [
            {
              type: 'customColor',
              label: '',
              name: 'customColor',
              required: false,
              value: [
                { color: '#0CD2E6' },
                { color: '#00BFA5' },
                { color: '#FFC722' },
                { color: '#886EFF' },
                { color: '#008DEC' }
              ]
            }
          ]
        }
      ]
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
        value: 600000
      },
      {
        type: 'el-button',
        label: '靜態資料',
        name: 'staticData',
        required: false,
        placeholder: '',
        relactiveDom: 'dataType',
        relactiveDomValue: 'staticData',
        value: [
          { value: 2, name: '訪問' },
          { value: 5, name: '諮詢' },
          { value: 20, name: '訂單' },
          { value: 40, name: '點選' },
          { value: 125, name: '展現' }
        ]
      },
      {
        type: 'dycustComponents',
        label: '',
        name: 'dynamicData',
        required: false,
        placeholder: '',
        relactiveDom: 'dataType',
        chartType: 'widget-funnel',
        relactiveDomValue: 'dynamicData',
        dictKey: 'PIE_PROPERTIES',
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
        value: 400
      },
      {
        type: 'el-input-number',
        label: '高度',
        name: 'height',
        required: false,
        placeholder: '該容器在1080px大屏中的高度',
        value: 500
      }
    ]
  }
} satisfies WidgetTool
