import type { App } from 'vue'
import { useUserStoreWithOut } from '@/store/modules/user'

/** 判斷許可權的指令 directive */
export function hasPermi(app: App<Element>) {
  app.directive('hasPermi', (el, binding) => {
    const { value } = binding

    if (value && value instanceof Array && value.length > 0) {
      const hasPermissions = hasPermission(value)

      if (!hasPermissions) {
        el.parentNode && el.parentNode.removeChild(el)
      }
    } else {
      // 指令模組在 setupI18n 之前載入，翻譯在拋錯時再取，避免模組頂層繫結到原樣返回 key 的函式
      const { t } = useI18n()
      throw new Error(t('permission.hasPermission'))
    }
  })
}

/** 判斷許可權的方法 function */
const all_permission = '*:*:*'
export const hasPermission = (permission: string[]) => {
  // 呼叫時再取得 store：模組可能在 setupStore 之前載入，此時還沒有啟用的 Pinia
  const userStore = useUserStoreWithOut()
  return (
    userStore.permissions.has(all_permission) ||
    permission.some((permission) => userStore.permissions.has(permission))
  )
}
