/*
 * @Descripttion: 折線對比圖 json
 * @version:
 * @Author: foming
 * @Date: 2021-08-29 07:39:35
 * @LastEditors: qianlishi qianlishi@anji-plus.com
 * @LastEditTime: 2023-01-10 14:05:37
 */
import type { WidgetTool } from '@/views/report/ajreport/dashboard/designer/tools/types'
export const widgetLineCompare = {
  code: 'widgetLineCompareChart',
  type: 'lineChart',
  tabName: '折線圖',
  label: '折線對比圖',
  icon: 'iconzhexian',
  options: {
    // 配置
    setup: [
      {
        type: 'el-input-text',
        label: '圖層名稱',
        name: 'layerName',
        required: false,
        placeholder: '',
        value: '折線對比圖'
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
          name: '折線設定',
          list: [
            {
              type: 'el-switch',
              label: '標記點',
              name: 'markPoint',
              required: false,
              placeholder: '',
              value: true
            },
            {
              type: 'el-slider',
              label: '點大小',
              name: 'pointSize',
              required: false,
              placeholder: '',
              value: 5
            },
            {
              type: 'el-select',
              label: '點樣式',
              name: 'symbol',
              required: false,
              placeholder: '',
              selectOptions: [
                { code: 'circle', name: '實心點' },
                { code: 'emptyCircle', name: '空心點' }
              ],
              value: 'circle'
            },
            {
              type: 'el-switch',
              label: '平滑曲線',
              name: 'smoothCurve',
              required: false,
              placeholder: '',
              value: true
            },
            {
              type: 'el-slider',
              label: '線條寬度',
              name: 'lineWidth',
              required: false,
              placeholder: '',
              value: 5
            },
            {
              type: 'el-switch',
              label: '面積堆積',
              name: 'area',
              required: false,
              placeholder: '',
              value: true
            },
            {
              type: 'el-slider',
              label: '面積厚度',
              name: 'areaThickness',
              required: false,
              placeholder: '',
              value: 15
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
              type: 'el-input-number',
              label: '數值間隔',
              name: 'textIntervalX',
              required: false,
              placeholder: '',
              value: ''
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
            }
          ]
        },
        {
          name: '上Y軸設定',
          list: [
            {
              type: 'el-switch',
              label: '上Y軸顯示',
              name: 'isShowYTop',
              required: false,
              placeholder: '',
              value: true
            },
            {
              type: 'el-switch',
              label: '數值顯示',
              name: 'isShowAxisLabelYTop',
              require: false,
              placeholder: '',
              value: true
            },
            {
              type: 'el-input-text',
              label: '最大值',
              name: 'maxYTop',
              required: false,
              placeholder: '',
              value: ''
            },
            {
              type: 'el-input-text',
              label: '最小值',
              name: 'minYTop',
              required: false,
              placeholder: '',
              value: ''
            },
            {
              type: 'el-select',
              label: '數值位置',
              name: 'positionYTop',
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
              name: 'offsetYTop',
              required: false,
              placeholder: '',
              value: 0
            },
            {
              type: 'vue-color',
              label: '數值顏色',
              name: 'textColorYTop',
              required: false,
              placeholder: '',
              value: '#fff'
            },
            {
              type: 'el-input-number',
              label: '數值字號',
              name: 'textFontSizeYTop',
              required: false,
              placeholder: '',
              value: 14
            },
            {
              type: 'el-select',
              label: '數值粗細',
              name: 'textFontWeightYTop',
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
              name: 'textFontStyleYTop',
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
              name: 'textFontFamilyYTop',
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
              name: 'scaleYTop',
              required: false,
              placeholder: '',
              value: false
            },
            {
              type: 'el-input-number',
              label: '均分',
              name: 'splitNumberYTop',
              required: false,
              placeholder: '',
              value: ''
            },
            {
              type: 'el-input-number',
              label: '數值角度',
              name: 'textAngleYTop',
              required: false,
              placeholder: '',
              value: 0
            },
            {
              type: 'el-switch',
              label: '座標軸顯示',
              name: 'isShowAxisLineYTop',
              require: false,
              placeholder: '',
              value: true
            },
            {
              type: 'vue-color',
              label: '座標軸顏色',
              name: 'lineColorYTop',
              required: false,
              placeholder: '',
              value: '#fff'
            },
            {
              type: 'el-input-number',
              label: '座標軸寬度',
              name: 'lineWidthYTop',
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
              name: 'isShowSplitLineYTop',
              require: false,
              placeholder: '',
              value: false
            },
            {
              type: 'vue-color',
              label: '分割線顏色',
              name: 'splitLineColorYTop',
              required: false,
              placeholder: '',
              value: '#fff'
            },
            {
              type: 'el-input-number',
              label: '分割線寬度',
              name: 'splitLineWidthYTop',
              required: false,
              placeholder: '',
              value: 1
            }
          ]
        },
        {
          name: '下Y軸設定',
          list: [
            {
              type: 'el-switch',
              label: '下Y軸顯示',
              name: 'isShowYBottom',
              required: false,
              placeholder: '',
              value: true
            },
            {
              type: 'el-switch',
              label: '數值顯示',
              name: 'isShowAxisLabelYBottom',
              require: false,
              placeholder: '',
              value: true
            },
            {
              type: 'el-input-text',
              label: '最大值',
              name: 'maxYBottom',
              required: false,
              placeholder: '',
              value: ''
            },
            {
              type: 'el-input-text',
              label: '最小值',
              name: 'minYBottom',
              required: false,
              placeholder: '',
              value: ''
            },
            {
              type: 'el-select',
              label: '數值位置',
              name: 'positionYBottom',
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
              name: 'offsetYBottom',
              required: false,
              placeholder: '',
              value: 0
            },
            {
              type: 'vue-color',
              label: '數值顏色',
              name: 'textColorYBottom',
              required: false,
              placeholder: '',
              value: '#fff'
            },
            {
              type: 'el-input-number',
              label: '數值字號',
              name: 'textFontSizeYBottom',
              required: false,
              placeholder: '',
              value: 14
            },
            {
              type: 'el-select',
              label: '數值粗細',
              name: 'textFontWeightYBottom',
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
              name: 'textFontStyleYBottom',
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
              name: 'textFontFamilyYBottom',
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
              name: 'scaleYBottom',
              required: false,
              placeholder: '',
              value: false
            },
            {
              type: 'el-input-number',
              label: '均分',
              name: 'splitNumberYBottom',
              required: false,
              placeholder: '',
              value: ''
            },
            {
              type: 'el-input-number',
              label: '數值角度',
              name: 'textAngleYBottom',
              required: false,
              placeholder: '',
              value: 0
            },
            {
              type: 'el-switch',
              label: '座標軸顯示',
              name: 'isShowAxisLineYBottom',
              require: false,
              placeholder: '',
              value: true
            },
            {
              type: 'vue-color',
              label: '座標軸顏色',
              name: 'lineColorYBottom',
              required: false,
              placeholder: '',
              value: '#fff'
            },
            {
              type: 'el-input-number',
              label: '座標軸寬度',
              name: 'lineWidthYBottom',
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
              name: 'isShowSplitLineYBottom',
              require: false,
              placeholder: '',
              value: false
            },
            {
              type: 'vue-color',
              label: '分割線顏色',
              name: 'splitLineColorYBottom',
              required: false,
              placeholder: '',
              value: '#fff'
            },
            {
              type: 'el-input-number',
              label: '分割線寬度',
              name: 'splitLineWidthYBottom',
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
              name: 'tipsShow',
              required: false,
              placeholder: '',
              value: true
            },
            {
              type: 'el-select',
              label: '型別',
              name: 'tipsType',
              required: false,
              placeholder: '',
              selectOptions: [
                { code: 'line', name: '線形' },
                { code: 'cross', name: '十字形' }
              ],
              value: 'line'
            },
            {
              type: 'vue-color',
              label: '顏色',
              name: 'tipsColor',
              required: false,
              placeholder: '',
              value: '#00FEFF'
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
              value: 50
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
              value: [{ color: '#36c5e7' }, { color: '#e68b55' }]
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
          { axis: '07-25', name: 'success', data: '2' },
          { axis: '07-25', name: 'fail', data: '10' },
          { axis: '07-26', name: 'success', data: '5' },
          { axis: '07-26', name: 'fail', data: '20' },
          { axis: '07-27', name: 'success', data: '15' },
          { axis: '07-27', name: 'fail', data: '30' },
          { axis: '07-28', name: 'success', data: '10' },
          { axis: '07-28', name: 'fail', data: '12' },
          { axis: '07-29', name: 'success', data: '9' },
          { axis: '07-29', name: 'fail', data: '16' }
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
        chartType: 'widget-stackchart',
        dictKey: 'STACK_PROPERTIES',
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
        value: 650
      },
      {
        type: 'el-input-number',
        label: '高度',
        name: 'height',
        required: false,
        placeholder: '該容器在1080px大屏中的高度',
        value: 370
      }
    ]
  }
} satisfies WidgetTool
