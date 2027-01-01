/**
 * 列印模板（HiPrint 引擎）執行時的依賴清單：固定版本、固定相對路徑、應用寫死的完整性摘要（SRI）。
 *
 * 來源：VITE_AJREPORT_HIPRINT_BASE_URL，預設地址由 .env 提供，可覆蓋為受信的 HTTPS CDN、同源目錄或內網靜態服務。
 * 地址為空時，設計器、預覽和業務列印提示配置資源地址。
 * 目錄按 npm 包路徑排列（<包名>@<版本>/<檔案>），摘要隨前端原始碼固定，不讀取目錄裡自報的清單。
 *
 * 載入順序按 0.0.62 釋出版 UMD 的實際外部依賴核對（dist/vue-plugin-hiprint.js 的 UMD 頭：
 * root 取 jQuery、JsBarcode、window["bwip-js"]、io、jspdf、canvg）：
 * 1. print-lock.css：必須是 media=print 的 link，檔名含 print-lock.css，列印時 HiPrint 只複製這類 link 進列印 iframe；
 * 2. jQuery → JsBarcode → bwip-js（全域性名 bwipjs，載入後別名到 window["bwip-js"]）→ 外掛；
 * 3. 不載入 socket.io-client：外掛初始化會讀取 io 外部依賴的 io 屬性，宿主 iframe 先放一個空樁物件，外掛把 window.io 設為 undefined；
 * 4. minicolors、nzh、dom-to-image-more 與 hiprint.css 已打進外掛 JS，不單獨載入；
 * 5. jspdf、canvg 只給下載 PDF（toPdf）用：UMD 在外掛初始化時就取走外部依賴，所以只在點「下載 PDF」時另建一個
 *    PDF 專用宿主 iframe，按 jspdf → canvg → 外掛的順序載入；預覽、設計、列印用的宿主 iframe 不載入它們。
 */

export const HIPRINT_ENGINE_VERSION = '0.0.62' // 引擎版本：寫進匯出檔案，匯入時比對

export interface HiprintRuntimeResource {
  name: string // 資源名，用於提示與去重
  version: string // 依賴版本
  kind: 'script' | 'print-style'
  url: string
  integrity: string // 應用固定的 SRI 摘要
}

/** 一套可載入的執行時：資源地址與宿主 iframe CSP 允許的來源 */
export interface HiprintRuntimeSource {
  label: string // 來源說明，用於提示
  origin: string // 宿主 iframe CSP 允許的指令碼、樣式來源
  resources: HiprintRuntimeResource[] // 預覽、設計、列印用
  pdfResources: HiprintRuntimeResource[] // 下載 PDF 用：多 jspdf、canvg
}

type RuntimeFile = Omit<HiprintRuntimeResource, 'url'> & { path: string }

const PRINT_LOCK_CSS: RuntimeFile = {
  name: 'print-lock.css',
  version: HIPRINT_ENGINE_VERSION,
  kind: 'print-style',
  path: `vue-plugin-hiprint@${HIPRINT_ENGINE_VERSION}/dist/print-lock.css`,
  integrity: 'sha384-M324+Qvpb7QZxM85jBdBpu+NX8o7B0BmIKtYfavq6OVSPUgzkw+I4ogoIxpmgAQo'
}
const JQUERY: RuntimeFile = {
  name: 'jquery',
  version: '3.6.1',
  kind: 'script',
  path: 'jquery@3.6.1/dist/jquery.min.js',
  integrity: 'sha384-i61gTtaoovXtAbKjo903+O55Jkn2+RtzHtvNez+yI49HAASvznhe9sZyjaSHTau9'
}
const JSBARCODE: RuntimeFile = {
  name: 'jsbarcode',
  version: '3.11.5',
  kind: 'script',
  path: 'jsbarcode@3.11.5/dist/JsBarcode.all.min.js',
  integrity: 'sha384-tOUygabpHGzWXpKv3qJM5f9tSgU6p5f4ooCayrNDwzm3/3/CDMzgHMLQZiMMGghV'
}
const BWIP_JS: RuntimeFile = {
  name: 'bwip-js',
  version: '4.5.1',
  kind: 'script',
  path: 'bwip-js@4.5.1/dist/bwip-js-min.js',
  integrity: 'sha384-dq+q79ChfpjqVAKSnJQTHOKU7UnrQWyGu44+Cl6xngUgnJ9kEUsjS3U/vRF420By'
}
const JSPDF: RuntimeFile = {
  name: 'jspdf',
  version: '2.5.1',
  kind: 'script',
  path: 'jspdf@2.5.1/dist/jspdf.umd.min.js',
  integrity: 'sha384-JcnsjUPPylna1s1fvi1u12X5qjY5OL56iySh75FdtrwhO/SWXgMjoVqcKyIIWOLk'
}
const CANVG: RuntimeFile = {
  name: 'canvg',
  version: '3.0.10',
  kind: 'script',
  path: 'canvg@3.0.10/lib/umd.js',
  integrity: 'sha384-engnMfSvis6iCtWqLq7IAMIktmbbpytiM/MsovuZEio1XZSbK1AtjlII29lrDssX'
}
const PLUGIN: RuntimeFile = {
  name: 'vue-plugin-hiprint',
  version: HIPRINT_ENGINE_VERSION,
  kind: 'script',
  path: `vue-plugin-hiprint@${HIPRINT_ENGINE_VERSION}/dist/vue-plugin-hiprint.js`,
  integrity: 'sha384-9smGkhKAtoVZ+rdQrBrmfonAjmzhPBXTtN0D3PG+Y+WjYnQOmjp83ukRGEhkF7yx'
}

const RUNTIME_FILES = [PRINT_LOCK_CSS, JQUERY, JSBARCODE, BWIP_JS, PLUGIN] // 預覽、設計、列印的載入順序：print-lock.css 先於指令碼
const PDF_RUNTIME_FILES = [PRINT_LOCK_CSS, JQUERY, JSBARCODE, BWIP_JS, JSPDF, CANVG, PLUGIN] // 下載 PDF 的載入順序：jspdf、canvg 先於外掛

/** 按資源包地址生成執行時檔案的完整地址 */
const toResources = (baseUrl: string, files: RuntimeFile[]): HiprintRuntimeResource[] =>
  files.map(({ path, ...file }) => ({ ...file, url: new URL(path, baseUrl).href }))

/** 按目錄地址生成一套執行時；地址必須是 http(s)，以 / 結尾補齊 */
export const buildHiprintRuntimeSource = (baseUrl: string, label: string): HiprintRuntimeSource => {
  const normalized = new URL(baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`, window.location.href)
  if (normalized.protocol !== 'https:' && normalized.protocol !== 'http:') {
    throw new Error(`列印元件資源地址只支援 http(s)：${baseUrl}`)
  }
  return {
    label,
    origin: normalized.origin,
    resources: toResources(normalized.href, RUNTIME_FILES),
    pdfResources: toResources(normalized.href, PDF_RUNTIME_FILES)
  }
}

/** 未配置正式執行時：設計器、預覽、業務列印據此拒絕載入 */
export class HiprintRuntimeNotConfiguredError extends Error {
  constructor() {
    super(
      '列印元件資源地址未配置（VITE_AJREPORT_HIPRINT_BASE_URL），無法載入列印模板；請聯絡管理員配置受信的列印元件目錄'
    )
    this.name = 'HiprintRuntimeNotConfiguredError'
  }
}

/**
 * 讀取部署配置的執行時資源目錄，地址為空時提示配置
 */
export const getConfiguredHiprintRuntime = (): HiprintRuntimeSource => {
  const baseUrl = (import.meta.env.VITE_AJREPORT_HIPRINT_BASE_URL || '').trim()
  if (!baseUrl) {
    throw new HiprintRuntimeNotConfiguredError()
  }
  return buildHiprintRuntimeSource(baseUrl, '部署配置的列印元件目錄')
}
