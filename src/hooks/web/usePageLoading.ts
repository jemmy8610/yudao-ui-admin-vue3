import { useAppStoreWithOut } from '@/store/modules/app'

export const usePageLoading = () => {
  let timer: ReturnType<typeof setTimeout> | undefined

  // 每次操作时获取 store，避免持有已 $dispose 的旧实例
  const loadStart = () => {
    if (timer) clearTimeout(timer)
    // 超过 150ms 才显示遮罩，避免快速切换已缓存页签时闪现 300ms 的 v-loading 动画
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
