/*
 * @Descripttion: 表格json
 * @version:
 * @Author: qianlishi
 * @Date: 2021-08-29 07:16:10
 * @LastEditors: qianlishi qianlishi@anji-plus.com
 * @LastEditTime: 2023-01-11 13:18:28
 */
import type { WidgetTool } from '@/views/report/ajreport/dashboard/designer/tools/types'
export const widgetTable = {
  code: 'widget-table',
  type: 'text',
  tabName: '文字欄',
  label: '表格',
  icon: 'iconbiaoge',
  options: {
    setup: [
      {
        type: 'el-input-text',
        label: '圖層名稱',
        name: 'layerName',
        required: false,
        placeholder: '',
        value: '表格'
      },
      [
        {
          name: '表格設定',
          list: [
            {
              type: 'el-switch',
              label: '顯示匯出按鈕',
              name: 'showExportButton',
              required: false,
              placeholder: '',
              value: false
            },
            {
              type: 'el-input-number',
              label: '顯示行數',
              name: 'vis',
              required: false,
              placeholder: '',
              value: '5'
            },
            {
              // 開啟後不用上面的顯示行數：按元件高度減去表頭、分頁條能完整放下的行數顯示，拖動改高度時隨之變化。
              // 例外：開啟分頁且不開啟滾動（手動翻頁）時不生效，仍按「每頁行數」顯示當前頁全部行，超出高度時在表格區內上下滾動
              type: 'el-switch',
              label: '行數隨高度',
              name: 'visFitHeight',
              required: false,
              placeholder: '',
              value: false
            },
            {
              type: 'el-input-number',
              label: '行高',
              name: 'rowHeight',
              required: false,
              placeholder: '',
              value: '50'
            },
            {
              type: 'vue-color',
              label: '背景色',
              name: 'tableBgColor',
              require: false,
              placeholder: '',
              value: ''
            },
            {
              type: 'el-switch',
              label: '邊框線',
              name: 'isLine',
              required: false,
              placeholder: '',
              value: false
            },
            {
              type: 'el-input-number',
              label: '邊框寬度',
              name: 'borderWidth',
              required: false,
              placeholder: '',
              value: 1
            },
            {
              type: 'vue-color',
              label: '邊框顏色',
              name: 'borderColor',
              required: false,
              placeholder: '',
              value: '#fff'
            }
          ]
        },
        {
          name: '表頭設定',
          list: [
            {
              type: 'el-switch',
              label: '表頭顯隱',
              name: 'isHeader',
              required: false,
              placeholder: '',
              value: true
            },
            {
              type: 'el-select',
              label: '文字位置',
              name: 'textAlignHeader',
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
              type: 'el-input-number',
              label: '文字字號',
              name: 'fontSizeHeader',
              required: false,
              placeholder: '',
              value: '16'
            },
            {
              type: 'vue-color',
              label: '文字顏色',
              name: 'headColor',
              require: false,
              placeholder: '',
              value: '#fff'
            },
            {
              type: 'el-select',
              label: '字型粗細',
              name: 'headTextFontWeight',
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
              name: 'headTextFontStyle',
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
              name: 'headTextFontFamily',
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
              label: '背景色',
              name: 'headBackColor',
              require: false,
              placeholder: '',
              value: '#0a73ff'
            }
          ]
        },
        {
          name: '表體設定',
          list: [
            {
              type: 'el-select',
              label: '文字位置',
              name: 'textAlignBody',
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
              // 文字超出單元格時：關閉為單行顯示省略號，開啟為在行高內折行；都不超出單元格，懸浮顯示全文
              type: 'el-switch',
              label: '文字換行',
              name: 'bodyTextWrap',
              required: false,
              placeholder: '',
              value: false
            },
            {
              type: 'el-input-number',
              label: '文字字號',
              name: 'fontSizeBody',
              required: false,
              placeholder: '',
              value: '16'
            },
            {
              type: 'vue-color',
              label: '文字顏色',
              name: 'bodyColor',
              required: false,
              placeholder: '',
              value: '#fff'
            },
            {
              type: 'el-select',
              label: '字型粗細',
              name: 'bodyTextFontWeight',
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
              name: 'bodyTextFontStyle',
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
              name: 'bodyTextFontFamily',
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
              label: '奇行顏色',
              name: 'oldColor',
              require: false,
              placeholder: '',
              value: '#0a2732'
            },
            {
              type: 'vue-color',
              label: '偶行顏色',
              name: 'eventColor',
              required: false,
              placeholder: '',
              value: '#003b51'
            }
          ]
        },
        {
          name: '動畫設定',
          list: [
            {
              type: 'el-switch',
              label: '開啟滾動',
              name: 'isRoll',
              required: false,
              placeholder: '',
              value: true
            },
            {
              type: 'el-select',
              label: '動畫效果',
              name: 'effect',
              required: false,
              placeholder: '',
              selectOptions: [
                { code: 'top', name: '上滾動' },
                { code: 'topLoop', name: '上迴圈滾動' },
                { code: 'bottom', name: '下滾動' },
                { code: 'bottomLoop', name: '下迴圈滾動' },
                // 逐幀連續上移、首尾無縫銜接，速度見「平滑速度」；不用滾動間隔、動效時間、滾動個數
                { code: 'smooth', name: '連續平滑滾動' }
              ],
              value: 'topLoop'
            },
            {
              type: 'el-input-number',
              label: '平滑速度(畫素/秒)',
              name: 'smoothSpeed',
              required: false,
              placeholder: '',
              value: 30
            },
            {
              // 關閉後滑鼠懸停時照常滾動（舊大屏沒有該項按開啟，同原來）；標籤頁切到後臺時總是暫停
              type: 'el-switch',
              label: '懸停暫停',
              name: 'rollPauseOnHover',
              required: false,
              placeholder: '',
              value: true
            },
            {
              // 僅連續平滑滾動：行數不足一屏時按行迴圈補足一屏後照常滾動；關閉（預設、舊大屏）時同原來不滾動
              type: 'el-switch',
              label: '不足一屏也滾動',
              name: 'rollFillShort',
              required: false,
              placeholder: '',
              value: false
            },
            {
              type: 'el-input-number',
              label: '滾動間隔(毫秒)',
              name: 'interTime',
              required: false,
              placeholder: '',
              value: 2500
            },
            {
              type: 'el-input-number',
              label: '動效時間(毫秒)',
              name: 'delayTime',
              required: false,
              placeholder: '',
              value: 500
            },
            {
              type: 'el-input-number',
              label: '滾動個數',
              name: 'scroll',
              required: false,
              placeholder: '',
              value: 1
            },
            {
              // 自動滾動滾完一輪時：不處理（預設，舊大屏沒有該項同此）；
              // 滾完再重新整理：定時重新整理取回的新資料等這一輪滾完再換上，不把滾動打回第一行；
              // 滾完翻頁：開啟分頁時滾完當前頁翻到下一頁，最後一頁之後回到第一頁
              type: 'el-select',
              label: '滾到底時',
              name: 'rollEndAction',
              required: false,
              placeholder: '',
              selectOptions: [
                { code: 'none', name: '不處理' },
                { code: 'refresh', name: '滾完再重新整理' },
                { code: 'nextPage', name: '滾完翻頁' }
              ],
              value: 'none'
            }
          ]
        },
        {
          // 兩個欄位都填了才按樹形顯示（舊大屏沒有這兩項按平鋪顯示）：首列按層級縮排，可展開、摺疊，預設按預設展開層級。
          // 父節點為空或 0 時為根；缺父、環、重複編號不丟行。靜態資料分頁時按根分頁；動態資料分頁時不按樹形顯示
          name: '樹形設定',
          list: [
            {
              type: 'el-input-text',
              label: '節點編號欄位',
              name: 'treeIdKey',
              required: false,
              placeholder: '如 id',
              value: ''
            },
            {
              type: 'el-input-text',
              label: '父節點欄位',
              name: 'treeParentKey',
              required: false,
              placeholder: '如 parentId',
              value: ''
            },
            {
              type: 'el-input-number',
              label: '每層縮排(畫素)',
              name: 'treeIndent',
              required: false,
              placeholder: '',
              value: 16,
              options: { min: 0, precision: 0 }
            },
            {
              // 0 只顯示根，1 顯示到第二層，以此類推；-1（舊大屏沒有該項也按 -1）全部展開
              type: 'el-input-number',
              label: '預設展開層級',
              name: 'treeExpandDepth',
              required: false,
              placeholder: '',
              value: -1,
              options: { min: -1, precision: 0 }
            }
          ]
        },
        {
          // 預設關閉（舊大屏沒有該項也按關閉），仍是原來一次顯示全部、按動畫設定滾動。
          // 開啟後表格下方顯示分頁：靜態資料在前端分頁；動態資料按頁向後端取數，總條數以後端為準。
          // 當前頁的行仍按動畫設定滾動；換資料、聯動、篩選回到第一頁，定時重新整理保持當前頁
          name: '分頁設定',
          list: [
            {
              type: 'el-switch',
              label: '開啟分頁',
              name: 'pageEnabled',
              required: false,
              placeholder: '',
              value: false
            },
            {
              type: 'el-input-number',
              label: '每頁行數',
              name: 'pageSize',
              required: false,
              placeholder: '',
              value: 10,
              // 至少 1 行、整數；上限由後端 yudao.report.ajreport.sql.max-rows 校驗，超出時取數報錯
              options: { min: 1, precision: 0 }
            }
          ]
        }
      ],
      {
        type: 'dynamic-add-table',
        label: '',
        name: 'dynamicAddTable',
        required: false,
        placeholder: '',
        value: [
          { name: '日期', key: 'date', width: '50%' },
          { name: '姓名', key: 'name', width: '50%' },
          { name: '地址', key: 'address', width: '200%' }
        ]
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
        value: [
          { date: '2016-05-02', name: '王小虎', address: '上海市普陀區金沙江路 1518 弄0001' },
          { date: '2016-05-02', name: '王小虎', address: '上海市普陀區金沙江路 1518 弄0002' },
          { date: '2016-05-02', name: '王小虎', address: '上海市普陀區金沙江路 1518 弄0003' },
          { date: '2016-05-02', name: '王小虎', address: '上海市普陀區金沙江路 1518 弄0004' },
          { date: '2016-05-02', name: '王小虎', address: '上海市普陀區金沙江路 1518 弄0005' },
          { date: '2016-05-02', name: '王小虎', address: '上海市普陀區金沙江路 1518 弄0006' },
          { date: '2016-05-02', name: '王小虎', address: '上海市普陀區金沙江路 1518 弄0007' }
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
        chartType: 'widget-table',
        dictKey: 'TEXT_PROPERTIES',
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
        value: 300
      }
    ]
  }
} satisfies WidgetTool
