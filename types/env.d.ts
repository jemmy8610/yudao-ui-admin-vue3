/// <reference types="vite/client" />

declare module '*.vue' {
  import { DefineComponent } from 'vue'
  const component: DefineComponent<{}, {}, any>
  export default component
}

interface ImportMetaEnv {
  readonly VITE_APP_TITLE: string
  readonly VITE_PORT: number
  readonly VITE_OPEN: string
  readonly VITE_DEV: string
  readonly VITE_APP_CAPTCHA_ENABLE: string
  readonly VITE_APP_TENANT_ENABLE: string
  readonly VITE_APP_DEFAULT_LOGIN_TENANT: string
  readonly VITE_APP_DEFAULT_LOGIN_USERNAME: string
  readonly VITE_APP_DEFAULT_LOGIN_PASSWORD: string
  readonly VITE_APP_DOCALERT_ENABLE: string
  readonly VITE_BASE_URL: string
  readonly VITE_API_URL: string
  readonly VITE_BASE_PATH: string
  readonly VITE_DROP_DEBUGGER: string
  readonly VITE_DROP_CONSOLE: string
  readonly VITE_SOURCEMAP: string
  readonly VITE_OUT_DIR: string
  // 打包體積分析，僅 build 時為 'true' 才開啟
  readonly VITE_USE_BUNDLE_ANALYZER?: string
  // CSS 分包開關，僅為 'false' 時合併為單個 CSS 檔案，預設時按 chunk 拆分
  readonly VITE_USE_CSS_SPLIT?: string
  // 是否使用線上圖示，預設時線上（按需請求 Iconify API）；僅為 'false' 時構建離線圖示子集
  readonly VITE_USE_ONLINE_ICON?: string
  // 離線圖示額外名稱，逗號分隔的 prefix:name（如 mdi:home,tabler:ai），用於後台選單等原始碼中沒有字面量的圖示
  readonly VITE_OFFLINE_ICONS?: string
  // Element Plus 全量樣式，僅為 'true' 時一次性引入全量樣式並關閉按需樣式，預設按需引入
  readonly VITE_USE_ALL_ELEMENT_PLUS_STYLE?: string
  // CSS 產物目標，逗號分隔（如 chrome87,safari14），僅影響 CSS 轉換/壓縮；預設使用 Vite 預設目標
  readonly VITE_CSS_TARGET?: string
  // dev 啟動後複製服務地址到剪貼簿，取值 local / network，預設不復制
  readonly VITE_DEV_URL_COPY?: string
  readonly VITE_GOVIEW_URL: string
  // 是否隱藏全域性設定（頂部齒輪及設定抽屜），僅為 'true' 時隱藏，預設時顯示
  readonly VITE_HIDE_GLOBAL_SETTING?: string
  // 檔案預覽 File Viewer 完整版靜態資源目錄（@file-viewer/web-full@3.3.3 的 dist 目錄），預設使用 jsDelivr 固定版本
  readonly VITE_FILE_VIEWER_ASSET_BASE_URL?: string
  // API 加解密相關配置
  readonly VITE_APP_API_ENCRYPT_ENABLE: string
  readonly VITE_APP_API_ENCRYPT_HEADER: string
  readonly VITE_APP_API_ENCRYPT_ALGORITHM: string
  readonly VITE_APP_API_ENCRYPT_REQUEST_KEY: string
  readonly VITE_APP_API_ENCRYPT_RESPONSE_KEY: string
  // AJ 報表 Excel 設計器、檢視器的 Luckysheet 資源地址（CDN 或靜態伺服器，部署必填，沒有預設值）
  readonly VITE_AJREPORT_LUCKYSHEET_BASE_URL?: string
}

// 離線圖示子集（build/vite/offlineIcons.ts 生成）
declare module 'virtual:offline-icons' {
  import type { IconifyJSON } from '@iconify/vue'
  // 是否為離線圖示模式（VITE_USE_ONLINE_ICON=false）
  export const offline: boolean
  // 離線模式下需註冊的圖示子集；線上模式為空陣列
  export const collections: IconifyJSON[]
}

// Element Plus 全量樣式（build/vite/elementPlusStyle.ts 生成），僅作副作用匯入
declare module 'virtual:element-plus-style' {}

declare global {
  interface ImportMeta {
    readonly env: ImportMetaEnv
  }
}
