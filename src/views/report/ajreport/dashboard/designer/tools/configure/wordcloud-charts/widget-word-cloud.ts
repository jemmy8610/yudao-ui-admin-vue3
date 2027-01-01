import type { WidgetTool } from '@/views/report/ajreport/dashboard/designer/tools/types'
export const widgetWordCloud = {
  code: 'widgetWordCloud',
  type: 'wordCloud',
  tabName: '詞雲圖',
  label: '詞雲圖',
  icon: 'iconciyuntu',
  options: {
    // 配置
    setup: [
      {
        type: 'el-input-text',
        label: '圖層名稱',
        name: 'layerName',
        required: false,
        placeholder: '',
        value: '詞雲圖'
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
          name: '詞雲設定',
          list: [
            {
              type: 'el-input-number',
              label: '最大範圍',
              name: 'maxRangeSize',
              required: false,
              placeholder: '',
              value: 25
            },
            {
              type: 'el-input-number',
              label: '最小範圍',
              name: 'minRangeSize',
              required: false,
              placeholder: '',
              value: 2
            },
            {
              type: 'el-input-number',
              label: '最大角度',
              name: 'maxRotationRange',
              required: false,
              placeholder: '',
              value: 90
            },
            {
              type: 'el-input-number',
              label: '最小角度',
              name: 'minRotationRange',
              required: false,
              placeholder: '',
              value: -45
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
        value: 60000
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
          { name: '佔道', value: 284 },
          { name: '水質', value: 71 },
          { name: '無水', value: 71 },
          { name: '停供', value: 21 },
          { name: '停氣', value: 11 },
          { name: '佔道', value: 11 },
          { name: 'Nancy', value: 520 },
          { name: 'Jayfee', value: 666 },
          { name: '生活資源', value: 999 },
          { name: '供熱管理', value: 888 },
          { name: '供氣質量', value: 777 },
          { name: '社會保障', value: 407 },
          { name: '交通運輸', value: 516 },
          { name: '城市交通', value: 515 },
          { name: '環境保護', value: 483 },
          { name: '城鄉建設', value: 449 },
          { name: '公共安全', value: 406 },
          { name: '供熱管理', value: 375 },
          { name: '市容環衛', value: 355 },
          { name: '粉塵汙染', value: 335 },
          { name: '噪聲汙染', value: 324 },
          { name: '醫療衛生', value: 284 },
          { name: '供熱發展', value: 254 },
          { name: '房地產管理', value: 462 },
          { name: '生活噪音', value: 253 },
          { name: '城市供電', value: 223 },
          { name: '大氣汙染', value: 223 },
          { name: '房屋安全', value: 223 },
          { name: '文化活動', value: 223 },
          { name: '拆遷管理', value: 223 },
          { name: '公共設施', value: 223 },
          { name: '供氣質量', value: 223 },
          { name: '供電管理', value: 223 },
          { name: '燃氣管理', value: 152 },
          { name: '教育管理', value: 152 },
          { name: '醫療糾紛', value: 152 },
          { name: '執法監督', value: 152 },
          { name: '裝置安全', value: 152 },
          { name: '政務建設', value: 152 },
          { name: '宏觀經濟', value: 152 },
          { name: '教育管理', value: 112 },
          { name: '社會保障', value: 112 },
          { name: '分類列表', value: 112 },
          { name: '農業生產', value: 112 },
          { name: '物業服務', value: 92 },
          { name: '物業管理', value: 92 },
          { name: '低保管理', value: 92 },
          { name: '執法爭議', value: 72 },
          { name: '佔道堆放', value: 71 },
          { name: '地上設施', value: 71 },
          { name: '主網原因', value: 71 },
          { name: '集中供熱', value: 71 },
          { name: '客運管理', value: 71 },
          { name: '治安案件', value: 71 },
          { name: '群眾健身', value: 41 },
          { name: '市場收費', value: 41 },
          { name: '生產資金', value: 41 },
          { name: '生產噪聲', value: 41 },
          { name: '農村低保', value: 41 },
          { name: '勞動爭議', value: 41 },
          { name: '醫療事故', value: 21 },
          { name: '基礎教育', value: 21 },
          { name: '職業教育', value: 21 },
          { name: '拆遷補償', value: 21 },
          { name: '設施維護', value: 21 },
          { name: '市場外溢', value: 11 },
          { name: '佔道經營', value: 11 },
          { name: '樹木管理', value: 11 },
          { name: '供氣質量', value: 11 },
          { name: '燃氣管理', value: 11 },
          { name: '市容環衛', value: 11 },
          { name: '新聞傳媒', value: 11 },
          { name: '人才招聘', value: 11 },
          { name: '市場環境', value: 11 },
          { name: '城市交通', value: 11 },
          { name: '物業服務', value: 11 },
          { name: '物業管理', value: 11 },
          { name: '園林綠化', value: 11 },
          { name: '有線電視', value: 11 },
          { name: '社會治安', value: 11 },
          { name: '林業資源', value: 11 },
          { name: '體育活動', value: 11 },
          { name: '低保管理', value: 11 },
          { name: '勞動爭議', value: 11 },
          { name: '粉煤灰汙染', value: 284 },
          { name: '人行道管理', value: 71 },
          { name: '身份證管理', value: 71 },
          { name: '房地產開發', value: 11 },
          { name: '經營性收費', value: 11 },
          { name: '一次供水問題', value: 11 },
          { name: '工業粉塵汙染', value: 71 },
          { name: '工業排放汙染', value: 41 },
          { name: '破壞森林資源', value: 41 },
          { name: '生活用水管理', value: 688 },
          { name: '一次供水問題', value: 588 },
          { name: '公交運輸管理', value: 386 },
          { name: '自然資源管理', value: 355 },
          { name: '土地資源管理', value: 304 },
          { name: '生活用水管理', value: 112 },
          { name: '供熱單位影響', value: 253 },
          { name: '二次供水問題', value: 112 },
          { name: '城市公共設施', value: 92 },
          { name: '拆遷政策諮詢', value: 92 },
          { name: '縣區、開發區', value: 152 },
          { name: '文娛市場管理', value: 72 },
          { name: '商業煙塵汙染', value: 72 },
          { name: '供熱單位影響', value: 71 },
          { name: '壓力容器安全', value: 71 },
          { name: '勞動合同爭議', value: 41 },
          { name: '物業資質管理', value: 21 },
          { name: '農村基礎設施', value: 11 },
          { name: '行政事業收費', value: 11 },
          { name: '房屋配套問題', value: 11 },
          { name: '公交運輸管理', value: 11 },
          { name: '社會福利及事務', value: 11 },
          { name: '食品安全與衛生', value: 11 },
          { name: '物業服務與管理', value: 112 },
          { name: '文體與教育管理', value: 406 },
          { name: '社會保障與福利', value: 429 },
          { name: '計程車運營管理', value: 385 },
          { name: '物業服務與管理', value: 304 },
          { name: '房屋質量與安全', value: 223 },
          { name: '勞動報酬與福利', value: 41 },
          { name: '食品安全與衛生', value: 11 },
          { name: '房屋與圖紙不符', value: 11 },
          { name: '其他行政事業收費', value: 11 },
          { name: '農村土地規劃管理', value: 254 },
          { name: '社會保障保險管理', value: 92 },
          { name: '城市交通秩序管理', value: 72 },
          { name: '戶籍管理及身份證', value: 11 },
          { name: '公路（水路）交通', value: 11 },
          { name: '國有公交（大巴）管理', value: 71 },
          { name: '有線電視安裝及除錯維護', value: 11 },
          { name: '市政府工作部門（含部門管理機構、直屬單位）', value: 11 }
        ]
      },
      {
        type: 'dycustComponents',
        label: '',
        name: 'dynamicData',
        required: false,
        placeholder: '',
        relactiveDom: 'dataType',
        chartType: 'widget-piechart',
        dictKey: 'PIE_PROPERTIES',
        relactiveDomValue: 'dynamicData',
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
        value: 300
      }
    ]
  }
} satisfies WidgetTool
