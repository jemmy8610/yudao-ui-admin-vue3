/**
 * Flyfish File Viewer 完整版（@file-viewer/web-full）按需載入器
 *
 * 職責劃分：本檔案只負責有副作用的引擎載入——注入 CDN/自託管入口指令碼、超時與顯式重試、模組級 Promise 快取，
 * 以及與之配套的 viewer 公開 API 結構型別和錯誤類；檔案型別解析、檔名、提示文案等純工具放在 utils.ts。
 *
 * 1. 入口指令碼只在首次真正預覽時注入，模組級 Promise 去重，失敗或超時後允許顯式重試
 * 2. Word、PDF、Excel 等 renderer 由官方 lazy full preset 按檔案型別從 `renderers/` 目錄載入，這裡不做預載入
 * 3. 僅宣告本專案用到的公開 API 結構型別，依據 3.3.3 釋出包的型別宣告：
 *    @file-viewer/web-full dist/iife.d.ts、dist/global.d.ts；
 *    @file-viewer/core dist/browser/controller.d.ts、dist/contracts/types.d.ts
 */

/** 固定版本：升級時需要同步核對下方型別、預設地址與 SRI */
export const FILE_VIEWER_VERSION = '3.3.3'

/** 預設使用 jsDelivr 上固定版本的完整資源目錄（入口指令碼、renderers、vendor 均位於該目錄） */
const DEFAULT_ASSET_BASE_URL = `https://cdn.jsdelivr.net/npm/@file-viewer/web-full@${FILE_VIEWER_VERSION}/dist/`

/** 完整版 IIFE 入口檔名 */
const ENTRY_SCRIPT_NAME = 'flyfish-file-viewer-web-full.iife.js'

/** 預設 CDN 入口指令碼的 SRI，CDN 內容被篡改時瀏覽器拒絕執行；自託管目錄由部署方負責，不做驗證 */
const DEFAULT_ENTRY_INTEGRITY =
  'sha384-m4RvnJg4r+v+TQ/neanrIEYG8l7k0UvHaKZEWAqlRECUc1FeyuejpmO7aQhDYKxm'

/** 入口指令碼載入超時時間（毫秒），入口約 2.29MB（gzip 約 683KB） */
const ENGINE_LOAD_TIMEOUT = 60_000

/** viewer 內建操作，對應 FileViewerOperationType */
export type FileViewerOperationType =
  'download' | 'print' | 'export-html' | 'zoom-in' | 'zoom-out' | 'zoom-reset'

/** 操作前置鉤子的上下文，對應 FileViewerOperationContext 中用到的欄位 */
export interface FileViewerOperationContext {
  operation: FileViewerOperationType
  filename: string
  type: string
}

/** 操作前置鉤子，返回 false 時取消操作 */
export type FileViewerBeforeOperation = (
  context: FileViewerOperationContext
) => boolean | void | Promise<boolean | void>

/** 工具列配置，對應 FileViewerToolbarOptions 中用到的欄位 */
export interface FileViewerToolbarOptions {
  download?: boolean
  print?: boolean
  exportHtml?: boolean
  zoom?: boolean
  search?: boolean
  theme?: boolean
  /** 硬性開關：false 時同時攔截內建工具列與 controller API 呼叫 */
  permissions?: Partial<Record<FileViewerOperationType, boolean>>
}

/** viewer 配置，對應 FileViewerOptions 中用到的欄位 */
export interface FileViewerOptions {
  theme?: 'light' | 'dark' | 'system'
  locale?: string
  toolbar?: boolean | FileViewerToolbarOptions
  /** 壓縮包內條目預覽時的下載按鈕 */
  archive?: { entryActions?: { download?: boolean } }
  /** CAD 渲染器自帶的 PNG/JPEG 匯出按鈕 */
  cad?: { showImageExport?: boolean }
  /** 全域性操作前置鉤子；viewer 會依次執行頂層與 toolbar 上的鉤子，只在一處註冊避免重複執行 */
  beforeOperation?: FileViewerBeforeOperation
}

/** 掛載/載入引數，對應 ViewerMountOptions 中用到的欄位；type 為副檔名而非 MIME */
export interface FileViewerMountOptions {
  url?: string
  filename?: string
  type?: string
  options?: FileViewerOptions
}

/** viewer 控制器，對應 ViewerController 中用到的方法 */
export interface FileViewerController {
  load(options: FileViewerMountOptions): Promise<void>
  update(options?: FileViewerMountOptions): Promise<void>
  /** 取消進行中的請求，解除安裝目前文件並釋放 renderer 的 worker 等資源 */
  destroy(): void
}

/** 完整版 IIFE 暴露在 window.FlyfishFileViewerWebFull 上的成員 */
export interface FileViewerEngine {
  mountViewer(container: HTMLElement, initialOptions?: FileViewerMountOptions): FileViewerController
  setDefaultFullAssetBaseUrl(assetBaseUrl?: string | null): void
}

/** 入口指令碼載入失敗的原因：超時、網路/SRI 驗證失敗、資源配置無效或指令碼未暴露預期 API */
export type FileViewerLoadErrorReason = 'timeout' | 'network' | 'invalid'

export class FileViewerLoadError extends Error {
  readonly reason: FileViewerLoadErrorReason

  constructor(reason: FileViewerLoadErrorReason, message: string) {
    super(message)
    this.name = 'FileViewerLoadError'
    this.reason = reason
  }
}

/** 正在載入或已載入完成的引擎，失敗時清空以便重試 */
let enginePromise: Promise<FileViewerEngine> | null = null

/** 解析資源目錄：未配置時使用固定版本 CDN；配置相對路徑時按目前頁面地址解析 */
const resolveAssetSource = (): { baseUrl: string; integrity?: string } => {
  const customBaseUrl = import.meta.env.VITE_FILE_VIEWER_ASSET_BASE_URL?.trim()
  if (!customBaseUrl) {
    return { baseUrl: DEFAULT_ASSET_BASE_URL, integrity: DEFAULT_ENTRY_INTEGRITY }
  }
  const normalized = customBaseUrl.endsWith('/') ? customBaseUrl : `${customBaseUrl}/`
  try {
    return { baseUrl: new URL(normalized, document.baseURI).href }
  } catch {
    throw new FileViewerLoadError('invalid', 'VITE_FILE_VIEWER_ASSET_BASE_URL 不是有效地址')
  }
}

/** 讀取已執行的入口指令碼暴露的全域性物件 */
const readEngine = (): FileViewerEngine | undefined => {
  const engine = (window as Window & { FlyfishFileViewerWebFull?: Partial<FileViewerEngine> })
    .FlyfishFileViewerWebFull
  if (
    typeof engine?.mountViewer !== 'function' ||
    typeof engine.setDefaultFullAssetBaseUrl !== 'function'
  ) {
    return undefined
  }
  return engine as FileViewerEngine
}

/** 注入入口指令碼；失敗或超時時移除 script，不切換到其他來源 */
const injectEntryScript = (baseUrl: string, integrity?: string) =>
  new Promise<FileViewerEngine>((resolve, reject) => {
    const script = document.createElement('script')
    const cleanup = () => {
      clearTimeout(timeoutId)
      script.onload = null
      script.onerror = null
    }
    const fail = (error: FileViewerLoadError) => {
      cleanup()
      script.remove()
      reject(error)
    }
    const timeoutId = setTimeout(
      () => fail(new FileViewerLoadError('timeout', 'File Viewer 入口指令碼載入超時')),
      ENGINE_LOAD_TIMEOUT
    )

    script.onload = () => {
      const engine = readEngine()
      if (!engine) {
        fail(new FileViewerLoadError('invalid', 'File Viewer 入口指令碼未提供預期的 API'))
        return
      }
      cleanup()
      resolve(engine)
    }
    script.onerror = () => fail(new FileViewerLoadError('network', 'File Viewer 入口指令碼載入失敗'))
    script.async = true
    if (integrity) {
      // SRI 要求以 CORS 方式請求，jsDelivr 返回 Access-Control-Allow-Origin: *
      script.crossOrigin = 'anonymous'
      script.integrity = integrity
    }
    script.dataset.fileViewerVersion = FILE_VIEWER_VERSION
    script.src = `${baseUrl}${ENTRY_SCRIPT_NAME}`
    document.head.appendChild(script)
  })

/** 取得引擎並顯式指定 renderer、worker、wasm 的資源目錄，不依賴 document.currentScript 推斷 */
const initEngine = async () => {
  const { baseUrl, integrity } = resolveAssetSource()
  // 超時後被移除的指令碼仍可能稍後執行完成，重試時直接複用，避免重複注入
  const engine = readEngine() || (await injectEntryScript(baseUrl, integrity))
  try {
    engine.setDefaultFullAssetBaseUrl(baseUrl)
  } catch {
    throw new FileViewerLoadError('invalid', 'File Viewer 資源目錄設定失敗')
  }
  return engine
}

/**
 * 載入 File Viewer 引擎
 *
 * 併發呼叫共享同一個 Promise；載入成功後再次開啟直接複用；失敗或超時後清空快取，由呼叫方顯式重試。
 * 所有失敗都以 rejected Promise 返回，不會同步丟擲。
 */
export const loadFileViewerEngine = (): Promise<FileViewerEngine> => {
  if (!enginePromise) {
    const promise: Promise<FileViewerEngine> = initEngine().catch((error) => {
      if (enginePromise === promise) {
        enginePromise = null
      }
      throw error
    })
    enginePromise = promise
  }
  return enginePromise
}
