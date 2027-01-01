import type { HiprintRuntimeSource } from '../runtime/manifest'
import type { PrintContent } from '../runtime/template-safety'

import { HiprintHost } from '../runtime/hiprint-runtime'
import {
  COLUMN_KEYS,
  OPTION_KEYS,
  PANEL_KEYS,
  escapeHtml,
  validatePrintContent,
  wrapPrintContent
} from '../runtime/template-safety'

/**
 * 設計器與 HiPrint 引擎的橋：引擎（畫布、拖拽、排版，內部依賴 jQuery）只在宿主 iframe 裡執行，
 * Vue 3 + Element Plus 的工具欄、元素面板、屬性面板只透過這裡讀寫畫布，不直接依賴 jQuery。
 *
 * 安全邊界同預覽：交給引擎前只保留允許的面板、元素、表格列屬性，文字一律轉義（設計態引擎同樣用 .html() 寫入標題、測試資料）；
 * 從引擎讀回（getJson）時再反轉義，儲存的仍是使用者輸入的原文。宿主 iframe 的 CSP 不放行內聯指令碼，作為第二道防線。
 *
 * 寫畫布的兩種方式：
 * 1. 普通屬性：引擎元素的 updateOption，畫布立即重新整理，並記入引擎的撤銷歷史；
 * 2. 位置尺寸、表格列、新增與刪除元素、紙張與面板屬性：改模板 JSON 後整體 update（與引擎自己的撤銷同一路徑），再手動記一條歷史
 */

/** 首批開放的元素（不含 html） */
export const DESIGN_ELEMENT_TYPES = [
  {
    type: 'text',
    title: '文字',
    icon: 'ep:document',
    options: { width: 120, height: 16, title: '文字' }
  },
  {
    type: 'longText',
    title: '長文字',
    icon: 'ep:tickets',
    options: { width: 220, height: 42, title: '長文字' }
  },
  {
    type: 'table',
    title: '表格',
    icon: 'ep:grid',
    options: {
      width: 300,
      height: 50,
      columns: [
        [
          { title: '列 1', field: 'col1', width: 150, align: 'left' },
          { title: '列 2', field: 'col2', width: 150, align: 'left' }
        ]
      ]
    }
  },
  { type: 'image', title: '圖片', icon: 'ep:picture', options: { width: 80, height: 80 } },
  {
    type: 'barcode',
    title: '條形碼',
    icon: 'ep:menu',
    options: {
      width: 160,
      height: 46,
      title: '條形碼',
      testData: '123456789',
      barcodeType: 'code128'
    }
  },
  {
    type: 'qrcode',
    title: '二維碼',
    icon: 'ep:full-screen',
    options: { width: 64, height: 64, title: '二維碼', testData: 'qrcode', qrCodeLevel: 0 }
  },
  { type: 'hline', title: '橫線', icon: 'ep:minus', options: { width: 200, height: 9 } },
  { type: 'vline', title: '豎線', icon: 'ep:more', options: { width: 9, height: 90 } },
  { type: 'rect', title: '矩形', icon: 'ep:crop', options: { width: 100, height: 50 } },
  { type: 'oval', title: '橢圓', icon: 'ep:circle-check', options: { width: 60, height: 60 } }
] as const

export type DesignElementType = (typeof DESIGN_ELEMENT_TYPES)[number]['type']

/**
 * 不轉義的屬性：欄位名與圖片地址已由安全校驗限定，原樣交給引擎；
 * 頁碼格式原樣交給引擎，由宿主替換的頁碼格式化在寫入前按純文字轉義（只轉義一次，預覽同此）
 */
const RAW_KEYS = new Set(['field', 'src', 'columnId', 'paperNumberFormat'])

/**
 * 設計器只編輯單面板：上游 PrintTemplate.update 只更新、追加面板，不刪除多出的面板，
 * 多面板模板換入後舊面板會留在畫布並被列印。開啟與匯入時拒絕多面板
 */
const assertSinglePanel = (content: PrintContent) => {
  const count = content?.template?.panels?.length ?? 0
  if (count !== 1) {
    throw new Error(`設計器暫只支援單面板模板，當前模板有 ${count} 個面板`)
  }
}

const unescapeHtml = (value: string) =>
  value
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&')

const isRecord = (value: unknown): value is Record<string, any> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

/** 遞迴轉換值裡的字串，RAW_KEYS 下的值保持原樣 */
const mapStrings = (value: any, fn: (text: string) => string): any => {
  if (typeof value === 'string') {
    return fn(value)
  }
  if (Array.isArray(value)) {
    return value.map((item) => mapStrings(item, fn))
  }
  if (isRecord(value)) {
    const result: Record<string, any> = {}
    for (const [key, item] of Object.entries(value)) {
      result[key] = RAW_KEYS.has(key) ? item : mapStrings(item, fn)
    }
    return result
  }
  return value
}

/** 表格的測試資料是 JSON 字串：轉義裡面的值，保持 JSON 可解析 */
const mapTableTestData = (value: unknown, fn: (text: string) => string) => {
  if (typeof value !== 'string') {
    return value
  }
  try {
    return JSON.stringify(mapStrings(JSON.parse(value), fn))
  } catch {
    return fn(value)
  }
}

/** 只保留允許的屬性，丟棄的屬性位置記入 dropped */
const pick = (
  source: Record<string, any>,
  allowed: Set<string>,
  path: string,
  dropped: string[]
) => {
  const result: Record<string, any> = {}
  for (const [key, value] of Object.entries(source || {})) {
    if (allowed.has(key)) {
      result[key] = value
    } else {
      dropped.push(`${path}.${key}`)
    }
  }
  return result
}

/** 模板 → 交給引擎設計的 JSON：只保留允許的屬性，文字轉義 */
export const toEngineTemplate = (content: PrintContent, dropped: string[] = []) => {
  const valid = validatePrintContent(content)
  const panels = valid.template.panels.map((panel: any, panelIndex: number) => {
    const panelPath = `template.panels[${panelIndex}]`
    const result: Record<string, any> = mapStrings(
      pick(panel, PANEL_KEYS, panelPath, dropped),
      escapeHtml
    )
    result.printElements = (panel.printElements || []).map((element: any, elementIndex: number) => {
      const elementPath = `${panelPath}.printElements[${elementIndex}]`
      const type = element.printElementType.type
      const raw = pick(element.options || {}, OPTION_KEYS, `${elementPath}.options`, dropped)
      if (Array.isArray(raw.columns)) {
        raw.columns = raw.columns.map((row: any[], rowIndex: number) =>
          row.map((column, columnIndex) =>
            pick(
              column,
              COLUMN_KEYS,
              `${elementPath}.options.columns[${rowIndex}][${columnIndex}]`,
              dropped
            )
          )
        )
      }
      const testData = raw.testData
      const options = mapStrings(raw, escapeHtml)
      if (type === 'table' && testData !== undefined) {
        options.testData = mapTableTestData(testData, escapeHtml)
      }
      return {
        options,
        printElementType: { type, title: escapeHtml(String(element.printElementType.title ?? '')) }
      }
    })
    return result
  })
  return { panels }
}

/** 空欄位即未繫結：去掉 field 鍵（後端不接受空欄位，如序號列、剛新增未選欄位的列） */
const dropEmptyField = (options: Record<string, any>) => {
  if (options.field === '' || options.field === null) {
    delete options.field
  }
  if (Array.isArray(options.columns)) {
    options.columns.forEach(
      (row: any) => Array.isArray(row) && row.forEach((column) => column && dropEmptyField(column))
    )
  }
  return options
}

/** 引擎 getJson → 儲存用的模板：反轉義文字、去掉空欄位 */
export const fromEngineTemplate = (json: { panels: any[] }) => ({
  panels: json.panels.map((panel) => {
    const { printElements, ...rest } = panel
    return {
      ...mapStrings(rest, unescapeHtml),
      printElements: (printElements || []).map((element: any) => {
        const type = element.printElementType?.type
        const testData = element.options?.testData
        const options = dropEmptyField(mapStrings(element.options || {}, unescapeHtml))
        if (type === 'table' && testData !== undefined) {
          options.testData = mapTableTestData(testData, unescapeHtml)
        }
        return {
          options,
          printElementType: {
            type,
            title: unescapeHtml(String(element.printElementType?.title ?? ''))
          }
        }
      })
    }
  })
})

/** 選中的元素在模板 JSON 中的位置與屬性快照（屬性已反轉義） */
export interface DesignSelection {
  index: number
  type: string
  title: string
  options: Record<string, any>
  optionNames: string[] // 引擎對該元素開放、且在允許清單裡的屬性名
}

export interface DesignerCallbacks {
  onSelect: (selection: DesignSelection | null) => void // 選區變化：null 表示沒有選中元素（顯示紙張屬性）
  onChange: () => void // 畫布內容變化（拖拽、改屬性、撤銷等）
}

const PX_TO_PT = 0.75
const MM_TO_PT = 72 / 25.4

const FOOTER_KEYS = [
  'paperFooter',
  'firstPaperFooter',
  'evenPaperFooter',
  'oddPaperFooter',
  'lastPaperFooter'
] // 頁尾線與按頁覆蓋的頁尾線（首頁、偶數頁、奇數頁、尾頁），單位 pt

const isNumberValue = (value: unknown) =>
  value !== undefined && value !== null && value !== '' && Number.isFinite(Number(value))

/**
 * 紙張尺寸變化後按新紙張約束頁首線、頁尾線與頁碼位置（引擎不會自己調整，A4 的頁尾線 ~842pt 切到 40×30 標籤後仍在紙外）：
 * 1. 頁尾線（含按頁覆蓋）：原來在舊紙張底部的跟到新紙張底部，超出新紙張的收到底部；
 * 2. 頁首線不低於頁尾線，否則歸零；
 * 3. 頁碼位置：原來在舊紙張的預設位置（距右 30pt、距底 22pt）或超出新紙張的，改到新紙張的預設位置。
 *    這裡寫明確的值：設計態面板更新時頁碼位置預設不會重算；
 * 4. 元素縱向收進頁尾線以內（top + height ≤ 頁尾線；比內容區高的從頂部開始並壓到內容區高度）：
 *    設計態的表格起點低於頁尾線時引擎取不到首頁目標直接報錯，比內容區高時分頁不收斂，畫布打不開
 */
const fitPanelToPaper = (panel: Record<string, any>, before: { width: number; height: number }) => {
  const oldBottom = before.height * MM_TO_PT
  const oldRight = before.width * MM_TO_PT
  const bottom = Math.round(panel.height * MM_TO_PT)
  const right = Math.round(panel.width * MM_TO_PT)
  for (const key of FOOTER_KEYS) {
    if (!isNumberValue(panel[key])) {
      continue
    }
    const value = Number(panel[key])
    if (Math.abs(value - oldBottom) <= 1 || value > bottom) {
      panel[key] = bottom
    }
  }
  const footer = isNumberValue(panel.paperFooter) ? Number(panel.paperFooter) : bottom
  if (isNumberValue(panel.paperHeader) && Number(panel.paperHeader) >= footer) {
    panel.paperHeader = 0
  }
  const top = Number(panel.paperNumberTop)
  if (
    !isNumberValue(panel.paperNumberTop) ||
    Math.abs(top - (oldBottom - 22)) <= 1 ||
    top > bottom - 10
  ) {
    panel.paperNumberTop = Math.max(0, bottom - 22)
  }
  const left = Number(panel.paperNumberLeft)
  if (
    !isNumberValue(panel.paperNumberLeft) ||
    Math.abs(left - (oldRight - 30)) <= 1 ||
    left > right - 10
  ) {
    panel.paperNumberLeft = Math.max(0, right - 30)
  }
  for (const element of panel.printElements || []) {
    const options = element?.options
    if (!options || !isNumberValue(options.top)) {
      continue
    }
    const height = isNumberValue(options.height) ? Number(options.height) : 0
    if (Number(options.top) + height <= footer) {
      continue
    }
    if (height > footer) {
      options.top = 0
      options.height = footer
    } else {
      options.top = Math.max(0, footer - height)
    }
  }
}

export class PrintDesigner {
  readonly host: HiprintHost
  readonly droppedKeys: string[] = [] // 開啟時未交給引擎的屬性位置（無害的額外屬性不交給引擎，儲存後不再保留）
  private hiprint: any
  private template: any
  private selected: any = null
  private readonly callbacks: DesignerCallbacks
  private readonly offs: Array<() => void> = []

  constructor(container: HTMLElement, runtime: HiprintRuntimeSource, callbacks: DesignerCallbacks) {
    this.host = new HiprintHost(container, { runtime, cspMode: 'strict' })
    this.callbacks = callbacks
  }

  private get win(): any {
    return this.host.window
  }

  /** 載入執行時並進入設計態 */
  async mount(content: PrintContent) {
    assertSinglePanel(content)
    this.hiprint = await this.host.load()
    this.applyDesignStyle()
    this.bindDrop()
    this.create(toEngineTemplate(content, this.droppedKeys))
  }

  private create(template: { panels: any[] }) {
    const container = this.host.previewElement
    container.innerHTML = ''
    this.offs.splice(0).forEach((off) => off())
    this.template = new this.hiprint.PrintTemplate({
      template: this.host.adopt(template),
      history: true,
      onDataChanged: () => this.handleChange()
    })
    this.template.design('#aj-hiprint-preview', { grid: true })
    const event = this.win.hinnn.event
    const on = (key: string, handler: (...args: any[]) => void) => {
      event.on(key, handler)
      this.offs.push(() => event.off?.(key, handler))
    }
    on(this.template.getPrintElementSelectEventKey(), (payload: any) =>
      this.select(payload?.printElement)
    )
    on('clearSettingContainer', () => this.select(null))
    // 引擎自帶的快捷鍵撤銷、重做：畫布整體重新整理後舊的元素物件作廢
    on(`hiprintTemplateDataShortcutKey_${this.template.id}`, () => {
      this.select(null)
      this.callbacks.onChange()
    })
  }

  /** 設計態的宿主樣式：畫布居中、留白 */
  private applyDesignStyle() {
    const doc: Document = this.win.document
    if (doc.getElementById('aj-hiprint-design-style')) {
      return
    }
    const style = doc.createElement('style')
    style.id = 'aj-hiprint-design-style'
    style.textContent =
      '#aj-hiprint-preview{padding:24px;min-height:100%;box-sizing:border-box}' +
      '#aj-hiprint-preview .hiprint-printPaper{margin:0 auto;background:#fff;box-shadow:0 1px 6px rgba(0,0,0,.18)}' +
      // 引擎的表格拖動手柄預設是蓋住首個表頭單元格的紅塊：移到表格左外側，縮小、半透明
      '.design .hiprint-printElement-table-handle{left:-14px;top:0;width:12px;height:12px;background:rgba(64,158,255,.75);border-radius:2px;cursor:move}'
    doc.head.appendChild(style)
  }

  /** 元素面板拖進畫布（HTML5 拖放，資料裡只帶元素型別或欄位） */
  private bindDrop() {
    const doc: Document = this.win.document
    doc.addEventListener('dragover', (event) => {
      if (event.dataTransfer?.types.includes('application/x-aj-print-element')) {
        event.preventDefault()
      }
    })
    doc.addEventListener('drop', (event) => {
      const raw = event.dataTransfer?.getData('application/x-aj-print-element')
      if (!raw) {
        return
      }
      event.preventDefault()
      const paper = doc.querySelector('.hiprint-printPaper') as HTMLElement | null
      if (!paper) {
        return
      }
      const rect = paper.getBoundingClientRect()
      const left = Math.max(0, Math.round((event.clientX - rect.left) * PX_TO_PT))
      const top = Math.max(0, Math.round((event.clientY - rect.top) * PX_TO_PT))
      try {
        const payload = JSON.parse(raw)
        this.addElement(payload.type, { left, top, ...(payload.options || {}) })
      } catch {
        // 不是本頁拖入的資料，忽略
      }
    })
  }

  private handleChange() {
    // 拖拽、縮放、改屬性後重新整理選區快照
    if (this.selected) {
      this.callbacks.onSelect(this.snapshot(this.selected))
    }
    this.callbacks.onChange()
  }

  private select(element: any) {
    this.selected = element || null
    this.callbacks.onSelect(element ? this.snapshot(element) : null)
  }

  /** 設計器編輯的面板：只有一個（見 assertSinglePanel），與 readJson().panels[0] 對應 */
  private panel() {
    return this.template.printPanels[0]
  }

  private snapshot(element: any): DesignSelection {
    const index = this.panel().printElements.indexOf(element)
    const type = element.printElementType?.type
    const config = element.getConfigOptions?.() || {}
    const names: string[] = []
    const collect = (option: any) => option && !option.hidden && names.push(option.name)
    if (Array.isArray(config.tabs)) {
      config.tabs.forEach((tab: any) => (tab.options || []).forEach(collect))
    } else {
      ;(config.supportOptions || []).forEach(collect)
    }
    const entity = this.readJson().panels[0].printElements[index] || { options: {} }
    return {
      index,
      type,
      title: entity.printElementType?.title || type,
      options: entity.options,
      optionNames: [...new Set(names)].filter((name) => OPTION_KEYS.has(name))
    }
  }

  /** 當前模板（已反轉義、未校驗） */
  readJson() {
    return fromEngineTemplate(JSON.parse(JSON.stringify(this.template.getJson())))
  }

  /** 儲存用的模板內容：反轉義、校驗，紙張寫進外層 */
  getContent(): PrintContent {
    const template = this.readJson()
    const first = template.panels[0]
    return validatePrintContent(
      wrapPrintContent(template, { width: first.width, height: first.height })
    )
  }

  /** 改普通屬性：值為空時恢復預設 */
  setOption(key: string, value: any) {
    if (!this.selected || !OPTION_KEYS.has(key)) {
      return
    }
    const engineValue =
      value === '' || value === null || value === undefined
        ? undefined
        : typeof value === 'string' && !RAW_KEYS.has(key)
          ? this.selected.printElementType?.type === 'table' && key === 'testData'
            ? mapTableTestData(value, escapeHtml)
            : escapeHtml(value)
          : value
    // 未開啟引擎自帶的屬性面板時，updateOption 回寫面板控制元件會讀到 undefined，這裡給空列表
    if (!this.selected._printElementOptionTabs) {
      this.selected._printElementOptionTabs = []
    }
    this.selected.updateOption(key, engineValue)
  }

  /** 改模板 JSON 後整體重新整理畫布，並記一條撤銷歷史；changeElement 返回 false 時不改 */
  private updateJson(type: string, change: (template: { panels: any[] }) => number | void) {
    const json = this.readJson()
    const keepIndex = change(json)
    this.template.update(this.host.adopt(toEngineTemplate(this.wrap(json))))
    this.win.hinnn.event.trigger(`hiprintTemplateDataChanged_${this.template.id}`, type)
    const elements = this.panel().printElements
    const next = typeof keepIndex === 'number' ? elements[keepIndex] : null
    this.select(next)
    if (next?.designTarget?.length) {
      next.designTarget[0].click?.()
    }
  }

  private wrap(template: { panels: any[] }): PrintContent {
    return wrapPrintContent(template, {
      width: template.panels[0].width,
      height: template.panels[0].height
    })
  }

  /** 位置與尺寸（pt） */
  setGeometry(patch: { left?: number; top?: number; width?: number; height?: number }) {
    if (!this.selected) {
      return
    }
    const index = this.panel().printElements.indexOf(this.selected)
    this.updateJson('位置尺寸', (json) => {
      Object.assign(json.panels[0].printElements[index].options, patch)
      return index
    })
  }

  /** 表格列（二維陣列，多行表頭） */
  setColumns(columns: any[][]) {
    if (!this.selected) {
      return
    }
    const index = this.panel().printElements.indexOf(this.selected)
    this.updateJson('表格列', (json) => {
      json.panels[0].printElements[index].options.columns = columns
      return index
    })
  }

  /** 新增元素（預設放在左上），新增後選中 */
  addElement(type: DesignElementType, options: Record<string, any> = {}) {
    const preset = DESIGN_ELEMENT_TYPES.find((item) => item.type === type)
    if (!preset) {
      return
    }
    this.updateJson('新增', (json) => {
      const elements = json.panels[0].printElements
      elements.push({
        options: { left: 20, top: 20, ...JSON.parse(JSON.stringify(preset.options)), ...options },
        printElementType: { type, title: preset.title }
      })
      return elements.length - 1
    })
  }

  /** 刪除選中的元素 */
  deleteSelected() {
    if (!this.selected) {
      return
    }
    const index = this.panel().printElements.indexOf(this.selected)
    this.updateJson('刪除', (json) => {
      json.panels[0].printElements.splice(index, 1)
    })
  }

  /** 紙張與面板屬性（含頁碼、頁首頁尾線、水印、面板排列） */
  getPanelOptions(): Record<string, any> {
    const { printElements: _ignored, ...panel } = this.readJson().panels[0]
    return panel
  }

  setPanelOptions(patch: Record<string, any>) {
    this.updateJson('紙張', (json) => {
      const panel = json.panels[0]
      const before = { width: panel.width, height: panel.height }
      for (const [key, value] of Object.entries(patch)) {
        if (!PANEL_KEYS.has(key)) {
          continue
        }
        if (value === '' || value === null || value === undefined) {
          delete panel[key]
        } else {
          panel[key] = value
        }
      }
      if (panel.width !== before.width || panel.height !== before.height) {
        fitPanelToPaper(panel, before)
      }
    })
  }

  /** 匯入的模板：替換畫布內容（未儲存），記一條歷史；多面板直接拒絕，畫布不變 */
  replace(content: PrintContent) {
    assertSinglePanel(content)
    const dropped: string[] = []
    const template = toEngineTemplate(content, dropped)
    this.template.update(this.host.adopt(template))
    this.win.hinnn.event.trigger(`hiprintTemplateDataChanged_${this.template.id}`, '匯入')
    this.select(null)
    return dropped
  }

  undo() {
    this.template.undo()
    this.select(null)
    this.callbacks.onChange()
  }

  redo() {
    this.template.redo()
    this.select(null)
    this.callbacks.onChange()
  }

  /** 撤銷、重做的可用狀態 */
  historyState() {
    const list = this.template?.historyList || []
    const pos = this.template?.historyPos ?? 0
    return { canUndo: pos > 0, canRedo: pos < list.length - 1 }
  }

  /** 畫布縮放（隻影響顯示） */
  zoom(scale: number) {
    this.template.zoom(scale)
  }

  destroy() {
    this.offs.splice(0).forEach((off) => off())
    this.host.destroy()
  }
}
