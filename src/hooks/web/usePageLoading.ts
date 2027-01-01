import { useAppStoreWithOut } from '@/store/modules/app'

export const usePageLoading = () => {
  let timer: ReturnType<typeof setTimeout> | undefined

  // 每次操作時取得 store，避免持有已 $dispose 的舊例項
  const loadStart = () => {
    if (timer) clearTimeout(timer)
    // 超過 150ms 才顯示遮罩，避免快速切換已快取頁籤時閃現 300ms 的 v-loading 動畫
    timer = setTimeout(() => {
      timer = undefined
      useAppStoreWithOut().setPageLoading(true)
    }, 150)
  }

  const loadDone = () => {
    if (timer) {
      clearTimeout(timer)
      timer = undefined
    }
    useAppStoreWithOut().setPageLoading(false)
  }

  return {
    loadStart,
    loadDone
  }
}
