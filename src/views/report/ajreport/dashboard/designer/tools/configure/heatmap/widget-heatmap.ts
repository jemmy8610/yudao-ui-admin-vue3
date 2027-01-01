/*
 * @Descripttion: 熱力圖
 * @version:
 * @Author: whw
 * @Date: 2021-11-3
 * @LastEditors: qianlishi qianlishi@anji-plus.com
 * @LastEditTime: 2023-01-11 13:14:37
 */
import type { WidgetTool } from '@/views/report/ajreport/dashboard/designer/tools/types'
export const widgetHeatmap = {
  code: 'widget-heatmap',
  type: 'heatmap',
  tabName: '熱力圖',
  label: '熱力圖',
  icon: 'iconrelitu',
  options: {
    // 配置
    setup: [
      {
        type: 'el-input-text',
        label: '圖層名稱',
        name: 'layerName',
        required: false,
        placeholder: '',
        value: '熱力圖'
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
          name: '熱力圖設定',
          list: [
            {
              type: 'el-input-number',
              label: '最小值',
              name: 'dataMin',
              required: false,
              placeholder: '',
              value: 0
            },
            {
              type: 'el-input-number',
              label: '最大值',
              name: 'dataMax',
              required: false,
              placeholder: '',
              value: 5000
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
              type: 'el-select',
              label: '圖例型別',
              name: 'visualMapType',
              required: false,
              placeholder: '',
              selectOptions: [
                { code: 'continuous', name: '連續型' },
                { code: 'piecewise', name: '分段型' }
              ],
              value: 'continuous'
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
              value: 120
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
              type: 'el-select',
              label: '位置',
              name: 'fontPosition',
              required: false,
              placeholder: '',
              selectOptions: [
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
              label: '頂邊距(畫素)',
              name: 'marginTop',
              required: false,
              placeholder: '',
              value: 50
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
              type: 'customColor',
              label: '',
              name: 'legendColorList',
              required: false,
              value: [
                { color: '#abd9e9' },
                { color: '#74add1' },
                { color: '#4575b4' },
                { color: '#313695' }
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
          { axis: '0', yaxis: '0', num: 3320 },
          { axis: '0', yaxis: '1', num: 1561 },
          { axis: '0', yaxis: '2', num: 3194 },
          { axis: '0', yaxis: '3', num: 2899 },
          { axis: '0', yaxis: '4', num: 2363 },
          { axis: '0', yaxis: '5', num: 3945 },
          { axis: '0', yaxis: '6', num: 2051 },
          { axis: '0', yaxis: '7', num: 3657 },
          { axis: '0', yaxis: '8', num: 3304 },
          { axis: '0', yaxis: '9', num: 2990 },
          { axis: '1', yaxis: '9', num: 2663 },
          { axis: '1', yaxis: '0', num: 378 },
          { axis: '1', yaxis: '1', num: 4076 },
          { axis: '1', yaxis: '2', num: 3178 },
          { axis: '1', yaxis: '3', num: 1501 },
          { axis: '1', yaxis: '4', num: 1660 },
          { axis: '1', yaxis: '5', num: 726 },
          { axis: '1', yaxis: '6', num: 4148 },
          { axis: '1', yaxis: '7', num: 720 },
          { axis: '1', yaxis: '8', num: 430 },
          { axis: '2', yaxis: '9', num: 2983 },
          { axis: '2', yaxis: '0', num: 1917 },
          { axis: '2', yaxis: '1', num: 1188 },
          { axis: '2', yaxis: '2', num: 3581 },
          { axis: '2', yaxis: '3', num: 1781 },
          { axis: '2', yaxis: '4', num: 4725 },
          { axis: '2', yaxis: '5', num: 4077 },
          { axis: '2', yaxis: '6', num: 299 },
          { axis: '2', yaxis: '7', num: 4828 },
          { axis: '2', yaxis: '8', num: 1778 },
          { axis: '3', yaxis: '9', num: 3171 },
          { axis: '3', yaxis: '0', num: 2944 },
          { axis: '3', yaxis: '1', num: 763 },
          { axis: '3', yaxis: '2', num: 1678 },
          { axis: '3', yaxis: '3', num: 1765 },
          { axis: '3', yaxis: '4', num: 2949 },
          { axis: '3', yaxis: '5', num: 966 },
          { axis: '3', yaxis: '6', num: 4622 },
          { axis: '3', yaxis: '7', num: 2818 },
          { axis: '3', yaxis: '8', num: 3913 },
          { axis: '4', yaxis: '9', num: 4382 },
          { axis: '4', yaxis: '0', num: 1670 },
          { axis: '4', yaxis: '1', num: 4532 },
          { axis: '4', yaxis: '2', num: 2116 },
          { axis: '4', yaxis: '3', num: 2383 },
          { axis: '4', yaxis: '4', num: 510 },
          { axis: '4', yaxis: '5', num: 33 },
          { axis: '4', yaxis: '6', num: 4974 },
          { axis: '4', yaxis: '7', num: 3627 },
          { axis: '4', yaxis: '8', num: 2737 },
          { axis: '5', yaxis: '9', num: 656 },
          { axis: '5', yaxis: '0', num: 3689 },
          { axis: '5', yaxis: '1', num: 713 },
          { axis: '5', yaxis: '2', num: 3551 },
          { axis: '5', yaxis: '3', num: 3159 },
          { axis: '5', yaxis: '4', num: 4150 },
          { axis: '5', yaxis: '5', num: 1416 },
          { axis: '5', yaxis: '6', num: 3021 },
          { axis: '5', yaxis: '7', num: 1778 },
          { axis: '5', yaxis: '8', num: 863 },
          { axis: '6', yaxis: '9', num: 772 },
          { axis: '6', yaxis: '0', num: 1675 },
          { axis: '6', yaxis: '1', num: 1323 },
          { axis: '6', yaxis: '2', num: 2023 },
          { axis: '6', yaxis: '3', num: 43 },
          { axis: '6', yaxis: '4', num: 4964 },
          { axis: '6', yaxis: '5', num: 4781 },
          { axis: '6', yaxis: '6', num: 2608 },
          { axis: '6', yaxis: '7', num: 2278 },
          { axis: '6', yaxis: '8', num: 3285 },
          { axis: '7', yaxis: '9', num: 1977 },
          { axis: '7', yaxis: '0', num: 882 },
          { axis: '7', yaxis: '1', num: 2434 },
          { axis: '7', yaxis: '2', num: 4694 },
          { axis: '7', yaxis: '3', num: 3022 },
          { axis: '7', yaxis: '4', num: 1798 },
          { axis: '7', yaxis: '5', num: 2503 },
          { axis: '7', yaxis: '6', num: 693 },
          { axis: '7', yaxis: '7', num: 275 },
          { axis: '7', yaxis: '8', num: 3774 },
          { axis: '8', yaxis: '9', num: 1386 },
          { axis: '8', yaxis: '0', num: 1212 },
          { axis: '8', yaxis: '1', num: 1982 },
          { axis: '8', yaxis: '2', num: 1509 },
          { axis: '8', yaxis: '3', num: 94 },
          { axis: '8', yaxis: '4', num: 2082 },
          { axis: '8', yaxis: '5', num: 3930 },
          { axis: '8', yaxis: '6', num: 4528 },
          { axis: '8', yaxis: '7', num: 1861 },
          { axis: '8', yaxis: '8', num: 4582 },
          { axis: '9', yaxis: '9', num: 3038 },
          { axis: '9', yaxis: '0', num: 4038 },
          { axis: '9', yaxis: '1', num: 357 },
          { axis: '9', yaxis: '2', num: 306 },
          { axis: '9', yaxis: '3', num: 479 },
          { axis: '9', yaxis: '4', num: 823 },
          { axis: '9', yaxis: '5', num: 3442 },
          { axis: '9', yaxis: '6', num: 904 },
          { axis: '9', yaxis: '7', num: 399 },
          { axis: '9', yaxis: '8', num: 4869 }
        ]
      },
      {
        type: 'dycustComponents',
        label: '',
        name: 'dynamicData',
        required: false,
        placeholder: '',
        relactiveDom: 'dataType',
        chartType: 'widget-coord',
        relactiveDomValue: 'dynamicData',
        dictKey: 'COORD_PROPERTIES',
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
        value: 700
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
