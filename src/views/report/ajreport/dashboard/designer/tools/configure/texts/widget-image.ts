/*
 * @Descripttion: 圖片json
 * @version:
 * @Author: qianlishi
 * @Date: 2021-08-29 07:07:23
 * @LastEditors: qianlishi
 * @LastEditTime: 2021-09-28 14:14:51
 */
import type { WidgetTool } from '@/views/report/ajreport/dashboard/designer/tools/types'
export const widgetImage = {
  code: 'widget-image',
  type: 'text',
  tabName: '文字欄',
  label: '圖片',
  icon: 'icontupian',
  options: {
    // 配置
    setup: [
      {
        type: 'el-input-text',
        label: '圖層名稱',
        name: 'layerName',
        required: false,
        placeholder: '',
        value: '圖片'
      },
      {
        type: 'el-switch',
        label: '開啟旋轉',
        name: 'startRotate',
        required: false,
        placeholder: '',
        value: false
      },
      {
        type: 'el-slider',
        label: '旋轉速度',
        name: 'rotationSpeed',
        required: false,
        placeholder: '',
        value: 70
      },
      {
        type: 'el-slider',
        label: '透明度',
        name: 'transparency',
        required: false,
        placeholder: '',
        value: 100
      },
      {
        type: 'el-input-number',
        label: '圓角',
        name: 'borderRadius',
        required: false,
        placeholder: '',
        value: '0'
      },
      {
        type: 'image-select',
        label: '圖片地址',
        name: 'imageAdress',
        required: false,
        placeholder: '',
        value: ''
      },
      {
        type: 'vue-color',
        label: '背景顏色',
        name: 'background',
        required: false,
        placeholder: ''
      },
      // 預設關閉：開啟後只在預覽、匿名分享裡點選圖片放大檢視，設計器裡點選仍是選中、拖動
      {
        type: 'el-switch',
        label: '點選放大',
        name: 'clickZoom',
        required: false,
        placeholder: '',
        value: false
      },
      // 預設關閉：開啟後在預覽、匿名分享裡鋪滿整個大屏、墊在其他元件下面，作為大屏背景（蓋住大屏自身的背景圖）；
      // 繫結動態資料時隨資料切換背景（上游 IAEUB0）。設計器裡仍按左邊距、上邊距、寬高顯示，便於選中
      {
        type: 'el-switch',
        label: '作為大屏背景',
        name: 'asBackground',
        required: false,
        placeholder: '',
        value: false
      }
    ],
    // 資料：靜態資料即上面的「圖片地址」；動態資料取資料集第一行對映欄位的值作圖片地址，
    // 為空、地址無效或載入失敗時顯示「圖片地址」配置的預設圖（見 widgetImage.vue）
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
        type: 'dycustComponents',
        label: '',
        name: 'dynamicData',
        required: false,
        placeholder: '',
        relactiveDom: 'dataType',
        relactiveDomValue: 'dynamicData',
        chartType: 'widget-text',
        dictKey: 'TEXT_PROPERTIES',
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
        value: 300
      },
      {
        type: 'el-input-number',
        label: '高度',
        name: 'height',
        required: false,
        placeholder: '該容器在1080px大屏中的高度',
        value: 200
      }
    ]
  }
} satisfies WidgetTool
