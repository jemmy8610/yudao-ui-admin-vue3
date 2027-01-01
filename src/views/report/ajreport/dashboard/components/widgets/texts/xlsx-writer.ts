/**
 * 表格元件 widgetTable 匯出 Excel 用的最小 xlsx 寫出工具（只寫不讀，零依賴）
 *
 * 寫出 5 個 OOXML 部件（[Content_Types].xml、_rels/.rels、xl/workbook.xml、xl/_rels/workbook.xml.rels、
 * xl/worksheets/sheet1.xml），用不壓縮（store）的 ZIP 打包，CRC32 自己算。
 * 字串用 inlineStr，數字用數值單元格，布林用 b 單元格，null / undefined 不寫單元格。
 */
import { jsonValueToString } from '@/views/report/ajreport/utils'

const encoder = new TextEncoder()

// ---------- CRC32 ----------

let crcTable: Uint32Array | null = null

/** 生成並快取 CRC32 查詢表 */
function getCrcTable(): Uint32Array {
  if (crcTable) {
    return crcTable
  }
  crcTable = new Uint32Array(256)
  for (let n = 0; n < 256; n++) {
    let c = n
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    }
    crcTable[n] = c >>> 0
  }
  return crcTable
}

/** 計算 ZIP 條目的 CRC32 */
export function crc32(bytes: Uint8Array) {
  const table = getCrcTable()
  let crc = 0xffffffff
  for (let i = 0; i < bytes.length; i++) {
    crc = table[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8)
  }
  return (crc ^ 0xffffffff) >>> 0
}

// ---------- XML 工具 ----------

// XML 1.0 不允許的控制字元，直接剔除
const INVALID_XML_CHARS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g

/** 轉義 XML 文字，並剔除 XML 1.0 不允許的控制字元 */
function escapeXml(value: unknown) {
  return String(value)
    .replace(INVALID_XML_CHARS, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

/** 列序號（0 起）轉列字母：0 -> A，26 -> AA */
function columnName(index: number) {
  let name = ''
  let n = index + 1
  while (n > 0) {
    const rem = (n - 1) % 26
    name = String.fromCharCode(65 + rem) + name
    n = Math.floor((n - 1) / 26)
  }
  return name
}

/** 按 Excel 的限制處理工作表名：去掉 []:*?/\，最長 31 字元，為空時用 Sheet1 */
function safeSheetName(name: string) {
  const cleaned = String(name == null ? '' : name)
    .replace(/[[\]:*?/\\]/g, '')
    .slice(0, 31)
  return cleaned || 'Sheet1'
}

/** 生成一個單元格；null、undefined 不寫 */
function cellXml(ref: string, value: unknown) {
  if (value === null || value === undefined) {
    return ''
  }
  if (typeof value === 'number' && Number.isFinite(value)) {
    return `<c r="${ref}"><v>${value}</v></c>`
  }
  if (typeof value === 'boolean') {
    return `<c r="${ref}" t="b"><v>${value ? 1 : 0}</v></c>`
  }
  const text = value instanceof Date ? value.toISOString() : jsonValueToString(value)
  return `<c r="${ref}" t="inlineStr"><is><t xml:space="preserve">${escapeXml(text)}</t></is></c>`
}

/** 生成工作表：第一行是表頭，可選列寬 */
function buildSheetXml(headers: unknown[], rows: unknown[][], colWidths?: number[]) {
  let xml =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'
  if (colWidths && colWidths.length) {
    xml += '<cols>'
    colWidths.forEach((width, i) => {
      if (width > 0) {
        xml += `<col min="${i + 1}" max="${i + 1}" width="${width}" customWidth="1"/>`
      }
    })
    xml += '</cols>'
  }
  xml += '<sheetData>'
  const allRows = [headers].concat(rows)
  allRows.forEach((row, r) => {
    xml += `<row r="${r + 1}">`
    ;(row || []).forEach((value, c) => {
      xml += cellXml(`${columnName(c)}${r + 1}`, value)
    })
    xml += '</row>'
  })
  xml += '</sheetData></worksheet>'
  return xml
}

// ---------- ZIP（store，不壓縮） ----------

function u16(view: DataView, offset: number, value: number) {
  view.setUint16(offset, value, true)
}

function u32(view: DataView, offset: number, value: number) {
  view.setUint32(offset, value >>> 0, true)
}

// 固定 DOS 時間：1980-01-01 00:00:00，保證輸出可復現
const DOS_TIME = 0
const DOS_DATE = 0x0021 // (年-1980)<<9 | 月<<5 | 日 = 0<<9 | 1<<5 | 1

/** 不壓縮地打成 ZIP：本地檔案頭 + 資料，再寫中央目錄和目錄結束記錄 */
function zipStore(files: { name: string; data: Uint8Array }[]) {
  const entries = files.map((file) => {
    const nameBytes = encoder.encode(file.name)
    return { nameBytes, data: file.data, crc: crc32(file.data), offset: 0 }
  })

  let localSize = 0
  let centralSize = 0
  entries.forEach((e) => {
    localSize += 30 + e.nameBytes.length + e.data.length
    centralSize += 46 + e.nameBytes.length
  })
  const out = new Uint8Array(localSize + centralSize + 22)
  const view = new DataView(out.buffer)

  let pos = 0
  entries.forEach((e) => {
    e.offset = pos
    u32(view, pos, 0x04034b50)
    u16(view, pos + 4, 20) // version needed
    u16(view, pos + 6, 0x0800) // flags：檔名 UTF-8
    u16(view, pos + 8, 0) // method：store
    u16(view, pos + 10, DOS_TIME)
    u16(view, pos + 12, DOS_DATE)
    u32(view, pos + 14, e.crc)
    u32(view, pos + 18, e.data.length)
    u32(view, pos + 22, e.data.length)
    u16(view, pos + 26, e.nameBytes.length)
    u16(view, pos + 28, 0) // extra length
    out.set(e.nameBytes, pos + 30)
    out.set(e.data, pos + 30 + e.nameBytes.length)
    pos += 30 + e.nameBytes.length + e.data.length
  })

  const centralStart = pos
  entries.forEach((e) => {
    u32(view, pos, 0x02014b50)
    u16(view, pos + 4, 20) // version made by
    u16(view, pos + 6, 20) // version needed
    u16(view, pos + 8, 0x0800)
    u16(view, pos + 10, 0)
    u16(view, pos + 12, DOS_TIME)
    u16(view, pos + 14, DOS_DATE)
    u32(view, pos + 16, e.crc)
    u32(view, pos + 20, e.data.length)
    u32(view, pos + 24, e.data.length)
    u16(view, pos + 28, e.nameBytes.length)
    u16(view, pos + 30, 0) // extra length
    u16(view, pos + 32, 0) // comment length
    u16(view, pos + 34, 0) // disk number start
    u16(view, pos + 36, 0) // internal attrs
    u32(view, pos + 38, 0) // external attrs
    u32(view, pos + 42, e.offset)
    out.set(e.nameBytes, pos + 46)
    pos += 46 + e.nameBytes.length
  })

  u32(view, pos, 0x06054b50)
  u16(view, pos + 4, 0) // disk number
  u16(view, pos + 6, 0) // disk with central dir
  u16(view, pos + 8, entries.length)
  u16(view, pos + 10, entries.length)
  u32(view, pos + 12, pos - centralStart)
  u32(view, pos + 16, centralStart)
  u16(view, pos + 20, 0) // comment length
  return out
}

// ---------- xlsx ----------

const XLSX_MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'

interface XlsxOptions {
  sheetName?: string
  colWidths?: number[] // 列寬，單位為字元數（Excel 列寬）
}

/**
 * 生成 xlsx 的位元組
 *
 * @param headers 表頭
 * @param rows 二維行資料（與表頭列一一對應）
 */
function buildXlsxBytes(headers: unknown[], rows: unknown[][], options: XlsxOptions = {}) {
  const sheetName = safeSheetName(options.sheetName || 'Sheet1')
  const header = (headers || []).map((h) => (h === null || h === undefined ? '' : h))

  const contentTypes =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
    '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
    '<Default Extension="xml" ContentType="application/xml"/>' +
    '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
    '<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>' +
    '</Types>'

  const rootRels =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
    '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>' +
    '</Relationships>'

  const workbook =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" ' +
    'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
    `<sheets><sheet name="${escapeXml(sheetName)}" sheetId="1" r:id="rId1"/></sheets>` +
    '</workbook>'

  const workbookRels =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
    '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>' +
    '</Relationships>'

  const sheet = buildSheetXml(header, rows || [], options.colWidths)

  return zipStore([
    { name: '[Content_Types].xml', data: encoder.encode(contentTypes) },
    { name: '_rels/.rels', data: encoder.encode(rootRels) },
    { name: 'xl/workbook.xml', data: encoder.encode(workbook) },
    { name: 'xl/_rels/workbook.xml.rels', data: encoder.encode(workbookRels) },
    { name: 'xl/worksheets/sheet1.xml', data: encoder.encode(sheet) }
  ])
}

/**
 * 生成 xlsx 的 Blob
 *
 * @param headers 表頭
 * @param rows 二維行資料
 */
export function buildXlsxBlob(headers: unknown[], rows: unknown[][], options: XlsxOptions = {}) {
  return new Blob([buildXlsxBytes(headers, rows, options)], { type: XLSX_MIME })
}
