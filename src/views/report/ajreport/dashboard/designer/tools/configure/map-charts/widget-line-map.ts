/*
 * @Descripttion: 中國地圖 json
 * @version:
 * @Author: qianlishi
 * @Date: 2021-08-29 07:31:21
 * @LastEditors: qianlishi qianlishi@anji-plus.com
 * @LastEditTime: 2023-01-10 14:06:32
 */
import type { WidgetTool } from '@/views/report/ajreport/dashboard/designer/tools/types'
export const widgetLineMap = {
  code: 'widgetLineMap',
  type: 'mapChart',
  tabName: '地圖',
  label: '路線地圖',
  icon: 'icon-ditu1',
  options: {
    setup: [
      {
        type: 'el-input-text',
        label: '圖層名稱',
        name: 'layerName',
        required: false,
        placeholder: '',
        value: '路線圖'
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
        type: 'el-select',
        label: '地圖名稱',
        name: 'mapName',
        required: false,
        placeholder: '',
        selectOptions: [
          { code: 'world', name: '世界' },
          { code: 'china', name: '中國' },
          { code: '安徽', name: '安徽' },
          { code: '澳門', name: '澳門' },
          { code: '北京', name: '北京' },
          { code: '重慶', name: '重慶' },
          { code: '福建', name: '福建' },
          { code: '甘肅', name: '甘肅' },
          { code: '廣東', name: '廣東' },
          { code: '廣西', name: '廣西' },
          { code: '貴州', name: '貴州' },
          { code: '海南', name: '海南' },
          { code: '河北', name: '河北' },
          { code: '黑龍江', name: '黑龍江' },
          { code: '河南', name: '河南' },
          { code: '湖北', name: '湖北' },
          { code: '湖南', name: '湖南' },
          { code: '江蘇', name: '江蘇' },
          { code: '江西', name: '江西' },
          { code: '吉林', name: '吉林' },
          { code: '遼寧', name: '遼寧' },
          { code: '內蒙古', name: '內蒙古' },
          { code: '寧夏', name: '寧夏' },
          { code: '青海', name: '青海' },
          { code: '山東', name: '山東' },
          { code: '上海', name: '上海' },
          { code: '山西', name: '山西' },
          { code: '陝西', name: '陝西' },
          { code: '四川', name: '四川' },
          { code: '臺灣省', name: '臺灣省' },
          { code: '天津', name: '天津' },
          { code: '香港', name: '香港' },
          { code: '新疆', name: '新疆' },
          { code: '西藏', name: '西藏' },
          { code: '雲南', name: '雲南' },
          { code: '浙江', name: '浙江' }
        ],
        value: 'china'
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
          name: '地圖設定',
          list: [
            {
              type: 'el-switch',
              label: '文字顯示',
              name: 'isShowMap',
              required: false,
              placeholder: '',
              value: false
            },
            {
              type: 'el-input-number',
              label: '文字大小',
              name: 'fontSize',
              required: false,
              placeholder: '',
              value: 12
            },
            {
              type: 'vue-color',
              label: '文字顏色',
              name: 'fontColor',
              required: false,
              placeholder: '',
              value: '#D4EEFF'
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
              label: '文字風格',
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
              label: '文字字型',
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
            },
            {
              type: 'vue-color',
              label: '0%漸變色',
              name: 'fontColor0',
              required: false,
              placeholder: '',
              value: '#073684'
            },
            {
              type: 'vue-color',
              label: '100%漸變色',
              name: 'fontColor100',
              required: false,
              placeholder: '',
              value: '#061E3D'
            },
            {
              type: 'el-input-number',
              label: '邊界線寬度',
              name: 'borderWidth',
              required: false,
              placeholder: '',
              value: 0
            },
            {
              type: 'vue-color',
              label: '邊界線顏色',
              name: 'borderColor',
              required: false,
              placeholder: '',
              value: '#fff'
            },
            {
              type: 'el-select',
              label: '邊界線型別',
              name: 'borderType',
              required: false,
              placeholder: '',
              selectOptions: [
                { code: 'solid', name: '實線' },
                { code: 'dashed', name: '虛線' },
                { code: 'dotted', name: '斑點' }
              ],
              value: 'solid'
            },
            {
              type: 'vue-color',
              label: '陰影顏色',
              name: 'shadowColor',
              required: false,
              placeholder: '',
              value: 'rgba(10,76,139,1)'
            },
            {
              type: 'el-input-number',
              label: '陰影模糊係數',
              name: 'shadowBlur',
              required: false,
              placeholder: '',
              value: 10
            },
            {
              type: 'el-slider',
              label: '透明度',
              name: 'opacity',
              required: false,
              placeholder: '',
              value: 100
            }
          ]
        },
        {
          name: '地圖高亮設定',
          list: [
            {
              type: 'el-switch',
              label: '文字顯示',
              name: 'isShowEmphasisLabel',
              required: false,
              placeholder: '',
              value: true
            },
            {
              type: 'el-input-number',
              label: '文字大小',
              name: 'emphasisLabelFontSize',
              required: false,
              placeholder: '',
              value: 12
            },
            {
              type: 'vue-color',
              label: '文字顏色',
              name: 'emphasisLabelFontColor',
              required: false,
              placeholder: '',
              value: '#D4EEFF'
            },
            {
              type: 'el-select',
              label: '文字粗細',
              name: 'emphasisLabelFontWeight',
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
              label: '文字風格',
              name: 'emphasisLabelFontStyle',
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
              label: '文字字型',
              name: 'emphasisLabelFontFamily',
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
              label: '0%漸變色',
              name: 'emphasisLabelFontColor0',
              required: false,
              placeholder: '',
              value: '#073684'
            },
            {
              type: 'vue-color',
              label: '100%漸變色',
              name: 'emphasisLabelFontColor100',
              required: false,
              placeholder: '',
              value: 'rgba(199, 21, 133, 1)'
            }
          ]
        },
        {
          name: '路線設定',
          list: [
            {
              type: 'el-select',
              label: '圖示樣式',
              name: 'symbol',
              required: false,
              placeholder: '',
              selectOptions: [
                { code: 'arrow', name: '箭頭' },
                { code: 'plane', name: '飛機' }
              ],
              value: 'arrow'
            },
            {
              type: 'el-input-number',
              label: '動畫速度',
              name: 'symbolPeriod',
              required: false,
              placeholder: '',
              value: 4
            },
            {
              type: 'el-input-number',
              label: '圖示大小',
              name: 'symbolSize',
              required: false,
              placeholder: '',
              value: 10
            },
            {
              type: 'vue-color',
              label: '圖示顏色',
              name: 'symbolColor',
              required: false,
              placeholder: '',
              value: '#46bee9'
            },
            {
              type: 'vue-color',
              label: '線顏色',
              name: 'lineColor',
              required: false,
              placeholder: '',
              value: '#ffa022'
            },
            {
              type: 'el-input-number',
              label: '線寬度',
              name: 'lineWidth',
              required: false,
              placeholder: '',
              value: 2
            }
          ]
        },
        {
          name: '起點設定',
          list: [
            {
              type: 'el-switch',
              label: '起點顯示',
              name: 'isShowSource',
              required: false,
              placeholder: '',
              value: true
            },
            {
              type: 'el-select',
              label: '位置',
              name: 'sourceFontPosition',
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
              label: '點大小',
              name: 'sourceSymbolSize',
              required: false,
              placeholder: '',
              value: 10
            },
            {
              type: 'vue-color',
              label: '點顏色',
              name: 'sourcePointColor',
              required: false,
              placeholder: '',
              value: '#46bee9'
            },
            {
              type: 'el-input-number',
              label: '文字字號',
              name: 'sourceFontSize',
              required: false,
              placeholder: '',
              value: 12
            },
            {
              type: 'vue-color',
              label: '文字顏色',
              name: 'sourceFontColor',
              required: false,
              placeholder: '',
              value: '#ff7f50'
            },
            {
              type: 'el-select',
              label: '文字粗細',
              name: 'sourceFontTextWeight',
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
              label: '文字風格',
              name: 'sourceFontStyle',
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
              label: '文字字型',
              name: 'sourceFontFamily',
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
          name: '終點設定',
          list: [
            {
              type: 'el-switch',
              label: '終點顯示',
              name: 'isShowTarget',
              required: false,
              placeholder: '',
              value: true
            },
            {
              type: 'el-select',
              label: '位置',
              name: 'targetFontPosition',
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
              label: '點大小',
              name: 'targetSymbolSize',
              required: false,
              placeholder: '',
              value: 10
            },
            {
              type: 'vue-color',
              label: '點顏色',
              name: 'targetPointColor',
              required: false,
              placeholder: '',
              value: '#46bee9'
            },
            {
              type: 'el-input-number',
              label: '文字大小',
              name: 'targetFontSize',
              required: false,
              placeholder: '',
              value: 12
            },
            {
              type: 'vue-color',
              label: '文字顏色',
              name: 'targetFontColor',
              required: false,
              placeholder: '',
              value: '#46bee9'
            },
            {
              type: 'el-select',
              label: '文字粗細',
              name: 'targetFontWeight',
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
              label: '文字風格',
              name: 'targetFontStyle',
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
              label: '文字字型',
              name: 'targetFontFamily',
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
        }
      ]
    ],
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
          { source: '北京市', target: '上海市', value: 95 },
          { source: '北京市', target: '廣州市', value: 90 },
          { source: '北京市', target: '大連市', value: 80 },
          { source: '北京市', target: '南寧市', value: 70 },
          { source: '北京市', target: '南昌市', value: 60 },
          { source: '北京市', target: '拉薩市', value: 50 },
          { source: '北京市', target: '長春市', value: 40 },
          { source: '北京市', target: '包頭市', value: 30 },
          { source: '北京市', target: '重慶市', value: 20 },
          { source: '北京市', target: '常州市', value: 10 },
          { source: '上海市', target: '包頭市', value: 95 },
          { source: '上海市', target: '昆明市', value: 90 },
          { source: '上海市', target: '廣州市', value: 80 },
          { source: '上海市', target: '鄭州市', value: 70 },
          { source: '上海市', target: '長春市', value: 60 },
          { source: '上海市', target: '重慶市', value: 50 },
          { source: '上海市', target: '長沙市', value: 40 },
          { source: '上海市', target: '北京市', value: 30 },
          { source: '上海市', target: '丹東市', value: 20 },
          { source: '上海市', target: '大連市', value: 10 },
          { source: '廣州市', target: '福州市', value: 95 },
          { source: '廣州市', target: '太原市', value: 90 },
          { source: '廣州市', target: '長春市', value: 80 },
          { source: '廣州市', target: '重慶市', value: 70 },
          { source: '廣州市', target: '西安市', value: 60 },
          { source: '廣州市', target: '成都市', value: 50 },
          { source: '廣州市', target: '常州市', value: 40 },
          { source: '廣州市', target: '北京市', value: 30 },
          { source: '廣州市', target: '北海市', value: 20 },
          { source: '廣州市', target: '海口市', value: 10 }
        ]
      },
      {
        type: 'dycustComponents',
        label: '',
        name: 'dynamicData',
        required: false,
        placeholder: '',
        relactiveDom: 'dataType',
        chartType: 'widget-linemap',
        dictKey: 'SOUTAR_PROPERTIES',
        relactiveDomValue: 'dynamicData',
        value: ''
      }
    ],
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
        value: 600
      },
      {
        type: 'el-input-number',
        label: '高度',
        name: 'height',
        required: false,
        placeholder: '該容器在1080px大屏中的高度',
        value: 400
      }
    ]
  }
} satisfies WidgetTool
