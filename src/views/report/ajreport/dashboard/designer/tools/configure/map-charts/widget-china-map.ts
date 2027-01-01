import type { WidgetTool } from '@/views/report/ajreport/dashboard/designer/tools/types'
export const widgetChinaMap = {
  code: 'widgetChinaMap',
  type: 'mapChart',
  tabName: '地圖',
  label: '中國色階圖',
  icon: 'icon-ditu1',
  options: {
    // 配置
    setup: [
      {
        type: 'el-input-text',
        label: '圖層名稱',
        name: 'layerName',
        required: false,
        placeholder: '',
        value: '中國色階圖'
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
              name: 'isNoTitle',
              required: false,
              placeholder: '',
              value: true
            },
            {
              type: 'el-input-text',
              label: '標題名',
              name: 'titleText',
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
              label: '字型位置',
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
              type: 'el-input-text',
              label: '副標題名',
              name: 'subText',
              required: false,
              placeholder: '',
              value: ''
            },
            {
              type: 'vue-color',
              label: '字型顏色',
              name: 'subTextColor',
              required: false,
              placeholder: '',
              value: 'rgba(30, 144, 255, 1)'
            },
            {
              type: 'el-input-number',
              label: '字型字號',
              name: 'subTextFontSize',
              required: false,
              placeholder: '',
              value: 20
            },
            {
              type: 'el-select',
              label: '字型粗細',
              name: 'subTextFontWeight',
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
              name: 'subTextFontStyle',
              required: false,
              placeholder: '',
              selectOptions: [
                { code: 'normal', name: '正常' },
                { code: 'italic', name: 'italic斜體' },
                { code: 'oblique', name: 'oblique斜體' }
              ],
              value: 'normal'
            }
          ]
        },
        {
          name: '地圖設定',
          list: [
            {
              type: 'el-switch',
              label: '省市區顯示',
              name: 'isShowMap',
              required: false,
              placeholder: '',
              value: false
            },
            {
              type: 'el-input-number',
              label: '文字大小',
              name: 'fontSizeMap',
              required: false,
              placeholder: '',
              value: 20
            },
            {
              type: 'vue-color',
              label: '文字顏色',
              name: 'colorMap',
              required: false,
              placeholder: '',
              value: '#53D9FF'
            },
            // 舊大屏沒有這兩項：樣式按平面處理，側面顏色取元件內預設值
            {
              type: 'el-select',
              label: '地圖樣式',
              name: 'mapStyle',
              required: false,
              placeholder: '',
              selectOptions: [
                { code: 'flat', name: '平面' },
                { code: 'stereo', name: '立體' }
              ],
              value: 'flat'
            },
            {
              type: 'vue-color',
              label: '立體側面顏色',
              name: 'stereoSideColor',
              required: false,
              placeholder: '',
              value: '#1E5A8E'
            },
            // 南海諸島小圖（鷹眼）：開啟後主圖不畫南海斷續線和北緯 18.1° 以南的島礁，改在右下角小框裡畫（同一份天地圖資料）。
            // 預設關閉，舊大屏沒有該項同樣關閉，仍按原邊界整體繪製
            {
              type: 'el-switch',
              label: '南海諸島小圖',
              name: 'southSeaInset',
              required: false,
              placeholder: '',
              value: false
            }
          ]
        },
        {
          name: '地圖塊顏色',
          list: [
            {
              type: 'vue-color',
              label: '0%處顏色',
              name: 'font0PreColor',
              required: false,
              placeholder: '',
              value: '#073684'
            },
            {
              type: 'vue-color',
              label: '100%顏色',
              name: 'font100PreColor',
              required: false,
              placeholder: '',
              value: '#061E3D'
            },
            {
              type: 'vue-color',
              label: '高亮漸變色',
              name: 'fontHighlightColor',
              required: false,
              placeholder: '',
              value: '#2B91B7'
            },
            {
              type: 'vue-color',
              label: '邊界顏色',
              name: 'borderColor',
              required: false,
              placeholder: '',
              value: '#061E3D'
            }
          ]
        },
        {
          name: '數值設定',
          list: [
            {
              type: 'el-switch',
              label: '文字顯示',
              name: 'isShowFontText',
              required: false,
              placeholder: '',
              value: true
            },
            {
              type: 'el-input-number',
              label: '文字大小',
              name: 'fontTextSize',
              required: false,
              placeholder: '',
              value: 15
            },
            {
              type: 'el-select',
              label: '文字粗細',
              name: 'fontTextWeight',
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
              name: 'fontTextStyle',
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
              type: 'el-switch',
              label: '數值顯示',
              name: 'isShowFontData',
              required: false,
              placeholder: '',
              value: true
            },
            {
              type: 'el-input-number',
              label: '數值大小',
              name: 'fontDataSize',
              required: false,
              placeholder: '',
              value: 15
            },
            {
              type: 'el-select',
              label: '數值粗細',
              name: 'fontDataWeight',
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
              name: 'fontDataStyle',
              required: false,
              placeholder: '',
              selectOptions: [
                { code: 'normal', name: '正常' },
                { code: 'italic', name: 'italic斜體' },
                { code: 'oblique', name: 'oblique斜體' }
              ],
              value: 'normal'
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
          name: '數值區域色',
          list: [
            {
              type: 'vue-color',
              label: '0%處顏色',
              name: 'num0PreColor',
              required: false,
              placeholder: '',
              value: '#073684'
            },
            {
              type: 'vue-color',
              label: '100%顏色',
              name: 'num100PreColor',
              required: false,
              placeholder: '',
              value: '#061E3D'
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
          { name: '北京', latitude: 116.4073, longitude: 39.9041, value: 70 },
          { name: '天津', latitude: 117.2015, longitude: 39.0853, value: 20 },
          { name: '上海', latitude: 121.4648, longitude: 31.2891, value: 150 },
          { name: '重慶', latitude: 107.7539, longitude: 30.1904, value: 75 },
          { name: '河南', latitude: 113.753, longitude: 34.767, value: 83 },
          { name: '雲南', latitude: 102.7093, longitude: 25.0464, value: 50 },
          { name: '安徽', latitude: 117.3301, longitude: 31.7345, value: 36 },
          { name: '山東', latitude: 117.0207, longitude: 36.6702, value: 39 },
          { name: '江西', latitude: 115.8165, longitude: 28.6372, value: 23 },
          { name: '青海', latitude: 101.7804, longitude: 36.6225, value: 27 },
          { name: '四川', latitude: 104.0764, longitude: 30.6516, value: 46 },
          { name: '海南', latitude: 110.3487, longitude: 20.0186, value: 16 },
          { name: '西藏', latitude: 91.1174, longitude: 29.6486, value: 31 },
          { name: '寧夏', latitude: 106.2588, longitude: 38.4722, value: 47 },
          { name: '新疆', latitude: 87.6285, longitude: 43.7933, value: 42 }
        ]
      },
      {
        type: 'dycustComponents',
        label: '',
        name: 'dynamicData',
        required: false,
        placeholder: '',
        relactiveDom: 'dataType',
        chartType: 'widget-mapv2chart',
        dictKey: 'MAP_V2_PROPERTIES',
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
