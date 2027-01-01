import { CACHE_KEY, useCache } from '@/hooks/web/useCache'
import { hasPermission } from '@/directives/permission/hasPermi'

/**
 * 字元許可權驗證
 * @param {Array} value 驗證值
 * @returns {Boolean}
 */
export function checkPermi(permission: string[]) {
  return hasPermission(permission)
}

/**
 * 角色許可權驗證
 * @param {string[]} value 驗證值
 * @returns {Boolean}
 */
export function checkRole(value: string[]) {
  if (value && value instanceof Array && value.length > 0) {
    const { wsCache } = useCache()
    const permissionRoles = value
    const super_admin = 'super_admin'
    const userInfo = wsCache.get(CACHE_KEY.USER)
    const roles = userInfo?.roles || []
    const hasRole = roles.some((role: string) => {
      return super_admin === role || permissionRoles.includes(role)
    })
    return !!hasRole
  } else {
    // 翻譯在報錯時再取：模組頂層取得可能早於 setupI18n，只能拿到原樣返回 key 的函式（與 hasPermi / hasRole 指令一致）
    const { t } = useI18n()
    console.error(t('permission.hasRole'))
    return false
  }
}
