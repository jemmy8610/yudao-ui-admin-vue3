/**
 * 配置瀏覽器本地儲存的方式，可直接儲存物件陣列。
 */

import WebStorageCache from 'web-storage-cache'

type CacheType = 'localStorage' | 'sessionStorage'

export const CACHE_KEY = {
  // 使用者相關
  ROLE_ROUTERS: 'roleRouters',
  USER: 'user',
  VisitTenantId: 'visitTenantId',
  // 系統設定
  IS_DARK: 'isDark',
  LANG: 'lang',
  THEME: 'theme',
  // 主題中使用者顯式自定義過的部分（primary / menu / header），與 THEME 一起寫入
  THEME_CUSTOM_PARTS: 'themeCustomParts',
  LAYOUT: 'layout',
  CURRENT_SIZE: 'currentSize',
  FIXED_MENU: 'fixedMenu',
  // 側欄摺疊狀態（僅桌面端寫入）
  COLLAPSE: 'collapse',
  DICT_CACHE: 'dictCache',
  // 登入表單
  LoginForm: 'loginForm',
  TenantId: 'tenantId'
}

export const useCache = (type: CacheType = 'localStorage') => {
  const wsCache: WebStorageCache = new WebStorageCache({
    storage: type
  })

  return {
    wsCache
  }
}

export const deleteUserCache = () => {
  const { wsCache } = useCache()
  wsCache.delete(CACHE_KEY.USER)
  wsCache.delete(CACHE_KEY.ROLE_ROUTERS)
  wsCache.delete(CACHE_KEY.VisitTenantId)
  // 注意，不要清理 LoginForm 登入表單
}
