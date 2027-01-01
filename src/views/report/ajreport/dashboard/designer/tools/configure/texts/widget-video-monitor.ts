/*
 * @Descripttion: 監控影片元件json
 * @version:
 * @Author: lishuaiwu
 * @Date: 2025-06-06 11:35:23
 */
import type { WidgetTool } from '@/views/report/ajreport/dashboard/designer/tools/types'
export const widgetVideoMonitor = {
  code: 'widget-videoMonitor',
  type: 'text',
  tabName: '文字欄',
  label: '監控影片',
  icon: 'iconshipin',
  options: {
    // 配置
    setup: [
      {
        type: 'el-input-text',
        label: '圖層名稱',
        name: 'layerName',
        required: false,
        placeholder: '',
        value: '監控影片'
      },
      {
        type: 'vue-color',
        label: '背景色',
        name: 'videoBgColor',
        require: false,
        placeholder: '',
        value: 'rgba(10, 115, 255, .8)'
      },
      {
        type: 'el-input-number',
        label: '圓角',
        name: 'borderRadius',
        require: false,
        placeholder: '',
        value: 10
      },
      [
        {
          name: '列表樣式',
          list: [
            {
              type: 'vue-color',
              label: '背景色',
              name: 'videoListBgColor',
              require: false,
              placeholder: '',
              value: 'rgb(0, 59, 81)'
            },
            {
              type: 'vue-color',
              label: '文字顏色',
              name: 'videoListFontColor',
              require: false,
              placeholder: '',
              value: 'rgb(255, 255, 255)'
            },
            {
              type: 'el-input-number',
              label: '字號',
              name: 'fontSize',
              require: false,
              placeholder: '',
              value: 14
            },
            {
              type: 'el-input-number',
              label: '最小寬度',
              name: 'minWidth',
              require: false,
              placeholder: '',
              value: 200
            },
            {
              type: 'el-input-number',
              label: '最大寬度',
              name: 'maxWidth',
              require: false,
              placeholder: '',
              value: 500
            },
            {
              type: 'vue-color',
              label: '選中背景色',
              name: 'activeBgColor',
              require: false,
              placeholder: '',
              value: 'rgba(10, 39, 50, 1)'
            },
            {
              type: 'vue-color',
              label: '選中文字顏色色',
              name: 'activeFontColor',
              require: false,
              placeholder: '',
              value: 'rgba(255, 255, 255, 1)'
            }
          ]
        }
      ],
      {
        type: 'el-switch',
        label: '自動播放首影片',
        name: 'isAutoPlayFirst',
        required: false,
        placeholder: '',
        value: false
      },
      {
        type: 'el-switch',
        label: '顯示播放列表',
        name: 'isShowList',
        required: false,
        placeholder: '',
        value: true
      }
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
          {
            name: '測試影片-mp4',
            src: 'https://www.w3cschool.cn/statics/demosource/movie.mp4'
          },
          {
            name: '測試影片-flv',
            src: 'https://sf1-cdn-tos.huoshanstatic.com/obj/media-fe/xgplayer_doc_video/flv/xgplayer-demo-360p.flv'
          }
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
        chartType: 'widget-videoMonitor',
        dictKey: 'MONITOR_PROPERTIES',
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
