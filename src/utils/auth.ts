import { useCache, CACHE_KEY } from '@/hooks/web/useCache'
import { TokenType } from '@/api/login/types'

const { wsCache } = useCache()

const AccessTokenKey = 'ACCESS_TOKEN'
const RefreshTokenKey = 'REFRESH_TOKEN'

// 取得token
export const getAccessToken = () => {
  // 此處與TokenKey相同，此寫法解決初始化時Cookies中不存在TokenKey報錯
  const accessToken = wsCache.get(AccessTokenKey)
  return accessToken ? accessToken : wsCache.get('ACCESS_TOKEN')
}

// 重新整理token
export const getRefreshToken = () => {
  return wsCache.get(RefreshTokenKey)
}

// 設定token
export const setToken = (token: TokenType) => {
  wsCache.set(RefreshTokenKey, token.refreshToken)
  wsCache.set(AccessTokenKey, token.accessToken)
}

// 刪除token
export const removeToken = () => {
  wsCache.delete(AccessTokenKey)
  wsCache.delete(RefreshTokenKey)
}

/** 格式化token（jwt格式） */
export const formatToken = (token: string): string => {
  return 'Bearer ' + token
}
// ========== 帳號相關 ==========

/** 取得目前登入使用者編號 */
export const getCurrentUserId = (): number => {
  const user = wsCache.get(CACHE_KEY.USER)?.user
  return user?.id || 0
}

/** 記住我：只快取租戶名、帳號，不快取密碼 */
export type LoginFormType = {
  tenantName: string
  username: string
  rememberMe: boolean
}

const LOGIN_FORM_EXPIRE_SECONDS = 30 * 24 * 60 * 60

/** 白名單挑選可快取的欄位，忽略 password、captchaVerification 等其它欄位 */
const pickLoginForm = (loginForm: Partial<LoginFormType>): LoginFormType => {
  return {
    tenantName: loginForm.tenantName ?? '',
    username: loginForm.username ?? '',
    rememberMe: !!loginForm.rememberMe
  }
}

/** 獲得登入表單快取的剩餘有效秒數；無法解析時，按完整有效期處理 */
const getLoginFormExpireSeconds = (): number => {
  try {
    const expireTime = JSON.parse(localStorage.getItem(CACHE_KEY.LoginForm) || '{}').e
    if (typeof expireTime === 'number') {
      return Math.floor((expireTime - Date.now()) / 1000)
    }
  } catch {}
  return LOGIN_FORM_EXPIRE_SECONDS
}

export const getLoginForm = (): LoginFormType | undefined => {
  const cache = wsCache.get(CACHE_KEY.LoginForm)
  if (!cache || typeof cache !== 'object') {
    return undefined
  }
  const loginForm = pickLoginForm(cache)
  // 相容舊快取：舊版本會快取可還原的加密密碼，這裡丟棄後按原有效期重寫
  if (Object.keys(cache).some((key) => !(key in loginForm))) {
    const expireSeconds = getLoginFormExpireSeconds()
    if (expireSeconds > 0) {
      wsCache.set(CACHE_KEY.LoginForm, loginForm, { exp: expireSeconds })
    } else {
      wsCache.delete(CACHE_KEY.LoginForm)
    }
  }
  return loginForm
}

export const setLoginForm = (loginForm: LoginFormType) => {
  wsCache.set(CACHE_KEY.LoginForm, pickLoginForm(loginForm), { exp: LOGIN_FORM_EXPIRE_SECONDS })
}

export const removeLoginForm = () => {
  wsCache.delete(CACHE_KEY.LoginForm)
}

// ========== 租戶相關 ==========

export const getTenantId = () => {
  return wsCache.get(CACHE_KEY.TenantId)
}

export const setTenantId = (tenantId: number) => {
  wsCache.set(CACHE_KEY.TenantId, tenantId)
}

export const getVisitTenantId = () => {
  return wsCache.get(CACHE_KEY.VisitTenantId)
}

export const setVisitTenantId = (visitTenantId: number) => {
  wsCache.set(CACHE_KEY.VisitTenantId, visitTenantId)
}
