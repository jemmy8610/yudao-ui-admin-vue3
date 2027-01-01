/*
 * 通知：預覽、分享時按資料彈出宿主的通知（element-plus 的 ElNotification），設計器裡顯示配置預覽。
 * 參考上游 AJ-Report PR !31（通知，開發中）：資料為 [{ title, message, type }]，靜態資料或資料集欄位對映
 */
import type { WidgetTool } from '@/views/report/ajreport/dashboard/designer/tools/types'
export const widgetNotification = {
  code: 'widget-notification',
  type: 'text',
  tabName: '文字欄',
  label: '通知',
  icon: 'iconziyuan',
  options: {
    // 配置
    setup: [
      {
        type: 'el-input-text',
        label: '圖層名稱',
        name: 'layerName',
        required: false,
        placeholder: '',
        value: '通知'
      },
      {
        type: 'el-select',
        label: '預設型別',
        name: 'notifyType',
        required: false,
        placeholder: '資料沒有型別、或型別不合法時使用',
        selectOptions: [
          { code: 'info', name: '訊息' },
          { code: 'success', name: '成功' },
          { code: 'warning', name: '警告' },
          { code: 'error', name: '錯誤' }
        ],
        value: 'info'
      },
      {
        type: 'el-input-number',
        label: '停留時間(毫秒)',
        name: 'duration',
        required: false,
        placeholder: '0 表示不自動關閉',
        value: 4500
      },
      {
        type: 'el-select',
        label: '彈出位置',
        name: 'position',
        required: false,
        placeholder: '',
        selectOptions: [
          { code: 'top-right', name: '右上' },
          { code: 'top-left', name: '左上' },
          { code: 'bottom-right', name: '右下' },
          { code: 'bottom-left', name: '左下' }
        ],
        value: 'top-right'
      },
      {
        type: 'el-input-number',
        label: '每輪最多彈出',
        name: 'maxCount',
        required: false,
        placeholder: '每次取數最多彈出的條數',
        value: 5
      }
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
        value: 30000
      },
      {
        type: 'el-button',
        label: '靜態資料',
        name: 'staticData',
        required: false,
        placeholder: '',
        relactiveDom: 'dataType',
        relactiveDomValue: 'staticData',
        value: [{ title: '通知', message: '這是一條通知', type: 'info' }]
      },
      {
        type: 'dycustComponents',
        label: '',
        name: 'dynamicData',
        required: false,
        placeholder: '',
        relactiveDom: 'dataType',
        relactiveDomValue: 'dynamicData',
        chartType: 'widget-notification',
        dictKey: 'NOTIFICATION_PROPERTIES',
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
        value: 120
      }
    ]
  }
} satisfies WidgetTool
