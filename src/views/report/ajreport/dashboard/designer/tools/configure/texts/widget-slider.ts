/*
 * @Descripttion: 輪播圖
 * @version:
 * @Author: qianlishi
 * @Date: 2021-08-29 07:08:53
 * @LastEditors: qianlishi qianlishi@anji-plus.com
 * @LastEditTime: 2023-01-11 13:18:15
 *
 * 遷移說明：源裡這個元件被註釋掉（半成品）：圖片寫死兩張外鏈、輪播方向/選擇器/輪播時間沒有選項也沒有接到元件上。
 * 這裡按源元件的外觀和意圖補齊：
 *  - 圖片列表：6 個圖片槽位（image1~image6，可填地址，也可用「檔案上傳」走宿主檔案服務），
 *    預設前兩個槽位是隨前端釋出的本地圖片，不依賴外鏈；全部清空時元件回退到這兩張本地預設圖
 *  - 輪播方向（tabDirection）、選擇器（tabSelector）、輪播時間（tabTime，毫秒）都有 selectOptions 和預設值，並在元件裡生效
 */

// 圖片槽位個數、本地預設圖片、預設輪播時間是渲染元件也要用的常量，放在 components/widgets/texts/sliderDefaults.ts，
// 這樣預覽和分享頁不載入元件配置
import type {
  WidgetOptionItem,
  WidgetTool
} from '@/views/report/ajreport/dashboard/designer/tools/types'

import {
  SLIDER_IMAGE_COUNT,
  SLIDER_DEFAULT_IMAGES,
  SLIDER_DEFAULT_INTERVAL
} from '@/views/report/ajreport/dashboard/components/widgets/texts/slider-defaults'

const imageSlots: WidgetOptionItem[] = []
for (let i = 1; i <= SLIDER_IMAGE_COUNT; i++) {
  imageSlots.push({
    type: 'image-select',
    label: `圖片${i}`,
    name: `image${i}`,
    required: false,
    placeholder: '',
    value: SLIDER_DEFAULT_IMAGES[i - 1] || ''
  })
}

export const widgetSliders = {
  code: 'widget-slider',
  type: 'text',
  tabName: '文字欄',
  label: '輪播圖片',
  icon: 'icontupian1',
  options: {
    // 配置
    setup: [
      {
        type: 'el-input-text',
        label: '圖層名稱',
        name: 'layerName',
        required: false,
        placeholder: '',
        value: '輪播圖片'
      },
      {
        type: 'el-switch',
        label: '隱藏圖層',
        name: 'hideLayer',
        required: false,
        placeholder: '',
        value: false
      },
      {
        type: 'el-select',
        label: '輪播方向',
        name: 'tabDirection',
        required: false,
        placeholder: '',
        selectOptions: [
          { code: 'horizontal', name: '水平（左右）' },
          { code: 'vertical', name: '垂直（上下）' }
        ],
        value: 'horizontal'
      },
      {
        type: 'el-select',
        label: '選擇器',
        name: 'tabSelector',
        required: false,
        placeholder: '',
        selectOptions: [
          { code: 'number', name: '數字' },
          { code: 'dot', name: '圓點' },
          { code: 'none', name: '不顯示' }
        ],
        value: 'number'
      },
      {
        type: 'el-input-number',
        label: '輪播時間(毫秒)',
        name: 'tabTime',
        required: false,
        placeholder: '',
        value: SLIDER_DEFAULT_INTERVAL
      },
      ...imageSlots
    ],
    // 資料：靜態資料用上面的圖片槽位；動態資料每行一張，取對映欄位的圖片地址（規則同圖片元件，見 imageUrl.ts），
    // 沒有可用地址時回退到圖片槽位。舊大屏沒有資料配置，按靜態資料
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
        required: true,
        placeholder: '',
        value: 0
      },
      {
        type: 'el-input-number',
        label: '上邊距',
        name: 'top',
        required: true,
        placeholder: '',
        value: 0
      },
      {
        type: 'el-input-number',
        label: '寬度',
        name: 'width',
        required: true,
        placeholder: '該容器在1920px大屏中的寬度',
        value: 450
      },
      {
        type: 'el-input-number',
        label: '高度',
        name: 'height',
        required: true,
        placeholder: '該容器在1080px大屏中的高度',
        value: 230
      }
    ]
  }
} satisfies WidgetTool
