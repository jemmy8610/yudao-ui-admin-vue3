import type { PrintContent } from './template-safety'

import { wrapPrintContent } from './template-safety'

/**
 * 列印模板的紙張預設與空白畫布：新增模板按所選紙張生成空白畫布，設計器按預設切換紙張。座標單位為 pt，紙張為 mm
 */

export interface PrintPaperPreset {
  key: string
  label: string
  width: number
  height: number
}

export const PRINT_PAPER_PRESETS: PrintPaperPreset[] = [
  { key: 'A4', label: 'A4（210 × 297 mm）', width: 210, height: 297 },
  { key: 'A5', label: 'A5（148 × 210 mm）', width: 148, height: 210 },
  { key: 'label-100x150', label: '面單 100 × 150 mm', width: 100, height: 150 },
  { key: 'label-40x30', label: '標籤 40 × 30 mm', width: 40, height: 30 },
  { key: 'receipt-58', label: '熱敏小票 58 mm（58 × 200 mm）', width: 58, height: 200 },
  { key: 'receipt-80', label: '熱敏小票 80 mm（80 × 200 mm）', width: 80, height: 200 }
] // 首批紙型：A4、A5、標籤、熱敏小票（小票紙長按常用長度預置，長明細按實機再調）

const MM_TO_PT = 72 / 25.4

/** 空白麵板：頁尾線放在紙張底部，標籤類紙張預設不顯示頁碼 */
export const createBlankPanel = (width: number, height: number) => ({
  index: 0,
  name: 1,
  width,
  height,
  paperHeader: 0,
  paperFooter: Math.round(height * MM_TO_PT),
  paperNumberDisabled: height <= 150,
  printElements: []
})

/** 空白模板 */
export const createBlankContent = (width: number, height: number): PrintContent =>
  wrapPrintContent({ panels: [createBlankPanel(width, height)] }, { width, height })
