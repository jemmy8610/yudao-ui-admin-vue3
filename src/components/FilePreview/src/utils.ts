/**
 * 檔案預覽純工具：預覽引數型別、檔案型別與檔名解析、錯誤脫敏、提示文案
 *
 * 引擎載入（注入指令碼、超時重試、Promise 快取）有副作用，單獨放在 fileViewer.ts
 */

// ========== 錯誤脫敏 ==========

/** 生成可寫入控制檯的錯誤描述：去掉其中的地址，避免洩露帶簽名或 token 的檔案連結 */
export const describeErrorSafely = (error: unknown) => {
  const text = error instanceof Error ? `${error.name}: ${error.message}` : String(error)
  return text.replace(/\b(?:https?|blob|data):[^\s"'()<>]+/gi, '[url]').slice(0, 300)
}

// ========== 預覽引數與檔案型別 ==========

/** 自定義下載：由呼叫方重新驗證許可權併發起下載，viewer 不再下載記憶體中的副本 */
export type FilePreviewDownloadHandler = () => void | Promise<void>

/** 檔案預覽公共引數，供 FilePreviewDialog.open 使用 */
export interface FilePreviewOptions {
  /** 檔案地址，需可被瀏覽器直接 fetch（公開地址或後端簽發的臨時地址） */
  url: string
  /** 檔名稱，用於彈窗標題、型別識別和下載檔名 */
  fileName?: string
  /** 檔案型別，支援副檔名（如 docx）或 MIME（如 application/pdf） */
  fileType?: string
  /** 是否允許下載、列印、匯出 HTML，預設不允許 */
  downloadable?: boolean
  /** 自定義下載，僅在 downloadable 為 true 時生效；預設使用 viewer 內建下載 */
  downloadHandler?: FilePreviewDownloadHandler
}

/** 常見 MIME 與副檔名的對應關係；viewer 的 type 只接受副檔名 */
const MIME_EXTENSIONS: Record<string, string> = {
  'application/pdf': 'pdf',
  'application/msword': 'doc',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
  'application/vnd.ms-excel': 'xls',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'xlsx',
  'application/vnd.ms-powerpoint': 'ppt',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation': 'pptx',
  'application/vnd.oasis.opendocument.text': 'odt',
  'application/vnd.oasis.opendocument.spreadsheet': 'ods',
  'application/vnd.oasis.opendocument.presentation': 'odp',
  'application/rtf': 'rtf',
  'application/zip': 'zip',
  'application/x-zip-compressed': 'zip',
  'application/x-7z-compressed': '7z',
  'application/vnd.rar': 'rar',
  'application/x-rar-compressed': 'rar',
  'application/gzip': 'gz',
  'application/json': 'json',
  'application/xml': 'xml',
  'application/epub+zip': 'epub',
  'application/ofd': 'ofd',
  'message/rfc822': 'eml',
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/gif': 'gif',
  'image/webp': 'webp',
  'image/bmp': 'bmp',
  'image/svg+xml': 'svg',
  'image/tiff': 'tiff',
  'image/x-icon': 'ico',
  'image/vnd.microsoft.icon': 'ico',
  'image/avif': 'avif',
  'text/plain': 'txt',
  'text/markdown': 'md',
  'text/csv': 'csv',
  'text/html': 'html',
  'text/xml': 'xml',
  'video/mp4': 'mp4',
  'video/webm': 'webm',
  'audio/mpeg': 'mp3',
  'audio/wav': 'wav',
  'audio/x-wav': 'wav',
  'audio/ogg': 'ogg',
  'audio/aac': 'aac',
  'audio/flac': 'flac',
  'audio/mp4': 'm4a'
}

/** 從檔名或地址中擷取副檔名，忽略查詢引數和錨點 */
const getExtension = (value?: string) => {
  const path = (value || '').split(/[?#]/)[0]
  const name = path.slice(Math.max(path.lastIndexOf('/'), path.lastIndexOf('\\')) + 1)
  const index = name.lastIndexOf('.')
  return index > 0
    ? name
        .slice(index + 1)
        .trim()
        .toLowerCase()
    : ''
}

/**
 * 解析副檔名
 *
 * 優先順序：副檔名形式的 fileType > 檔名 > MIME 對映 > 地址。
 * 都無法識別時返回空字串，交給 viewer 自行識別並展示不支援提示。
 */
export const resolveFileExtension = (fileName?: string, fileType?: string, url?: string) => {
  const declaredType = (fileType || '').trim().toLowerCase().replace(/^\./, '')
  if (declaredType && !declaredType.includes('/')) {
    return declaredType
  }
  const mimeType = declaredType.split(';')[0].trim()
  return getExtension(fileName) || MIME_EXTENSIONS[mimeType] || getExtension(url)
}

/** 解析展示和下載使用的檔名：缺少副檔名時補齊，避免下載檔案無法開啟 */
export const resolveFileName = (extension: string, fileName?: string, url?: string) => {
  const urlPath = (url || '').split(/[?#]/)[0]
  let name = (fileName || '').trim()
  if (!name) {
    const urlName = urlPath.slice(urlPath.lastIndexOf('/') + 1)
    try {
      name = decodeURIComponent(urlName)
    } catch {
      name = urlName
    }
  }
  if (!name) {
    name = 'file'
  }
  return extension && !getExtension(name) ? `${name}.${extension}` : name
}

// ========== 提示文案 ==========

/** 預覽元件自身的提示文案，跟隨專案語言（zh-CN / en） */
export const FILE_PREVIEW_MESSAGES = {
  'zh-CN': {
    dialogTitle: '檔案預覽',
    empty: '暫無可預覽的檔案',
    engineLoading: '正在載入預覽元件…',
    engineErrorTitle: '預覽元件載入失敗',
    engineErrorTimeout: '預覽元件載入超時，請檢查網路後重試',
    engineErrorNetwork: '無法取得預覽元件，請檢查網路或靜態資源配置後重試',
    engineErrorInvalid: '預覽元件資源不完整，請檢查靜態資源配置後重試',
    engineErrorInit: '預覽元件初始化失敗，請重試；仍失敗時請重新整理頁面',
    loadErrorTitle: '檔案載入失敗',
    loadErrorMessage: '檔案地址可能已失效或網路異常，請重試',
    unsupportedTitle: '目前檔案格式暫不支援線上預覽',
    unsupportedDownloadable: '可使用頁面提供的下載功能檢視',
    unsupportedNoPermission: '目前帳號沒有下載許可權',
    retry: '重試'
  },
  en: {
    dialogTitle: 'File Preview',
    empty: 'No file to preview',
    engineLoading: 'Loading the preview component…',
    engineErrorTitle: 'Failed to load the preview component',
    engineErrorTimeout: 'Loading the preview component timed out. Check the network and retry.',
    engineErrorNetwork:
      'Unable to fetch the preview component. Check the network or static asset configuration and retry.',
    engineErrorInvalid:
      'The preview component assets are incomplete. Check the static asset configuration and retry.',
    engineErrorInit:
      'Failed to initialize the preview component. Retry, or refresh the page if it keeps failing.',
    loadErrorTitle: 'Failed to load the file',
    loadErrorMessage: 'The file link may have expired or the network is unavailable. Please retry.',
    unsupportedTitle: 'Online preview is not available for this file format',
    unsupportedDownloadable: 'Use the download option on this page to view it.',
    unsupportedNoPermission: 'Your account does not have download permission.',
    retry: 'Retry'
  }
}

export type FilePreviewMessages = (typeof FILE_PREVIEW_MESSAGES)['zh-CN']

/** 按專案語言取得提示文案 */
export const getFilePreviewMessages = (lang?: string): FilePreviewMessages =>
  lang === 'en' ? FILE_PREVIEW_MESSAGES.en : FILE_PREVIEW_MESSAGES['zh-CN']
