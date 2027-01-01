import type { HiprintRuntimeResource, HiprintRuntimeSource } from './manifest'

import { HIPRINT_ENGINE_VERSION } from './manifest'

/**
 * 列印模板（HiPrint 引擎）的宿主 iframe 與執行時載入器。
 *
 * 1. 執行時只在列印模板的預覽、設計入口按需載入：每個使用者自建一個同源 srcdoc 宿主 iframe，HiPrint 與它的 jQuery 只進這個 iframe，
 *    主文件的 window.$、jQuery、io、hiprint 與 Element Plus 樣式不被改動；關閉時移除 iframe，事件與 DOM 一起回收。
 *    同源 iframe 只隔離全域性物件與樣式的生命週期，不是安全邊界；模板與資料的安全邊界見 templateSafety.ts。
 * 2. 宿主 iframe 自帶一份 CSP（meta）：指令碼、樣式只允許所用執行時（manifest.ts）的來源，connect-src 'none' 禁止任何 XHR、fetch、WebSocket，
 *    作為“不連線本機列印客戶端”的瀏覽器層兜底；主站 CSP 不放寬。strict 模式不放行 unsafe-eval，compat 模式只在本 iframe 內放行。
 * 3. 不載入 socket.io-client，放空樁讓外掛把 window.io 置為 undefined；再關掉 autoConnect，遮蔽客戶端連線與客戶端 API。
 * 4. 每個資源按應用固定的 SRI 摘要載入；成功的資源快取在本 iframe 裡，失敗的移除標籤後可重試，不重複插入；每個資源有超時。
 *    失敗時用主文件的 fetch 診斷一次 HTTP 狀態，只用於提示；不自動改用其他地址。
 */

/** 宿主 iframe 的 CSP 模式：strict 不含 unsafe-eval（驗收 L9）；compat 只在宿主 iframe 內放行 unsafe-eval */
export type HiprintCspMode = 'strict' | 'compat'

export interface HiprintHostOptions {
  runtime: HiprintRuntimeSource // 執行時來源：決定資源地址與 CSP 允許的來源
  cspMode?: HiprintCspMode
  timeoutMs?: number // 單個資源的超時，毫秒，預設 20 秒
  imageOrigins?: string[] // 額外允許的圖片來源（CSP img-src），預設只有本站與 data:、blob:
}

/** 資源載入失敗：帶資源名、版本、地址與診斷到的 HTTP 狀態 */
export class HiprintRuntimeError extends Error {
  constructor(
    message: string,
    readonly resource?: HiprintRuntimeResource,
    readonly status?: number | string
  ) {
    super(message)
    this.name = 'HiprintRuntimeError'
  }
}

/** 已載入資源的記錄（耗時用於 L3 的冷、熱快取對比） */
export interface HiprintLoadRecord {
  name: string
  version: string
  url: string
  elapsedMs: number
}

const CLIENT_API_NAMES = [
  'print2',
  'getClients',
  'getClientInfo',
  'getPrinterList',
  'refreshPrinterList',
  'getAddress',
  'ippPrint',
  'ippRequest',
  'setHost',
  'start',
  'reconnect'
] // 客戶端直打與客戶端資訊相關的 API：一律遮蔽，暫不支援客戶端直打

const CLIENT_DISABLED_MESSAGE =
  '列印客戶端直打未開放：首步只支援瀏覽器列印（客戶端直打在第二步經 Java 中轉接入）'

const DEFAULT_TIMEOUT_MS = 20000

/** 一維碼左右靜區：10 個模組寬（Code128、Code39、ITF 的最低要求；EAN、UPC 另有引擎自帶的空白） */
const LINEAR_QUIET_ZONE_MODULES = 10

const LINEAR_BARCODE_ATTR = 'data-aj-linear-barcode' // 本執行時生成的一維碼 SVG 的標記，PDF 柵格只對帶標記的提高倍數

/** PDF 柵格化時一維碼 SVG 轉畫布的倍數：上游按 1 倍 CSS 畫素轉，再隨整頁放大，條空邊緣被插值抹灰 */
const PDF_LINEAR_RASTER_SCALE = 4

const PDF_LINEAR_RASTER_MAX_PIXELS = 4000000 // 單個一維碼畫布的畫素上限（約 16 MB RGBA），超出時降低倍數

/**
 * 是否真正的一維碼：按 bwip-js 的編碼結果判斷，只有一段條空序列（sbs）的才算。
 * 二維碼、堆疊碼（codablockf、code16k、databarstacked 等）、複合碼的編碼結果是點陣（pixs）或多段，保留上游的生成方式
 */
export const isLinearSymbol = (bwip: any, options: any) => {
  try {
    const symbols = bwip.raw(options.bcid, String(options.text ?? ''), '')
    return Array.isArray(symbols) && symbols.length === 1 && Array.isArray(symbols[0]?.sbs)
  } catch {
    // 編碼失敗交給上游原樣生成並提示
    return false
  }
}

/**
 * 一維碼傳給 bwip-js 的引數：去掉 width，加左右靜區。
 * width 會讓 bwip-js 把全部模組壓進元素寬度再按整數畫素取整，條空比例失真（同一模組寬度畫成 1、2、3 畫素不等），掃描器解不出；
 * 去掉後按整數模組生成，SVG 仍由 preserveAspectRatio 等比例橫向縮放到元素寬度，向量縮放不改變條空比例
 */
export const toLinearBarcodeOptions = (options: any) => {
  const { width: _width, ...rest } = options
  return {
    ...rest,
    paddingwidth: options.paddingwidth ?? LINEAR_QUIET_ZONE_MODULES
  }
}

/** 一維碼畫布倍數：按畫素上限收縮；尺寸無效或收縮到 1 倍以下時返回 0，交給上游原樣處理 */
export const linearRasterScale = (width: number, height: number) => {
  if (!(width > 0 && height > 0)) {
    return 0
  }
  const scale = Math.min(
    PDF_LINEAR_RASTER_SCALE,
    Math.sqrt(PDF_LINEAR_RASTER_MAX_PIXELS / (width * height))
  )
  return scale > 1 ? scale : 0
}

/**
 * 額外圖片來源只接受 http(s) 地址，按 origin 歸一化；其餘（通配、僅協議、帶引號或空白的主機名等）一律丟棄，不進 CSP。
 * 主機名只允許字母、數字、點、短橫線（URL 解析會把 "https: 'x'" 解析成主機名 %20'x'，這裡拒絕）
 */
const normalizeImageOrigins = (imageOrigins: string[]) => {
  const result = new Set<string>()
  for (const item of imageOrigins) {
    try {
      const url = new URL(item)
      const validHost = /^[A-Za-z0-9.-]+(:\d+)?$/.test(url.host)
      if ((url.protocol === 'https:' || url.protocol === 'http:') && validHost) {
        result.add(url.origin)
      }
    } catch {
      // 不是完整地址，丟棄
    }
  }
  return [...result]
}

/** 生成列印 iframe 的內容安全策略，相容模式放開 unsafe-eval */
const buildCsp = (mode: HiprintCspMode, origin: string, imageOrigins: string[]) => {
  const script = [origin]
  if (mode === 'compat') {
    script.push(`'unsafe-eval'`)
  }
  return [
    `default-src 'none'`,
    `script-src ${script.join(' ')}`,
    // 外掛把 hiprint.css 打進 JS 後用 <style> 注入，元素大量使用行內樣式，所以樣式需要 unsafe-inline
    `style-src ${origin} 'unsafe-inline'`,
    `img-src 'self' data: blob: ${normalizeImageOrigins(imageOrigins).join(' ')}`.trim(),
    `font-src 'self' data:`,
    `connect-src 'none'`,
    `object-src 'none'`,
    `base-uri 'none'`,
    `form-action 'none'`
  ].join('; ')
}

const escapeAttribute = (value: string) => value.replace(/&/g, '&amp;').replace(/"/g, '&quot;')

const escapeText = (value: string) =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')

/** CSS 字串裡的引號、反斜槓與換行轉義，放進 url("...") 不會提前閉合 */
const escapeCssString = (value: string) =>
  value
    .replace(/[\\"]/g, '\\$&')
    .replace(/[\n\r\f]/g, (char) => `\\${char.charCodeAt(0).toString(16)} `)

/**
 * 頁碼文字：${paperNo}、${paperCount} 全部替換成數字，其餘按純文字轉義（引擎用 .html() 寫入頁碼）。
 * 格式串原樣從模板交給引擎（預覽、設計器都不預先轉義），轉義只在這裡做一次
 */
export const formatPaperNumberText = (format: string, paperNo: number, paperCount: number) =>
  format
    .split(/(\$\{paperNo\}|\$\{paperCount\})/)
    .map((part) =>
      part === '${paperNo}'
        ? String(paperNo)
        : part === '${paperCount}'
          ? String(paperCount)
          : escapeText(part)
    )
    .join('')

/** 生成列印 iframe 的 srcdoc 頁面 */
const buildSrcdoc = (csp: string) =>
  [
    '<!doctype html><html><head><meta charset="utf-8">',
    `<meta http-equiv="Content-Security-Policy" content="${escapeAttribute(csp)}">`,
    '<style>html,body{margin:0;padding:0;background:#f5f7fa}',
    '#aj-hiprint-preview{padding:12px}',
    '#aj-hiprint-preview .hiprint-printPaper{margin:0 auto 12px;background:#fff;box-shadow:0 1px 4px rgba(0,0,0,.15)}',
    '</style></head><body><div id="aj-hiprint-preview"></div></body></html>'
  ].join('')

/** 失敗後用主文件診斷一次 HTTP 狀態（指令碼、樣式的 onerror 拿不到狀態）；僅用於提示 */
const diagnoseStatus = async (url: string): Promise<number | string> => {
  try {
    const response = await fetch(url, { method: 'GET', mode: 'cors', cache: 'no-store' })
    return response.status
  } catch (error: any) {
    return error?.message || 'network error'
  }
}

/**
 * 一個宿主 iframe。用法：new → load() → render() / print() → destroy()。
 * load() 可重複呼叫：已成功的資源不再載入，失敗的移除後重新載入。
 */
export class HiprintHost {
  readonly frame: HTMLIFrameElement
  readonly cspMode: HiprintCspMode
  readonly runtime: HiprintRuntimeSource
  readonly violations: string[] = [] // 宿主 iframe 內記錄到的 CSP 違規（連線、eval、外部資源被攔）
  readonly records: HiprintLoadRecord[] = [] // 已載入資源的耗時

  private readonly timeoutMs: number
  private framePromise: Promise<Window>
  private loaded = new Map<string, Promise<void>>()
  private readyPromise: Promise<any> | null = null
  private destroyed = false

  constructor(container: HTMLElement, options: HiprintHostOptions) {
    this.runtime = options.runtime
    this.cspMode = options.cspMode || 'strict'
    this.timeoutMs = options.timeoutMs || DEFAULT_TIMEOUT_MS
    const frame = document.createElement('iframe')
    frame.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-modals')
    frame.setAttribute('title', '列印模板預覽')
    frame.dataset.ajHiprintHost = HIPRINT_ENGINE_VERSION
    frame.style.cssText = 'width:100%;height:100%;border:0;display:block;background:#f5f7fa'
    this.framePromise = new Promise<Window>((resolve) => {
      frame.addEventListener(
        'load',
        () => {
          const win = frame.contentWindow as Window
          win.document.addEventListener('securitypolicyviolation', (event) => {
            this.violations.push(
              `${event.effectiveDirective}: ${event.blockedURI || '(inline)'}${
                event.sample ? ` · ${event.sample}` : ''
              }`
            )
          })
          resolve(win)
        },
        { once: true }
      )
    })
    frame.srcdoc = buildSrcdoc(
      buildCsp(this.cspMode, this.runtime.origin, options.imageOrigins || [])
    )
    this.frame = frame
    container.appendChild(frame)
  }

  /** 宿主 iframe 的 window（載入前為 null） */
  get window(): any {
    return this.frame.contentWindow
  }

  /** 載入執行時並初始化引擎，返回 iframe 內的 hiprint 物件；失敗拋 HiprintRuntimeError，可再次呼叫重試 */
  load(resources: HiprintRuntimeResource[] = this.runtime.resources): Promise<any> {
    if (this.destroyed) {
      return Promise.reject(new HiprintRuntimeError('列印預覽已關閉'))
    }
    if (!this.readyPromise) {
      this.readyPromise = this.doLoad(resources).catch((error) => {
        this.readyPromise = null
        throw error
      })
    }
    return this.readyPromise
  }

  private async doLoad(resources: HiprintRuntimeResource[]) {
    const win: any = await this.framePromise
    for (const resource of resources) {
      if (resource.name === 'vue-plugin-hiprint') {
        // 外掛初始化時讀取 io 外部依賴的 io 屬性：放空樁，外掛隨後把 window.io 置為 undefined，hasIo() 為假
        if (!win.hiprint) {
          win.io = {}
        }
      }
      await this.loadResource(win, resource)
      if (resource.name === 'bwip-js' && win.bwipjs && !win['bwip-js']) {
        // 外掛按 UMD 根名 window["bwip-js"] 取 bwip-js，釋出包的全域性名是 bwipjs
        win['bwip-js'] = win.bwipjs
      }
    }
    return this.initEngine(win)
  }

  private loadResource(win: any, resource: HiprintRuntimeResource): Promise<void> {
    const key = `${resource.name}|${resource.url}|${resource.integrity}`
    const cached = this.loaded.get(key)
    if (cached) {
      return cached
    }
    const doc: Document = win.document
    // 上一次失敗留下的同名標籤先移除，避免重複插入
    doc
      .querySelectorAll(`[data-aj-hiprint="${resource.name}"]`)
      .forEach((element) => element.remove())
    const startedAt = performance.now()
    const promise = new Promise<void>((resolve, reject) => {
      let element: HTMLScriptElement | HTMLLinkElement
      if (resource.kind === 'script') {
        const script = doc.createElement('script')
        script.async = false
        script.src = resource.url
        element = script
      } else {
        const link = doc.createElement('link')
        link.rel = 'stylesheet'
        // HiPrint 列印時只複製 href 含 print-lock.css、media=print 的 link 進列印 iframe
        link.media = 'print'
        link.href = resource.url
        element = link
      }
      element.integrity = resource.integrity
      element.crossOrigin = 'anonymous'
      element.dataset.ajHiprint = resource.name
      let settled = false
      const timer = window.setTimeout(() => {
        if (settled) {
          return
        }
        settled = true
        element.remove()
        reject(
          new HiprintRuntimeError(
            `列印元件資源載入超時（${Math.round(this.timeoutMs / 1000)} 秒）：${resource.name}@${resource.version} ${resource.url}`,
            resource,
            'timeout'
          )
        )
      }, this.timeoutMs)
      element.onload = () => {
        if (settled) {
          return
        }
        settled = true
        window.clearTimeout(timer)
        this.records.push({
          name: resource.name,
          version: resource.version,
          url: resource.url,
          elapsedMs: Math.round(performance.now() - startedAt)
        })
        resolve()
      }
      element.onerror = async () => {
        if (settled) {
          return
        }
        settled = true
        window.clearTimeout(timer)
        element.remove()
        const status = await diagnoseStatus(resource.url)
        const reason =
          status === 200
            ? '地址可訪問，但完整性校驗（SRI）未透過或被宿主 CSP 攔截'
            : `HTTP 狀態 ${status}`
        reject(
          new HiprintRuntimeError(
            `列印元件資源載入失敗（${reason}）：${resource.name}@${resource.version} ${resource.url}`,
            resource,
            status
          )
        )
      }
      doc.head.appendChild(element)
    })
    // 只快取成功：失敗清掉，下次 load() 重新載入
    this.loaded.set(key, promise)
    promise.catch(() => this.loaded.delete(key))
    return promise
  }

  private initEngine(win: any) {
    const plugin = win['vue-plugin-hiprint']
    const hiprint = win.hiprint
    if (!plugin || !hiprint || typeof hiprint.init !== 'function' || !hiprint.PrintTemplate) {
      throw new HiprintRuntimeError(
        `列印元件版本不符：未找到 hiprint ${HIPRINT_ENGINE_VERSION} 的入口物件`
      )
    }
    // 關閉自動連線，並遮蔽客戶端連線與客戶端 API
    win.autoConnect = false
    const blocked = () => {
      throw new Error(CLIENT_DISABLED_MESSAGE)
    }
    const socket = win.hiwebSocket
    if (socket) {
      try {
        socket.stop?.()
      } catch {
        // 未連線時 stop 可能報錯，忽略
      }
      socket.hasIo = () => false
      for (const name of CLIENT_API_NAMES) {
        if (typeof socket[name] === 'function') {
          socket[name] = blocked
        }
      }
    }
    // hiprint 是隻讀的模組名稱空間物件，不能改；它的客戶端函式都經由上面已遮蔽的 hiwebSocket。模板例項上的客戶端方法在原型上遮蔽
    const templateProto = hiprint.PrintTemplate.prototype
    for (const name of CLIENT_API_NAMES) {
      if (typeof templateProto[name] === 'function') {
        templateProto[name] = blocked
      }
    }
    hiprint.init({ providers: [new plugin.defaultElementTypeProvider()] })
    this.patchPaperNumber(hiprint)
    this.patchImage(hiprint)
    this.patchBarcodeDisplayValue(win)
    this.patchLinearBarcode(win, hiprint)
    this.patchSvgRaster(win, hiprint)
    return hiprint
  }

  /**
   * 條碼元素（bwip-js）的一維碼按整數模組生成並補左右靜區（見 toLinearBarcodeOptions），SVG 加上 LINEAR_BARCODE_ATTR 標記。
   * 只在條碼元素的 initBarcode 呼叫期間、且 isLinearSymbol 為真時改寫引數；二維碼元素、多行碼制等其他呼叫不受影響。預覽、瀏覽器列印、PDF 共用
   */
  private patchLinearBarcode(win: any, hiprint: any) {
    const bwip = win['bwip-js']
    const probe = new hiprint.PrintTemplate({
      template: {
        panels: [
          {
            index: 0,
            width: 10,
            height: 10,
            printElements: [
              {
                options: { left: 0, top: 0, width: 10, height: 10 },
                printElementType: { type: 'barcode', title: '' }
              }
            ]
          }
        ]
      }
    })
    const element = probe.printPanels?.[0]?.printElements?.[0]
    const proto = element && Object.getPrototypeOf(element)
    if (
      !proto ||
      typeof proto.initBarcode !== 'function' ||
      typeof bwip?.toSVG !== 'function' ||
      typeof bwip.raw !== 'function'
    ) {
      throw new HiprintRuntimeError(
        '列印元件版本不符：未找到條碼元素的生成入口，無法修正條碼寬度與靜區'
      )
    }
    let depth = 0
    const initBarcode = proto.initBarcode
    proto.initBarcode = function (this: unknown, ...args: unknown[]) {
      depth++
      try {
        return initBarcode.apply(this, args)
      } finally {
        depth--
      }
    }
    const toSVG = bwip.toSVG
    bwip.toSVG = function (this: unknown, options: any, ...rest: unknown[]) {
      if (
        depth === 0 ||
        !options ||
        typeof options !== 'object' ||
        !isLinearSymbol(bwip, options)
      ) {
        return toSVG.call(this, options, ...rest)
      }
      const svg = toSVG.call(this, toLinearBarcodeOptions(options), ...rest)
      return typeof svg === 'string'
        ? svg.replace(/^<svg\b/, `<svg ${LINEAR_BARCODE_ATTR}=""`)
        : svg
    }
  }

  /**
   * 下載 PDF 時一維碼 SVG 轉畫布改為高倍柵格：上游 svg2canvas 按元素的 CSS 畫素建畫布（1 倍），條碼每個模組只有 1 畫素左右，
   * 整頁再按 scale 2 放大、轉 JPEG 後條空邊緣發灰，掃描器解不出。這裡只把帶 LINEAR_BARCODE_ATTR 的 SVG 按 linearRasterScale 倍建畫布，
   * canvg 不按 SVG 尺寸改畫布（ignoreDimensions），顯示尺寸仍是原來的 CSS 畫素，版面不變；
   * 表格單元格里的條碼、二維碼 SVG：上游按父元素的行內樣式取尺寸，單元格、二維碼容器沒有行內寬度，得到 NaN，
   * 條碼列在 PDF 裡空白，二維碼畫布被 canvg 按預設視口撐大，同表的行被拉開、錯位。
   * svg2canvas 呼叫時 HTML 還沒進文件，這裡臨時放進上游的臨時容器，按計算樣式取 SVG 的 CSS 使用尺寸
   * （不用 getBoundingClientRect：表格可旋轉，外接矩形會交換或放大寬高），量完移出（上游隨後自己放入）。
   * 畫布沿用 SVG 的顯示方式、外邊距（條碼左右各 10pt，即靜區）與垂直對齊，單元格佈局不變。
   * 其餘 SVG（獨立二維碼、文字條碼、多行碼制）仍走上游 svg2canvas。只有 PDF 宿主載入了 canvg，其他宿主保持上游實現
   */
  private patchSvgRaster(win: any, hiprint: any) {
    const Canvg = win.canvg?.Canvg || win.canvg?.default
    const proto = hiprint.PrintTemplate.prototype
    if (!Canvg || typeof Canvg.fromString !== 'function') {
      return
    }
    if (
      typeof proto.svg2canvas !== 'function' ||
      typeof proto.parentWidthHeight !== 'function' ||
      typeof proto.getTempContainer !== 'function'
    ) {
      throw new HiprintRuntimeError(
        '列印元件版本不符：未找到 PDF 的 SVG 轉換入口，無法提高條碼柵格精度'
      )
    }
    /** 按顯示尺寸（CSS 畫素）與倍數把 SVG 畫進畫布；canvg 不按 SVG 尺寸改畫布 */
    const rasterize = (svg: SVGElement, markup: string, width: number, height: number) => {
      const scale = linearRasterScale(width, height)
      // 尺寸無效，或按畫素上限收縮到 1 倍以下：留給上游處理
      if (!scale) {
        return null
      }
      const canvas: HTMLCanvasElement = svg.ownerDocument.createElement('canvas')
      canvas.width = Math.round(width * scale)
      canvas.height = Math.round(height * scale)
      Canvg.fromString(canvas.getContext('2d'), markup, { ignoreDimensions: true }).render()
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
      return canvas
    }
    const replace = (svg: SVGElement, canvas: HTMLCanvasElement) => {
      const parent = svg.parentNode as HTMLElement
      parent.insertBefore(canvas, svg)
      parent.removeChild(svg)
    }
    const serialize = (svg: SVGElement) => new win.XMLSerializer().serializeToString(svg)
    /** SVG 宣告的顯示尺寸（行內樣式優先，其次 CSS 相容的 presentation attribute），保留百分比、calc 語義 */
    const declaredSize = (svg: SVGElement, prop: 'width' | 'height') => {
      const inline = svg.style.getPropertyValue(prop)
      if (inline) {
        return inline
      }
      const attr = svg.getAttribute(prop)?.trim()
      if (!attr) {
        return ''
      }
      const value = /^\d*\.?\d+$/.test(attr) ? `${attr}px` : attr
      return win.CSS?.supports?.(prop, value) ? value : ''
    }
    const svg2canvas = proto.svg2canvas
    proto.svg2canvas = function (this: any, target: any) {
      target.find(`svg[${LINEAR_BARCODE_ATTR}]`).each((_index: number, svg: SVGElement) => {
        const size = this.parentWidthHeight(svg.parentNode)
        const canvas = rasterize(svg, serialize(svg), size.width, size.height)
        if (canvas) {
          replace(svg, canvas)
        }
      })
      // 表格單元格里的條碼列（JsBarcode）與二維碼列（QRCode）SVG
      const tableSvgs: SVGElement[] = target
        .find('td > svg.hibarcode_imgcode, td > .hiqrcode_imgcode > svg')
        .toArray()
      if (tableSvgs.length) {
        const root: HTMLElement = target[0]
        const container: HTMLElement | undefined = root.isConnected
          ? undefined
          : this.getTempContainer()[0]
        container?.appendChild(root)
        try {
          // 先統一量尺寸再替換，避免替換過程改變後續單元格的排版；計算樣式是實時物件，取值留存
          const measured = tableSvgs.map((svg) => {
            const style = win.getComputedStyle(svg)
            return {
              svg,
              width: parseFloat(style.width),
              height: parseFloat(style.height),
              display: style.display,
              margin: style.margin,
              verticalAlign: style.verticalAlign
            }
          })
          measured.forEach(({ svg, width, height, display, margin, verticalAlign }) => {
            const scale = linearRasterScale(width, height)
            if (!scale) {
              return
            }
            // SVG 的 width、height 是 calc() 或百分比，canvg 解析不了：副本改成畫布畫素
            const copy = svg.cloneNode(true) as SVGElement
            copy.removeAttribute('style')
            copy.setAttribute('width', String(Math.round(width * scale)))
            copy.setAttribute('height', String(Math.round(height * scale)))
            const canvas = rasterize(svg, serialize(copy), width, height)
            if (!canvas) {
              return
            }
            // 顯示尺寸沿用 SVG 的宣告值，避免固定畫素改變表格自動佈局；缺失時才用已測畫素
            canvas.style.width = declaredSize(svg, 'width') || canvas.style.width
            canvas.style.height = declaredSize(svg, 'height') || canvas.style.height
            canvas.style.display = display
            canvas.style.margin = margin
            canvas.style.verticalAlign = verticalAlign
            replace(svg, canvas)
          })
        } finally {
          // 用原生 remove 移出，不經 jQuery 清理資料；上游隨後把它放進臨時容器
          if (container) {
            root.remove()
          }
        }
      }
      return svg2canvas.call(this, target)
    }
  }

  /**
   * 條碼下方文字改為純文字：上游 0.0.62 在文字元素條碼 text 模式、表格條碼列 showCodeTitle 時，
   * 用 $(...).find('.hibarcode_displayValue').html(條碼值) 寫入。只在本宿主 iframe 的 jQuery 上掛鉤，
   * 且僅當集合裡全部是 class 僅為 hibarcode_displayValue 的 DIV、引數是字串時改用 .text()；
   * 條碼編碼仍用原值，其他 .html() 呼叫與主 window 不受影響
   */
  private patchBarcodeDisplayValue(win: any) {
    const fn = win.jQuery?.fn
    if (!fn || typeof fn.html !== 'function' || typeof fn.text !== 'function') {
      throw new HiprintRuntimeError(
        '列印元件版本不符：未找到宿主 iframe 的 jQuery，無法安全寫入條碼文字'
      )
    }
    const originalHtml = fn.html
    fn.html = function (this: any, ...args: unknown[]) {
      const value = args[0]
      if (
        args.length === 1 &&
        typeof value === 'string' &&
        this.length > 0 &&
        Array.prototype.every.call(
          this,
          (el: any) =>
            el?.nodeType === 1 &&
            el.tagName === 'DIV' &&
            el.classList.length === 1 &&
            el.classList.contains('hibarcode_displayValue')
        )
      ) {
        return fn.text.call(this, value)
      }
      return originalHtml.apply(this, args)
    }
  }

  /**
   * 頁碼格式不再走 eval：上游把格式串替換首個 paperNo、paperCount 後當模板字串 eval，結果用 .html() 寫入頁碼。
   * 這裡把所有 ${paperNo}、${paperCount} 換成數字，其餘按純文字轉義，嚴格 CSP 下也能出頁碼，格式裡的標籤文字原樣顯示
   */
  private patchPaperNumber(hiprint: any) {
    const probe = new hiprint.PrintTemplate({
      template: { panels: [{ index: 0, width: 10, height: 10, printElements: [] }] }
    })
    // 頁碼格式化在紙張類上，紙張由面板的 createNewPage 建立
    const paper = probe.printPanels?.[0]?.createNewPage?.(0)
    const proto = paper && Object.getPrototypeOf(paper)
    if (!proto || typeof proto.formatPaperNumber !== 'function') {
      throw new HiprintRuntimeError('列印元件版本不符：未找到頁碼格式化入口，無法替換 eval')
    }
    proto.formatPaperNumber = function (paperNo: number, paperCount: number) {
      this.createWaterMark(false, paperNo, this.watermarkOptions)
      const format = this.paperNumberFormat || this.defaultPaperNumberFormat
      return formatPaperNumberText(String(format), paperNo, paperCount)
    }
  }

  /**
   * 圖片元素寫入改為安全賦值：上游把地址拼進 '<img src="' + 地址 + '">' 交給 .html()，
   * 再拼進 cssText 的 content:url("地址")。這裡用屬性賦值寫 src，用 style.setProperty 寫轉義後的 url()，
   * 保持上游的顯示效果（整圖鋪滿、content 覆蓋、object-fit、圓角）
   */
  private patchImage(hiprint: any) {
    const probe = new hiprint.PrintTemplate({
      template: {
        panels: [
          {
            index: 0,
            width: 10,
            height: 10,
            printElements: [
              {
                options: { left: 0, top: 0, width: 10, height: 10 },
                printElementType: { type: 'image', title: '' }
              }
            ]
          }
        ]
      }
    })
    const element = probe.printPanels?.[0]?.printElements?.[0]
    const proto = element && Object.getPrototypeOf(element)
    if (!proto || typeof proto.updateTargetImage !== 'function') {
      throw new HiprintRuntimeError(
        '列印元件版本不符：未找到圖片元素的寫入入口，無法安全寫入圖片地址'
      )
    }
    proto.updateTargetImage = function (target: any, _title: unknown, value: unknown) {
      const content = target.find('.hiprint-printElement-image-content')
      const src = typeof value === 'string' ? value : ''
      let img = content.find('img')
      if (!img.length) {
        const doc: Document = content[0]?.ownerDocument || document
        content.empty().append(doc.createElement('img'))
        img = content.find('img')
      }
      img.attr('src', src)
      const node: HTMLElement = img[0]
      node.style.cssText = 'width:100%;height:100%;'
      if (src.length) {
        node.style.setProperty('content', `url("${escapeCssString(src)}")`, 'important')
      }
      if (this.options.fit) {
        img.css('object-fit', this.options.fit)
      }
      if (this.options.borderRadius) {
        img.css('border-radius', this.options.borderRadius)
      }
    }
  }

  /**
   * 下載 PDF 前把圖片地址轉成 data URL：上游 PDF 柵格化（dom-to-image-more）用 XHR 內聯圖片，宿主 CSP connect-src 'none' 會攔下，圖片丟失。
   * 這裡只在本宿主 iframe 裡按 img-src 允許的來源用 Image 載入，再畫到 canvas 取 data URL，不發 XHR、fetch，不放寬 CSP；
   * 跨源圖片需要對方返回 CORS 頭才可讀，讀不到（載入失敗、被 CSP 攔、畫布被汙染）的地址記入 failed，保持原樣
   */
  async inlineImages(sources: string[], timeoutMs = 15000) {
    const win: any = await this.framePromise
    const images = new Map<string, string>()
    const failed: string[] = []
    for (const src of sources) {
      try {
        // srcdoc 文件的基準地址是主文件地址
        const url = new URL(src, window.location.href)
        const img: HTMLImageElement = new win.Image()
        if (url.origin !== window.location.origin) {
          img.crossOrigin = 'anonymous'
        }
        await new Promise<void>((resolve, reject) => {
          const timer = window.setTimeout(() => reject(new Error('timeout')), timeoutMs)
          img.onload = () => {
            window.clearTimeout(timer)
            resolve()
          }
          img.onerror = () => {
            window.clearTimeout(timer)
            reject(new Error('error'))
          }
          img.src = url.href
        })
        const canvas: HTMLCanvasElement = win.document.createElement('canvas')
        canvas.width = img.naturalWidth
        canvas.height = img.naturalHeight
        canvas.getContext('2d')!.drawImage(img, 0, 0)
        images.set(src, canvas.toDataURL('image/png'))
      } catch {
        failed.push(src)
      }
    }
    return { images, failed }
  }

  /**
   * 把模板、資料複製進宿主 iframe 的物件體系：上游用 constructor === Array 判斷批次（B:10688），
   * 主文件建立的陣列在 iframe 裡不相等，會被當成單條。模板與資料都是 JSON，用 iframe 自己的 JSON.parse 複製
   */
  adopt<T>(value: T): T {
    return this.window.JSON.parse(JSON.stringify(value))
  }

  /**
   * 複製列印資料進宿主 iframe，並讓陣列也能按 陣列.欄位 取首行：引擎按點分路徑逐級取值（B:1121），
   * 資料裡的明細是陣列時，單值元素綁 明細.欄位 取不到值。這裡在 iframe 內的陣列上補上首行的同名屬性
   * （與陣列自身屬性、方法重名的跳過），表格仍按陣列取全部行（引擎取表格資料時 JSON 複製，補的屬性不進表格）。
   * 單條傳物件；批次傳陣列，每條各補一次
   */
  adoptData<T>(value: T): T {
    const data: any = this.adopt(value)
    const isRecord = (item: unknown): item is Record<string, any> =>
      typeof item === 'object' && item !== null && !Array.isArray(item)
    const expose = (record: Record<string, any>) => {
      for (const item of Object.values(record)) {
        if (Array.isArray(item)) {
          const first = item[0]
          if (!isRecord(first)) {
            continue
          }
          for (const [key, firstValue] of Object.entries(first)) {
            if (!(key in item)) {
              item[key] = firstValue
            }
          }
        } else if (isRecord(item)) {
          expose(item)
        }
      }
    }
    if (Array.isArray(data)) {
      data.forEach((item) => isRecord(item) && expose(item))
    } else if (isRecord(data)) {
      expose(data)
    }
    return data
  }

  /** 預覽容器（宿主 iframe 內） */
  get previewElement(): HTMLElement {
    return this.window.document.getElementById('aj-hiprint-preview')
  }

  /** 關閉：移除 iframe，事件與 DOM 一起回收 */
  destroy() {
    this.destroyed = true
    this.readyPromise = null
    this.loaded.clear()
    this.frame.remove()
  }
}
