/**
 * 設計器屬性面板的屬性目錄：只含 templateSafety 允許交給引擎的屬性（OPTION_KEYS、PANEL_KEYS、COLUMN_KEYS），
 * 標籤、控制元件與下拉選項按 HiPrint 0.0.62 原始碼（hiprint.bundle.js 各屬性項的 createTarget / getValue）靜態抽取後人工校對；
 * 函式類（formatter、styler 等）與 html 不在允許清單裡，這裡也沒有。位置尺寸、欄位、圖片地址、表格列、紙張、水印、面板排列由專門的編輯器處理。
 * 生成指令碼：output/hiprint-delivery.CiHVgpSI/scripts/extract-option-catalog.mjs
 */

export type PrintOptionControl = 'select' | 'input' | 'textarea' | 'number' | 'switch' | 'color'

export interface PrintOptionMeta {
  label: string
  control: PrintOptionControl
  valueType: 'string' | 'number' | 'boolean'
  options: { value: string; label: string }[]
}

export const PRINT_OPTION_CATALOG: Record<string, PrintOptionMeta> = {
  align: {
    label: '單元格左右對齊',
    control: 'select',
    valueType: 'string',
    options: [
      { value: '', label: '預設' },
      { value: 'left', label: '居左' },
      { value: 'center', label: '居中' },
      { value: 'right', label: '居右' },
      { value: 'justify', label: '兩端對齊' }
    ]
  },
  autoCompletion: {
    label: '自動補全空行',
    control: 'switch',
    valueType: 'boolean',
    options: []
  },
  axis: {
    label: '拖動方向',
    control: 'select',
    valueType: 'string',
    options: [
      { value: '', label: '預設' },
      { value: 'h', label: '橫向' },
      { value: 'v', label: '豎向' }
    ]
  },
  backgroundColor: {
    label: '背景顏色',
    control: 'color',
    valueType: 'string',
    options: []
  },
  barAutoWidth: {
    label: '條碼自動增寬',
    control: 'switch',
    valueType: 'boolean',
    options: []
  },
  barColor: {
    label: '條碼顏色',
    control: 'color',
    valueType: 'string',
    options: []
  },
  barTextMode: {
    label: '條碼文字模式',
    control: 'select',
    valueType: 'string',
    options: [
      { value: '', label: '預設' },
      { value: 'text', label: '單獨文字' },
      { value: 'svg', label: 'svg文字' }
    ]
  },
  barWidth: {
    label: '條碼寬度',
    control: 'select',
    valueType: 'string',
    options: [
      { value: '', label: '預設' },
      { value: '1', label: '1' },
      { value: '2', label: '2' },
      { value: '3', label: '3' },
      { value: '4', label: '4' }
    ]
  },
  barcodeMode: {
    label: '條形碼格式',
    control: 'select',
    valueType: 'string',
    options: [
      { value: '', label: '預設' },
      { value: 'CODE128A', label: 'CODE128A' },
      { value: 'CODE128B', label: 'CODE128B' },
      { value: 'CODE128C', label: 'CODE128C' },
      { value: 'CODE39', label: 'CODE39' },
      { value: 'EAN13', label: 'EAN-13' },
      { value: 'EAN8', label: 'EAN-8' },
      { value: 'EAN5', label: 'EAN-5' },
      { value: 'EAN2', label: 'EAN-2' },
      { value: 'UPC', label: 'UPC（A）' },
      { value: 'ITF', label: 'ITF' },
      { value: 'ITF14', label: 'ITF-14' },
      { value: 'MSI', label: 'MSI' },
      { value: 'MSI10', label: 'MSI10' },
      { value: 'MSI11', label: 'MSI11' },
      { value: 'MSI1010', label: 'MSI1010' },
      { value: 'MSI1110', label: 'MSI1110' },
      { value: 'Pharmacode', label: 'Pharmacode' }
    ]
  },
  barcodeType: {
    label: '條碼型別',
    control: 'input',
    valueType: 'string',
    options: []
  },
  borderBottom: {
    label: '下邊框',
    control: 'select',
    valueType: 'string',
    options: [
      { value: '', label: '否' },
      { value: 'solid', label: '實線' },
      { value: 'dotted', label: '虛線' }
    ]
  },
  borderColor: {
    label: '邊框顏色',
    control: 'color',
    valueType: 'string',
    options: []
  },
  borderLeft: {
    label: '左邊框',
    control: 'select',
    valueType: 'string',
    options: [
      { value: '', label: '否' },
      { value: 'solid', label: '實線' },
      { value: 'dotted', label: '虛線' }
    ]
  },
  borderRadius: {
    label: '邊框圓角',
    control: 'input',
    valueType: 'string',
    options: []
  },
  borderRight: {
    label: '右邊框',
    control: 'select',
    valueType: 'string',
    options: [
      { value: '', label: '否' },
      { value: 'solid', label: '實線' },
      { value: 'dotted', label: '虛線' }
    ]
  },
  borderStyle: {
    label: '樣式',
    control: 'select',
    valueType: 'string',
    options: [
      { value: '', label: '預設' },
      { value: 'solid', label: '實線' },
      { value: 'dashed', label: '長虛線' },
      { value: 'dotted', label: '短虛線' }
    ]
  },
  borderTop: {
    label: '上邊框',
    control: 'select',
    valueType: 'string',
    options: [
      { value: '', label: '否' },
      { value: 'solid', label: '實線' },
      { value: 'dotted', label: '虛線' }
    ]
  },
  borderWidth: {
    label: '線寬',
    control: 'select',
    valueType: 'string',
    options: [
      { value: '', label: '預設' },
      { value: '0.75', label: '0.75pt' },
      { value: '1.5', label: '1.5pt' },
      { value: '2.25', label: '2.25pt' },
      { value: '3', label: '3pt' },
      { value: '3.75', label: '3.75pt' },
      { value: '4.5', label: '4.5pt' },
      { value: '5.25', label: '5.25pt' },
      { value: '6', label: '6pt' },
      { value: '6.75', label: '6.75pt' }
    ]
  },
  checked: {
    label: '顯示該列',
    control: 'switch',
    valueType: 'boolean',
    options: []
  },
  color: {
    label: '字型顏色',
    control: 'color',
    valueType: 'string',
    options: []
  },
  colspan: {
    label: '合併列數',
    control: 'number',
    valueType: 'number',
    options: []
  },
  columnId: {
    label: '列編號',
    control: 'input',
    valueType: 'string',
    options: []
  },
  contentPaddingBottom: {
    label: '下內邊距',
    control: 'select',
    valueType: 'number',
    options: [
      { value: '', label: '預設' },
      { value: '0.75', label: '0.75pt' },
      { value: '1.5', label: '1.5pt' },
      { value: '2.25', label: '2.25pt' },
      { value: '3', label: '3pt' },
      { value: '3.75', label: '3.75pt' },
      { value: '4.5', label: '4.5pt' },
      { value: '5.25', label: '5.25pt' },
      { value: '6', label: '6pt' },
      { value: '6.75', label: '6.75pt' },
      { value: '7.5', label: '7.5pt' },
      { value: '8.25', label: '8.25pt' },
      { value: '9', label: '9pt' },
      { value: '9.75', label: '9.75pt' },
      { value: '10.5', label: '10.5pt' },
      { value: '11.25', label: '11.25pt' },
      { value: '12', label: '12pt' },
      { value: '12.75', label: '12.75pt' },
      { value: '13.5', label: '13.5pt' },
      { value: '14.25', label: '14.25pt' },
      { value: '15', label: '15pt' },
      { value: '15.75', label: '15.75pt' },
      { value: '16.5', label: '16.5pt' },
      { value: '17.25', label: '17.25pt' },
      { value: '18', label: '18pt' },
      { value: '18.75', label: '18.75pt' },
      { value: '19.5', label: '19.5pt' },
      { value: '20.25', label: '20.25pt' },
      { value: '21', label: '21pt' },
      { value: '21.75', label: '21.75pt' }
    ]
  },
  contentPaddingLeft: {
    label: '左內邊距',
    control: 'select',
    valueType: 'number',
    options: [
      { value: '', label: '預設' },
      { value: '0.75', label: '0.75pt' },
      { value: '1.5', label: '1.5pt' },
      { value: '2.25', label: '2.25pt' },
      { value: '3', label: '3pt' },
      { value: '3.75', label: '3.75pt' },
      { value: '4.5', label: '4.5pt' },
      { value: '5.25', label: '5.25pt' },
      { value: '6', label: '6pt' },
      { value: '6.75', label: '6.75pt' },
      { value: '7.5', label: '7.5pt' },
      { value: '8.25', label: '8.25pt' },
      { value: '9', label: '9pt' },
      { value: '9.75', label: '9.75pt' },
      { value: '10.5', label: '10.5pt' },
      { value: '11.25', label: '11.25pt' },
      { value: '12', label: '12pt' },
      { value: '12.75', label: '12.75pt' },
      { value: '13.5', label: '13.5pt' },
      { value: '14.25', label: '14.25pt' },
      { value: '15', label: '15pt' },
      { value: '15.75', label: '15.75pt' },
      { value: '16.5', label: '16.5pt' },
      { value: '17.25', label: '17.25pt' },
      { value: '18', label: '18pt' },
      { value: '18.75', label: '18.75pt' },
      { value: '19.5', label: '19.5pt' },
      { value: '20.25', label: '20.25pt' },
      { value: '21', label: '21pt' },
      { value: '21.75', label: '21.75pt' }
    ]
  },
  contentPaddingRight: {
    label: '右內邊距',
    control: 'select',
    valueType: 'number',
    options: [
      { value: '', label: '預設' },
      { value: '0.75', label: '0.75pt' },
      { value: '1.5', label: '1.5pt' },
      { value: '2.25', label: '2.25pt' },
      { value: '3', label: '3pt' },
      { value: '3.75', label: '3.75pt' },
      { value: '4.5', label: '4.5pt' },
      { value: '5.25', label: '5.25pt' },
      { value: '6', label: '6pt' },
      { value: '6.75', label: '6.75pt' },
      { value: '7.5', label: '7.5pt' },
      { value: '8.25', label: '8.25pt' },
      { value: '9', label: '9pt' },
      { value: '9.75', label: '9.75pt' },
      { value: '10.5', label: '10.5pt' },
      { value: '11.25', label: '11.25pt' },
      { value: '12', label: '12pt' },
      { value: '12.75', label: '12.75pt' },
      { value: '13.5', label: '13.5pt' },
      { value: '14.25', label: '14.25pt' },
      { value: '15', label: '15pt' },
      { value: '15.75', label: '15.75pt' },
      { value: '16.5', label: '16.5pt' },
      { value: '17.25', label: '17.25pt' },
      { value: '18', label: '18pt' },
      { value: '18.75', label: '18.75pt' },
      { value: '19.5', label: '19.5pt' },
      { value: '20.25', label: '20.25pt' },
      { value: '21', label: '21pt' },
      { value: '21.75', label: '21.75pt' }
    ]
  },
  contentPaddingTop: {
    label: '上內邊距',
    control: 'select',
    valueType: 'number',
    options: [
      { value: '', label: '預設' },
      { value: '0.75', label: '0.75pt' },
      { value: '1.5', label: '1.5pt' },
      { value: '2.25', label: '2.25pt' },
      { value: '3', label: '3pt' },
      { value: '3.75', label: '3.75pt' },
      { value: '4.5', label: '4.5pt' },
      { value: '5.25', label: '5.25pt' },
      { value: '6', label: '6pt' },
      { value: '6.75', label: '6.75pt' },
      { value: '7.5', label: '7.5pt' },
      { value: '8.25', label: '8.25pt' },
      { value: '9', label: '9pt' },
      { value: '9.75', label: '9.75pt' },
      { value: '10.5', label: '10.5pt' },
      { value: '11.25', label: '11.25pt' },
      { value: '12', label: '12pt' },
      { value: '12.75', label: '12.75pt' },
      { value: '13.5', label: '13.5pt' },
      { value: '14.25', label: '14.25pt' },
      { value: '15', label: '15pt' },
      { value: '15.75', label: '15.75pt' },
      { value: '16.5', label: '16.5pt' },
      { value: '17.25', label: '17.25pt' },
      { value: '18', label: '18pt' },
      { value: '18.75', label: '18.75pt' },
      { value: '19.5', label: '19.5pt' },
      { value: '20.25', label: '20.25pt' },
      { value: '21', label: '21pt' },
      { value: '21.75', label: '21.75pt' }
    ]
  },
  dataType: {
    label: '資料型別',
    control: 'select',
    valueType: 'string',
    options: [
      { value: '', label: '預設' },
      { value: 'datetime', label: '日期時間' },
      { value: 'boolean', label: '布林' }
    ]
  },
  descTitle: {
    label: '說明標題',
    control: 'input',
    valueType: 'string',
    options: []
  },
  evenPaperFooter: {
    label: '偶數頁頁尾',
    control: 'number',
    valueType: 'number',
    options: []
  },
  firstPaperFooter: {
    label: '首頁頁尾',
    control: 'number',
    valueType: 'number',
    options: []
  },
  fit: {
    label: '圖片縮放',
    control: 'select',
    valueType: 'string',
    options: [
      { value: '', label: '預設' },
      { value: 'contain', label: '等比' },
      { value: 'cover', label: '剪裁' },
      { value: 'fill', label: '填充' },
      { value: 'none', label: '原始尺寸' }
    ]
  },
  fixed: {
    label: '位置固定',
    control: 'switch',
    valueType: 'boolean',
    options: []
  },
  fontFamily: {
    label: '字型',
    control: 'select',
    valueType: 'string',
    options: [
      { value: '', label: '預設' },
      { value: 'SimSun', label: '宋體' },
      { value: 'Microsoft YaHei', label: '微軟雅黑' }
    ]
  },
  fontSize: {
    label: '字型大小',
    control: 'select',
    valueType: 'number',
    options: [
      { value: '', label: '預設' },
      { value: '6', label: '6pt' },
      { value: '6.75', label: '6.75pt' },
      { value: '7.5', label: '7.5pt' },
      { value: '8.25', label: '8.25pt' },
      { value: '9', label: '9pt' },
      { value: '9.75', label: '9.75pt' },
      { value: '10.5', label: '10.5pt' },
      { value: '11.25', label: '11.25pt' },
      { value: '12', label: '12pt' },
      { value: '12.75', label: '12.75pt' },
      { value: '13.5', label: '13.5pt' },
      { value: '14.25', label: '14.25pt' },
      { value: '15', label: '15pt' },
      { value: '15.75', label: '15.75pt' },
      { value: '16.5', label: '16.5pt' },
      { value: '17.25', label: '17.25pt' },
      { value: '18', label: '18pt' },
      { value: '18.75', label: '18.75pt' },
      { value: '19.5', label: '19.5pt' },
      { value: '20.25', label: '20.25pt' },
      { value: '21', label: '21pt' },
      { value: '21.75', label: '21.75pt' }
    ]
  },
  fontWeight: {
    label: '字型粗細',
    control: 'select',
    valueType: 'string',
    options: [
      { value: '', label: '預設' },
      { value: 'lighter', label: '更細' },
      { value: 'bold', label: '粗體' },
      { value: 'bolder', label: '粗體+' },
      { value: '100', label: '100' },
      { value: '200', label: '200' },
      { value: '300', label: '300' },
      { value: '400', label: '400' },
      { value: '500', label: '500' },
      { value: '600', label: '600' },
      { value: '700', label: '700' },
      { value: '800', label: '800' },
      { value: '900', label: '900' }
    ]
  },
  format: {
    label: '格式',
    control: 'input',
    valueType: 'string',
    options: []
  },
  gridColumns: {
    label: '一行多組',
    control: 'select',
    valueType: 'number',
    options: [
      { value: '', label: '預設' },
      { value: '2', label: '2 組' },
      { value: '3', label: '3 組' },
      { value: '4', label: '4 組' }
    ]
  },
  gridColumnsDirection: {
    label: '一行多組排列',
    control: 'select',
    valueType: 'string',
    options: [
      { value: '', label: '縱向' },
      { value: 'horizontal', label: '橫向' }
    ]
  },
  gridColumnsGutter: {
    label: '一行多組間隔',
    control: 'select',
    valueType: 'number',
    options: [
      { value: '', label: '預設' },
      { value: '1.5', label: '1.5pt' },
      { value: '2.25', label: '2.25pt' },
      { value: '3', label: '3pt' },
      { value: '3.75', label: '3.75pt' },
      { value: '4.5', label: '4.5pt' },
      { value: '5.25', label: '5.25pt' },
      { value: '6', label: '6pt' },
      { value: '6.75', label: '6.75pt' },
      { value: '7.25', label: '7.25pt' },
      { value: '8.5', label: '8.5pt' },
      { value: '9', label: '9pt' }
    ]
  },
  groupFields: {
    label: '分組欄位（逗號分隔）',
    control: 'input',
    valueType: 'string',
    options: []
  },
  groupSequenceContinue: {
    label: '分組序號續編',
    control: 'switch',
    valueType: 'boolean',
    options: []
  },
  halign: {
    label: '表格頭單元格左右對齊',
    control: 'select',
    valueType: 'string',
    options: [
      { value: '', label: '預設' },
      { value: 'left', label: '居左' },
      { value: 'center', label: '居中' },
      { value: 'right', label: '居右' },
      { value: 'justify', label: '兩端對齊' }
    ]
  },
  hideTitle: {
    label: '隱藏標題',
    control: 'switch',
    valueType: 'boolean',
    options: []
  },
  lHeight: {
    label: '最低高度',
    control: 'number',
    valueType: 'number',
    options: []
  },
  lastPaperFooter: {
    label: '尾頁頁尾',
    control: 'number',
    valueType: 'number',
    options: []
  },
  leftOffset: {
    label: '左偏移',
    control: 'number',
    valueType: 'number',
    options: []
  },
  leftSpaceRemoved: {
    label: '移除段落左側空白',
    control: 'select',
    valueType: 'string',
    options: [
      { value: '', label: '預設' },
      { value: 'true', label: '移除' },
      { value: 'false', label: '不移除' }
    ]
  },
  letterSpacing: {
    label: '字間距',
    control: 'select',
    valueType: 'number',
    options: [
      { value: '', label: '預設' },
      { value: '0.75', label: '0.75pt' },
      { value: '1.5', label: '1.5pt' },
      { value: '2.25', label: '2.25pt' },
      { value: '3', label: '3pt' },
      { value: '3.75', label: '3.75pt' },
      { value: '4.5', label: '4.5pt' },
      { value: '5.25', label: '5.25pt' },
      { value: '6', label: '6pt' },
      { value: '6.75', label: '6.75pt' },
      { value: '7.5', label: '7.5pt' },
      { value: '8.25', label: '8.25pt' },
      { value: '9', label: '9pt' },
      { value: '9.75', label: '9.75pt' },
      { value: '10.5', label: '10.5pt' },
      { value: '11.25', label: '11.25pt' },
      { value: '12', label: '12pt' }
    ]
  },
  lineHeight: {
    label: '字型行高',
    control: 'select',
    valueType: 'number',
    options: [
      { value: '', label: '預設' },
      { value: '6', label: '6pt' },
      { value: '6.75', label: '6.75pt' },
      { value: '7.5', label: '7.5pt' },
      { value: '8.25', label: '8.25pt' },
      { value: '9', label: '9pt' },
      { value: '9.75', label: '9.75pt' },
      { value: '10.5', label: '10.5pt' },
      { value: '11.25', label: '11.25pt' },
      { value: '12', label: '12pt' },
      { value: '12.75', label: '12.75pt' },
      { value: '13.5', label: '13pt' },
      { value: '14.25', label: '14.25pt' },
      { value: '15', label: '15pt' },
      { value: '15.75', label: '15.75pt' },
      { value: '16.5', label: '16.5pt' },
      { value: '17.25', label: '17.25pt' },
      { value: '18', label: '18pt' },
      { value: '18.75', label: '18.75pt' },
      { value: '19.5', label: '19.5pt' },
      { value: '20.25', label: '20.25pt' },
      { value: '21', label: '21pt' },
      { value: '21.75', label: '21.75pt' },
      { value: '22.5', label: '22.5pt' },
      { value: '23.25', label: '23.25pt' },
      { value: '24', label: '24pt' },
      { value: '24.75', label: '24.75pt' },
      { value: '25.5', label: '25.5pt' },
      { value: '26.25', label: '26.25pt' },
      { value: '27', label: '27pt' },
      { value: '27.75', label: '27.75pt' },
      { value: '28.5', label: '28.5pt' },
      { value: '29.25', label: '29.25pt' },
      { value: '30', label: '30pt' },
      { value: '30.75', label: '30.75pt' },
      { value: '31.5', label: '31.5pt' },
      { value: '32.25', label: '32.25pt' },
      { value: '33', label: '33pt' },
      { value: '33.75', label: '33.75pt' },
      { value: '34.5', label: '34.5pt' },
      { value: '35.25', label: '35.25pt' },
      { value: '36', label: '36pt' }
    ]
  },
  longTextIndent: {
    label: '每行縮排',
    control: 'select',
    valueType: 'number',
    options: [
      { value: '', label: '預設' },
      { value: '6', label: '6pt' },
      { value: '6.75', label: '6.75pt' },
      { value: '7.5', label: '7.5pt' },
      { value: '8.25', label: '8.25pt' },
      { value: '9', label: '9pt' },
      { value: '9.75', label: '9.75pt' },
      { value: '10.5', label: '10.5pt' },
      { value: '11.25', label: '11.25pt' },
      { value: '12', label: '12pt' },
      { value: '12.75', label: '12.75pt' },
      { value: '13.5', label: '13pt' },
      { value: '14.25', label: '14.25pt' },
      { value: '15', label: '15pt' },
      { value: '15.75', label: '15.75pt' },
      { value: '16.5', label: '16.5pt' },
      { value: '17.25', label: '17.25pt' },
      { value: '18', label: '18pt' },
      { value: '18.75', label: '18.75pt' },
      { value: '19.5', label: '19.5pt' },
      { value: '20.25', label: '20.25pt' },
      { value: '21', label: '21pt' },
      { value: '21.75', label: '21.75pt' },
      { value: '22.5', label: '22.5pt' },
      { value: '23.25', label: '23.25pt' },
      { value: '24', label: '24pt' },
      { value: '24.75', label: '24.75pt' },
      { value: '25.5', label: '25.5pt' },
      { value: '26.25', label: '26.25pt' },
      { value: '27', label: '27pt' },
      { value: '27.75', label: '27.75pt' },
      { value: '28.5', label: '28.5pt' },
      { value: '29.25', label: '29.25pt' },
      { value: '30', label: '30pt' },
      { value: '30.75', label: '30.75pt' },
      { value: '31.5', label: '31.5pt' },
      { value: '32.25', label: '32.25pt' },
      { value: '33', label: '33pt' },
      { value: '33.75', label: '33.75pt' },
      { value: '34.5', label: '34.5pt' },
      { value: '35.25', label: '35.25pt' },
      { value: '36', label: '36pt' }
    ]
  },
  maxRows: {
    label: '每頁最大行數',
    control: 'number',
    valueType: 'number',
    options: []
  },
  oddPaperFooter: {
    label: '奇數頁頁尾',
    control: 'number',
    valueType: 'number',
    options: []
  },
  orient: {
    label: '紙張方向',
    control: 'select',
    valueType: 'number',
    options: [
      { value: '', label: '預設' },
      { value: '1', label: '縱向' },
      { value: '2', label: '橫向' }
    ]
  },
  paddingLeft: {
    label: '左內邊距',
    control: 'select',
    valueType: 'number',
    options: [
      { value: '', label: '預設' },
      { value: '0.75', label: '0.75pt' },
      { value: '1.5', label: '1.5pt' },
      { value: '2.25', label: '2.25pt' },
      { value: '3', label: '3pt' },
      { value: '3.75', label: '3.75pt' },
      { value: '4.5', label: '4.5pt' },
      { value: '5.25', label: '5.25pt' },
      { value: '6', label: '6pt' },
      { value: '6.75', label: '6.75pt' },
      { value: '7.5', label: '7.5pt' },
      { value: '8.25', label: '8.25pt' },
      { value: '9', label: '9pt' },
      { value: '9.75', label: '9.75pt' },
      { value: '10.5', label: '10.5pt' },
      { value: '11.25', label: '11.25pt' },
      { value: '12', label: '12pt' },
      { value: '12.75', label: '12.75pt' },
      { value: '13.5', label: '13.5pt' },
      { value: '14.25', label: '14.25pt' },
      { value: '15', label: '15pt' },
      { value: '15.75', label: '15.75pt' },
      { value: '16.5', label: '16.5pt' },
      { value: '17.25', label: '17.25pt' },
      { value: '18', label: '18pt' },
      { value: '18.75', label: '18.75pt' },
      { value: '19.5', label: '19.5pt' },
      { value: '20.25', label: '20.25pt' },
      { value: '21', label: '21pt' },
      { value: '21.75', label: '21.75pt' }
    ]
  },
  paddingRight: {
    label: '右內邊距',
    control: 'select',
    valueType: 'number',
    options: [
      { value: '', label: '預設' },
      { value: '0.75', label: '0.75pt' },
      { value: '1.5', label: '1.5pt' },
      { value: '2.25', label: '2.25pt' },
      { value: '3', label: '3pt' },
      { value: '3.75', label: '3.75pt' },
      { value: '4.5', label: '4.5pt' },
      { value: '5.25', label: '5.25pt' },
      { value: '6', label: '6pt' },
      { value: '6.75', label: '6.75pt' },
      { value: '7.5', label: '7.5pt' },
      { value: '8.25', label: '8.25pt' },
      { value: '9', label: '9pt' },
      { value: '9.75', label: '9.75pt' },
      { value: '10.5', label: '10.5pt' },
      { value: '11.25', label: '11.25pt' },
      { value: '12', label: '12pt' },
      { value: '12.75', label: '12.75pt' },
      { value: '13.5', label: '13.5pt' },
      { value: '14.25', label: '14.25pt' },
      { value: '15', label: '15pt' },
      { value: '15.75', label: '15.75pt' },
      { value: '16.5', label: '16.5pt' },
      { value: '17.25', label: '17.25pt' },
      { value: '18', label: '18pt' },
      { value: '18.75', label: '18.75pt' },
      { value: '19.5', label: '19.5pt' },
      { value: '20.25', label: '20.25pt' },
      { value: '21', label: '21pt' },
      { value: '21.75', label: '21.75pt' }
    ]
  },
  pageBreak: {
    label: '強制分頁',
    control: 'switch',
    valueType: 'boolean',
    options: []
  },
  panelPageRule: {
    label: '分頁規則',
    control: 'select',
    valueType: 'string',
    options: [
      { value: '', label: '預設' },
      { value: 'none', label: '不分頁' }
    ]
  },
  panelPaperRule: {
    label: '列印規則',
    control: 'select',
    valueType: 'string',
    options: [
      { value: '', label: '預設' },
      { value: 'odd', label: '保持奇數' },
      { value: 'even', label: '保持偶數' }
    ]
  },
  paperNumberContinue: {
    label: '頁碼續排',
    control: 'switch',
    valueType: 'boolean',
    options: []
  },
  paperNumberDisabled: {
    label: '隱藏頁碼',
    control: 'switch',
    valueType: 'boolean',
    options: []
  },
  paperNumberFormat: {
    label: '頁碼格式',
    control: 'input',
    valueType: 'string',
    options: []
  },
  qrCodeLevel: {
    label: '二維碼容錯率',
    control: 'select',
    valueType: 'number',
    options: [
      { value: '', label: '預設' },
      { value: '1', label: '7% L' },
      { value: '0', label: '15% M' },
      { value: '3', label: '25% Q' },
      { value: '2', label: '30% H' }
    ]
  },
  qrcodeType: {
    label: '二維碼型別',
    control: 'input',
    valueType: 'string',
    options: []
  },
  rowsColumnsMergeClean: {
    label: '跨頁合併清除',
    control: 'switch',
    valueType: 'boolean',
    options: []
  },
  rowspan: {
    label: '合併行數',
    control: 'number',
    valueType: 'number',
    options: []
  },
  showCodeTitle: {
    label: '條碼下方顯示文字',
    control: 'switch',
    valueType: 'boolean',
    options: []
  },
  showInPage: {
    label: '顯示規則',
    control: 'select',
    valueType: 'string',
    options: [
      { value: '', label: '預設' },
      { value: 'none', label: '始終隱藏' },
      { value: 'first', label: '首頁' },
      { value: 'odd', label: '奇數頁' },
      { value: 'even', label: '偶數頁' },
      { value: 'last', label: '尾頁' }
    ]
  },
  tableBarcodeMode: {
    label: '條形碼格式',
    control: 'select',
    valueType: 'string',
    options: [
      { value: '', label: '預設(CODE128A)' },
      { value: 'CODE128A', label: 'CODE128A' },
      { value: 'CODE128B', label: 'CODE128B' },
      { value: 'CODE128C', label: 'CODE128C' },
      { value: 'CODE39', label: 'CODE39' },
      { value: 'EAN-13', label: 'EAN-13' },
      { value: 'EAN-8', label: 'EAN-8' },
      { value: 'EAN-5', label: 'EAN-5' },
      { value: 'EAN-2', label: 'EAN-2' },
      { value: 'UPC（A）', label: 'UPC（A）' },
      { value: 'ITF', label: 'ITF' },
      { value: 'ITF-14', label: 'ITF-14' },
      { value: 'MSI', label: 'MSI' },
      { value: 'MSI10', label: 'MSI10' },
      { value: 'MSI11', label: 'MSI11' },
      { value: 'MSI1010', label: 'MSI1010' },
      { value: 'MSI1110', label: 'MSI1110' },
      { value: 'Pharmacode', label: 'Pharmacode' }
    ]
  },
  tableBodyCellBorder: {
    label: '表體單元格邊框',
    control: 'select',
    valueType: 'string',
    options: [
      { value: '', label: '預設' },
      { value: 'border', label: '有邊框' },
      { value: 'noBorder', label: '無邊框' }
    ]
  },
  tableBodyRowBorder: {
    label: '表體行邊框',
    control: 'select',
    valueType: 'string',
    options: [
      { value: '', label: '預設' },
      { value: 'border', label: '有邊框' },
      { value: 'noBorder', label: '無邊框' },
      { value: 'leftBorder', label: '左邊框' },
      { value: 'rightBorder', label: '右邊框' },
      { value: 'leftRightBorder', label: '左右邊框' },
      { value: 'topBorder', label: '上邊框' },
      { value: 'bottomBorder', label: '下邊框' },
      { value: 'topBottomBorder', label: '上下邊框' }
    ]
  },
  tableBodyRowHeight: {
    label: '表體行高',
    control: 'select',
    valueType: 'number',
    options: [
      { value: '', label: '預設' },
      { value: '6', label: '6pt' },
      { value: '6.75', label: '6.75pt' },
      { value: '7.5', label: '7.5pt' },
      { value: '8.25', label: '8.25pt' },
      { value: '9', label: '9pt' },
      { value: '9.75', label: '9.75pt' },
      { value: '10.5', label: '10.5pt' },
      { value: '11.25', label: '11.25pt' },
      { value: '12', label: '12pt' },
      { value: '12.75', label: '12.75pt' },
      { value: '13.5', label: '13.5pt' },
      { value: '14.25', label: '14.25pt' },
      { value: '15', label: '15pt' },
      { value: '15.75', label: '15.75pt' },
      { value: '16.5', label: '16.5pt' },
      { value: '17.25', label: '17.25pt' },
      { value: '18', label: '18pt' },
      { value: '18.75', label: '18.75pt' },
      { value: '19.5', label: '19.5pt' },
      { value: '20.25', label: '20.25pt' },
      { value: '21', label: '21pt' },
      { value: '21.75', label: '21.75pt' },
      { value: '22.5', label: '22.5pt' },
      { value: '23.25', label: '23.25pt' },
      { value: '24', label: '24pt' },
      { value: '24.75', label: '24.75pt' },
      { value: '25.5', label: '25.5pt' },
      { value: '26.25', label: '26.25pt' },
      { value: '27', label: '27pt' },
      { value: '27.75', label: '27.75pt' },
      { value: '28.5', label: '28.5pt' },
      { value: '29.25', label: '29.25pt' },
      { value: '30', label: '30pt' },
      { value: '30.75', label: '30.75pt' },
      { value: '31.5', label: '31.5pt' },
      { value: '32.25', label: '32.25pt' },
      { value: '33', label: '33pt' },
      { value: '33.75', label: '33.75pt' },
      { value: '34.5', label: '34.5pt' },
      { value: '35.25', label: '35.25pt' },
      { value: '36', label: '36pt' }
    ]
  },
  tableBorder: {
    label: '表格邊框',
    control: 'select',
    valueType: 'string',
    options: [
      { value: '', label: '預設' },
      { value: 'border', label: '有邊框' },
      { value: 'noBorder', label: '無邊框' }
    ]
  },
  tableColumnHeight: {
    label: '單元格高度',
    control: 'number',
    valueType: 'number',
    options: []
  },
  tableFooterBorder: {
    label: '表尾邊框',
    control: 'select',
    valueType: 'string',
    options: [
      { value: '', label: '預設' },
      { value: 'border', label: '有邊框' },
      { value: 'noBorder', label: '無邊框' },
      { value: 'leftBorder', label: '左邊框' },
      { value: 'rightBorder', label: '右邊框' },
      { value: 'leftRightBorder', label: '左右邊框' },
      { value: 'topBorder', label: '上邊框' },
      { value: 'bottomBorder', label: '下邊框' },
      { value: 'topBottomBorder', label: '上下邊框' }
    ]
  },
  tableFooterCellBorder: {
    label: '表尾單元格邊框',
    control: 'select',
    valueType: 'string',
    options: [
      { value: '', label: '預設' },
      { value: 'border', label: '有邊框' },
      { value: 'noBorder', label: '無邊框' }
    ]
  },
  tableFooterRepeat: {
    label: '表格腳顯示',
    control: 'select',
    valueType: 'string',
    options: [
      { value: '', label: '預設' },
      { value: 'no', label: '不顯示' },
      { value: 'page', label: '每頁顯示' },
      { value: 'last', label: '最後顯示' }
    ]
  },
  tableHeaderBackground: {
    label: '表頭背景',
    control: 'color',
    valueType: 'string',
    options: []
  },
  tableHeaderBorder: {
    label: '表頭邊框',
    control: 'select',
    valueType: 'string',
    options: [
      { value: '', label: '預設' },
      { value: 'border', label: '有邊框' },
      { value: 'noBorder', label: '無邊框' },
      { value: 'leftBorder', label: '左邊框' },
      { value: 'rightBorder', label: '右邊框' },
      { value: 'leftRightBorder', label: '左右邊框' },
      { value: 'topBorder', label: '上邊框' },
      { value: 'bottomBorder', label: '下邊框' },
      { value: 'topBottomBorder', label: '上下邊框' }
    ]
  },
  tableHeaderCellBorder: {
    label: '表頭單元格邊框',
    control: 'select',
    valueType: 'string',
    options: [
      { value: '', label: '預設' },
      { value: 'border', label: '有邊框' },
      { value: 'noBorder', label: '無邊框' }
    ]
  },
  tableHeaderFontSize: {
    label: '表頭字型大小',
    control: 'select',
    valueType: 'number',
    options: [
      { value: '', label: '預設' },
      { value: '6', label: '6pt' },
      { value: '6.75', label: '6.75pt' },
      { value: '7.5', label: '7.5pt' },
      { value: '8.25', label: '8.25pt' },
      { value: '9', label: '9pt' },
      { value: '9.75', label: '9.75pt' },
      { value: '10.5', label: '10.5pt' },
      { value: '11.25', label: '11.25pt' },
      { value: '12', label: '12pt' },
      { value: '12.75', label: '12.75pt' },
      { value: '13.5', label: '13.5pt' },
      { value: '14.25', label: '14.25pt' },
      { value: '15', label: '15pt' },
      { value: '15.75', label: '15.75pt' },
      { value: '16.5', label: '16.5pt' },
      { value: '17.25', label: '17.25pt' },
      { value: '18', label: '18pt' },
      { value: '18.75', label: '18.75pt' },
      { value: '19.5', label: '19.5pt' },
      { value: '20.25', label: '20.25pt' },
      { value: '21', label: '21pt' },
      { value: '21.75', label: '21.75pt' }
    ]
  },
  tableHeaderFontWeight: {
    label: '表頭字型粗細',
    control: 'select',
    valueType: 'string',
    options: [
      { value: '', label: '預設' },
      { value: 'lighter', label: '更細' },
      { value: 'bold', label: '粗體' },
      { value: 'bolder', label: '粗體+' },
      { value: '100', label: '100' },
      { value: '200', label: '200' },
      { value: '300', label: '300' },
      { value: '400', label: '400' },
      { value: '500', label: '500' },
      { value: '600', label: '600' },
      { value: '700', label: '700' },
      { value: '800', label: '800' },
      { value: '900', label: '900' }
    ]
  },
  tableHeaderRepeat: {
    label: '表格頭顯示',
    control: 'select',
    valueType: 'string',
    options: [
      { value: '', label: '預設' },
      { value: 'page', label: '每頁顯示' },
      { value: 'first', label: '首頁顯示' },
      { value: 'none', label: '不顯示' }
    ]
  },
  tableHeaderRowHeight: {
    label: '表頭行高',
    control: 'select',
    valueType: 'number',
    options: [
      { value: '', label: '預設' },
      { value: '6', label: '6pt' },
      { value: '6.75', label: '6.75pt' },
      { value: '7.5', label: '7.5pt' },
      { value: '8.25', label: '8.25pt' },
      { value: '9', label: '9pt' },
      { value: '9.75', label: '9.75pt' },
      { value: '10.5', label: '10.5pt' },
      { value: '11.25', label: '11.25pt' },
      { value: '12', label: '12pt' },
      { value: '12.75', label: '12.75pt' },
      { value: '13.5', label: '13.5pt' },
      { value: '14.25', label: '14.25pt' },
      { value: '15', label: '15pt' },
      { value: '15.75', label: '15.75pt' },
      { value: '16.5', label: '16.5pt' },
      { value: '17.25', label: '17.25pt' },
      { value: '18', label: '18pt' },
      { value: '18.75', label: '18.75pt' },
      { value: '19.5', label: '19.5pt' },
      { value: '20.25', label: '20.25pt' },
      { value: '21', label: '21pt' },
      { value: '21.75', label: '21.75pt' },
      { value: '22.5', label: '22.5pt' },
      { value: '23.25', label: '23.25pt' },
      { value: '24', label: '24pt' },
      { value: '24.75', label: '24.75pt' },
      { value: '25.5', label: '25.5pt' },
      { value: '26.25', label: '26.25pt' },
      { value: '27', label: '27pt' },
      { value: '27.75', label: '27.75pt' },
      { value: '28.5', label: '28.5pt' },
      { value: '29.25', label: '29.25pt' },
      { value: '30', label: '30pt' },
      { value: '30.75', label: '30.75pt' },
      { value: '31.5', label: '31.5pt' },
      { value: '32.25', label: '32.25pt' },
      { value: '33', label: '33pt' },
      { value: '33.75', label: '33.75pt' },
      { value: '34.5', label: '34.5pt' },
      { value: '35.25', label: '35.25pt' },
      { value: '36', label: '36pt' }
    ]
  },
  tableQRCodeLevel: {
    label: '二維碼容錯率',
    control: 'select',
    valueType: 'number',
    options: [
      { value: '', label: '預設' },
      { value: '1', label: '7% L' },
      { value: '0', label: '15% M' },
      { value: '3', label: '25% Q' },
      { value: '2', label: '30% H' }
    ]
  },
  tableSummary: {
    label: '底部聚合',
    control: 'select',
    valueType: 'string',
    options: [
      { value: '', label: '不聚合' },
      { value: 'count', label: '計數' },
      { value: 'sum', label: '合計' },
      { value: 'avg', label: '平均值' },
      { value: 'min', label: '最小值' },
      { value: 'max', label: '最大值' },
      { value: 'text', label: '文字' }
    ]
  },
  tableSummaryAlign: {
    label: '底部聚合型別左右對齊',
    control: 'select',
    valueType: 'string',
    options: [
      { value: '', label: '預設' },
      { value: 'left', label: '居左' },
      { value: 'center', label: '居中' },
      { value: 'right', label: '居右' },
      { value: 'justify', label: '兩端對齊' }
    ]
  },
  tableSummaryColspan: {
    label: '聚合合併列數',
    control: 'number',
    valueType: 'number',
    options: []
  },
  tableSummaryNumFormat: {
    label: '聚合小數位數',
    control: 'number',
    valueType: 'number',
    options: []
  },
  tableSummaryText: {
    label: '底部聚合文字',
    control: 'input',
    valueType: 'string',
    options: []
  },
  tableSummaryTitle: {
    label: '聚合標題顯示',
    control: 'switch',
    valueType: 'boolean',
    options: []
  },
  tableTextType: {
    label: '欄位型別',
    control: 'select',
    valueType: 'string',
    options: [
      { value: '', label: '預設(文字)' },
      { value: 'text', label: '文字' },
      { value: 'sequence', label: '序號' },
      { value: 'barcode', label: '條形碼' },
      { value: 'qrcode', label: '二維碼' },
      { value: 'image', label: '圖片' }
    ]
  },
  testData: {
    label: '測試資料',
    control: 'input',
    valueType: 'string',
    options: []
  },
  textAlign: {
    label: '左右對齊',
    control: 'select',
    valueType: 'string',
    options: [
      { value: '', label: '預設' },
      { value: 'left', label: '居左' },
      { value: 'center', label: '居中' },
      { value: 'right', label: '居右' },
      { value: 'justify', label: '兩端對齊' }
    ]
  },
  textContentVerticalAlign: {
    label: '上下對齊',
    control: 'select',
    valueType: 'string',
    options: [
      { value: '', label: '預設' },
      { value: 'middle', label: '垂直居中' },
      { value: 'bottom', label: '底部' }
    ]
  },
  textContentWrap: {
    label: '文字換行',
    control: 'select',
    valueType: 'string',
    options: [
      { value: '', label: '預設' },
      { value: 'nowrap', label: '不換行' },
      { value: 'clip', label: '不換行&隱藏' },
      { value: 'ellipsis', label: '不換行&省略' }
    ]
  },
  textDecoration: {
    label: '文字修飾',
    control: 'select',
    valueType: 'string',
    options: [
      { value: '', label: '預設' },
      { value: 'underline', label: '下劃線' },
      { value: 'overline', label: '上劃線' },
      { value: 'line-through', label: '穿梭線' }
    ]
  },
  textType: {
    label: '列印型別',
    control: 'select',
    valueType: 'string',
    options: [
      { value: '', label: '文字' },
      { value: 'barcode', label: '條形碼' },
      { value: 'qrcode', label: '二維碼' }
    ]
  },
  title: {
    label: '標題',
    control: 'textarea',
    valueType: 'string',
    options: []
  },
  topOffset: {
    label: '頂部偏移',
    control: 'number',
    valueType: 'number',
    options: []
  },
  transform: {
    label: '旋轉角度',
    control: 'number',
    valueType: 'number',
    options: []
  },
  unShowInPage: {
    label: '隱藏規則',
    control: 'select',
    valueType: 'string',
    options: [
      { value: '', label: '預設' },
      { value: 'first', label: '首頁' },
      { value: 'last', label: '尾頁' }
    ]
  },
  upperCase: {
    label: '金額大寫',
    control: 'select',
    valueType: 'string',
    options: [
      { value: '', label: '預設' },
      { value: '0', label: '整數' },
      { value: '1', label: '小寫' },
      { value: '2', label: '大寫' },
      { value: '3', label: '金額大寫（元角分）' }
    ]
  },
  vAlign: {
    label: '單元格上下對齊',
    control: 'select',
    valueType: 'string',
    options: [
      { value: '', label: '預設' },
      { value: 'top', label: '上' },
      { value: 'middle', label: '中' },
      { value: 'bottom', label: '下' }
    ]
  },
  width: {
    label: '寬度',
    control: 'number',
    valueType: 'number',
    options: []
  },
  zIndex: {
    label: '元素層級',
    control: 'number',
    valueType: 'number',
    options: []
  }
}

/** 開關屬性的序列化合同：開、關各寫什麼值，當前值（含預設）是否按開處理 */
export interface PrintSwitchContract {
  on: any
  off: any // 關閉時寫入的值；undefined 表示刪除該鍵（預設即關）
  isOn: (value: unknown) => boolean // 判斷當前值是否為開
}

/**
 * 與通用合同（開寫 true，關刪除，預設為關）不同的開關，按 0.0.62 原始碼逐項核對（frontend-closure/hiprint.pretty.js）：
 * 1. paperNumberContinue：getPanelEntity 寫 `null == x || x`，預設為續排，關閉必須寫 false；
 * 2. tableSummaryTitle：TableExcelHelper 判斷 `null == t || 1 == t`，預設顯示，隱藏必須寫 false；
 * 3. checked（表格列顯示）：列構造 `0 != t.checked`，預設顯示，隱藏必須寫 false；
 * 4. barAutoWidth：執行時比較 `"true" === this.barAutoWidth`，開必須寫字串 'true'（布林 true 不生效），預設為關
 */
const DEFAULT_SWITCH: PrintSwitchContract = {
  on: true,
  off: undefined,
  isOn: (value) => value === true || value === 'true'
}
const DEFAULT_ON_SWITCH: PrintSwitchContract = {
  on: true,
  off: false,
  isOn: (value) => value === undefined || value === null || (value !== false && value !== 'false')
}
const SWITCH_CONTRACTS: Record<string, PrintSwitchContract> = {
  paperNumberContinue: DEFAULT_ON_SWITCH,
  tableSummaryTitle: DEFAULT_ON_SWITCH,
  checked: DEFAULT_ON_SWITCH,
  barAutoWidth: { on: 'true', off: undefined, isOn: (value) => value === 'true' }
}

/** 開關屬性的取值約定，未單列的用預設約定 */
export const getSwitchContract = (name?: string): PrintSwitchContract =>
  (name && SWITCH_CONTRACTS[name]) || DEFAULT_SWITCH
