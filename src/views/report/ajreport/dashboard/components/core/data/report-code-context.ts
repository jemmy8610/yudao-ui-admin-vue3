import type { InjectionKey } from 'vue'

/**
 * 當前這張大屏的編碼，由設計器（designer/composables/usePersist.ts，取自路由）和檢視器（viewer/index.vue 的 getReportCode()，
 * 可能來自 props 而不是路由）提供，元件取數（widgets/useWidget.ts）注入後隨登入態取數請求發給服務端：
 * /report/aj/dashboard/get-data、get-data-page 的請求體必須帶 reportCode，不帶會被拒絕。匿名分享取數不帶。
 * 提供的是取值函式，編碼變化（檢視器 props 變化）後取數用到的始終是最新值。
 */
export const DASHBOARD_REPORT_CODE_KEY: InjectionKey<() => string | undefined> =
  Symbol('ajDashboardReportCode')
