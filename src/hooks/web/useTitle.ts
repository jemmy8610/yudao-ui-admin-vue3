import type { RouteMeta } from 'vue-router'
import { watch, ref, computed, effectScope } from 'vue'
import { isString } from '@/utils/is'
import { BACKEND_TITLE_SOURCE, getRouteTitle } from '@/utils/routeTitle'
import { useAppStoreWithOut } from '@/store/modules/app'
import { useLocaleStoreWithOut } from '@/store/modules/locale'

// 目前頁面標題（路由 meta.title，可為語言 key 或後端選單原文）及其來源標記，每次導航由 useTitle 更新
const titleMeta = ref<RouteMeta>({})

// 全域性唯一的頁面標題：隨導航、系統標題及不重新整理的語言切換響應式更新
const title = computed(() => {
  // 每次求值時取得 store，避免持有已 $dispose 的舊例項
  const appStore = useAppStoreWithOut()
  // 顯式依賴目前語言，切換語言後重新翻譯
  void useLocaleStoreWithOut().getCurrentLocale.lang
  const newTitle = getRouteTitle(titleMeta.value)
  return newTitle ? `${appStore.getTitle} - ${newTitle}` : appStore.getTitle
})

let titleWatching = false

// backendTitle 為 true 時 newTitle 是後端選單原文，原樣展示不翻譯（見 isBackendTitle）
export const useTitle = (newTitle?: string, backendTitle = false) => {
  titleMeta.value = {
    title: newTitle,
    titleSource: backendTitle ? BACKEND_TITLE_SOURCE : undefined
  }
  // 只註冊一次監聽（獨立作用域，不隨呼叫方銷燬），避免每次導航累積 watcher
  if (!titleWatching) {
    titleWatching = true
    effectScope(true).run(() => {
      watch(
        title,
        (n, o) => {
          if (isString(n) && n !== o && document) {
            document.title = n
          }
        },
        { immediate: true }
      )
    })
  }

  return title
}
