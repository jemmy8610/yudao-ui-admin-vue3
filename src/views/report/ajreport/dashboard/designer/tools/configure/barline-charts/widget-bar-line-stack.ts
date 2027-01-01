/*
 * @Descripttion: 柱線堆疊圖
 * @Author: foming
 */
import type { WidgetTool } from '@/views/report/ajreport/dashboard/designer/tools/types'
export const widgetBarLineStack = {
  code: 'widgetBarLineStackChart',
  type: 'barlineCharts',
  tabName: '柱線圖',
  label: '柱線堆疊圖',
  icon: 'iconzhuxiantu',
  options: {
    // 配置
    setup: [
      {
        type: 'el-input-text',
        label: '圖層名稱',
        name: 'layerName',
        required: false,
        placeholder: '',
        value: '柱線堆疊圖'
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
              value: false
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
          name: '左Y軸設定',
          list: [
            {
              type: 'el-switch',
              label: '左Y軸顯示',
              name: 'isShowYLeft',
              require: false,
              placeholder: '',
              value: true
            },
            {
              type: 'el-switch',
              label: '數值顯示',
              name: 'isShowAxisLabelYLeft',
              require: false,
              placeholder: '',
              value: true
            },
            {
              type: 'el-input-text',
              label: '最大值',
              name: 'maxYLeft',
              required: false,
              placeholder: '',
              value: ''
            },
            {
              type: 'el-input-text',
              label: '最小值',
              name: 'minYLeft',
              required: false,
              placeholder: '',
              value: ''
            },
            {
              type: 'el-select',
              label: '數值位置',
              name: 'positionYLeft',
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
              name: 'offsetYLeft',
              required: false,
              placeholder: '',
              value: 0
            },
            {
              type: 'vue-color',
              label: '數值顏色',
              name: 'textColorYLeft',
              required: false,
              placeholder: '',
              value: '#fff'
            },
            {
              type: 'el-input-number',
              label: '數值字號',
              name: 'textFontSizeYLeft',
              required: false,
              placeholder: '',
              value: 14
            },
            {
              type: 'el-select',
              label: '數值粗細',
              name: 'textFontWeightYLeft',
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
              name: 'textFontStyleYLeft',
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
              name: 'textFontFamilyYLeft',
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
              name: 'scaleYLeft',
              require: false,
              placeholder: '',
              value: false
            },
            {
              type: 'el-input-number',
              label: '均分',
              name: 'splitNumberYLeft',
              required: false,
              placeholder: '',
              value: ''
            },
            {
              type: 'el-input-number',
              label: '數值角度',
              name: 'textAngleYLeft',
              required: false,
              placeholder: '',
              value: 0
            },
            {
              type: 'el-switch',
              label: '座標軸顯示',
              name: 'isShowAxisLineYLeft',
              require: false,
              placeholder: '',
              value: true
            },
            {
              type: 'vue-color',
              label: '座標軸顏色',
              name: 'lineColorYLeft',
              required: false,
              placeholder: '',
              value: '#fff'
            },
            {
              type: 'el-input-number',
              label: '座標軸寬度',
              name: 'lineWidthYLeft',
              required: false,
              placeholder: '',
              value: 1
            },
            {
              type: 'el-input-text',
              label: '座標名',
              name: 'textNameYLeft',
              require: false,
              placeholder: '',
              value: ''
            },
            {
              type: 'el-select',
              label: '座標名位置',
              name: 'nameLocationYLeft',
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
              name: 'nameColorYLeft',
              required: false,
              placeholder: '',
              value: '#fff'
            },
            {
              type: 'el-input-number',
              label: '座標名字號',
              name: 'nameFontSizeYLeft',
              required: false,
              placeholder: '',
              value: 14
            },
            {
              type: 'el-select',
              label: '座標名粗細',
              name: 'nameFontWeightYLeft',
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
              name: 'nameFontStyleYLeft',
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
              name: 'nameFontFamilyYLeft',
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
              name: 'isShowSplitLineYLeft',
              require: false,
              placeholder: '',
              value: false
            },
            {
              type: 'vue-color',
              label: '分割線顏色',
              name: 'splitLineColorYLeft',
              required: false,
              placeholder: '',
              value: '#fff'
            },
            {
              type: 'el-input-number',
              label: '分割線寬度',
              name: 'splitLineFontWidthYLeft',
              required: false,
              placeholder: '',
              value: 1
            }
          ]
        },
        {
          name: '右Y軸設定',
          list: [
            {
              type: 'el-switch',
              label: '右Y軸顯示',
              name: 'isShowYRight',
              require: false,
              placeholder: '',
              value: true
            },
            {
              type: 'el-switch',
              label: '數值顯示',
              name: 'isShowAxisLabelYRight',
              require: false,
              placeholder: '',
              value: true
            },
            {
              type: 'el-input-text',
              label: '最大值',
              name: 'maxYRight',
              required: false,
              placeholder: '',
              value: ''
            },
            {
              type: 'el-input-text',
              label: '最小值',
              name: 'minYRight',
              required: false,
              placeholder: '',
              value: ''
            },
            {
              type: 'el-select',
              label: '數值位置',
              name: 'positionYRight',
              required: false,
              placeholder: '',
              selectOptions: [
                { code: 'left', name: '左' },
                { code: 'right', name: '右' }
              ],
              value: 'right'
            },
            {
              type: 'vue-color',
              label: '數值顏色',
              name: 'textColorYRight',
              required: false,
              placeholder: '',
              value: '#fff'
            },
            {
              type: 'el-input-number',
              label: '數值字號',
              name: 'textFontSizeYRight',
              required: false,
              placeholder: '',
              value: 14
            },
            {
              type: 'el-select',
              label: '數值粗細',
              name: 'textFontWeightYRight',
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
              name: 'textFontStyleYRight',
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
              name: 'textFontFamilyYRight',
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
              name: 'scaleYRight',
              require: false,
              placeholder: '',
              value: false
            },
            {
              type: 'el-input-number',
              label: '均分',
              name: 'splitNumberYRight',
              required: false,
              placeholder: '',
              value: ''
            },
            {
              type: 'el-input-number',
              label: '數值角度',
              name: 'textAngleYRight',
              required: false,
              placeholder: '',
              value: 0
            },
            {
              type: 'el-switch',
              label: '座標軸顯示',
              name: 'isShowAxisLineYRight',
              require: false,
              placeholder: '',
              value: true
            },
            {
              type: 'vue-color',
              label: '座標軸顏色',
              name: 'lineColorYRight',
              required: false,
              placeholder: '',
              value: '#fff'
            },
            {
              type: 'el-input-number',
              label: '座標軸寬度',
              name: 'lineWidthYRight',
              required: false,
              placeholder: '',
              value: 1
            },
            {
              type: 'el-input-text',
              label: '座標名',
              name: 'textNameYRight',
              require: false,
              placeholder: '',
              value: ''
            },
            {
              type: 'el-select',
              label: '座標名位置',
              name: 'nameLocationYRight',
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
              name: 'nameColorYRight',
              required: false,
              placeholder: '',
              value: '#fff'
            },
            {
              type: 'el-input-number',
              label: '座標名字號',
              name: 'nameFontSizeYRight',
              required: false,
              placeholder: '',
              value: 14
            },
            {
              type: 'el-select',
              label: '座標名粗細',
              name: 'nameFontWeightYRight',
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
              name: 'nameFontStyleYRight',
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
              name: 'nameFontFamilyYRight',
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
              name: 'isShowSplitLineYRight',
              require: false,
              placeholder: '',
              value: false
            },
            {
              type: 'vue-color',
              label: '分割線顏色',
              name: 'splitLineColorYRight',
              required: false,
              placeholder: '',
              value: '#fff'
            },
            {
              type: 'el-input-number',
              label: '分割線寬度',
              name: 'splitLineFontWidthYRight',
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
          name: '柱體數值設定',
          list: [
            {
              type: 'el-switch',
              label: '顯示',
              name: 'isShowBar',
              required: false,
              placeholder: '',
              value: false
            },
            {
              type: 'el-switch',
              label: '百分比符號顯示',
              name: 'percentSignBar',
              required: false,
              placeholder: '',
              value: false
            },
            {
              type: 'el-select',
              label: '位置',
              name: 'fontPositionBar',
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
              name: 'fontDistanceBar',
              required: false,
              placeholder: '',
              value: 10
            },
            {
              type: 'vue-color',
              label: '字型顏色',
              name: 'fontColorBar',
              required: false,
              placeholder: '',
              value: '#fff'
            },
            {
              type: 'el-input-number',
              label: '字型字號',
              name: 'fontSizeBar',
              required: false,
              placeholder: '',
              value: 12
            },
            {
              type: 'el-select',
              label: '字型粗細',
              name: 'fontWeightBar',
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
              name: 'fontStyleBar',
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
              name: 'fontFamilyBar',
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
          name: '折線數值設定',
          list: [
            {
              type: 'el-switch',
              label: '顯示',
              name: 'isShowLine',
              required: false,
              placeholder: '',
              value: false
            },
            {
              type: 'el-switch',
              label: '百分比符號顯示',
              name: 'percentSignLine',
              required: false,
              placeholder: '',
              value: false
            },
            {
              type: 'el-select',
              label: '位置',
              name: 'fontPositionLine',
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
              name: 'fontDistanceLine',
              required: false,
              placeholder: '',
              value: 0
            },
            {
              type: 'vue-color',
              label: '字型顏色',
              name: 'fontColorLine',
              required: false,
              placeholder: '',
              value: '#fff'
            },
            {
              type: 'el-input-number',
              label: '字型字號',
              name: 'fontSizeLine',
              required: false,
              placeholder: '',
              value: 12
            },
            {
              type: 'el-select',
              label: '字型粗細',
              name: 'fontWeightLine',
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
              name: 'fontStyleLine',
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
              name: 'fontFamilyLine',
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
          { axis: '2021-07', name: 'A', bar: '12', line: '20' },
          { axis: '2021-07', name: 'B', bar: '20', line: '12' },
          { axis: '2021-08', name: 'A', bar: '0', line: '8' },
          { axis: '2021-08', name: 'B', bar: '5', line: '3' },
          { axis: '2021-09', name: 'A', bar: '15', line: '9' },
          { axis: '2021-09', name: 'B', bar: '30', line: '19' },
          { axis: '2021-10', name: 'A', bar: '10', line: '27' },
          { axis: '2021-10', name: 'B', bar: '24', line: '6' },
          { axis: '2021-11', name: 'A', bar: '23', line: '29' },
          { axis: '2021-11', name: 'B', bar: '8', line: '9' }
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
        value: 500
      },
      {
        type: 'el-input-number',
        label: '高度',
        name: 'height',
        required: false,
        placeholder: '該容器在1080px大屏中的高度',
        value: 250
      }
    ]
  }
} satisfies WidgetTool
