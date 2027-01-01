import type { RouterHistory } from 'vue-router'

/** 第三方登入回撥時，記錄 hash 路由的目標路由的引數名 */
const SOCIAL_ROUTE_KEY = 'socialRoute'

/**
 * 獲得第三方登入（社交登入、社交繫結）的回撥地址
 *
 * 1. params 需要整體 encode 一次，否則釘釘回撥會丟失引數，配合 getUrlValue() 使用
 * 2. hash 路由時，回撥地址不能帶 #，否則 code、state 會被拼接到 # 之後，導致回撥引數丟失（https://t.zsxq.com/QY7xI）。
 *    所以回撥到 # 之前的頁面，並透過 socialRoute 引數記錄目標路由，配合 restoreSocialRoute() 使用
 *
 * @param href 目標路由的 href，即 router.resolve(path).href。history 路由為 /base/path，hash 路由為 #/path
 * @param params 回撥需要攜帶的引數，例如說 type、redirect
 */
export const buildSocialRedirectUri = (
  href: string,
  params: Record<string, number | string>
): string => {
  const query = new URLSearchParams(
    Object.entries(params).map(([key, value]) => [key, String(value)])
  )
  let path = href
  const hashIndex = href.indexOf('#')
  if (hashIndex !== -1) {
    query.set(SOCIAL_ROUTE_KEY, href.slice(hashIndex + 1))
    path = href.slice(0, hashIndex) || location.pathname
  }
  return `${location.origin}${path}?${encodeURIComponent(query.toString())}`
}

/**
 * 還原第三方登入回撥的目標路由，需要在建立路由前呼叫
 *
 * 配合 buildSocialRedirectUri() 使用：將 /?socialRoute=/xxx&code=... 還原為 /?socialRoute=/xxx&code=...#/xxx
 * 只有 hash 路由的回撥地址才會帶 socialRoute，所以 history 路由時不會處理
 */
export const restoreSocialRoute = (): void => {
  // 已經有路由，無需還原
  if (location.hash.length > 2) {
    return
  }
  let route: string
  try {
    route = new URL(decodeURIComponent(location.href)).searchParams.get(SOCIAL_ROUTE_KEY) ?? ''
  } catch {
    // 地址無法解析（例如說，非法的 % 編碼），保持原樣
    return
  }
  if (!route.startsWith('/')) {
    return
  }
  window.history.replaceState(
    window.history.state,
    '',
    `${location.pathname}${location.search}#${route}`
  )
}

/**
 * 獲得第三方登入回撥的 code、state
 *
 * 1. 從 location.search 讀取，相容 history、hash 路由（hash 路由時，回撥引數在 # 之前）
 * 2. 釘釘新版登入回撥的是 authCode，其它平台是 code
 */
export const getSocialCallback = (): { code: string; state: string } => {
  const searchParams = new URLSearchParams(location.search)
  return {
    code: searchParams.get('code') || searchParams.get('authCode') || '',
    state: searchParams.get('state') ?? ''
  }
}

/** 第三方登入回撥清理後，仍需保留的引數：登入後的重定向地址，不含敏感資訊 */
const SOCIAL_REDIRECT_KEY = 'redirect'

/**
 * 清理第三方登入回撥的 search，只保留 redirect，且不改變 redirect 的編碼
 *
 * 1. 路由 query 中的 redirect：原樣保留
 * 2. buildSocialRedirectUri() 整體 encode 的引數：只保留其中的 redirect，並按同樣的方式 encode，配合 getUrlValue() 使用
 * 3. 其它引數（code、authCode、state 等授權引數，以及 type、socialRoute）：全部清理
 */
const cleanSocialSearch = (search: string): string => {
  const routeRedirects: string[] = []
  const encodedRedirects: string[] = []
  for (const segment of search.slice(1).split('&')) {
    const [rawKey = ''] = segment.split('=')
    try {
      const key = decodeURIComponent(rawKey.replaceAll('+', ' '))
      if (key === SOCIAL_REDIRECT_KEY) {
        routeRedirects.push(segment)
      } else if (!segment.includes('=') && key.includes('=')) {
        const redirect = new URLSearchParams(key).get(SOCIAL_REDIRECT_KEY)
        if (redirect !== null) {
          const params = new URLSearchParams({ [SOCIAL_REDIRECT_KEY]: redirect })
          encodedRedirects.push(encodeURIComponent(params.toString()))
        }
      }
    } catch {
      // 無法解析的引數（例如說，非法的 % 編碼），直接清理
    }
  }
  // 兩者都有時，優先使用路由 query 中的 redirect
  const segments = routeRedirects.length > 0 ? routeRedirects : encodedRedirects
  return segments.length > 0 ? `?${segments.join('&')}` : ''
}

/**
 * 清理第三方登入回撥殘留在位址列的引數，避免 code 洩露或重複使用
 *
 * 1. 只保留非敏感的 redirect，重新整理後仍然可以回到原目標，詳見 cleanSocialSearch() 說明
 * 2. hash 路由：回撥引數在 # 之前，不屬於路由地址，清理位址列即可。之後 vue-router 使用 #/xxx 相對地址跳轉，會沿用清理後的地址
 * 3. history 路由：回撥引數屬於路由地址，vue-router 會記錄在 history.state.current 等處，並在下次 push 時寫回位址列。
 *    所以使用 routerHistory.replace() 同步更新位址列、history.state、vue-router 記錄的目前地址，它不會觸發路由跳轉，不會重建頁面
 *
 * @param routerHistory 路由的 history，即 router.options.history
 */
export const clearSocialCallback = (routerHistory: RouterHistory): void => {
  const search = cleanSocialSearch(location.search)
  if (search === location.search) {
    return
  }
  if (routerHistory.base.includes('#')) {
    window.history.replaceState(
      window.history.state,
      '',
      `${location.pathname}${search}${location.hash}`
    )
    return
  }
  const [path = ''] = routerHistory.location.split(/[?#]/)
  routerHistory.replace(`${path}${search}${location.hash}`)
}
