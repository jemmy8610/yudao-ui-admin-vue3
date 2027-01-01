/**
 * 表格元件 widgetTable 的列「顯示方式」：純文字（預設）、HTML 或圖片（圖片列見 table-image-cell.vue）。
 *
 * HTML 列只保留加粗、斜體和換行（strong、b、em、i、br），不保留任何屬性（含 aria-*、data-*）；
 * 用 vue-dompurify-html 單獨建的指令和淨化配置，不影響宿主全域性的 v-dompurify-html。
 * 設計器、後臺預覽、匿名分享都由 widgetTable 渲染，匯出 XLSX、CSV 也複用同一個指令取可見文字。
 */
import type { DirectiveBinding, VNode } from 'vue'
import { buildVueDompurifyHTMLDirective } from 'vue-dompurify-html'

/** 列的顯示方式，存在列配置 dynamicAddTable[].displayType；缺欄位按純文字 */
export const AJ_TABLE_COLUMN_DISPLAY_TYPE = { TEXT: 'text', HTML: 'html', IMAGE: 'image' } as const

export const AJ_TABLE_COLUMN_DISPLAY_TYPE_OPTIONS = [
  { label: '純文字', value: AJ_TABLE_COLUMN_DISPLAY_TYPE.TEXT },
  { label: 'HTML', value: AJ_TABLE_COLUMN_DISPLAY_TYPE.HTML },
  { label: '圖片', value: AJ_TABLE_COLUMN_DISPLAY_TYPE.IMAGE }
] // 編輯列彈窗的「顯示方式」選項

/** 是否按 HTML 顯示：只認顯式配置的 html，缺欄位或其他值都按純文字 */
export const isHtmlColumn = (column?: { displayType?: string } | null) =>
  column?.displayType === AJ_TABLE_COLUMN_DISPLAY_TYPE.HTML

/** 是否按圖片顯示：值是圖片地址，匯出時仍為原值 */
export const isImageColumn = (column?: { displayType?: string } | null) =>
  column?.displayType === AJ_TABLE_COLUMN_DISPLAY_TYPE.IMAGE

/**
 * HTML 列的淨化配置：只留 strong、b、em、i、br，去掉全部屬性。
 * DOMPurify 預設放行 aria-* 屬性（ALLOWED_ATTR 為空也放行），這裡顯式關閉；
 * ALLOW_ARIA_ATTR 不在 vue-dompurify-html 的配置型別裡，所以先定義成常量再傳入
 */
const TABLE_HTML_PURIFY_CONFIG = {
  ALLOWED_TAGS: ['strong', 'b', 'em', 'i', 'br'],
  ALLOWED_ATTR: [],
  ALLOW_ARIA_ATTR: false,
  ALLOW_DATA_ATTR: false
}

/** HTML 列的渲染指令（模板裡寫 v-table-html）：按上面的配置淨化後寫入 innerHTML */
export const vTableHtml = buildVueDompurifyHTMLDirective({ default: TABLE_HTML_PURIFY_CONFIG })

/** 收集淨化後節點的可見文字：br 換行，連續空白同瀏覽器一樣合併成一個空格 */
const collectText = (node: Node): string => {
  if (node.nodeType === Node.TEXT_NODE) {
    return (node.nodeValue || '').replace(/[ \t\n\r\f]+/g, ' ')
  }
  if (node.nodeName === 'BR') {
    return '\n'
  }
  return Array.from(node.childNodes).map(collectText).join('')
}

/**
 * HTML 列匯出的值：字串按渲染時同一個指令淨化，取可見文字，br 轉成換行；
 * null、undefined、數字、布林等不是字串的值原樣返回，匯出表現與純文字列相同
 */
export const toTableHtmlText = (value: unknown) => {
  if (typeof value !== 'string') {
    return value
  }
  const el = document.createElement('div')
  // 與渲染同一個指令、同一份淨化配置；寫入遊離節點，不進頁面
  vTableHtml.mounted!(
    el,
    { value } as DirectiveBinding<string>,
    null as unknown as VNode<any, HTMLElement>,
    null
  )
  // 相鄰行內節點交界處的空格（如「甲 」和「<b> 乙</b>」）再合併一次；只合並普通空格，br 換行和 NBSP 保留
  return collectText(el)
    .replace(/ {2,}/g, ' ')
    .replace(/ *\n */g, '\n')
    .replace(/^ +| +$/g, '')
}

/**
 * 表格軟體會把以 = + - @（含全形 ＝ ＋ － ＠）開頭的單元格當作公式，前面有空白、換行時同樣識別；
 * 製表符、回車開頭也按公式起始處理
 */
const CSV_FORMULA_START = /^(?:[\t\r]|\s*[=+\-@＝＋－＠])/

/**
 * HTML 列匯出 CSV 時防公式誤識別：標籤去掉後的文字可能以公式起始字元開頭，
 * 這時在整段文字前加單引號，按文字處理（原有的首尾換行保留）；正常文字原樣返回。只用於 HTML 列轉換後的字串
 */
export const escapeCsvFormula = <T>(value: T): T | string =>
  typeof value === 'string' && CSV_FORMULA_START.test(value) ? `'${value}` : value
