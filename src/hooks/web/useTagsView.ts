import { useTagsViewStoreWithOut } from '@/store/modules/tagsView'
import { RouteLocationNormalizedLoaded, useRouter } from 'vue-router'
import { computed, nextTick, unref } from 'vue'

export const useTagsView = () => {
  const tagsViewStore = useTagsViewStoreWithOut()

  const { replace, resolve, afterEach, currentRoute } = useRouter()

  const selectedTag = computed(() => tagsViewStore.getSelectedTag)

  const closeAll = (callback?: Fn) => {
    tagsViewStore.delAllViews()
    callback?.()
  }

  // 批次關閉以 view 為基準，未傳 view 時使用目前選中的 tag
  const closeLeft = (callback?: Fn, view?: RouteLocationNormalizedLoaded) => {
    tagsViewStore.delLeftViews((view || unref(selectedTag)) as RouteLocationNormalizedLoaded)
    callback?.()
  }

  const closeRight = (callback?: Fn, view?: RouteLocationNormalizedLoaded) => {
    tagsViewStore.delRightViews((view || unref(selectedTag)) as RouteLocationNormalizedLoaded)
    callback?.()
  }

  const closeOther = (callback?: Fn, view?: RouteLocationNormalizedLoaded) => {
    tagsViewStore.delOthersViews((view || unref(selectedTag)) as RouteLocationNormalizedLoaded)
    callback?.()
  }

  const closeCurrent = (view?: RouteLocationNormalizedLoaded, callback?: Fn) => {
    // 未傳 view 時關閉目前路由，同樣不能關閉固定標籤
    const target = view || unref(currentRoute)
    if (target?.meta?.affix) return
    tagsViewStore.delView(target)

    callback?.()
  }

  const refreshPage = async (view?: RouteLocationNormalizedLoaded, callback?: Fn) => {
    const target = view || unref(currentRoute)
    // 傳入 view 且其路由名只對應一個快取例項時，刪除被重新整理頁（而非目前路由）的快取，
    // 並且只在跳轉到對應 /redirect 地址成功後刪除：守衛拒絕、被其它導航取代或出錯時保留快取。
    // 其餘情況（未傳 view、同名多個快取例項）沿用原邏輯：跳轉前刪除目前路由的快取，不保證目標頁重新建立
    const removeTargetCache = !!view && tagsViewStore.isSingleCachedInstance(view)
    if (!removeTargetCache) {
      tagsViewStore.delCachedView()
    }
    // 帶上 hash，重新整理後回到同一錨點，由 Redirect 頁繼續轉發
    const { path, query, hash } = target
    await nextTick()
    const location = {
      path: '/redirect' + path,
      query: query,
      hash: hash
    }
    let removeAfterEach: (() => void) | undefined
    if (removeTargetCache) {
      const redirectFullPath = resolve(location).fullPath
      // 導航成功時 afterEach 在 Redirect 頁渲染前同步觸發，此時刪除快取，返回目標頁時重新建立
      removeAfterEach = afterEach((to, _from, failure) => {
        if (failure || to.fullPath !== redirectFullPath) return
        removeAfterEach?.()
        tagsViewStore.delCachedView(target)
      })
    }
    // 呼叫方不等待重新整理結果：守衛拋錯、懶載入失敗時 replace 會 reject，錯誤已交給 router.onError，
    // 這裡輸出到控制檯後收口，避免未處理的 Promise 拒絕；無論成功或失敗都移除 afterEach
    replace(location)
      .catch((error) => console.error(error))
      .finally(() => removeAfterEach?.())
    callback?.()
  }

  const setTitle = (title: string, path?: string) => {
    tagsViewStore.setTitle(title, path)
  }

  return {
    closeAll,
    closeLeft,
    closeRight,
    closeOther,
    closeCurrent,
    refreshPage,
    setTitle
  }
}
