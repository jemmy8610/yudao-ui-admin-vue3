/**
 * 列印模板內容的結構與安全邊界，以及交給 HiPrint 引擎前的歸一化。
 *
 * 模板內容（content 列）只含 paper（紙張寬高，毫米）與 template（HiPrint 的 getJson()）；其它外層鍵不讀。
 * 最低邊界，前端渲染與後端儲存都要守：
 * 1. 結構：panels 非空，元素型別只允許 text、longText、table、image、barcode、qrcode、hline、vline、rect、oval（不開放 html）；
 * 2. 不執行模板攜帶的指令碼：formatter、styler 一類函式字串一律拒絕；頁碼格式只放行 ${paperNo}、${paperCount} 佔位符；
 * 3. 不插入模板攜帶的 HTML：交給引擎的模板文字（標題、測試資料、表頭等）一律轉義；
 * 4. 資料當文字：欄位值轉義後再交給引擎（引擎用 jQuery .html() 寫入）；條碼、二維碼、圖片欄位改走別名取原值，避免轉義破壞內容；
 * 5. 圖片地址受控：只允許本站相對路徑、http(s) 與柵格圖片的 data URL，宿主 iframe 的 CSP 再限制可載入的來源。
 * 允許無害的額外屬性，但未知屬性不交給引擎。
 */

export interface PrintPaper {
  width: number // 紙張寬、高，毫米
  height: number
}

/** 列印模板內容（content 列的 JSON） */
export interface PrintContent {
  paper?: PrintPaper
  template: { panels: any[]; [key: string]: any }
  [key: string]: any
}

/** 內容不合法：path 指出 JSON 中的位置 */
export class PrintContentError extends Error {
  constructor(
    message: string,
    readonly path: string
  ) {
    super(`${path}：${message}`)
    this.name = 'PrintContentError'
  }
}

export const PRINT_ELEMENT_TYPES = [
  'text',
  'longText',
  'table',
  'image',
  'barcode',
  'qrcode',
  'hline',
  'vline',
  'rect',
  'oval'
] as const

const TEXT_TYPES = ['text', 'barcode', 'qrcode']
const TABLE_TEXT_TYPES = ['text', 'barcode', 'qrcode', 'image', 'sequence']
const FIELD_PATTERN = /^[A-Za-z0-9_一-龥.-]+$/

export const PANEL_KEYS = new Set([
  'index',
  'name',
  'paperType',
  'width',
  'height',
  'paperHeader',
  'paperFooter',
  'paperNumberLeft',
  'paperNumberTop',
  'paperNumberDisabled',
  'paperNumberContinue',
  'paperNumberFormat',
  'rotate',
  'scale',
  'orient',
  'topOffset',
  'leftOffset',
  'fontFamily',
  'firstPaperFooter',
  'evenPaperFooter',
  'oddPaperFooter',
  'lastPaperFooter',
  'panelPaperRule',
  'panelPageRule',
  'panelLayoutOptions',
  'watermarkOptions',
  // 元素列表單獨歸一化
  'printElements'
]) // 交給引擎的面板屬性（設計器屬性面板按這份清單覆蓋）

export const OPTION_KEYS = new Set([
  'left',
  'top',
  'width',
  'height',
  'right',
  'bottom',
  'vCenter',
  'hCenter',
  'title',
  'field',
  'testData',
  'src',
  'fit',
  'textType',
  'dataType',
  'format',
  'align',
  'vAlign',
  'halign',
  'textAlign',
  'textContentVerticalAlign',
  'textContentWrap',
  'textDecoration',
  'fontFamily',
  'fontSize',
  'fontWeight',
  'letterSpacing',
  'lineHeight',
  'color',
  'backgroundColor',
  'borderLeft',
  'borderTop',
  'borderRight',
  'borderBottom',
  'borderWidth',
  'borderColor',
  'borderStyle',
  'borderRadius',
  'contentPaddingLeft',
  'contentPaddingTop',
  'contentPaddingRight',
  'contentPaddingBottom',
  'paddingLeft',
  'paddingRight',
  'hideTitle',
  'showCodeTitle',
  'upperCase',
  'longTextIndent',
  'leftSpaceRemoved',
  'lHeight',
  'transform',
  'zIndex',
  'fixed',
  'axis',
  'pageBreak',
  'showInPage',
  'unShowInPage',
  'barcodeMode',
  'barcodeType',
  'barColor',
  'barWidth',
  'barAutoWidth',
  'barTextMode',
  'qrcodeType',
  'qrCodeLevel',
  'columns',
  'maxRows',
  'autoCompletion',
  'tableBorder',
  'tableHeaderBorder',
  'tableHeaderCellBorder',
  'tableHeaderRowHeight',
  'tableHeaderBackground',
  'tableHeaderFontSize',
  'tableHeaderFontWeight',
  'tableHeaderRepeat',
  'tableFooterRepeat',
  'tableBodyRowHeight',
  'tableBodyRowBorder',
  'tableBodyCellBorder',
  'tableFooterBorder',
  'tableFooterCellBorder',
  'tableColumnHeight',
  'tableQRCodeLevel',
  'tableBarcodeMode',
  'tableTextType',
  'gridColumns',
  'gridColumnsGutter',
  'gridColumnsDirection',
  'groupFields',
  'groupSequenceContinue',
  'rowsColumnsMergeClean'
]) // 交給引擎的元素屬性（按 0.0.62 hiprint.config.js 的選項名，去掉函式類與 html 內容；設計器屬性面板按這份清單覆蓋）

export const COLUMN_KEYS = new Set([
  'title',
  'descTitle',
  'field',
  'width',
  'align',
  'halign',
  'vAlign',
  'colspan',
  'rowspan',
  'checked',
  'columnId',
  'fixed',
  'tableTextType',
  'tableBarcodeMode',
  'tableQRCodeLevel',
  'tableColumnHeight',
  // 表格條碼列下方顯示條碼值（上游按真值判斷；文字已由宿主 iframe 按純文字寫入）
  'showCodeTitle',
  'tableSummary',
  'tableSummaryTitle',
  'tableSummaryText',
  'tableSummaryAlign',
  'tableSummaryColspan',
  'tableSummaryNumFormat',
  'upperCase'
]) // 交給引擎的表格列屬性（設計器屬性面板按這份清單覆蓋）

const isPlainObject = (value: unknown): value is Record<string, any> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

/** formatter、styler 一類的函式字串鍵（含 formatter2、footerFormatter、rowStyler 等）與引擎會 eval 的鍵 */
export const isScriptKey = (key: string) => {
  const lower = key.toLowerCase()
  return (
    /(formatter|styler)\d*$/.test(lower) || lower === 'stylerheader' || lower === 'rowscolumnsmerge'
  )
}

const hasValue = (value: unknown) => value !== null && value !== undefined && value !== ''

/** 頁碼格式：只放行 ${paperNo}、${paperCount} 佔位符，其餘不得有反引號、$、反斜槓、花括號 */
export const isSafePaperNumberFormat = (value: unknown) =>
  typeof value === 'string' &&
  !/[`$\\{}]/.test(value.replace(/\$\{paperNo\}|\$\{paperCount\}/g, ''))

/**
 * 圖片地址：空、本站相對路徑、http(s)、柵格圖片 data URL。
 * 路徑與 http(s) 地址不得含空白、引號、尖括號、反斜槓、反引號（引擎把地址拼進 img 標籤與 CSS url()，宿主另在寫入處安全賦值）
 */
export const isSafeImageSrc = (value: unknown) => {
  if (value === null || value === undefined || value === '') {
    return true
  }
  if (typeof value !== 'string') {
    return false
  }
  const src = value.trim()
  if (src.startsWith('data:')) {
    return /^data:image\/(png|jpeg|gif|webp);base64,[A-Za-z0-9+/=\s]+$/i.test(src)
  }
  if (/[\s"'<>\\`]/.test(src)) {
    return false
  }
  // 以 // 開頭會被瀏覽器當成協議相對地址
  if (src.startsWith('/')) {
    return !src.startsWith('//')
  }
  return /^https?:\/\//i.test(src)
}

/** 校驗物件不含函式格式化、樣式函式等指令碼屬性 */
const checkScriptKeys = (value: Record<string, any>, path: string) => {
  for (const [key, item] of Object.entries(value)) {
    if (isScriptKey(key) && hasValue(item)) {
      throw new PrintContentError('不允許模板攜帶指令碼（函式格式化、樣式函式）', `${path}.${key}`)
    }
  }
}

/** 欄位可不寫；寫了就不能為空 */
const checkField = (value: unknown, path: string) => {
  if (value === undefined || value === null) {
    return
  }
  if (typeof value !== 'string' || !FIELD_PATTERN.test(value)) {
    throw new PrintContentError('欄位名只能包含字母、數字、中文、下劃線、點與短橫線', path)
  }
}

/** 校驗表格列：二維物件陣列，欄位、單元格型別合法且不含指令碼 */
const checkColumns = (columns: unknown, path: string) => {
  if (columns === undefined || columns === null) {
    return
  }
  if (!Array.isArray(columns)) {
    throw new PrintContentError('表格列必須是陣列', path)
  }
  columns.forEach((row, rowIndex) => {
    if (!Array.isArray(row)) {
      throw new PrintContentError('表格列必須是二維陣列', `${path}[${rowIndex}]`)
    }
    row.forEach((column, columnIndex) => {
      const columnPath = `${path}[${rowIndex}][${columnIndex}]`
      if (!isPlainObject(column)) {
        throw new PrintContentError('表格列必須是物件', columnPath)
      }
      checkScriptKeys(column, columnPath)
      checkField(column.field, `${columnPath}.field`)
      if (hasValue(column.tableTextType) && !TABLE_TEXT_TYPES.includes(column.tableTextType)) {
        throw new PrintContentError('不支援的單元格型別', `${columnPath}.tableTextType`)
      }
    })
  })
}

/**
 * 校驗模板內容；不合法時拋 PrintContentError（帶位置）。匯入、渲染前都呼叫，後端儲存時另做同樣的校驗。
 * 返回值是原物件（不改動、允許無害的額外屬性）。
 */
export const validatePrintContent = (content: unknown): PrintContent => {
  if (!isPlainObject(content)) {
    throw new PrintContentError('模板內容必須是 JSON 物件', '$')
  }
  if (content.paper !== undefined) {
    const paper = content.paper
    if (!isPlainObject(paper) || !(paper.width > 0) || !(paper.height > 0)) {
      throw new PrintContentError('紙張寬高必須是正數（毫米）', 'paper')
    }
  }
  const template = content.template
  if (!isPlainObject(template)) {
    throw new PrintContentError('缺少模板定義', 'template')
  }
  const panels = template.panels
  if (!Array.isArray(panels) || panels.length === 0) {
    throw new PrintContentError('至少需要一個面板', 'template.panels')
  }
  panels.forEach((panel, panelIndex) => {
    const panelPath = `template.panels[${panelIndex}]`
    if (!isPlainObject(panel)) {
      throw new PrintContentError('面板必須是物件', panelPath)
    }
    checkScriptKeys(panel, panelPath)
    if (
      panel.paperNumberFormat !== undefined &&
      !isSafePaperNumberFormat(panel.paperNumberFormat)
    ) {
      throw new PrintContentError(
        '頁碼格式只允許文字與 ${paperNo}、${paperCount} 佔位符',
        `${panelPath}.paperNumberFormat`
      )
    }
    const elements = panel.printElements ?? []
    if (!Array.isArray(elements)) {
      throw new PrintContentError('元素列表必須是陣列', `${panelPath}.printElements`)
    }
    elements.forEach((element, elementIndex) => {
      const elementPath = `${panelPath}.printElements[${elementIndex}]`
      if (!isPlainObject(element)) {
        throw new PrintContentError('元素必須是物件', elementPath)
      }
      const type = element.printElementType?.type
      if (!(PRINT_ELEMENT_TYPES as readonly string[]).includes(type)) {
        throw new PrintContentError(
          `不支援的元素型別 ${type ?? '（缺失）'}`,
          `${elementPath}.printElementType.type`
        )
      }
      if (isPlainObject(element.printElementType)) {
        checkScriptKeys(element.printElementType, `${elementPath}.printElementType`)
      }
      const options = element.options ?? {}
      const optionsPath = `${elementPath}.options`
      if (!isPlainObject(options)) {
        throw new PrintContentError('元素屬性必須是物件', optionsPath)
      }
      checkScriptKeys(options, optionsPath)
      checkField(options.field, `${optionsPath}.field`)
      if (hasValue(options.textType) && !TEXT_TYPES.includes(options.textType)) {
        throw new PrintContentError('不支援的文字型別', `${optionsPath}.textType`)
      }
      if (!isSafeImageSrc(options.src)) {
        throw new PrintContentError(
          '圖片地址只允許本站路徑、http(s) 或柵格圖片 data URL',
          `${optionsPath}.src`
        )
      }
      checkColumns(options.columns, `${optionsPath}.columns`)
    })
  })
  return content as PrintContent
}

/** 把字串按文字轉義，交給引擎的 .html() 時不再被解析成標籤 */
export const escapeHtml = (value: string) =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')

/** 遞迴轉義值裡的字串 */
const escapeDeep = (value: any): any => {
  if (typeof value === 'string') {
    return escapeHtml(value)
  }
  if (Array.isArray(value)) {
    return value.map(escapeDeep)
  }
  if (isPlainObject(value)) {
    // Object.fromEntries 按自有屬性定義，不會觸發 __proto__ 的 setter
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, escapeDeep(item)]))
  }
  return value
}

/** 只取自有屬性，不讀到原型鏈上的 constructor、toString 等 */
const ownValue = (value: any, key: string) =>
  value != null && Object.prototype.hasOwnProperty.call(value, key) ? value[key] : undefined

/** 按點分路徑取值；路徑落在陣列上且不是下標時取首行（單值綁 明細.欄位 取首行，表格綁 明細 取全部行） */
const getPath = (data: any, path: string) =>
  path.split('.').reduce((current, key) => {
    if (current == null) {
      return undefined
    }
    if (Array.isArray(current) && !/^\d+$/.test(key)) {
      return ownValue(current[0], key)
    }
    return ownValue(current, key)
  }, data)

const toRawText = (value: unknown) => (value === null || value === undefined ? '' : String(value))

/** 原值別名：條碼、二維碼、圖片取原值；表格內的按行取 */
interface RawAlias {
  alias: string
  path: string
  image: boolean
}
interface TableRawAlias {
  tablePath: string // 表格繫結的資料路徑
  columns: RawAlias[]
}

/** 交給引擎的模板與資料準備計劃 */
export interface PreparedPrint {
  template: { panels: any[] } // HiPrint 的 template（已歸一化）
  droppedKeys: string[] // 被丟棄（未交給引擎）的屬性位置，供提示
  prepareData: (data: Record<string, any> | Record<string, any>[]) => any // 按同一份計劃準備資料：單條傳物件，批次傳陣列（每條一份，頁碼續排）
  imageSources: (prepared: any) => string[] // 模板與已準備資料引用的圖片地址（不含 data URL），下載 PDF 前轉 data URL 用
  replaceImages: (
    prepared: any,
    images: Map<string, string>
  ) => { template: { panels: any[] }; data: any } // 按對映替換模板與已準備資料裡的圖片地址（對映裡沒有的保持原樣），返回新的模板與資料，原物件不改
}

/** 只保留允許的屬性並逐個轉換，丟棄的屬性位置記入 dropped */
const pickKeys = (
  source: Record<string, any>,
  allowed: Set<string>,
  path: string,
  dropped: string[],
  transform: (key: string, value: any) => any
) => {
  const result: Record<string, any> = {}
  for (const [key, value] of Object.entries(source)) {
    if (!allowed.has(key)) {
      dropped.push(`${path}.${key}`)
      continue
    }
    result[key] = transform(key, value)
  }
  return result
}

/** 模板文字一律轉義；field、src 已校驗，保持原樣 */
const engineValue = (key: string, value: any) => {
  if (key === 'field' || key === 'src') {
    return value
  }
  return escapeDeep(value)
}

/** 校驗並歸一化模板，生成交給引擎的模板與資料準備函式 */
export const preparePrint = (content: unknown): PreparedPrint => {
  const valid = validatePrintContent(content)
  const dropped: string[] = []
  const rawAliases: RawAlias[] = []
  const tableAliases: TableRawAlias[] = []
  /** 文字、長文字的欄位別名：引擎取值用 `|| ''`，0 與 false 會變空白，這裡轉成對應字串 */
  const textAliases: { alias: string; path: string }[] = []
  // 別名不能與引擎可能讀到的使用者鍵同名：先收集模板裡所有 field 路徑（元素與表格列）的各段，分配時跳過
  const reservedKeys = new Set<string>()
  const reserveField = (field: unknown) => {
    if (typeof field !== 'string' || !field) {
      return
    }
    for (const key of field.split('.')) reservedKeys.add(key)
  }
  for (const panel of valid.template.panels) {
    for (const element of panel.printElements ?? []) {
      reserveField(element.options?.field)
      if (Array.isArray(element.options?.columns)) {
        for (const row of element.options.columns) {
          if (!Array.isArray(row)) {
            continue
          }
          for (const column of row) reserveField(column?.field)
        }
      }
    }
  }
  let aliasIndex = 0
  const nextAlias = () => {
    let alias = `__ajRaw${aliasIndex++}`
    while (reservedKeys.has(alias)) alias = `__ajRaw${aliasIndex++}`
    return alias
  }

  const panels = valid.template.panels.map((panel, panelIndex) => {
    const panelPath = `template.panels[${panelIndex}]`
    const result = pickKeys(panel, PANEL_KEYS, panelPath, dropped, engineValue)
    if (panel.paperNumberFormat !== undefined) {
      result.paperNumberFormat = panel.paperNumberFormat
    }
    result.printElements = (panel.printElements ?? []).map((element: any, elementIndex: number) => {
      const elementPath = `${panelPath}.printElements[${elementIndex}]`
      const type = element.printElementType.type
      const options = pickKeys(
        element.options ?? {},
        OPTION_KEYS,
        `${elementPath}.options`,
        dropped,
        engineValue
      )
      const rawType =
        type === 'barcode' ||
        type === 'qrcode' ||
        type === 'image' ||
        (type === 'text' && (options.textType === 'barcode' || options.textType === 'qrcode'))
      if (rawType && options.field) {
        const alias = nextAlias()
        rawAliases.push({ alias, path: options.field, image: type === 'image' })
        options.field = alias
      } else if (
        (type === 'text' || type === 'longText') &&
        options.field &&
        // 日期格式化按 new Date(String(值)) 解析，"0" 會被解析成日期，保持引擎原行為
        options.dataType !== 'datetime'
      ) {
        const alias = nextAlias()
        textAliases.push({ alias, path: options.field })
        options.field = alias
      }
      if (type === 'table' && Array.isArray(element.options?.columns)) {
        const columnAliases: RawAlias[] = []
        // 按原始列逐個挑選、轉義（options.columns 已被整體轉義過一次，不能再轉義）
        options.columns = element.options.columns.map((row: any[], rowIndex: number) =>
          row.map((column, columnIndex) => {
            const result = pickKeys(
              column,
              COLUMN_KEYS,
              `${elementPath}.options.columns[${rowIndex}][${columnIndex}]`,
              dropped,
              engineValue
            )
            if (result.field && ['barcode', 'qrcode', 'image'].includes(result.tableTextType)) {
              const alias = nextAlias()
              columnAliases.push({
                alias,
                path: result.field,
                image: result.tableTextType === 'image'
              })
              result.field = alias
            }
            return result
          })
        )
        if (columnAliases.length && options.field) {
          tableAliases.push({ tablePath: options.field, columns: columnAliases })
        }
      }
      return {
        options,
        printElementType: {
          type,
          title: escapeHtml(String(element.printElementType.title ?? ''))
        }
      }
    })
    return result
  })

  const rawValue = (source: any, alias: RawAlias) => {
    const raw = toRawText(getPath(source, alias.path))
    return alias.image && !isSafeImageSrc(raw) ? '' : raw
  }

  const prepareOne = (record: Record<string, any>) => {
    // 取值一律來自原始記錄與獨立的轉義快照（不寫別名），最後統一寫進輸出物件：
    // 使用者欄位可能恰好叫 __ajRaw0 等，先寫別名再從輸出物件讀取會讀到別名值，造成互相覆蓋或把原值當文字
    const source = record ?? {}
    const snapshot = escapeDeep(source)
    const result = escapeDeep(source)
    const writes: [Record<string, any>, string, unknown][] = []
    for (const alias of rawAliases) writes.push([result, alias.alias, rawValue(source, alias)])
    for (const alias of textAliases) {
      // 已轉義的值；只把 0、false 轉成字串，其餘原樣（物件等仍按引擎原行為顯示）
      const value = getPath(snapshot, alias.path)
      writes.push([result, alias.alias, value === 0 || value === false ? String(value) : value])
    }
    for (const table of tableAliases) {
      const rows = getPath(source, table.tablePath)
      const escapedRows = getPath(result, table.tablePath)
      if (!Array.isArray(rows) || !Array.isArray(escapedRows)) {
        continue
      }
      rows.forEach((row, index) => {
        const target = escapedRows[index]
        if (!isPlainObject(target)) {
          return
        }
        for (const alias of table.columns) writes.push([target, alias.alias, rawValue(row, alias)])
      })
    }
    for (const [target, key, value] of writes) target[key] = value
    return result
  }

  // ========== 圖片地址（下載 PDF 前轉 data URL） ==========

  const imageColumnAliases = (columns: RawAlias[]) => columns.filter((alias) => alias.image)

  /** 逐個訪問模板裡圖片元素的 src 與資料裡的圖片別名值；visit 返回新值時寫回 */
  const visitImages = (
    template: { panels: any[] },
    data: any,
    visit: (src: string) => string | undefined
  ) => {
    const update = (holder: Record<string, any>, key: string) => {
      const src = holder?.[key]
      if (typeof src !== 'string' || !src || src.startsWith('data:')) {
        return
      }
      const next = visit(src)
      if (next !== undefined) {
        holder[key] = next
      }
    }
    for (const panel of template.panels) {
      for (const element of panel.printElements || []) {
        if (element.printElementType?.type === 'image') {
          update(element.options, 'src')
        }
      }
    }
    for (const record of Array.isArray(data) ? data : [data]) {
      if (!isPlainObject(record)) {
        continue
      }
      for (const alias of rawAliases)
        if (alias.image) {
          update(record, alias.alias)
        }
      for (const table of tableAliases) {
        const rows = getPath(record, table.tablePath)
        if (!Array.isArray(rows)) {
          continue
        }
        for (const row of rows) {
          for (const alias of imageColumnAliases(table.columns)) update(row, alias.alias)
        }
      }
    }
  }

  return {
    template: { panels },
    droppedKeys: dropped,
    prepareData: (data) => (Array.isArray(data) ? data.map(prepareOne) : prepareOne(data)),
    imageSources: (prepared) => {
      const sources = new Set<string>()
      visitImages({ panels }, prepared, (src) => {
        sources.add(src)
        return undefined
      })
      return [...sources]
    },
    replaceImages: (prepared, images) => {
      const template = JSON.parse(JSON.stringify({ panels }))
      const data = JSON.parse(JSON.stringify(prepared ?? {}))
      visitImages(template, data, (src) => images.get(src))
      return { template, data }
    }
  }
}

/** 組裝模板內容：紙張 + HiPrint 模板 */
export const wrapPrintContent = (
  template: { panels: any[] },
  paper?: PrintPaper
): PrintContent => ({
  ...(paper ? { paper } : {}),
  template
})
