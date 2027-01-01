import type { RouteMeta } from 'vue-router'
import { useI18n } from '@/hooks/web/useI18n'

// meta.titleSource 取值：title 為後端選單原文（generateRoute 生成），展示時不翻譯
export const BACKEND_TITLE_SOURCE = 'backend'

// title 是否為後端選單原文：只看顯式來源標記，不按字串形狀推斷
export const isBackendTitle = (meta?: RouteMeta) => meta?.titleSource === BACKEND_TITLE_SOURCE

/**
 * 路由標題的展示文字（頁籤、選單、麵包屑、頁面標題、選單搜尋統一使用）。
 *
 * 後端選單標題原樣展示，即使形如語言 key（如 router.home）；
 * 其餘標題（靜態路由的語言 key、useTagsView.setTitle 設定的標題）沿用 useI18n 的 t，隨語言切換更新
 */
export const getRouteTitle = (meta?: RouteMeta): string => {
  const title = meta?.title
  if (!title) return ''
  return isBackendTitle(meta) ? title : useI18n().t(title)
}
