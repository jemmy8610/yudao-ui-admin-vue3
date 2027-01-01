/*
 * @Descripttion: 柱狀圖json
 * @version:
 * @Author: qianlishi
 * @Date: 2021-08-29 07:21:45
 * @LastEditors: qianlishi qianlishi@anji-plus.com
 * @LastEditTime: 2023-01-10 14:09:03
 */
import type { WidgetTool } from '@/views/report/ajreport/dashboard/designer/tools/types'
export const widgetBarchart = {
  code: 'widget-barchart',
  type: 'barChart',
  tabName: '柱狀圖',
  label: '柱狀圖',
  icon: 'iconzhuzhuangtu',
  options: {
    // 配置
    setup: [
      {
        type: 'el-input-text',
        label: '圖層名稱',
        name: 'layerName',
        required: false,
        placeholder: '',
        value: '柱狀圖'
      },
      {
        type: 'el-switch',
        label: '豎展示',
        name: 'verticalShow',
        required: false,
        placeholder: '',
        value: false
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
          name: '柱體設定',
          list: [
            {
              type: 'el-slider',
              label: '最大寬度',
              name: 'maxWidth',
              required: false,
              placeholder: '',
              value: 15
            },
            {
              type: 'el-slider',
              label: '圓角',
              name: 'radius',
              require: false,
              placeholder: '',
              value: 5
            },
            {
              type: 'el-slider',
              label: '間距',
              name: 'barGap',
              required: false,
              placeholder: '',
              value: 10
            },
            {
              type: 'el-slider',
              label: '最小高度',
              name: 'minHeight',
              require: false,
              placeholder: '',
              value: 0
            },
            {
              type: 'el-select',
              label: '堆疊樣式',
              name: 'stackStyle',
              required: false,
              placeholder: '',
              selectOptions: [
                { code: 'leftRight', name: '左右堆疊' },
                { code: 'upDown', name: '上下堆疊' }
              ],
              value: 'leftRight'
            },
            {
              type: 'el-switch',
              label: '背景顯示',
              name: 'isShowBackground',
              require: false,
              placeholder: '',
              value: true
            },
            {
              type: 'vue-color',
              label: '背景顏色',
              name: 'backgroundStyleColor',
              required: false,
              placeholder: '',
              value: 'rgba(180, 180, 180, 0.2)'
            },
            {
              type: 'vue-color',
              label: '描邊顏色',
              name: 'backgroundStyleBorderColor',
              required: false,
              placeholder: '',
              value: '#000'
            },
            {
              type: 'el-input-number',
              label: '描邊寬度',
              name: 'backgroundStyleBorderWidth',
              required: false,
              placeholder: '',
              value: 0
            },
            {
              type: 'el-select',
              label: '描邊型別',
              name: 'backgroundStyleBorderType',
              required: false,
              placeholder: '',
              selectOptions: [
                { code: 'solid', name: '實線' },
                { code: 'dashed', name: '虛線' },
                { code: 'dotted', name: '斑點' }
              ],
              value: 'dashed'
            },
            {
              type: 'el-input-number',
              label: '陰影模糊',
              name: 'backgroundStyleShadowBlur',
              required: false,
              placeholder: '',
              value: 10
            },
            {
              type: 'vue-color',
              label: '陰影顏色',
              name: 'backgroundStyleShadowColor',
              required: false,
              placeholder: '',
              value: 'rgba(0, 0, 0, 0.5)'
            },
            {
              type: 'el-slider',
              label: '透明度',
              name: 'backgroundStyleOpacity',
              require: false,
              placeholder: '',
              value: 100
            }
          ]
        },
        {
          name: 'X軸設定',
          list: [
            {
              type: 'el-switch',
              label: 'X軸顯示',
              name: 'isShowX',
              required: false,
              placeholder: '',
              value: true
            },
            {
              type: 'el-switch',
              label: '數值顯示',
              name: 'isShowAxisLabelX',
              require: false,
              placeholder: '',
              value: true
            },
            {
              type: 'el-input-text',
              label: '最大值',
              name: 'maxX',
              required: false,
              placeholder: '',
              value: ''
            },
            {
              type: 'el-input-text',
              label: '最小值',
              name: 'minX',
              required: false,
              placeholder: '',
              value: ''
            },
            {
              type: 'el-select',
              label: '數值位置',
              name: 'positionX',
              required: false,
              placeholder: '',
              selectOptions: [
                { code: 'top', name: '頂' },
                { code: 'bottom', name: '底' }
              ],
              value: 'bottom'
            },
            {
              type: 'el-input-number',
              label: '數值距離',
              name: 'offsetX',
              required: false,
              placeholder: '',
              value: 0
            },
            {
              type: 'vue-color',
              label: '數值顏色',
              name: 'textColorX',
              required: false,
              placeholder: '',
              value: '#fff'
            },
            {
              type: 'el-input-number',
              label: '數值字號',
              name: 'textFontSizeX',
              required: false,
              placeholder: '',
              value: 14
            },
            {
              type: 'el-select',
              label: '數值粗細',
              name: 'textFontWeightX',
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
              name: 'textFontStyleX',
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
              name: 'textFontFamilyX',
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
              type: 'el-switch',
              label: '數值自動換行',
              name: 'textRowsBreakAuto',
              required: false,
              placeholder: '',
              value: false
            },
            {
              type: 'el-input-text',
              label: '數值行數',
              name: 'textRowsNum',
              required: false,
              placeholder: '',
              value: ''
            },
            {
              type: 'el-input-number',
              label: '數值間隔',
              name: 'textIntervalX',
              required: false,
              placeholder: '',
              value: ''
            },
            {
              type: 'el-input-number',
              label: '數值角度',
              name: 'textAngleX',
              required: false,
              placeholder: '',
              value: 0
            },
            {
              type: 'el-switch',
              label: '座標軸顯示',
              name: 'isShowAxisLineX',
              require: false,
              placeholder: '',
              value: true
            },
            {
              type: 'el-switch',
              label: '座標軸反轉',
              name: 'reversalX',
              required: false,
              placeholder: '',
              value: false
            },
            {
              type: 'vue-color',
              label: '座標軸顏色',
              name: 'lineColorX',
              required: false,
              placeholder: '',
              value: '#fff'
            },
            {
              type: 'el-input-number',
              label: '座標軸寬度',
              name: 'lineWidthX',
              required: false,
              placeholder: '',
              value: 1
            },
            {
              type: 'el-input-text',
              label: '座標名',
              name: 'nameX',
              required: false,
              placeholder: '',
              value: ''
            },
            {
              type: 'el-select',
              label: '座標名位置',
              name: 'nameLocationX',
              required: false,
              placeholder: '',
              selectOptions: [
                { code: 'start', name: '起點' },
                { code: 'center', name: '中間' },
                { code: 'end', name: '終點' }
              ],
              value: 'end'
            },
            {
              type: 'vue-color',
              label: '座標名顏色',
              name: 'nameColorX',
              required: false,
              placeholder: '',
              value: '#fff'
            },
            {
              type: 'el-input-number',
              label: '座標名字號',
              name: 'nameFontSizeX',
              required: false,
              placeholder: '',
              value: 14
            },
            {
              type: 'el-select',
              label: '座標名粗細',
              name: 'nameFontWeightX',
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
              label: '座標名風格',
              name: 'nameFontStyleX',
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
              label: '座標名字型',
              name: 'nameFontFamilyX',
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
              type: 'el-switch',
              label: '分割線顯示',
              name: 'isShowSplitLineX',
              require: false,
              placeholder: '',
              value: false
            },
            {
              type: 'vue-color',
              label: '分割線顏色',
              name: 'splitLineColorX',
              required: false,
              placeholder: '',
              value: '#fff'
            },
            {
              type: 'el-input-number',
              label: '分割線寬度',
              name: 'splitLineWidthX',
              required: false,
              placeholder: '',
              value: 1
            }
          ]
        },
        {
          name: 'Y軸設定',
          list: [
            {
              type: 'el-switch',
              label: 'Y軸顯示',
              name: 'isShowY',
              require: false,
              placeholder: '',
              value: true
            },
            {
              type: 'el-switch',
              label: '數值顯示',
              name: 'isShowAxisLabelY',
              require: false,
              placeholder: '',
              value: true
            },
            {
              type: 'el-input-text',
              label: '最大值',
              name: 'maxY',
              required: false,
              placeholder: '',
              value: ''
            },
            {
              type: 'el-input-text',
              label: '最小值',
              name: 'minY',
              required: false,
              placeholder: '',
              value: ''
            },
            {
              type: 'el-select',
              label: '數值位置',
              name: 'positionY',
              required: false,
              placeholder: '',
              selectOptions: [
                { code: 'left', name: '左' },
                { code: 'right', name: '右' }
              ],
              value: 'left'
            },
            {
              type: 'el-input-number',
              label: '數值距離',
              name: 'offsetY',
              required: false,
              placeholder: '',
              value: 0
            },
            {
              type: 'vue-color',
              label: '數值顏色',
              name: 'textColorY',
              required: false,
              placeholder: '',
              value: '#fff'
            },
            {
              type: 'el-input-number',
              label: '數值字號',
              name: 'textFontSizeY',
              required: false,
              placeholder: '',
              value: 14
            },
            {
              // 空為自適應（原行為）；填畫素寬度後多個圖表的繪圖區對齊，超寬的標籤截斷
              type: 'el-input-text',
              label: '標籤寬度',
              name: 'labelWidthY',
              required: false,
              placeholder: '空為自適應',
              value: ''
            },
            {
              type: 'el-select',
              label: '數值粗細',
              name: 'textFontWeightY',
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
              name: 'textFontStyleY',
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
              name: 'textFontFamilyY',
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
              type: 'el-switch',
              label: '縮放',
              name: 'scale',
              require: false,
              placeholder: '',
              value: false
            },
            {
              type: 'el-input-number',
              label: '均分',
              name: 'splitNumberY',
              required: false,
              placeholder: '',
              value: ''
            },
            {
              type: 'el-input-number',
              label: '數值角度',
              name: 'textAngleY',
              required: false,
              placeholder: '',
              value: 0
            },
            {
              type: 'el-switch',
              label: '座標軸顯示',
              name: 'isShowAxisLineY',
              require: false,
              placeholder: '',
              value: true
            },
            {
              type: 'el-switch',
              label: '座標軸反轉',
              name: 'reversalY',
              required: false,
              placeholder: '',
              value: false
            },
            {
              type: 'vue-color',
              label: '座標軸顏色',
              name: 'lineColorY',
              required: false,
              placeholder: '',
              value: '#fff'
            },
            {
              type: 'el-input-number',
              label: '座標軸寬度',
              name: 'lineWidthY',
              required: false,
              placeholder: '',
              value: 1
            },
            {
              type: 'el-input-text',
              label: '座標名',
              name: 'textNameY',
              require: false,
              placeholder: '',
              value: ''
            },
            {
              type: 'el-select',
              label: '座標名位置',
              name: 'nameLocationY',
              required: false,
              placeholder: '',
              selectOptions: [
                { code: 'start', name: '起點' },
                { code: 'center', name: '中間' },
                { code: 'end', name: '終點' }
              ],
              value: 'end'
            },
            {
              type: 'vue-color',
              label: '座標名顏色',
              name: 'nameColorY',
              required: false,
              placeholder: '',
              value: '#fff'
            },
            {
              type: 'el-input-number',
              label: '座標名字號',
              name: 'nameFontSizeY',
              required: false,
              placeholder: '',
              value: 14
            },
            {
              type: 'el-select',
              label: '座標名粗細',
              name: 'nameFontWeightY',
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
              label: '座標名風格',
              name: 'nameFontStyleY',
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
              label: '座標名字型',
              name: 'nameFontFamilyY',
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
              type: 'el-switch',
              label: '分割線顯示',
              name: 'isShowSplitLineY',
              require: false,
              placeholder: '',
              value: false
            },
            {
              type: 'vue-color',
              label: '分割線顏色',
              name: 'splitLineColorY',
              required: false,
              placeholder: '',
              value: '#fff'
            },
            {
              type: 'el-input-number',
              label: '分割線寬度',
              name: 'splitLineWidthY',
              required: false,
              placeholder: '',
              value: 1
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
              required: false,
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
              value: 'top'
            },
            {
              type: 'el-input-number',
              label: '距離',
              name: 'fontDistance',
              required: false,
              placeholder: '',
              value: 10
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
              type: 'el-select',
              label: '觸發型別',
              name: 'tooltipTrigger',
              required: false,
              placeholder: '',
              selectOptions: [
                { code: 'item', name: '資料項' },
                { code: 'axis', name: '座標軸' }
              ],
              value: 'axis'
            },
            {
              type: 'el-select',
              label: '指示器型別',
              name: 'tooltipAxisPointerType',
              required: false,
              placeholder: '',
              selectOptions: [
                { code: 'none', name: '無' },
                { code: 'line', name: '直線' },
                { code: 'shadow', name: '陰影' },
                { code: 'cross', name: '十字準星' }
              ],
              value: 'shadow'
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
          name: '座標軸邊距設定',
          list: [
            {
              type: 'el-slider',
              label: '左邊距(畫素)',
              name: 'marginLeft',
              required: false,
              placeholder: '',
              value: 10
            },
            {
              type: 'el-slider',
              label: '右邊距(畫素)',
              name: 'marginRight',
              required: false,
              placeholder: '',
              value: 50
            },
            {
              type: 'el-slider',
              label: '頂邊距(畫素)',
              name: 'marginTop',
              required: false,
              placeholder: '',
              value: 50
            },
            {
              type: 'el-slider',
              label: '底邊距(畫素)',
              name: 'marginBottom',
              required: false,
              placeholder: '',
              value: 10
            }
          ]
        },
        {
          name: '自定義配色',
          list: [
            {
              type: 'el-select',
              label: '配色樣式',
              name: 'colorStyle',
              required: false,
              placeholder: '',
              selectOptions: [
                { code: 'same', name: '同色' },
                { code: 'unsame', name: '異色' }
              ],
              value: 'same'
            },
            {
              type: 'customColor',
              label: '',
              name: 'customColor',
              required: false,
              value: [
                { color: '#ff7f50' },
                { color: '#87cefa' },
                { color: '#da70d6' },
                { color: '#32cd32' },
                { color: '#6495ed' }
              ]
            },
            {
              // 值不小於閾值的柱子用該顏色，多段取閾值最大的一段，其餘柱子仍按上面的配色；為空不生效
              type: 'el-input-text',
              label: '按值配色',
              name: 'valueColor',
              required: false,
              placeholder: '閾值:顏色|閾值:顏色，如 80:#E01F28|60:#E4D225',
              value: ''
            }
          ]
        },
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
        },
        {
          // 點選圖表時跳轉連結或在彈窗中開啟（只在預覽、匿名分享中執行），與元件聯動同時生效，見 useWidget 的 runClickAction
          name: '點選動作',
          list: [
            {
              type: 'el-select',
              label: '點選動作',
              name: 'clickAction',
              required: false,
              placeholder: '',
              selectOptions: [
                { code: 'none', name: '無' },
                { code: 'link', name: '跳轉連結' },
                { code: 'dialog', name: '彈窗' }
              ],
              value: 'none'
            },
            {
              type: 'el-input-text',
              label: '目標地址',
              name: 'clickUrl',
              required: false,
              placeholder: 'http(s) 或本站路徑，可用 {name}、{value}、{seriesName}',
              value: ''
            },
            {
              type: 'el-select',
              label: '跳轉方式',
              name: 'clickJumpMode',
              required: false,
              placeholder: '',
              selectOptions: [
                { code: 'other', name: '新視窗' },
                { code: 'self', name: '本視窗' }
              ],
              value: 'other'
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
          { axis: '蘋果', data: 1000 },
          { axis: '三星', data: 2229 },
          { axis: '小米', data: 3879 },
          { axis: 'oppo', data: 2379 },
          { axis: 'vivo', data: 4079 }
        ]
      },
      {
        type: 'dycustComponents',
        label: '',
        name: 'dynamicData',
        required: false,
        placeholder: '',
        relactiveDom: 'dataType',
        relactiveDomValue: 'dynamicData',
        chartType: 'widget-barchart',
        dictKey: 'BAR_PROPERTIES',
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
        value: 200
      }
    ],
    // 事件
    methods: []
  }
} satisfies WidgetTool
